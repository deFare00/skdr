'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Download, Eye, FilePlus2, FlaskConical, HeartPulse, Pencil, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import SearchSelect from '@/components/ui/SearchSelect'
import { inputCls, TableState } from '@/components/master/MasterUi'
import { useAuth } from '@/lib/skdr-auth'
import { useGeo } from '@/lib/laporan/api'
import {
  exportUrl,
  KP_API,
  KP_HREF,
  kpFetch,
  STATUS_LABEL,
  viewStatus,
  type KpListRow,
  type KpSummary,
} from '@/lib/keracunan-mbg/api'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

const TABS = ['all', 'draf', 'aktif', 'menunggu_lab', 'hasil_lab', 'ditutup'] as const
const TAB_LABEL: Record<string, string> = {
  all: 'Semua',
  draf: 'Draf',
  aktif: 'Aktif',
  menunggu_lab: 'Menunggu lab',
  hasil_lab: 'Hasil lab',
  ditutup: 'Ditutup',
}

function statusVariant(vs: string): 'warning' | 'info' | 'primary' | 'success' | 'neutral' {
  if (vs === 'draf') return 'warning'
  if (vs === 'dilaporkan') return 'info'
  if (vs === 'menunggu_lab') return 'primary'
  if (vs === 'hasil_lab' || vs === 'ditutup') return 'success'
  return 'neutral'
}

