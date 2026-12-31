'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  Download,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  HeartPulse,
  MapPin,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import SearchSelect from '@/components/ui/SearchSelect'
import { TableState } from '@/components/master/MasterUi'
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
  TtdkCheckbox,
  TtdkChip,
  TtdkDropdown,
  TtdkInput,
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
  menunggu_lab: 'Menunggu Lab',
  hasil_lab: 'Hasil Lab',
  ditutup: 'Ditutup',
}

interface KpFilters {
  no_mbg: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  desa: string
  dari: string
  sampai: string
}

const EMPTY_FILTERS: KpFilters = {
  no_mbg: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  desa: '',
  dari: '',
  sampai: '',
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
  const [sum, setSum] = useState<(KpSummary & { provinsi_count?: number; kabkota_count?: number }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<KpFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<KpFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [del, setDel] = useState<KpListRow | null>(null)
  const [bulkDelOpen, setBulkDelOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    geo.loadProvinces()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!filterOpen) return
    if (draftFilters.provinsi_id) geo.loadKab(draftFilters.provinsi_id)
    if (draftFilters.kabkota_id) geo.loadKec(draftFilters.kabkota_id)
  }, [filterOpen, draftFilters.provinsi_id, draftFilters.kabkota_id]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((v) => v.trim() !== '').length,
    [filters],
  )

  const qsOf = useCallback(
    (pg = true) => {
      const qs = new URLSearchParams()
      if (pg) {
        qs.set('page', String(page))
        qs.set('per_page', String(perPage))
      }
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      for (const [k, v] of Object.entries(filters)) {
        if (v.trim()) qs.set(k, v.trim())
      }
      return qs
    },
    [page, perPage, status, search, filters],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const j = await kpFetch<{
        data: KpListRow[]
        total: number
        total_pages: number
        summary: KpSummary & { provinsi_count?: number; kabkota_count?: number }
      }>(`${KP_API}?${qsOf()}`)
      setRows(j.data || [])
      setTotal(j.total || 0)
      setTotalPages(j.total_pages || 1)
      setSum(j.summary || null)
      setSelectedIds(new Set())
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
      toast.success(`Laporan ${del.no_laporan} dihapus`)
      setDel(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setDeleting(false)
    }
  }

  const doBulkDelete = async () => {
    if (!selectedIds.size) return
    setDeleting(true)
    try {
      let ok = 0
      for (const id of Array.from(selectedIds)) {
        try {
          await kpFetch(`${KP_API}/${id}`, { method: 'DELETE' })
          ok++
        } catch {}
      }
      toast.success(`${ok} laporan berhasil dihapus`)
      setBulkDelOpen(false)
      setSelectedIds(new Set())
      load()
    } finally {
      setDeleting(false)
    }
  }

  const printSingleRow = (r: KpListRow) => {
    if (typeof window === 'undefined') return
    const w = window.open('', '_blank', 'width=840,height=680')
    if (!w) return
    const esc = (s: unknown) => String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    w.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>Keracunan Pangan MBG ${esc(r.no_laporan)}</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color:#141313; margin:28px; }
  h1 { font-size:18px; margin:0 0 4px; color:#0D6B67; }
  .sub { font-size:12px; color:#62686f; margin-bottom:16px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { border:1px solid #e4e5e7; padding:8px 10px; text-align:left; vertical-align:top; }
  th { width:34%; background:#f6f7f8; color:#475569; font-weight:600; }
</style></head><body>
  <h1>Laporan Keracunan Pangan — Program MBG</h1>
  <div class="sub">No. MBG: <b>${esc(r.no_laporan)}</b> · Status: <b>${esc(STATUS_LABEL[viewStatus(r.status, r.lab_status)])}</b></div>
  <table>
    <tr><th>Tanggal Kejadian / Pelaporan</th><td>${esc(r.tgl_kejadian)} / ${esc(r.tgl_lapor)}</td></tr>
    <tr><th>Petugas Pelapor</th><td>${esc(r.pelapor_nama)}</td></tr>
    <tr><th>Wilayah</th><td>${esc([r.desa, r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', '))}</td></tr>
    <tr><th>Sekolah Terdampak</th><td>${esc(r.sekolah)}</td></tr>
    <tr><th>SPPG / Yayasan</th><td>${esc(r.nama_sppg)}${r.yayasan_sppg ? ` (${esc(r.yayasan_sppg)})` : ''}</td></tr>
    <tr><th>Jumlah Kasus / Meninggal</th><td>${esc(r.kasus ?? 0)} kasus / ${esc(r.meninggal ?? 0)} meninggal</td></tr>
    <tr><th>Attack Rate</th><td>${r.ar !== null ? `${esc(r.ar)}%` : '—'}</td></tr>
    <tr><th>Status Laboratorium</th><td>${esc(r.lab_status)}</td></tr>
  </table>
  <script>window.onload = () => window.print()</script>
</body></html>`)
    w.document.close()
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

  const allOnPageSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id))
  const toggleAll = (c: boolean) => setSelectedIds(c ? new Set(rows.map((r) => r.id)) : new Set())
  const toggleOne = (id: number, c: boolean) =>
    setSelectedIds((prev) => {
      const n = new Set(prev)
      if (c) n.add(id)
      else n.delete(id)
      return n
    })

  const filterChips = useMemo(() => {
    const out: { key: keyof KpFilters; label: string }[] = []
    if (filters.no_mbg) out.push({ key: 'no_mbg', label: `No MBG: ${filters.no_mbg}` })
    if (filters.provinsi_id) {
      const p = geo.provinces?.find((x) => x.value === filters.provinsi_id)?.label || `Prov #${filters.provinsi_id}`
      out.push({ key: 'provinsi_id', label: `Provinsi: ${p}` })
    }
    if (filters.kabkota_id) {
      const k = (geo.kab[filters.provinsi_id] || geo.kab.all || []).find((x) => x.value === filters.kabkota_id)?.label || `Kab #${filters.kabkota_id}`
      out.push({ key: 'kabkota_id', label: `Kab/Kota: ${k}` })
    }
    if (filters.kecamatan) out.push({ key: 'kecamatan', label: `Kecamatan: ${filters.kecamatan}` })
    if (filters.desa) out.push({ key: 'desa', label: `Desa: ${filters.desa}` })
    if (filters.dari || filters.sampai) out.push({ key: 'dari', label: `Kejadian: ${filters.dari || '…'} s/d ${filters.sampai || '…'}` })
    return out
  }, [filters, geo.provinces, geo.kab])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Program MBG · Surveilans KLB"
        title="Keracunan Pangan MBG"
        subtitle="Pelaporan dan penyelidikan epidemiologi dugaan keracunan pangan Program Makan Bergizi Gratis (113 isian terpandu dalam 6 langkah: laporan cepat, kasus & gejala, menu, kesehatan lingkungan, laboratorium, lampiran)."
        actions={
          <>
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
            <TtdkDropdown
              placement="bottom-end"
              options={[
                {
                  label: 'MS-Excel (.csv)',
                  value: 'csv',
                  icon: <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--ttdk-color-green-600)]" />,
                  onClick: () => {
                    window.location.href = exportUrl(qsOf(false))
                  },
                },
                {
                  label: 'Cetak / PDF',
                  value: 'pdf',
                  icon: <Printer className="h-3.5 w-3.5 text-[var(--ttdk-color-red-500)]" />,
                  onClick: () => window.print(),
                },
              ]}
            >
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                iconLeft={<Download className="h-3.5 w-3.5" />}
                data-testid="kp-export"
              >
                Cetak / Export
              </TtdkButton>
            </TtdkDropdown>
            <TtdkButton
              type="button"
              variant={activeFilterCount > 0 ? 'primary' : 'neutral'}
              appearance={activeFilterCount > 0 ? 'soft' : 'outline'}
              size="sm"
              rounded="md"
              onClick={() => {
                setDraftFilters(filters)
                setFilterOpen(true)
              }}
              data-testid="kp-open-filter"
            >
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Filter Lanjutan
              {activeFilterCount > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ttdk-brand-strong)] px-1 text-[10px] font-bold text-[var(--ttdk-text-icon-stay-white)]">
                  {activeFilterCount}
                </span>
              )}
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

      {/* Rekap KPI Strip (sepadan dengan Kerpang MBG: Provinsi, Kab/Kota, Kejadian, Kasus, Menunggu Lab) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            l: 'Provinsi Terdampak',
            v: sum?.provinsi_count !== undefined ? sum.provinsi_count.toLocaleString('id-ID') : '—',
            s: `${sum?.kabkota_count ?? 0} Kab/Kota terdampak`,
            Icon: MapPin,
            cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]',
            key: 'all',
          },
          {
            l: 'Kejadian Dilaporkan',
            v: sum?.dilaporkan !== undefined ? sum.dilaporkan.toLocaleString('id-ID') : '—',
            s: `${sum?.ditutup ?? 0} ditutup · ${sum?.draf ?? 0} draf`,
            Icon: ShieldAlert,
            cls: 'bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]',
            key: 'aktif',
          },
          {
            l: 'Total Kasus',
            v: sum?.kasus !== undefined ? sum.kasus.toLocaleString('id-ID') : '—',
            s: 'kumulatif terdampak',
            Icon: HeartPulse,
            cls: 'bg-[var(--ttdk-color-yellow-100)] text-[var(--ttdk-color-yellow-700)]',
            key: 'all',
          },
          {
            l: 'Kematian',
            v: sum?.meninggal !== undefined ? sum.meninggal.toLocaleString('id-ID') : '—',
            s: 'kasus meninggal',
            Icon: Building2,
            cls: 'bg-[var(--ttdk-color-red-100)] text-[var(--ttdk-text-icon-status-error-strong)]',
            key: 'all',
          },
          {
            l: 'Menunggu Lab',
            v: sum?.menunggu_lab !== undefined ? sum.menunggu_lab.toLocaleString('id-ID') : '—',
            s: `${sum?.hasil_lab ?? 0} sudah ada hasil`,
            Icon: FlaskConical,
            cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]',
            key: 'menunggu_lab',
          },
        ].map(({ l, v, s, Icon, cls, key }) => (
          <button key={l} type="button" onClick={() => { setStatus(key); setPage(1) }} className="h-full text-left">
            <TtdkCard variant="bordered" rounded="md" size="md" hoverable className="h-full p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">{l}</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{v}</p>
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

      {/* Toolbar Pencarian & Filter Chip */}
      <div className="skdr-card space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full max-w-sm">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v)
                setPage(1)
              }}
              placeholder="Cari No MBG, SPPG, yayasan, sekolah, wilayah…"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((s) => (
              <TtdkChip
                key={s}
                size="sm"
                rounded="full"
                variant={status === s ? 'primary' : 'neutral'}
                appearance={status === s ? 'solid' : 'outline'}
                selected={status === s}
                label={`${TAB_LABEL[s]} ${tabCount(s)}`}
                onClick={() => {
                  setStatus(s)
                  setPage(1)
                }}
              />
            ))}
          </div>
          <span className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total: <span className="font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
          </span>
        </div>

        {filterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--ttdk-stroke-subtle)] pt-2">
            <span className="text-xs font-semibold text-[var(--ttdk-text-icon-secondary)]">Filter aktif:</span>
            {filterChips.map((c) => (
              <TtdkChip
                key={c.key}
                size="sm"
                rounded="full"
                variant="primary"
                appearance="soft"
                closable
                label={c.label}
                onClose={() => {
                  setFilters((f) => {
                    const next = { ...f, [c.key]: '' }
                    if (c.key === 'dari') next.sampai = ''
                    if (c.key === 'provinsi_id') { next.kabkota_id = ''; next.kecamatan = '' }
                    if (c.key === 'kabkota_id') next.kecamatan = ''
                    return next
                  })
                  setPage(1)
                }}
              />
            ))}
            <TtdkButton
              type="button"
              variant="danger"
              appearance="ghost"
              size="sm"
              rounded="md"
              onClick={() => {
                setFilters(EMPTY_FILTERS)
                setDraftFilters(EMPTY_FILTERS)
                setPage(1)
              }}
              iconLeft={<RotateCcw className="h-3 w-3" />}
            >
              Reset semua
            </TtdkButton>
          </div>
        )}

        {input && selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-color-red-200)] bg-[var(--ttdk-color-red-100)] px-3 py-2 text-xs text-[var(--ttdk-text-icon-status-error-strong)]">
            <span className="font-semibold tabular-nums">{selectedIds.size} laporan dipilih</span>
            <div className="flex items-center gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setSelectedIds(new Set())}>
                Batal pilih
              </TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={() => setBulkDelOpen(true)} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>
                Hapus Terpilih ({selectedIds.size})
              </TtdkButton>
            </div>
          </div>
        )}
      </div>

      {/* Tabel Daftar */}
      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                {input && (
                  <TtdkTableHead className="w-10">
                    <TtdkCheckbox size="sm" checked={allOnPageSelected} onChange={toggleAll} aria-label="Pilih semua baris" />
                  </TtdkTableHead>
                )}
                <TtdkTableHead>No. Laporan &amp; Pelapor</TtdkTableHead>
                <TtdkTableHead>Tgl Kejadian / Lapor</TtdkTableHead>
                <TtdkTableHead>Wilayah Sekolah</TtdkTableHead>
                <TtdkTableHead>SPPG / Yayasan</TtdkTableHead>
                <TtdkTableHead align="right">Kasus / Mati</TtdkTableHead>
                <TtdkTableHead align="right">AR</TtdkTableHead>
                <TtdkTableHead>Laboratorium &amp; Status</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const vs = viewStatus(r.status, r.lab_status)
                const draft = r.status === 'draf'
                return (
                  <TtdkTableRow key={r.id}>
                    {input && (
                      <TtdkTableCell>
                        <TtdkCheckbox size="sm" checked={selectedIds.has(r.id)} onChange={(c) => toggleOne(r.id, c)} aria-label={`Pilih ${r.no_laporan}`} />
                      </TtdkTableCell>
                    )}
                    <TtdkTableCell>
                      <Link
                        href={draft && input ? `${KP_HREF}/${r.id}/s1` : `${KP_HREF}/${r.id}`}
                        className="font-sans text-xs font-semibold tabular-nums text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_laporan}
                      </Link>
                      {r.pelapor_nama && (
                        <span className="mt-0.5 block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{r.pelapor_nama}</span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell className="whitespace-nowrap font-sans text-xs tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                      <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.tgl_kejadian || '—'}</div>
                      {r.tgl_lapor && <span className="block text-[10.5px]">Lapor: {r.tgl_lapor}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[230px]">
                      <div className="truncate font-semibold text-[var(--ttdk-text-icon-primary)]" title={r.sekolah || ''}>
                        {r.sekolah || '—'}
                      </div>
                      <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                        {[r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', ') || '—'}
                      </span>
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[230px]">
                      <div className="truncate font-semibold text-[var(--ttdk-text-icon-primary)]" title={r.nama_sppg || ''}>
                        {r.nama_sppg || '—'}
                      </div>
                      {r.yayasan_sppg && (
                        <span className="block truncate text-[10.5px] text-[var(--ttdk-text-icon-secondary)]" title={r.yayasan_sppg}>
                          {r.yayasan_sppg}
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.kasus ?? '—'}</span>
                      <span className="mx-1 text-[var(--ttdk-stroke-divider)]">/</span>
                      <span className={r.meninggal ? 'rounded bg-[var(--ttdk-color-red-100)] px-1.5 py-0.5 font-bold text-[var(--ttdk-text-icon-status-error-strong)]' : 'text-[var(--ttdk-text-icon-secondary)]'}>
                        {r.meninggal ?? 0}
                      </span>
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                      {r.ar !== null ? `${String(r.ar).replace('.', ',')}%` : '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <div className="flex flex-col items-start gap-1">
                        <TtdkBadge variant={statusVariant(vs)} appearance="soft" size="sm" rounded="full" dot>
                          {STATUS_LABEL[vs] || vs}
                        </TtdkBadge>
                        {r.error_count > 0 && (
                          <span className="text-[10.5px] text-[var(--ttdk-text-icon-status-warning-strong)]">
                            {r.error_count} belum valid
                          </span>
                        )}
                      </div>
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
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title={draft ? 'Lanjutkan pengisian' : 'Edit & lengkapi laporan'}>
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        )}
                        <TtdkButton
                          type="button"
                          variant="neutral"
                          appearance="outline"
                          size="sm"
                          rounded="md"
                          iconOnly
                          onClick={() => printSingleRow(r)}
                          title="Cetak laporan"
                          aria-label={`Cetak ${r.no_laporan}`}
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </TtdkButton>
                        {input && (
                          <TtdkButton
                            type="button"
                            variant="danger"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            iconOnly
                            onClick={() => setDel(r)}
                            title="Hapus laporan"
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

      {/* Filter Lanjutan Modal (paritas penuh Search Form-mbg: No MBG, Provinsi, Kab/Kota, Kecamatan, Desa + Tanggal) */}
      <Modal open={filterOpen} title="Filter Lanjutan — Keracunan Pangan MBG" onClose={() => setFilterOpen(false)} maxW="max-w-2xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              label="No. MBG"
              value={draftFilters.no_mbg}
              placeholder="Contoh: 26122026019…"
              onChange={(e: any) => setDraftFilters((f) => ({ ...f, no_mbg: e.target.value }))}
            />
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              label="Desa / Kelurahan"
              value={draftFilters.desa}
              placeholder="Ketik nama desa/kelurahan…"
              onChange={(e: any) => setDraftFilters((f) => ({ ...f, desa: e.target.value }))}
            />
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Provinsi</label>
              <SearchSelect
                options={geo.provinces || []}
                loading={!geo.provinces && geo.loading('prov')}
                value={draftFilters.provinsi_id || null}
                placeholder="Cari dari 38 provinsi…"
                onOpen={geo.loadProvinces}
                onChange={(v) => setDraftFilters((f) => ({ ...f, provinsi_id: v || '', kabkota_id: '', kecamatan: '' }))}
              />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kab/Kota</label>
              <SearchSelect
                options={geo.kab[draftFilters.provinsi_id || 'all'] || []}
                loading={geo.loading(`kab:${draftFilters.provinsi_id || 'all'}`)}
                value={draftFilters.kabkota_id || null}
                placeholder="Cari kab/kota…"
                onOpen={() => geo.loadKab(draftFilters.provinsi_id || 'all')}
                onChange={(v, o) =>
                  setDraftFilters((f) => ({
                    ...f,
                    provinsi_id: f.provinsi_id || (o && 'province_id' in o ? String((o as any).province_id) : ''),
                    kabkota_id: v || '',
                    kecamatan: '',
                  }))
                }
              />
            </div>
            <div className="ttdk-form-item sm:col-span-2">
              <label className="ttdk-form-label">Kecamatan</label>
              <SearchSelect
                options={draftFilters.kabkota_id ? geo.kec[draftFilters.kabkota_id] || [] : []}
                disabled={!draftFilters.kabkota_id}
                disabledHint="Pilih Kab/Kota dulu"
                value={draftFilters.kecamatan || null}
                placeholder="Cari kecamatan…"
                onOpen={() => draftFilters.kabkota_id && geo.loadKec(draftFilters.kabkota_id)}
                onChange={(v) => setDraftFilters((f) => ({ ...f, kecamatan: v || '' }))}
              />
            </div>
            <TtdkInput
              type="date"
              size="sm"
              rounded="lg"
              block
              label="Tanggal Kejadian (Dari)"
              value={draftFilters.dari}
              onChange={(e: any) => setDraftFilters((f) => ({ ...f, dari: e.target.value }))}
            />
            <TtdkInput
              type="date"
              size="sm"
              rounded="lg"
              block
              label="Tanggal Kejadian (Sampai)"
              value={draftFilters.sampai}
              onChange={(e: any) => setDraftFilters((f) => ({ ...f, sampai: e.target.value }))}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={() => setDraftFilters(EMPTY_FILTERS)}
              iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Bersihkan Filter
            </TtdkButton>
            <div className="flex gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setFilterOpen(false)}>
                Tutup
              </TtdkButton>
              <TtdkButton
                type="button"
                variant="primary"
                size="sm"
                rounded="md"
                onClick={() => {
                  setFilters(draftFilters)
                  setPage(1)
                  setFilterOpen(false)
                }}
              >
                Terapkan Filter
              </TtdkButton>
            </div>
          </div>
        </div>
      </Modal>

      {/* Single Delete */}
      <Modal open={!!del} title="Hapus laporan" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert
              variant="danger"
              appearance="soft"
              rounded="md"
              title={`Hapus laporan ${del.no_laporan}?`}
              description="Laporan disembunyikan dari daftar (soft delete) dan tercatat di riwayat."
            />
            <div className="flex justify-end gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setDel(null)} disabled={deleting}>
                Batal
              </TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>
                {deleting ? 'Menghapus…' : 'Hapus'}
              </TtdkButton>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Delete */}
      <Modal open={bulkDelOpen} title="Hapus laporan terpilih" onClose={() => !deleting && setBulkDelOpen(false)}>
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            title={`Hapus ${selectedIds.size} laporan Keracunan Pangan MBG yang dipilih?`}
            description="Laporan yang dihapus disembunyikan dari daftar (soft delete)."
          />
          <div className="flex justify-end gap-2">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setBulkDelOpen(false)} disabled={deleting}>
              Batal
            </TtdkButton>
            <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doBulkDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>
              {deleting ? 'Menghapus…' : `Hapus ${selectedIds.size} Laporan`}
            </TtdkButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
