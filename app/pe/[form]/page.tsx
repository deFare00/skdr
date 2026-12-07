'use client'
// Daftar kasus PE per form (Lepto, Rabies, Antraks, AI): filter status/klasifikasi/wilayah, pencarian, pagination, dan tab Klaster/KLB.
import PageHeader from '@/components/PageHeader'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Eye, FilePlus2, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkSelectbox,
  TtdkTable,
  TtdkTabs,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  ttdkToast,
} from '@/components/ui/Satusehat'
import { TableState } from '@/components/master/MasterUi'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { peFetch } from '@/lib/pe-api'

interface Row {
  id: number
  no_pe: string
  status: string
  classification: string | null
  overridden: boolean
  patient_initials: string | null
  tgl_laporan: string | null
  tgl_pe: string | null
  onset_date: string | null
  province: string | null
  kabkota: string | null
  outcome: string | null
  updated_at: string | null
  error_count: number
  form_version: number
  cluster_code: string | null
}

interface FormInfo {
  title: string
  version: number
  schema: {
    classification?: {
      rules: { code: string; label: string }[]
      fallback?: { code: string; label: string }
    }
  }
  workflow: {
    status_labels: Record<string, string>
    editable_status?: string[]
  }
}

interface Cluster {
  id: number
  code: string
  name: string
  province: string | null
  kabkota: string | null
  tgl_rumor: string | null
  status: string
  monitoring: Record<string, any>
  cases: number
  updated_at: string | null
}

type BadgeVariant = 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'disabled'

const STATUSES = ['all', 'draf', 'dikirim', 'dikembalikan', 'terverifikasi', 'final']

const STATUS_BADGE_VARIANT: Record<string, BadgeVariant> = {
  draf: 'neutral',
  dikirim: 'info',
  dikembalikan: 'warning',
  terverifikasi: 'primary',
  final: 'success',
}

function classBadgeVariant(code: string | null): BadgeVariant {
  const c = (code || '').toLowerCase()
  if (c.includes('konfirm') || c.includes('pasti')) return 'danger'
  if (c.includes('probab')) return 'warning'
  if (c.includes('susp')) return 'info'
  if (c.includes('discard') || c.includes('negatif') || c.includes('bukan')) return 'neutral'
  return 'primary'
}