export default function KpList() {
  const { can } = useAuth()
  const geo = useGeo()
  const [rows, setRows] = useState<KpListRow[]>([])
  const [sum, setSum] = useState<KpSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [prov, setProv] = useState<string | null>(null)
  const [kab, setKab] = useState<string | null>(null)
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [del, setDel] = useState<KpListRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    geo.loadProvinces()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (prov) geo.loadKab(prov)
  }, [prov]) // eslint-disable-line react-hooks/exhaustive-deps

  const qsOf = useCallback(
    (pg = true) => {
      const qs = new URLSearchParams()
      if (pg) {
        qs.set('page', String(page))
        qs.set('per_page', String(perPage))
      }
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      if (prov) qs.set('provinsi_id', prov)
      if (kab) qs.set('kabkota_id', kab)
      if (dari) qs.set('dari', dari)
      if (sampai) qs.set('sampai', sampai)
      return qs
    },
    [page, perPage, status, search, prov, kab, dari, sampai],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const j = await kpFetch<{ data: KpListRow[]; total: number; total_pages: number; summary: KpSummary }>(
        `${KP_API}?${qsOf()}`,
      )
      setRows(j.data)
      setTotal(j.total)
      setTotalPages(j.total_pages)
      setSum(j.summary)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [qsOf])

  useEffect(() => {
    load()
  }, [load])

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await kpFetch(`${KP_API}/${del.id}`, { method: 'DELETE' })
      toast.success(`Draf ${del.no_laporan} dihapus`)
      setDel(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setDeleting(false)
    }
  }

  const input = can('pe_input')
  const tabCount = (s: string) =>
    !sum
      ? ''
      : s === 'all'
        ? sum.draf + sum.kejadian
        : s === 'draf'
          ? sum.draf
          : s === 'aktif'
            ? sum.aktif
            : s === 'menunggu_lab'
              ? sum.menunggu_lab
              : s === 'hasil_lab'
                ? sum.hasil_lab
                : sum.ditutup

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Transaksi · Surveilans KLB"
        title="Keracunan Pangan MBG"
        subtitle="Pelaporan dan penyelidikan epidemiologi dugaan keracunan pangan Program Makan Bergizi Gratis: laporan cepat, kasus & gejala, KLB, sanitasi SPPG, laboratorium."
        actions={
          <>
            <a href={exportUrl(qsOf(false))}>
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" data-testid="kp-export">
                <Download className="mr-1.5 h-3.5 w-3.5" /> Unduh Excel (CSV)
              </TtdkButton>
            </a>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={load}
              disabled={loading}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat ulang
            </TtdkButton>
            {input && (
              <Link href={`${KP_HREF}/baru`} data-testid="kp-add">
                <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                  <FilePlus2 className="mr-1.5 h-4 w-4" />
                  Laporkan Kejadian
                </TtdkButton>
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: 'Kejadian', v: sum?.dilaporkan, s: `${sum?.ditutup ?? 0} ditutup · ${sum?.draf ?? 0} draf`, Icon: ShieldAlert, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]', key: 'all' },
          { l: 'Total Kasus', v: sum?.kasus, s: `${sum?.meninggal ?? 0} meninggal`, Icon: HeartPulse, cls: 'bg-[var(--ttdk-color-yellow-100,#fff8e1)] text-[var(--ttdk-color-yellow-700,#d97706)]', key: 'all' },
          { l: 'Aktif', v: sum?.aktif, s: 'belum ditutup', Icon: HeartPulse, cls: 'bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]', key: 'aktif' },
          { l: 'Menunggu Lab', v: sum?.menunggu_lab, s: `${sum?.hasil_lab ?? 0} sudah ada hasil`, Icon: FlaskConical, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]', key: 'menunggu_lab' },
        ].map(({ l, v, s, Icon, cls, key }) => (
          <button key={l} type="button" onClick={() => { setStatus(key); setPage(1) }} className="text-left">
            <TtdkCard variant="bordered" rounded="md" size="md" hoverable className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">{l}</p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-[var(--ttdk-text-icon-primary)]">
                    {v === undefined ? '—' : v.toLocaleString('id-ID')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">{s}</p>
                </div>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--ttdk-radius-sm)] ${cls}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </TtdkCard>
          </button>
        ))}
      </div>

      <div className="skdr-card flex flex-wrap items-center gap-3 p-3">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Cari nomor, SPPG, yayasan, sekolah, kecamatan, desa…"
          />
        </div>
        <div className="w-48">
          <SearchSelect
            options={geo.provinces || []}
            value={prov}
            placeholder="Semua provinsi"
            ariaLabel="Filter provinsi"
            onOpen={geo.loadProvinces}
            onChange={(x) => {
              setProv(x)
              setKab(null)
              setPage(1)
            }}
          />
        </div>
        <div className="w-48">
          <SearchSelect
            options={prov ? geo.kab[prov] || [] : []}
            value={kab}
            disabled={!prov}
            disabledHint="Pilih provinsi dulu"
            placeholder="Semua kab/kota"
            ariaLabel="Filter kab/kota"
            onChange={(x) => {
              setKab(x)
              setPage(1)
            }}
          />
        </div>
        <label className="flex items-center gap-1.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
          Kejadian
          <input
            type="date"
            aria-label="Dari tanggal"
            className={`${inputCls} w-[140px] py-1.5`}
            value={dari}
            onChange={(e) => {
              setDari(e.target.value)
              setPage(1)
            }}
          />
          –
          <input
            type="date"
            aria-label="Sampai tanggal"
            className={`${inputCls} w-[140px] py-1.5`}
            value={sampai}
            onChange={(e) => {
              setSampai(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <div className="flex w-full flex-wrap items-center gap-1.5">
          {TABS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s)
                setPage(1)
              }}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                status === s
                  ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-strong)] text-white'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)]'
              }`}
            >
              {TAB_LABEL[s]} {tabCount(s)}
            </button>
          ))}
          <span className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total: <span className="font-bold text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
          </span>
        </div>
      </div>

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>Nomor</TtdkTableHead>
                <TtdkTableHead>Kejadian</TtdkTableHead>
                <TtdkTableHead>SPPG · Sekolah</TtdkTableHead>
                <TtdkTableHead>Wilayah</TtdkTableHead>
                <TtdkTableHead align="right">Kasus</TtdkTableHead>
                <TtdkTableHead align="right">Meninggal</TtdkTableHead>
                <TtdkTableHead align="right">AR</TtdkTableHead>
                <TtdkTableHead>Status</TtdkTableHead>
                <TtdkTableHead>Update terakhir</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const vs = viewStatus(r.status, r.lab_status)
                const draft = r.status === 'draf'
                return (
                  <TtdkTableRow key={r.id}>
                    <TtdkTableCell>
                      <Link
                        href={draft && input ? `${KP_HREF}/${r.id}/s1` : `${KP_HREF}/${r.id}`}
                        className="font-mono font-semibold text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_laporan}
                      </Link>
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                      {r.tgl_kejadian || '—'}
                      {r.tgl_lapor && <span className="block font-sans text-[10px]">dilaporkan {r.tgl_lapor}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[260px]">
                      <span className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.nama_sppg || '—'}</span>
                      {r.sekolah && (
                        <span className="block truncate text-[10px] text-[var(--ttdk-text-icon-secondary)]" title={r.sekolah}>
                          {r.sekolah}
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <div>{r.kabkota || r.provinsi || '—'}</div>
                      <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                        {[r.kecamatan, r.desa].filter(Boolean).join(' · ') || (r.kabkota ? r.provinsi : '')}
                      </span>
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="font-semibold tabular-nums">{r.kasus ?? '—'}</TtdkTableCell>
                    <TtdkTableCell
                      align="right"
                      className={`tabular-nums ${r.meninggal ? 'font-bold text-[var(--ttdk-color-red-600,#d93025)]' : 'text-[var(--ttdk-text-icon-secondary)]'}`}
                    >
                      {r.meninggal ?? '—'}
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                      {r.ar !== null ? `${String(r.ar).replace('.', ',')}%` : '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant={statusVariant(vs)} appearance="soft" size="sm" rounded="full" dot>
                        {STATUS_LABEL[vs] || vs}
                      </TtdkBadge>
                      {r.error_count > 0 && (
                        <span className="mt-0.5 block text-[10px] text-[var(--ttdk-color-yellow-700,#d97706)]">
                          {r.error_count} isian belum valid
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {r.update_terakhir || '—'}
                      {r.created_by_name && <span className="block font-sans text-[10px]">{r.created_by_name}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`${KP_HREF}/${r.id}`} aria-label={`Lihat ${r.no_laporan}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Ringkasan kejadian">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {input && r.status !== 'ditutup' && (
                          <Link href={`${KP_HREF}/${r.id}/s1`} aria-label={`Ubah ${r.no_laporan}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title={draft ? 'Lanjutkan pengisian' : 'Lengkapi laporan'}>
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        )}
                        {draft && input && (
                          <TtdkButton
                            type="button"
                            variant="danger"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            iconOnly
                            onClick={() => setDel(r)}
                            title="Hapus draf"
                            aria-label={`Hapus ${r.no_laporan}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </TtdkButton>
                        )}
                      </div>
                    </TtdkTableCell>
                  </TtdkTableRow>
                )
              })}
            </TtdkTableBody>
          </TtdkTable>
        </div>

        <TableState loading={loading} error={error} empty={rows.length === 0} />

        {rows.length > 0 && (
          <div className="px-4 pb-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={perPage}
              onPage={setPage}
              onPerPage={(n) => {
                setPerPage(n)
                setPage(1)
              }}
            />
          </div>
        )}
      </div>

      <Modal open={!!del} title="Hapus draf laporan" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert
              variant="danger"
              appearance="soft"
              rounded="md"
              title={`Hapus draf ${del.no_laporan}?`}
              description="Draf laporan disembunyikan dari daftar (soft delete) dan tercatat di riwayat."
            />
            <div className="flex justify-end gap-2">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                onClick={() => setDel(null)}
                disabled={deleting}
              >
                Batal
              </TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doDelete} loading={deleting}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {deleting ? 'Menghapus…' : 'Hapus'}
              </TtdkButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
