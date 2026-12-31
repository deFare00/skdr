'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  MapPin,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import SearchSelect from '@/components/ui/SearchSelect'
import { TableState } from '@/components/master/MasterUi'
import { useAuth } from '@/lib/skdr-auth'
import { useGeo } from '@/lib/laporan/api'
import { peFetch } from '@/lib/pe-api'
import { KATEGORI_UNIT_SLHS_OPTIONS, type SlhsRecord } from '@/lib/program-mbg/reference'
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

interface SlhsSummary {
  provinsi: number
  kabkota: number
  pemeriksaan: number
  direkomendasikan: number
  tidak_direkomendasikan: number
  selesai: number
}

interface SlhsFilters {
  no_slhs: string
  kategori_unit: string
  wilayah_id: string
  pengambil_nama: string
  pengambil_hp: string
  pengambil_email: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  desa: string
  nama_sppg: string
  yayasan_sppg: string
}

const EMPTY_FILTERS: SlhsFilters = {
  no_slhs: '',
  kategori_unit: '',
  wilayah_id: '',
  pengambil_nama: '',
  pengambil_hp: '',
  pengambil_email: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  desa: '',
  nama_sppg: '',
  yayasan_sppg: '',
}

const csvEsc = (v: unknown) => {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function SlhsList() {
  const { can } = useAuth()
  const geo = useGeo()
  const input = can('pe_input')

  const [rows, setRows] = useState<SlhsRecord[]>([])
  const [summary, setSummary] = useState<SlhsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [rekomFilter, setRekomFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [filters, setFilters] = useState<SlhsFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<SlhsFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [del, setDel] = useState<SlhsRecord | null>(null)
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

  const buildQs = useCallback(
    (overridePerPage?: number) => {
      const qs = new URLSearchParams({
        page: String(overridePerPage ? 1 : page),
        per_page: String(overridePerPage ?? perPage),
      })
      if (statusFilter !== 'all') qs.set('status', statusFilter)
      if (rekomFilter) qs.set('rekomendasi', rekomFilter)
      if (search.trim()) qs.set('search', search.trim())
      for (const [k, v] of Object.entries(filters)) {
        if (v.trim()) qs.set(k, v.trim())
      }
      return qs
    },
    [page, perPage, statusFilter, rekomFilter, search, filters],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const j = await peFetch<{
        data: SlhsRecord[]
        total: number
        total_pages: number
        summary: SlhsSummary
      }>(`/api/v1/program-mbg/slhs?${buildQs()}`)
      setRows(j.data || [])
      setTotal(j.total || 0)
      setTotalPages(j.total_pages || 1)
      setSummary(j.summary || null)
      setSelectedIds(new Set())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [buildQs])

  useEffect(() => {
    load()
  }, [load])

  const exportCsv = async () => {
    try {
      const j = await peFetch<{ data: SlhsRecord[] }>(`/api/v1/program-mbg/slhs?${buildQs(1000)}`)
      const items = j.data || rows
      const headers = [
        'ID LAB SLHS',
        'Tanggal Pelaporan',
        'Petugas Pelapor',
        'Kategori Unit Pengambil',
        'Wilayah Pengambil',
        'Pengambil Sampel',
        'Provinsi SPPG',
        'Kab/Kota SPPG',
        'Kecamatan SPPG',
        'Desa SPPG',
        'Nama SPPG',
        'Nama Yayasan',
        'Kode SPPG',
        'Status Lab',
        'Rekomendasi',
        'Status',
      ]
      const lines = [
        headers.map(csvEsc).join(','),
        ...items.map((r) =>
          [
            r.no_slhs,
            r.data.tgl_pelaporan || r.created_at,
            r.data.petugas_pelapor || r.created_by_name || '',
            r.data.kategori_unit || '',
            r.data.wilayah_nama || '',
            r.data.pengambil_nama || '',
            r.data.provinsi_nama || '',
            r.data.kabkota_nama || '',
            r.data.kecamatan_nama || r.data.kecamatan || '',
            r.data.desa || '',
            r.data.nama_sppg || '',
            r.data.yayasan_sppg || '',
            r.data.kode_sppg || '',
            r.status_lab,
            r.rekomendasi,
            r.status,
          ]
            .map(csvEsc)
            .join(','),
        ),
      ]
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pemeriksaan-lab-slhs-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Export Excel/CSV (${items.length} baris) berhasil diunduh`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const printSingle = (r: SlhsRecord) => {
    if (typeof window === 'undefined') return
    const w = window.open('', '_blank', 'width=840,height=680')
    if (!w) return
    const esc = (s: unknown) => String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const d = r.data
    w.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>LAB SLHS ${esc(r.no_slhs)}</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color:#141313; margin:28px; }
  h1 { font-size:18px; margin:0 0 4px; color:#0D6B67; }
  .sub { font-size:12px; color:#62686f; margin-bottom:16px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { border:1px solid #e4e5e7; padding:8px 10px; text-align:left; }
  th { width:34%; background:#f6f7f8; color:#475569; font-weight:600; }
</style></head><body>
  <h1>Laporan Pemeriksaan Laboratorium SLHS — Program MBG</h1>
  <div class="sub">ID LAB SLHS: <b>${esc(r.no_slhs)}</b> · Rekomendasi: <b>${esc(r.rekomendasi)}</b></div>
  <table>
    <tr><th>Tanggal Pelaporan</th><td>${esc(d.tgl_pelaporan || r.created_at)}</td></tr>
    <tr><th>Pengambil Sampel</th><td>${esc(d.pengambil_nama)} (${esc(d.kategori_unit)} · ${esc(d.wilayah_nama)})</td></tr>
    <tr><th>Nama SPPG / Yayasan</th><td>${esc(d.nama_sppg)} / ${esc(d.yayasan_sppg)} (${esc(d.kode_sppg)})</td></tr>
    <tr><th>Lokasi SPPG</th><td>${esc([d.desa, d.kecamatan_nama || d.kecamatan, d.kabkota_nama, d.provinsi_nama].filter(Boolean).join(', '))}</td></tr>
    <tr><th>Tanggal Ambil / Periksa / Selesai</th><td>${esc(d.tgl_ambil)} / ${esc(d.tgl_periksa)} / ${esc(d.tgl_selesai)}</td></tr>
    <tr><th>Uji E-Coli (Makanan / Air / Alat)</th><td>${esc(d.uji_makanan)} / ${esc(d.uji_air)} / ${esc(d.uji_alat)}</td></tr>
    <tr><th>Cemaran Kimia</th><td>Rhodamin B: ${esc(d.hasil_rhodamin || d.uji_rhodamin)} · Methanyl Yellow: ${esc(d.hasil_methanyl || d.uji_methanyl)} · Boraks: ${esc(d.hasil_boraks || d.uji_boraks)} · Formalin: ${esc(d.hasil_formalin || d.uji_formalin)}</td></tr>
    <tr><th>Rekomendasi Akhir</th><td><b>${esc(r.rekomendasi)}</b></td></tr>
  </table>
  <script>window.onload = () => window.print()</script>
</body></html>`)
    w.document.close()
  }

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await peFetch(`/api/v1/program-mbg/slhs/${del.id}`, { method: 'DELETE' })
      toast.success(`Pemeriksaan SLHS ${del.no_slhs} dihapus`)
      setDel(null)
      load()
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
          await peFetch(`/api/v1/program-mbg/slhs/${id}`, { method: 'DELETE' })
          ok++
        } catch {}
      }
      toast.success(`${ok} data pemeriksaan SLHS dihapus`)
      setBulkDelOpen(false)
      setSelectedIds(new Set())
      load()
    } finally {
      setDeleting(false)
    }
  }

  const katUnitOpts = KATEGORI_UNIT_SLHS_OPTIONS.map((x) => ({ value: x, label: x }))
  const allOnPageSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id))
  const toggleAll = (c: boolean) => setSelectedIds(c ? new Set(rows.map((r) => r.id)) : new Set())
  const toggleOne = (id: number, c: boolean) =>
    setSelectedIds((prev) => {
      const n = new Set(prev)
      if (c) n.add(id)
      else n.delete(id)
      return n
    })

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Program MBG · Laboratorium & SLHS"
        title="Pemeriksaan LAB SLHS"
        subtitle="Pencatatan uji laboratorium higiene sanitasi SPPG (E-Coli makanan, air, usap alat makan & cemaran kimia Rhodamin B, Methanyl Yellow, Boraks, Formalin) dengan rekomendasi otomatis."
        actions={
          <>
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={load} disabled={loading}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat ulang
            </TtdkButton>
            <TtdkDropdown
              placement="bottom-end"
              options={[
                { label: 'MS-Excel (.csv)', value: 'csv', icon: <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--ttdk-color-green-600)]" />, onClick: () => exportCsv() },
                { label: 'Cetak / PDF', value: 'pdf', icon: <Printer className="h-3.5 w-3.5 text-[var(--ttdk-color-red-500)]" />, onClick: () => window.print() },
              ]}
            >
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconLeft={<Download className="h-3.5 w-3.5" />}>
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
              data-testid="slhs-open-filter"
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
              <Link href="/program-mbg/lab-slhs/baru" data-testid="slhs-add">
                <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                  <FilePlus2 className="mr-1.5 h-4 w-4" />
                  Tambah Pemeriksaan SLHS
                </TtdkButton>
              </Link>
            )}
          </>
        }
      />

      {/* Rekap SLHS KPI Strip (5 metrik paritas legacy: Provinsi, Kab/Kota, Pemeriksaan, Direkomendasikan, Tidak Direkomendasikan) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { l: 'Provinsi', v: summary?.provinsi, s: 'cakupan wilayah', Icon: MapPin, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]', onClick: () => setRekomFilter('') },
          { l: 'Kab / Kota', v: summary?.kabkota, s: 'tercatat uji lab', Icon: MapPin, cls: 'bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]', onClick: () => setRekomFilter('') },
          { l: 'Pemeriksaan', v: summary?.pemeriksaan, s: `${summary?.selesai ?? 0} selesai uji`, Icon: FlaskConical, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]', onClick: () => setRekomFilter('') },
          { l: 'Rekomendasi', v: summary?.direkomendasikan, s: 'memenuhi standar', Icon: CheckCircle2, cls: 'bg-[var(--ttdk-color-green-100)] text-[var(--ttdk-color-green-700)]', onClick: () => { setRekomFilter('Direkomendasikan'); setPage(1) } },
          { l: 'Tdk Direkom.', v: summary?.tidak_direkomendasikan, s: 'perlu tindak lanjut', Icon: XCircle, cls: 'bg-[var(--ttdk-color-red-100)] text-[var(--ttdk-text-icon-status-error-strong)]', onClick: () => { setRekomFilter('Tidak Direkomendasikan'); setPage(1) } },
        ].map(({ l, v, s, Icon, cls, onClick }) => (
          <button key={l} type="button" onClick={onClick} className="h-full text-left">
            <TtdkCard variant="bordered" rounded="md" size="md" hoverable className="h-full p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">{l}</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">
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

      {/* Toolbar */}
      <div className="skdr-card space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full max-w-sm">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v)
                setPage(1)
              }}
              placeholder="Cari ID LAB SLHS, pengambil sampel, SPPG, yayasan…"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([['all', 'Semua'], ['draf', 'Draf'], ['dikirim', 'Terkirim']] as const).map(([val, lbl]) => (
              <TtdkChip
                key={val}
                size="sm"
                rounded="full"
                variant={statusFilter === val ? 'primary' : 'neutral'}
                appearance={statusFilter === val ? 'solid' : 'outline'}
                selected={statusFilter === val}
                label={lbl}
                onClick={() => {
                  setStatusFilter(val)
                  setPage(1)
                }}
              />
            ))}
            <TtdkChip
              size="sm"
              rounded="full"
              variant={rekomFilter === 'Direkomendasikan' ? 'success' : 'neutral'}
              appearance={rekomFilter === 'Direkomendasikan' ? 'soft' : 'outline'}
              selected={rekomFilter === 'Direkomendasikan'}
              label="Direkomendasikan"
              onClick={() => {
                setRekomFilter((r) => (r === 'Direkomendasikan' ? '' : 'Direkomendasikan'))
                setPage(1)
              }}
            />
            <TtdkChip
              size="sm"
              rounded="full"
              variant={rekomFilter === 'Tidak Direkomendasikan' ? 'danger' : 'neutral'}
              appearance={rekomFilter === 'Tidak Direkomendasikan' ? 'soft' : 'outline'}
              selected={rekomFilter === 'Tidak Direkomendasikan'}
              label="Tidak Direkomendasikan"
              onClick={() => {
                setRekomFilter((r) => (r === 'Tidak Direkomendasikan' ? '' : 'Tidak Direkomendasikan'))
                setPage(1)
              }}
            />
          </div>
          <span className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total: <span className="font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
          </span>
        </div>

        {(activeFilterCount > 0 || rekomFilter) && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--ttdk-stroke-subtle)] pt-2">
            <span className="text-xs font-semibold text-[var(--ttdk-text-icon-secondary)]">Filter aktif:</span>
            {rekomFilter && (
              <TtdkChip size="sm" rounded="full" variant="primary" appearance="soft" closable label={`Rekomendasi: ${rekomFilter}`} onClose={() => setRekomFilter('')} />
            )}
            {Object.entries(filters)
              .filter(([, v]) => v.trim() !== '')
              .map(([k, v]) => (
                <TtdkChip
                  key={k}
                  size="sm"
                  rounded="full"
                  variant="primary"
                  appearance="soft"
                  closable
                  label={`${k.replace(/_/g, ' ')}: ${v}`}
                  onClose={() => {
                    setFilters((f) => ({ ...f, [k]: '' }))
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
                setRekomFilter('')
                setStatusFilter('all')
                setSearch('')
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
            <span className="font-semibold tabular-nums">{selectedIds.size} pemeriksaan dipilih</span>
            <div className="flex gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setSelectedIds(new Set())}>Batal pilih</TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={() => setBulkDelOpen(true)} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>
                Hapus Terpilih ({selectedIds.size})
              </TtdkButton>
            </div>
          </div>
        )}
      </div>

      {/* Tabel 9 kolom paritas legacy */}
      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                {input && (
                  <TtdkTableHead className="w-10">
                    <TtdkCheckbox size="sm" checked={allOnPageSelected} onChange={toggleAll} aria-label="Pilih semua" />
                  </TtdkTableHead>
                )}
                <TtdkTableHead>ID LAB SLHS</TtdkTableHead>
                <TtdkTableHead>Tgl Pelaporan</TtdkTableHead>
                <TtdkTableHead>Pengambil Sampel</TtdkTableHead>
                <TtdkTableHead>Lokasi SPPG</TtdkTableHead>
                <TtdkTableHead>Nama SPPG / Yayasan</TtdkTableHead>
                <TtdkTableHead>Pemeriksaan Lab</TtdkTableHead>
                <TtdkTableHead>Rekomendasi</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const d = r.data
                return (
                  <TtdkTableRow key={r.id}>
                    {input && (
                      <TtdkTableCell>
                        <TtdkCheckbox size="sm" checked={selectedIds.has(r.id)} onChange={(c) => toggleOne(r.id, c)} aria-label={`Pilih ${r.no_slhs}`} />
                      </TtdkTableCell>
                    )}
                    <TtdkTableCell>
                      <Link href={`/program-mbg/lab-slhs/${r.id}`} className="font-sans text-xs font-semibold tabular-nums text-[var(--ttdk-brand-strong)] hover:underline">
                        {r.no_slhs}
                      </Link>
                      <div className="mt-0.5">
                        <TtdkBadge variant={r.status === 'dikirim' ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full" dot>
                          {r.status === 'dikirim' ? 'Terkirim' : 'Draf'}
                        </TtdkBadge>
                      </div>
                    </TtdkTableCell>
                    <TtdkTableCell className="whitespace-nowrap font-sans text-xs tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                      {(d.tgl_pelaporan || r.created_at || '').slice(0, 16)}
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[230px]">
                      <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{d.pengambil_nama || '—'}</div>
                      {d.kategori_unit && <span className="block text-[10.5px] font-medium text-[var(--ttdk-brand-strong)]">{d.kategori_unit}</span>}
                      {d.wilayah_nama && <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{d.wilayah_nama}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[210px]">
                      <div className="font-medium text-[var(--ttdk-text-icon-primary)]">{[d.desa, d.kecamatan_nama || d.kecamatan].filter(Boolean).join(', ') || '—'}</div>
                      <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                        {[d.kabkota_nama, d.provinsi_nama].filter(Boolean).join(' · ') || '—'}
                      </span>
                    </TtdkTableCell>
                    <TtdkTableCell className="max-w-[230px]">
                      <div className="truncate font-semibold text-[var(--ttdk-text-icon-primary)]" title={d.nama_sppg || ''}>{d.nama_sppg || '—'}</div>
                      {d.yayasan_sppg && <span className="block truncate text-[10.5px] text-[var(--ttdk-text-icon-secondary)]" title={d.yayasan_sppg}>{d.yayasan_sppg}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant={r.status_lab === 'Selesai' ? 'info' : r.status_lab === 'Proses' ? 'warning' : 'neutral'} appearance="soft" size="sm" rounded="full">
                        {r.status_lab}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge
                        variant={r.rekomendasi === 'Direkomendasikan' ? 'success' : r.rekomendasi === 'Tidak Direkomendasikan' ? 'danger' : 'neutral'}
                        appearance="soft"
                        size="sm"
                        rounded="full"
                      >
                        {r.rekomendasi === '-' ? 'Belum dinilai' : r.rekomendasi}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`/program-mbg/lab-slhs/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_slhs}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {input && (
                          <Link href={`/program-mbg/lab-slhs/${r.id}`} aria-label={`Edit ${r.no_slhs}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Edit">
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        )}
                        <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly onClick={() => printSingle(r)} title="Cetak" aria-label={`Cetak ${r.no_slhs}`}>
                          <Printer className="h-3.5 w-3.5" />
                        </TtdkButton>
                        {input && (
                          <TtdkButton type="button" variant="danger" appearance="soft" size="sm" rounded="md" iconOnly onClick={() => setDel(r)} title="Hapus" aria-label={`Hapus ${r.no_slhs}`}>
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
            <Pagination page={page} totalPages={totalPages} total={total} perPage={perPage} onPage={setPage} onPerPage={(n) => { setPerPage(n); setPage(1) }} />
          </div>
        )}
      </div>

      {/* Filter Lanjutan Modal — 12 filter paritas penuh legacy Search Form-slhs */}
      <Modal open={filterOpen} title="Filter Lanjutan — Pemeriksaan LAB SLHS" onClose={() => setFilterOpen(false)} maxW="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TtdkInput size="sm" rounded="lg" block label="No. SLHS" value={draftFilters.no_slhs} placeholder="Contoh: 30122026028…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, no_slhs: e.target.value }))} />
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kategori Unit Pengambil Sampel</label>
              <SearchSelect options={katUnitOpts} value={draftFilters.kategori_unit || null} placeholder="Semua kategori unit…" onChange={(v) => setDraftFilters((f) => ({ ...f, kategori_unit: v || '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Wilayah Pengambil Sampel</label>
              <SearchSelect options={geo.provinces || []} value={draftFilters.wilayah_id || null} placeholder="Semua wilayah…" onOpen={geo.loadProvinces} onChange={(v) => setDraftFilters((f) => ({ ...f, wilayah_id: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="Petugas Pengambil Sampel" value={draftFilters.pengambil_nama} placeholder="Nama petugas…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, pengambil_nama: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="HP Pengambil Sampel" value={draftFilters.pengambil_hp} placeholder="08xx…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, pengambil_hp: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Email Pengambil Sampel" value={draftFilters.pengambil_email} placeholder="email@…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, pengambil_email: e.target.value }))} />
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Provinsi SPPG</label>
              <SearchSelect options={geo.provinces || []} value={draftFilters.provinsi_id || null} placeholder="Cari provinsi…" onOpen={geo.loadProvinces} onChange={(v) => setDraftFilters((f) => ({ ...f, provinsi_id: v || '', kabkota_id: '', kecamatan: '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kab/Kota SPPG</label>
              <SearchSelect options={geo.kab[draftFilters.provinsi_id || 'all'] || []} value={draftFilters.kabkota_id || null} placeholder="Cari kab/kota…" onOpen={() => geo.loadKab(draftFilters.provinsi_id || 'all')} onChange={(v) => setDraftFilters((f) => ({ ...f, kabkota_id: v || '', kecamatan: '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kecamatan SPPG</label>
              <SearchSelect options={draftFilters.kabkota_id ? geo.kec[draftFilters.kabkota_id] || [] : []} disabled={!draftFilters.kabkota_id} disabledHint="Pilih Kab/Kota dulu" value={draftFilters.kecamatan || null} placeholder="Cari kecamatan…" onOpen={() => draftFilters.kabkota_id && geo.loadKec(draftFilters.kabkota_id)} onChange={(v) => setDraftFilters((f) => ({ ...f, kecamatan: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="Desa / Kelurahan SPPG" value={draftFilters.desa} placeholder="Nama desa…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, desa: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Nama SPPG" value={draftFilters.nama_sppg} placeholder="Cari nama SPPG…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, nama_sppg: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Yayasan SPPG" value={draftFilters.yayasan_sppg} placeholder="Cari yayasan SPPG…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, yayasan_sppg: e.target.value }))} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setDraftFilters(EMPTY_FILTERS)} iconLeft={<RotateCcw className="h-3.5 w-3.5" />}>
              Bersihkan Filter
            </TtdkButton>
            <div className="flex gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setFilterOpen(false)}>Tutup</TtdkButton>
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={() => { setFilters(draftFilters); setPage(1); setFilterOpen(false) }}>Terapkan Filter</TtdkButton>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!del} title="Hapus Pemeriksaan SLHS" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert variant="danger" appearance="soft" rounded="md" title={`Hapus data SLHS ${del.no_slhs}?`} description="Data disembunyikan dari daftar (soft delete)." />
            <div className="flex justify-end gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setDel(null)} disabled={deleting}>Batal</TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>Hapus</TtdkButton>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={bulkDelOpen} title="Hapus Pemeriksaan Terpilih" onClose={() => !deleting && setBulkDelOpen(false)}>
        <div className="space-y-4">
          <TtdkAlert variant="danger" appearance="soft" rounded="md" title={`Hapus ${selectedIds.size} data Pemeriksaan LAB SLHS?`} description="Data yang dihapus disembunyikan dari daftar." />
          <div className="flex justify-end gap-2">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setBulkDelOpen(false)} disabled={deleting}>Batal</TtdkButton>
            <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doBulkDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>Hapus {selectedIds.size} Data</TtdkButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
