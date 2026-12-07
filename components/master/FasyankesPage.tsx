'use client'

import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import MultiSelect from '@/components/filters/MultiSelect'
import SearchInput from '@/components/SearchInput'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { fetchFrom, postTo } from '@/lib/api'
import { fetchProvinces, type MasterKabkota, type MasterProvince } from '@/lib/skdr-api'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import {
  SatusehatEmpty,
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

type Row = {
  kode_satusehat: string
  kode_sarana: string | null
  nama: string
  jenis: string | null
  subjenis: string | null
  kelas: string | null
  provinsi: string | null
  kabkota: string | null
  kecamatan: string | null
  alamat: string | null
  latitude: number | null
  longitude: number | null
  status_aktif: boolean | null
  operasional: boolean | null
  status_sarana: string | null
  synced_at: string
}

type Status = {
  running: boolean
  environment: string
  credentials_set: boolean
  jenis: { kode: string; label: string; slug: string }[]
  counts: { jenis_kode: string | null; total: number; last_synced: string | null }[]
  logs: {
    id: number
    status: string
    started_at: string
    finished_at: string | null
    pages: number
    upserted: number
    message: string | null
  }[]
}

const dt = (s?: string | null) =>
  s ? new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export default function FasyankesPage({ jenis }: { jenis: string }) {
  const { t } = useTranslation()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [prov, setProv] = useState<string[]>([])
  const [kab, setKab] = useState<string[]>([])
  const [provinces, setProvinces] = useState<MasterProvince[]>([])
  const [kabkota, setKabkota] = useState<MasterKabkota[]>([])
  const [status, setStatus] = useState<Status | null>(null)
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    fetchProvinces().then(setProvinces).catch(() => setProvinces([]))
    fetchFrom<MasterKabkota[]>('/api/v1/master/kabkota').then(setKabkota).catch(() => setKabkota([]))
  }, [])

  useEffect(() => {
    const h = setTimeout(() => {
      setTerm(q.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(h)
  }, [q])

  useEffect(() => {
    let alive = true
    fetchFrom<Status>('/api/v1/admin/fasyankes/status')
      .then((s) => alive && setStatus(s))
      .catch(() => alive && setStatus(null))
    return () => {
      alive = false
    }
  }, [tick])

  useEffect(() => {
    let alive = true
    setErr('')
    const qs = new URLSearchParams({ jenis, page: String(page), limit: String(limit) })
    if (term) qs.set('q', term)
    if (prov.length) qs.set('province_id', prov.join(','))
    if (kab.length) qs.set('kabkota_id', kab.join(','))
    fetch(`${PUBLIC_BASE_PATH}/api/v1/master/fasyankes?${qs}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return
        if (!j?.success) {
          setErr(j?.error || t('skdr.state.error'))
          setRows([])
          return
        }
        setRows(j.data)
        setTotal(j.meta?.total ?? 0)
      })
      .catch(() => alive && (setErr(t('skdr.state.error')), setRows([])))
    return () => {
      alive = false
    }
  }, [jenis, page, limit, term, prov, kab, tick, t])

  const cfgJenis = status?.jenis.find((j) => j.slug === jenis)
  const count = status?.counts.find((c) => c.jenis_kode === cfgJenis?.kode)
  const last = status?.logs[0]

  const kabOptions = useMemo(() => {
    const ps = new Set(prov.map(Number))
    return kabkota
      .filter((k) => ps.size === 0 || ps.has(k.province_id))
      .map((k) => ({ value: String(k.id), label: k.name, group: k.province_name }))
  }, [kabkota, prov])

  const ms = {
    searchPlaceholder: t('skdr.filter.search'),
    selectAllLabel: t('skdr.filter.selectAll'),
    clearLabel: t('skdr.filter.clear'),
    emptyLabel: t('skdr.filter.noOptions'),
  }

  const sync = async () => {
    try {
      await postTo('/api/v1/admin/fasyankes/sync', { jenis: [jenis] })
      toast.success(t('skdr.fasyankes.syncStarted'))
      setTimeout(() => setTick((x) => x + 1), 1500)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const title = t(jenis === 'puskesmas' ? 'skdr.fasyankes.titlePkm' : 'skdr.fasyankes.titleRs')
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8" data-testid={`fasyankes-${jenis}`}>
      <PageHeader
        eyebrow={t('skdr.fasyankes.eyebrow')}
        title={title}
        subtitle={t(jenis === 'puskesmas' ? 'skdr.fasyankes.subtitlePkm' : 'skdr.fasyankes.subtitleRs')}
        actions={
          <TtdkButton
            type="button"
            variant="primary"
            appearance="outline"
            size="md"
            rounded="md"
            onClick={sync}
            disabled={!status?.credentials_set || status?.running}
            title={status && !status.credentials_set ? t('skdr.fasyankes.noCreds') : undefined}
            data-testid="fasyankes-sync"
          >
            <RefreshCw className={`mr-1.5 h-4 w-4 ${status?.running ? 'animate-spin' : ''}`} />
            {status?.running ? t('skdr.fasyankes.syncing') : t('skdr.fasyankes.sync')}
          </TtdkButton>
        }
      />

      <div
        className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-[var(--ttdk-text-icon-secondary)]"
        data-testid="fasyankes-meta"
      >
        <span>{t('skdr.fasyankes.stored', { n: (count?.total ?? 0).toLocaleString('id-ID') })}</span>
        <span>{t('skdr.fasyankes.lastSync', { d: dt(count?.last_synced) })}</span>
        {last ? (
          <span>
            {t('skdr.fasyankes.lastRun', { status: last.status, n: last.upserted.toLocaleString('id-ID') })}
            {last.message ? ` — ${last.message}` : ''}
          </span>
        ) : null}
      </div>

      <div className="skdr-card grid grid-cols-1 items-end gap-3 p-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
            {t('skdr.fasyankes.search')}
          </span>
          <SearchInput value={q} onChange={setQ} placeholder={t('skdr.fasyankes.searchPh')} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
            {t('skdr.filter.province')}
          </span>
          <MultiSelect
            id="fk-prov"
            options={provinces.map((p) => ({ value: String(p.id), label: p.name }))}
            value={prov}
            {...ms}
            onChange={(v) => {
              setProv(v)
              setKab([])
              setPage(1)
            }}
            allLabel={t('skdr.filter.allProvincesMs')}
            countLabel={(n) => t('skdr.filter.nProvinces', { n })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
            {t('skdr.filter.kabkota')}
          </span>
          <MultiSelect
            id="fk-kab"
            options={kabOptions}
            value={kab}
            {...ms}
            onChange={(v) => {
              setKab(v)
              setPage(1)
            }}
            allLabel={t('skdr.filter.allKabkotaMs')}
            countLabel={(n) => t('skdr.filter.nKabkota', { n })}
          />
        </div>
      </div>

      {err ? <TtdkAlert variant="danger" appearance="soft" rounded="md" description={err} /> : null}

      {rows === null ? (
        <div className="skdr-skeleton h-40 rounded-[var(--ttdk-radius-md)]" />
      ) : rows.length === 0 ? (
        <div data-testid="fasyankes-empty">
          <SatusehatEmpty title={count?.total ? t('skdr.fasyankes.noMatch') : t('skdr.fasyankes.empty')} />
        </div>
      ) : (
        <div className="skdr-table-card">
          <div className="overflow-x-auto">
            <TtdkTable variant="default" size="md" hoverable minWidth={900} data-testid="fasyankes-table">
              <TtdkTableHeader>
                <TtdkTableRow>
                  <TtdkTableHead>{t('skdr.fasyankes.colKode')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.fasyankes.colNama')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.fasyankes.colKelas')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.filter.province')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.filter.kabkota')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.fasyankes.colKec')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.fasyankes.colAlamat')}</TtdkTableHead>
                  <TtdkTableHead align="center">{t('skdr.fasyankes.colStatus')}</TtdkTableHead>
                </TtdkTableRow>
              </TtdkTableHeader>
              <TtdkTableBody>
                {rows.map((r) => (
                  <TtdkTableRow key={r.kode_satusehat}>
                    <TtdkTableCell>
                      <div className="font-mono text-[11px] font-semibold text-[var(--ttdk-text-icon-primary)]">
                        {r.kode_sarana || '—'}
                      </div>
                      <div className="font-mono text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                        {r.kode_satusehat}
                      </div>
                    </TtdkTableCell>
                    <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.nama}</TtdkTableCell>
                    <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                      {r.kelas || r.subjenis || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                      {r.provinsi || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                      {r.kabkota || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                      {r.kecamatan || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[320px] truncate text-[var(--ttdk-text-icon-secondary)]" title={r.alamat || ''}>
                      {r.alamat || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell align="center">
                      <TtdkBadge variant={r.status_aktif ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full" dot>
                        {r.status_aktif ? t('skdr.master.active') : t('skdr.master.inactive')}
                      </TtdkBadge>
                    </TtdkTableCell>
                  </TtdkTableRow>
                ))}
              </TtdkTableBody>
            </TtdkTable>
          </div>
          <div className="px-4 pb-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={limit}
              onPage={setPage}
              onPerPage={(n) => {
                setLimit(n)
                setPage(1)
              }}
              perPageOptions={[25, 50, 100]}
            />
          </div>
        </div>
      )}

      <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{t('skdr.fasyankes.source')}</p>
    </div>
  )
}