export default function PeListPage() {
  const { t } = useTranslation()
  const { form } = useParams<{ form: string }>()
  const [info, setInfo] = useState<FormInfo | null>(null)
  const [infoErr, setInfoErr] = useState<string | null>(null)
  const [tab, setTab] = useState<'pe' | 'klaster'>('pe')
  const [rows, setRows] = useState<Row[]>([])
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('all')
  const [klass, setKlass] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [clusters, setClusters] = useState<Cluster[]>([])
  const [prov, setProv] = useState('')
  const [kab, setKab] = useState('')
  const [provinces, setProvinces] = useState<{ id: number; name: string }[]>([])
  const [kabs, setKabs] = useState<{ id: number; name: string }[]>([])
  const [del, setDel] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    peFetch<{ data: { id: number; name: string }[] }>('/api/v1/master/provinces')
      .then((j) => setProvinces(j.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    setKabs([])
    if (!prov) return
    peFetch<{ data: { id: number; name: string }[] }>(`/api/v1/master/kabkota?province_id=${prov}`)
      .then((j) => setKabs(j.data))
      .catch(() => {})
  }, [prov])

  useEffect(() => {
    peFetch<{ data: FormInfo }>(`/api/v1/pe/forms/${form}`)
      .then((j) => setInfo({ ...j.data, title: (j.data as any).schema.title }))
      .catch((e) => setInfoErr(e.message))
  }, [form])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams({
        form,
        status,
        classification: klass,
        page: String(page),
        per_page: String(perPage),
      })
      if (search.trim()) qs.set('search', search.trim())
      if (prov) qs.set('province_id', prov)
      if (kab) qs.set('kabkota_id', kab)
      const j = await peFetch<{
        data: Row[]
        total: number
        total_pages: number
        by_status: Record<string, number>
      }>(`/api/v1/pe/cases?${qs}`)
      setRows(j.data)
      setTotal(j.total)
      setTotalPages(j.total_pages)
      setByStatus(j.by_status)
      const c = await peFetch<{ data: Cluster[] }>(`/api/v1/pe/clusters?form=${form}`)
      setClusters(c.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [form, status, klass, search, page, perPage, prov, kab])

  useEffect(() => {
    load()
  }, [load])

  if (infoErr) {
    return (
      <div className="skdr-page w-full px-4 py-6 sm:px-6 lg:px-8">
        <TtdkAlert variant="danger" appearance="soft" title={t('skdr.master.loadFailed')} description={infoErr} />
      </div>
    )
  }

  const classes = info?.schema.classification
    ? [...info.schema.classification.rules, ...(info.schema.classification.fallback ? [info.schema.classification.fallback] : [])]
    : []
  const classLabel = (c: string | null) => classes.find((x) => x.code === c)?.label || t('skdr.pe.classPending')
  const statusLabel = (s: string) => (s === 'all' ? t('skdr.pe.allStatus') : info?.workflow.status_labels?.[s] || s)
  const allCount = Object.values(byStatus).reduce((a, b) => a + b, 0)
  const editableSt = info?.workflow.editable_status || ['draf', 'dikembalikan']

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await peFetch(`/api/v1/pe/cases/${del.id}`, { method: 'DELETE' })
      ttdkToast.success(`PE ${del.no_pe} berhasil dihapus`)
      setDel(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      ttdkToast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setDeleting(false)
    }
  }

  const classOptions = [
    { label: t('skdr.pe.allClass'), value: 'all' },
    ...classes.map((c) => ({ label: c.label, value: c.code })),
    { label: t('skdr.pe.classPending'), value: 'belum' },
  ]
  const provOptions = [
    { label: 'Semua provinsi', value: '' },
    ...provinces.map((p) => ({ label: p.name, value: String(p.id) })),
  ]
  const kabOptions = [
    { label: prov ? 'Semua kab/kota' : 'Pilih provinsi dulu', value: '' },
    ...kabs.map((k) => ({ label: k.name, value: String(k.id) })),
  ]

  return (
    <div className="skdr-page w-full space-y-5 bg-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={t('skdr.eyebrow.peForm')}
        title={info?.title || t('skdr.pe.formPe')}
        subtitle={<>{t('skdr.pe.listSubtitle', { v: info?.version ?? '—' })}</>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              onClick={load}
              disabled={loading}
              iconLeft={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              {t('skdr.master.refresh')}
            </TtdkButton>
            <Link href={`/pe/${form}/baru`}>
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" iconLeft={<FilePlus2 className="h-4 w-4" />}>
                {t('skdr.pe.addPe')}
              </TtdkButton>
            </Link>
          </div>
        }
      />

      <TtdkTabs
        variant="line"
        size="sm"
        value={tab}
        onChange={(v) => setTab(v === 'klaster' ? 'klaster' : 'pe')}
        items={[
          { label: t('skdr.pe.tabPe', { n: allCount }), value: 'pe' },
          { label: t('skdr.pe.tabCluster', { n: clusters.length }), value: 'klaster' },
        ]}
      />

      {tab === 'pe' ? (
        <>
          <TtdkCard padding="sm" className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full max-w-sm">
                <SearchInput
                  value={search}
                  onChange={(v) => {
                    setSearch(v)
                    setPage(1)
                  }}
                  placeholder={t('skdr.pe.searchPh')}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STATUSES.map((s) => (
                  <TtdkButton
                    key={s}
                    type="button"
                    size="sm"
                    rounded="full"
                    variant={status === s ? 'primary' : 'neutral'}
                    appearance={status === s ? 'solid' : 'outline'}
                    onClick={() => {
                      setStatus(s)
                      setPage(1)
                    }}
                  >
                    {statusLabel(s)} ({s === 'all' ? allCount : byStatus[s] || 0})
                  </TtdkButton>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-52">
                <TtdkSelectbox
                  size="sm"
                  options={classOptions}
                  value={klass}
                  onChange={(val) => {
                    setKlass(String(val ?? 'all'))
                    setPage(1)
                  }}
                  placeholder={t('skdr.pe.classification')}
                />
              </div>
              <div className="w-full sm:w-52">
                <TtdkSelectbox
                  size="sm"
                  searchable
                  options={provOptions}
                  value={prov}
                  onChange={(val) => {
                    setProv(String(val ?? ''))
                    setKab('')
                    setPage(1)
                  }}
                  placeholder="Semua provinsi"
                />
              </div>
              <div className="w-full sm:w-52">
                <TtdkSelectbox
                  size="sm"
                  searchable
                  disabled={!prov}
                  options={kabOptions}
                  value={kab}
                  onChange={(val) => {
                    setKab(String(val ?? ''))
                    setPage(1)
                  }}
                  placeholder={prov ? 'Semua kab/kota' : 'Pilih provinsi dulu'}
                />
              </div>
              <div className="ml-auto text-xs font-medium text-[var(--color-text-secondary)]">
                {t('skdr.pe.total')}:{' '}
                <span className="font-bold text-[var(--color-text-primary)]">{total.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </TtdkCard>

          <div className="space-y-3">
            <div className="skdr-table-card">
              <TtdkTable size="sm">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('skdr.pe.noPe')}</TableHead>
                    <TableHead>{t('skdr.pe.patient')}</TableHead>
                    <TableHead>{t('skdr.pe.region')}</TableHead>
                    <TableHead>{t('skdr.pe.tglLaporan')}</TableHead>
                    <TableHead>{t('skdr.pe.onset')}</TableHead>
                    <TableHead>{t('skdr.pe.classification')}</TableHead>
                    <TableHead>{t('skdr.pe.cluster')}</TableHead>
                    <TableHead>{t('skdr.pe.outcome')}</TableHead>
                    <TableHead>{t('skdr.master.status')}</TableHead>
                    <TableHead>{t('skdr.pe.completeness')}</TableHead>
                    <TableHead>{t('skdr.pe.updated')}</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Link href={`/pe/${form}/${r.id}`} className="font-mono font-semibold text-primary hover:underline">
                          {r.no_pe}
                        </Link>
                      </TableCell>
                      <TableCell>{r.patient_initials || '—'}</TableCell>
                      <TableCell>
                        <span>{r.kabkota || '—'}</span>
                        {r.province ? <span className="text-[var(--color-text-tertiary)]"> · {r.province}</span> : null}
                      </TableCell>
                      <TableCell className="font-mono">{r.tgl_laporan || '—'}</TableCell>
                      <TableCell className="font-mono">{r.onset_date || '—'}</TableCell>
                      <TableCell>
                        {r.classification ? (
                          <TtdkBadge variant={classBadgeVariant(r.classification)} appearance="soft" size="sm" rounded="full">
                            {classLabel(r.classification)}
                            {r.overridden ? ' *' : ''}
                          </TtdkBadge>
                        ) : (
                          <span className="text-[var(--color-text-tertiary)]">{t('skdr.pe.classPending')}</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-[var(--color-text-secondary)]">{r.cluster_code || '—'}</TableCell>
                      <TableCell>{r.outcome || '—'}</TableCell>
                      <TableCell>
                        <TtdkBadge variant={STATUS_BADGE_VARIANT[r.status] || 'neutral'} appearance="soft" size="sm" rounded="full" dot>
                          {statusLabel(r.status)}
                        </TtdkBadge>
                      </TableCell>
                      <TableCell>
                        {r.error_count === 0 ? (
                          <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                            {t('skdr.pe.complete')}
                          </TtdkBadge>
                        ) : (
                          <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                            {t('skdr.pe.stepIssues', { n: r.error_count })}
                          </TtdkBadge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-[var(--color-text-secondary)]">
                        {r.updated_at ? `${r.updated_at} WIB` : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1.5">
                          <Link href={`/pe/${form}/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_pe}`} title="Lihat (hanya baca)">
                            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" iconOnly>
                              <Eye className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                          {editableSt.includes(r.status) ? (
                            <Link href={`/pe/${form}/${r.id}`} aria-label={`Edit ${r.no_pe}`} title="Edit">
                              <TtdkButton type="button" variant="primary" appearance="soft" size="sm" iconOnly>
                                <Pencil className="h-3.5 w-3.5" />
                              </TtdkButton>
                            </Link>
                          ) : (
                            <span
                              title={`Tidak dapat diedit: status ${statusLabel(r.status)}. Minta verifikator mengembalikan PE untuk revisi.`}
                              aria-label={`Edit ${r.no_pe} tidak tersedia`}
                            >
                              <TtdkButton type="button" variant="disabled" appearance="outline" size="sm" iconOnly disabled>
                                <Pencil className="h-3.5 w-3.5" />
                              </TtdkButton>
                            </span>
                          )}
                          {r.status === 'draf' ? (
                            <TtdkButton
                              type="button"
                              variant="danger"
                              appearance="soft"
                              size="sm"
                              iconOnly
                              onClick={() => setDel(r)}
                              title="Hapus"
                              aria-label={`Hapus ${r.no_pe}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </TtdkButton>
                          ) : (
                            <span title="Hanya PE berstatus Draf yang dapat dihapus">
                              <TtdkButton type="button" variant="disabled" appearance="outline" size="sm" iconOnly disabled>
                                <Trash2 className="h-3.5 w-3.5" />
                              </TtdkButton>
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TtdkTable>
            </div>

            <TableState loading={loading} error={error} empty={rows.length === 0} />
            {rows.length > 0 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                total={total}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                onGoTo={setPage}
                pageSize={perPage}
                onPageSizeChange={(n: number) => {
                  setPerPage(n)
                  setPage(1)
                }}
              />
            )}
          </div>

          <p className="text-[11px] text-[var(--color-text-tertiary)]">{t('skdr.pe.privacyNote')}</p>

          <Modal open={!!del} title="Hapus PE" onClose={() => !deleting && setDel(null)}>
            {del && (
              <div className="space-y-4" data-testid="pe-delete-modal">
                <TtdkAlert
                  variant="danger"
                  appearance="soft"
                  title="Yakin menghapus PE ini?"
                  description={`No. PE ${del.no_pe} · Pasien ${del.patient_initials || '—'} · ${del.kabkota || '—'}. Data disembunyikan dari daftar (soft delete) dan tercatat di riwayat audit.`}
                />
                <div className="flex justify-end gap-2">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    onClick={() => setDel(null)}
                    disabled={deleting}
                  >
                    Batal
                  </TtdkButton>
                  <TtdkButton
                    type="button"
                    variant="danger"
                    appearance="solid"
                    size="sm"
                    onClick={doDelete}
                    loading={deleting}
                    disabled={deleting}
                    iconLeft={<Trash2 className="h-4 w-4" />}
                  >
                    {deleting ? 'Menghapus…' : 'Hapus'}
                  </TtdkButton>
                </div>
              </div>
            )}
          </Modal>
        </>
      ) : (
        <div className="skdr-table-card">
          <TtdkTable size="sm">
            <TableHeader>
              <TableRow>
                <TableHead>{t('skdr.pe.clusterCode')}</TableHead>
                <TableHead>{t('skdr.pe.clusterName')}</TableHead>
                <TableHead>{t('skdr.pe.region')}</TableHead>
                <TableHead>{t('skdr.pe.tglRumor')}</TableHead>
                <TableHead className="text-right">{t('skdr.pe.casesLinked')}</TableHead>
                <TableHead>{t('skdr.pe.monitoring')}</TableHead>
                <TableHead>{t('skdr.master.status')}</TableHead>
                <TableHead>{t('skdr.pe.updated')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clusters.length === 0 ? (
                <TableEmpty colSpan={8} title={t('skdr.pe.noClusters')} />
              ) : (
                clusters.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-semibold">{c.code}</TableCell>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>
                      <span>{c.kabkota || '—'}</span>
                      {c.province ? <span className="text-[var(--color-text-tertiary)]"> · {c.province}</span> : null}
                    </TableCell>
                    <TableCell className="font-mono">{c.tgl_rumor || '—'}</TableCell>
                    <TableCell className="text-right font-mono">{c.cases}</TableCell>
                    <TableCell>
                      {c.monitoring && c.monitoring.n1 != null ? t('skdr.pe.monitoringN', { n1: c.monitoring.n1 }) : '—'}
                    </TableCell>
                    <TableCell>
                      <TtdkBadge variant={c.status === 'aktif' ? 'warning' : 'success'} appearance="soft" size="sm" rounded="full">
                        {c.status === 'aktif' ? t('skdr.pe.clusterActive') : t('skdr.pe.clusterDone')}
                      </TtdkBadge>
                    </TableCell>
                    <TableCell className="font-mono text-[var(--color-text-secondary)]">
                      {c.updated_at ? `${c.updated_at} WIB` : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </TtdkTable>
        </div>
      )}
    </div>
  )
}
