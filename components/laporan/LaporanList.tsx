'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpDown,
  BookOpen,
  Download,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  HeartPulse,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import SearchSelect from '@/components/ui/SearchSelect'
import { inputCls, TableState } from '@/components/master/MasterUi'
import { useAuth } from '@/lib/skdr-auth'
import type { FormDef, Refs } from '@/lib/laporan/engine'
import { weeksOf } from '@/lib/laporan/engine'
import { lapFetch, STATUS_LABEL, useGeo } from '@/lib/laporan/api'
import type { ResponAwalFlags } from '@/lib/laporan/local-store'
import { EBS_OPSI, EBS_PENYAKIT_LIST } from '@/lib/laporan/ebs-reference'
import EbsSopModal from './EbsSopModal'
import { ResponAwalBadges } from './ResponAwalBadges'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCheckbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

interface Row {
  id: number
  no_laporan: string
  no_pe?: string | null
  status: string
  tahun: number | null
  minggu: number | null
  tgl_laporan: string | null
  tgl_onset?: string | null
  tgl_rumor: string | null
  penyakit: string | null
  penyakit_terverifikasi: string | null
  kasus: number | null
  kematian: number | null
  kunjungan: number | null
  unit: string | null
  jenis_unit: string | null
  petugas: string | null
  provinsi?: string | null
  kabkota: string | null
  kecamatan?: string | null
  dom_provinsi?: string | null
  dom_kabkota?: string | null
  dom_kecamatan?: string | null
  dom_alamat?: string | null
  status_kejadian: string | null
  klb: string | null
  klb_status: string | null
  respon_awal?: Partial<ResponAwalFlags> | null
  update_count?: number
  nama_pasien?: string | null
  kelamin?: string | null
  umur?: string | null
  penyakit_label?: string | null
  tgl_periksa?: string | null
  status_akhir?: string | null
  error_count: number
  updated_at: string | null
  created_by_name?: string | null
}

interface EbsFilters {
  tgl_dari: string
  tgl_sampai: string
  tahun: string
  bulan: string
  jenis_unit: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  unit: string
  penyakit_rumor: string
  penyakit_terverifikasi: string
  status_kejadian: string
}

const EMPTY_FILTERS: EbsFilters = {
  tgl_dari: '',
  tgl_sampai: '',
  tahun: '',
  bulan: '',
  jenis_unit: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  unit: '',
  penyakit_rumor: '',
  penyakit_terverifikasi: '',
  status_kejadian: '',
}

const BULAN_OPTIONS = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
]

const LP: Record<string, string> = { L: 'Laki-laki', P: 'Perempuan' }

function statusVariant(s: string): 'primary' | 'success' | 'warning' | 'danger' | 'neutral' {
  if (s === 'terkirim' || s === 'dikirim' || s === 'final' || s === 'terverifikasi') return 'success'
  if (s === 'draf') return 'warning'
  if (s === 'ditolak') return 'danger'
  return 'neutral'
}

function csvEscape(v: unknown): string {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function LaporanList({ def, subtitle }: { def: FormDef; subtitle?: string }) {
  const { can } = useAuth()
  const ebs = def.jenis === 'ebs'
  const ind = def.jenis === 'individu'
  const geo = useGeo()

  const [rows, setRows] = useState<Row[]>([])
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [adaKematian, setAdaKematian] = useState(false)
  const [onlyKlb, setOnlyKlb] = useState(false)
  const [sortBy, setSortBy] = useState('updated_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Advanced filter state (EBS)
  const [filters, setFilters] = useState<EbsFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<EbsFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [sopPenyakit, setSopPenyakit] = useState<string | null>(null)
  const [refs, setRefs] = useState<Refs | null>(null)

  // Selection & delete
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [del, setDel] = useState<Row | null>(null)
  const [bulkDelOpen, setBulkDelOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)

  // Load reference options once for EBS advanced filter
  useEffect(() => {
    if (!ebs) return
    let off = false
    lapFetch<{ data: Refs }>('/api/v1/laporan-ref/opsi')
      .then((r) => {
        if (!off) setRefs(r.data)
      })
      .catch(() => { })
    return () => {
      off = true
    }
  }, [ebs])

  // Cascade geo options when filter modal is open
  useEffect(() => {
    if (!filterOpen || !ebs) return
    geo.loadProvinces()
    if (draftFilters.provinsi_id) geo.loadKab(draftFilters.provinsi_id)
    if (draftFilters.kabkota_id) geo.loadKec(draftFilters.kabkota_id)
    if (draftFilters.jenis_unit && draftFilters.kabkota_id) {
      geo.loadUnit(draftFilters.jenis_unit, draftFilters.kabkota_id, draftFilters.provinsi_id, draftFilters.kecamatan)
    }
  }, [
    filterOpen,
    ebs,
    draftFilters.provinsi_id,
    draftFilters.kabkota_id,
    draftFilters.jenis_unit,
    draftFilters.kecamatan,
  ]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((v) => v.trim() !== '').length,
    [filters],
  )

  const buildQueryParams = useCallback(
    (overridePerPage?: number) => {
      const qs = new URLSearchParams({
        page: String(overridePerPage ? 1 : page),
        per_page: String(overridePerPage ?? perPage),
      })
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      if (ebs) {
        if (adaKematian) qs.set('ada_kematian', '1')
        if (onlyKlb) qs.set('klb', 'Ya')
        if (sortBy) qs.set('sort_by', sortBy)
        if (sortDir) qs.set('sort_dir', sortDir)
        for (const [k, v] of Object.entries(filters)) {
          if (v.trim()) qs.set(k, v.trim())
        }
      }
      return qs
    },
    [page, perPage, status, search, ebs, adaKematian, onlyKlb, sortBy, sortDir, filters],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = buildQueryParams()
      const j = await lapFetch<{
        data: Row[]
        total: number
        total_pages: number
        by_status: Record<string, number>
      }>(`/api/v1/laporan/${def.jenis}?${qs}`)
      setRows(j.data || [])
      setTotal(j.total || 0)
      setTotalPages(j.total_pages || 1)
      setByStatus(j.by_status || {})
      setSelectedIds(new Set())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [def.jenis, buildQueryParams])

  useEffect(() => {
    load()
  }, [load])

  const allCount = Object.values(byStatus).reduce((a, b) => a + b, 0)
  const input = can('pe_input')

  const toggleSort = (field: string) => {
    if (!ebs) return
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortDir('desc')
    }
    setPage(1)
  }

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await lapFetch(`/api/v1/laporan/${def.jenis}/${del.id}`, { method: 'DELETE' })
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
    if (selectedIds.size === 0) return
    setDeleting(true)
    try {
      let okCount = 0
      for (const id of Array.from(selectedIds)) {
        try {
          await lapFetch(`/api/v1/laporan/${def.jenis}/${id}`, { method: 'DELETE' })
          okCount++
        } catch {
          // continue deleting remaining selected items
        }
      }
      toast.success(`${okCount} laporan berhasil dihapus`)
      setBulkDelOpen(false)
      setSelectedIds(new Set())
      load()
    } finally {
      setDeleting(false)
    }
  }

  const exportExcelCsv = async () => {
    setExportMenuOpen(false)
    if (filters.tgl_dari && filters.tgl_sampai) {
      const diffDays =
        (Date.parse(`${filters.tgl_sampai}T00:00:00Z`) - Date.parse(`${filters.tgl_dari}T00:00:00Z`)) / 86400000
      if (diffDays > 31) {
        toast.warning('Untuk export Excel dengan filter Tanggal, maksimal rentang adalah 31 hari (1 bulan).')
        return
      }
    }
    try {
      const qs = buildQueryParams(1000)
      const j = await lapFetch<{ data: Row[] }>(`/api/v1/laporan/${def.jenis}?${qs}`)
      const items = j.data || rows
      const headers = [
        'No EBS',
        'No PE',
        'Tanggal Laporan',
        'Jenis Unit Pelapor',
        'Unit Pelapor',
        'Tgl Mulai Bergejala',
        'Tgl Rumor Diketahui',
        'Penyakit Rumor',
        'Penyakit Terverifikasi',
        'Status Kejadian',
        'KLB',
        'Status KLB Saat Ini',
        'Jumlah Kasus',
        'Jumlah Kematian',
        'Respon PE',
        'Respon TLK',
        'Respon TGC',
        'Respon FR',
        'Respon KR',
        'Respon KLP',
        'Respon LAB',
        'Provinsi Domisili Kasus',
        'Kab/Kota Domisili Kasus',
        'Kecamatan Domisili Kasus',
        'Status',
        'Riwayat Update',
      ]
      const lines = [
        headers.map(csvEscape).join(','),
        ...items.map((r) =>
          [
            r.no_laporan,
            r.no_pe || '',
            r.tgl_laporan || '',
            r.jenis_unit || '',
            r.unit || '',
            r.tgl_onset || '',
            r.tgl_rumor || '',
            r.penyakit || '',
            r.penyakit_terverifikasi || '',
            r.status_kejadian || '',
            r.klb || '',
            r.klb_status || '',
            r.kasus ?? 0,
            r.kematian ?? 0,
            r.respon_awal?.pe ? 'Ya' : 'Tidak',
            r.respon_awal?.tlk ? 'Ya' : 'Tidak',
            r.respon_awal?.tgc ? 'Ya' : 'Tidak',
            r.respon_awal?.fr ? 'Ya' : 'Tidak',
            r.respon_awal?.kr ? 'Ya' : 'Tidak',
            r.respon_awal?.klp ? 'Ya' : 'Tidak',
            r.respon_awal?.lab ? 'Ya' : 'Tidak',
            r.dom_provinsi || r.provinsi || '',
            r.dom_kabkota || r.kabkota || '',
            r.dom_kecamatan || r.kecamatan || '',
            STATUS_LABEL[r.status] || r.status,
            r.update_count ? `U${r.update_count}` : 'Belum diupdate',
          ]
            .map(csvEscape)
            .join(','),
        ),
      ]
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `skdr-ebs-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Export Excel/CSV (${items.length} baris) berhasil diunduh`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const printTablePdf = () => {
    setExportMenuOpen(false)
    if (typeof window === 'undefined') return
    window.print()
  }

  const printSingleRow = (r: Row) => {
    if (typeof window === 'undefined') return
    const w = window.open('', '_blank', 'width=840,height=680')
    if (!w) return
    const esc = (s: unknown) => String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const ra = r.respon_awal || {}
    const raText = [
      `PE: ${ra.pe ? '✓' : '✗'}`,
      `TLK: ${ra.tlk ? '✓' : '✗'}`,
      `TGC: ${ra.tgc ? '✓' : '✗'}`,
      `FR: ${ra.fr ? '✓' : '✗'}`,
      `KR: ${ra.kr ? '✓' : '✗'}`,
      `KLP: ${ra.klp ? '✓' : '✗'}`,
      `LAB: ${ra.lab ? '✓' : '✗'}`,
    ].join(' · ')
    w.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>Laporan EBS ${esc(r.no_laporan)}</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color:#0f172a; margin:28px; }
  h1 { font-size:18px; margin:0 0 4px; color:#0D6B67; }
  .sub { font-size:12px; color:#64748b; margin-bottom:16px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { border:1px solid #e2e8f0; padding:8px 10px; text-align:left; vertical-align:top; }
  th { width:34%; background:#f8fafc; color:#475569; font-weight:600; }
</style></head><body>
  <h1>Formulir Surveilans Berbasis Kejadian (SKDR-EBS)</h1>
  <div class="sub">No. EBS: <b>${esc(r.no_laporan)}</b> · Status: <b>${esc(STATUS_LABEL[r.status] || r.status)}</b></div>
  <table>
    <tr><th>Tanggal Laporan</th><td>${esc(r.tgl_laporan)}</td></tr>
    <tr><th>No. PE</th><td>${esc(r.no_pe || '-')}</td></tr>
    <tr><th>Unit Pelapor</th><td>${esc(r.unit)} (${esc(r.jenis_unit)})</td></tr>
    <tr><th>Penyakit Rumor</th><td>${esc(r.penyakit)}</td></tr>
    <tr><th>Penyakit Terverifikasi</th><td>${esc(r.penyakit_terverifikasi || '-')}</td></tr>
    <tr><th>Tanggal Mulai Bergejala / Rumor</th><td>${esc(r.tgl_onset || '-')} / ${esc(r.tgl_rumor || '-')}</td></tr>
    <tr><th>Jumlah Kasus / Kematian</th><td>${esc(r.kasus ?? 0)} kasus / ${esc(r.kematian ?? 0)} kematian</td></tr>
    <tr><th>Status Kejadian</th><td>${esc(r.status_kejadian || '-')}</td></tr>
    <tr><th>KLB / Status KLB</th><td>${esc(r.klb || '-')} ${r.klb_status ? `(${esc(r.klb_status)})` : ''}</td></tr>
    <tr><th>Respon Awal (7 Komponen)</th><td>${esc(raText)}</td></tr>
    <tr><th>Domisili Kasus</th><td>${esc([r.dom_kecamatan, r.dom_kabkota, r.dom_provinsi].filter(Boolean).join(', ') || r.kabkota || '-')}</td></tr>
    <tr><th>Alamat Domisili</th><td>${esc(r.dom_alamat || '-')}</td></tr>
    <tr><th>Diperbarui</th><td>${esc(r.updated_at || '-')} (${r.update_count ? `U${r.update_count}` : 'Belum diupdate'})</td></tr>
  </table>
  <script>window.onload = () => { window.print(); }</script>
</body></html>`)
    w.document.close()
  }

  const jenisUnitOpts = useMemo(
    () => (refs?.opsi?.jenis_unit?.length ? refs.opsi.jenis_unit : EBS_OPSI.jenis_unit),
    [refs],
  )
  const statusKejadianOpts = useMemo(
    () => (refs?.opsi?.status_kejadian?.length ? refs.opsi.status_kejadian : EBS_OPSI.status_kejadian),
    [refs],
  )
  const penyakitOpts = useMemo(
    () =>
      (refs?.penyakit?.length ? refs.penyakit : EBS_PENYAKIT_LIST).map((p) => ({
        value: p.value,
        label: p.label,
      })),
    [refs],
  )
  const tahunOpts = useMemo(() => {
    const cur = new Date().getFullYear()
    return Array.from({ length: 10 }, (_, i) => ({ value: String(cur - i), label: String(cur - i) }))
  }, [])

  const filterChips = useMemo(() => {
    const chips: { key: keyof EbsFilters; label: string }[] = []
    if (filters.tgl_dari || filters.tgl_sampai) {
      chips.push({ key: 'tgl_dari', label: `Tanggal: ${filters.tgl_dari || '…'} s/d ${filters.tgl_sampai || '…'}` })
    }
    if (filters.tahun) chips.push({ key: 'tahun', label: `Tahun: ${filters.tahun}` })
    if (filters.bulan) {
      const b = BULAN_OPTIONS.find((x) => x.value === filters.bulan)?.label || filters.bulan
      chips.push({ key: 'bulan', label: `Bulan: ${b}` })
    }
    if (filters.jenis_unit) chips.push({ key: 'jenis_unit', label: `Jenis Unit: ${filters.jenis_unit}` })
    if (filters.provinsi_id) {
      const pName = geo.provinces?.find((p) => p.value === filters.provinsi_id)?.label || `Prov #${filters.provinsi_id}`
      chips.push({ key: 'provinsi_id', label: `Provinsi: ${pName}` })
    }
    if (filters.kabkota_id) {
      const kList = geo.kab[filters.provinsi_id] || geo.kab.all || []
      const kName = kList.find((k) => k.value === filters.kabkota_id)?.label || `Kab #${filters.kabkota_id}`
      chips.push({ key: 'kabkota_id', label: `Kab/Kota: ${kName}` })
    }
    if (filters.kecamatan) chips.push({ key: 'kecamatan', label: `Kecamatan: ${filters.kecamatan}` })
    if (filters.unit) chips.push({ key: 'unit', label: `Unit: ${filters.unit}` })
    if (filters.penyakit_rumor) chips.push({ key: 'penyakit_rumor', label: `Penyakit Rumor: ${filters.penyakit_rumor}` })
    if (filters.penyakit_terverifikasi) {
      chips.push({ key: 'penyakit_terverifikasi', label: `Terverifikasi: ${filters.penyakit_terverifikasi}` })
    }
    if (filters.status_kejadian) chips.push({ key: 'status_kejadian', label: `Status: ${filters.status_kejadian}` })
    return chips
  }, [filters, geo.provinces, geo.kab])

  const allOnPageSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id))
  const toggleAllOnPage = (checked: boolean) => {
    if (checked) setSelectedIds(new Set(rows.map((r) => r.id)))
    else setSelectedIds(new Set())
  }
  const toggleRow = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const clearOneChip = (key: keyof EbsFilters) => {
    setFilters((f) => {
      const next = { ...f, [key]: '' }
      if (key === 'tgl_dari') next.tgl_sampai = ''
      if (key === 'provinsi_id') {
        next.kabkota_id = ''
        next.kecamatan = ''
        next.unit = ''
      }
      if (key === 'kabkota_id') {
        next.kecamatan = ''
        next.unit = ''
      }
      return next
    })
    setPage(1)
  }

  const resetAllFilters = () => {
    setFilters(EMPTY_FILTERS)
    setDraftFilters(EMPTY_FILTERS)
    setAdaKematian(false)
    setOnlyKlb(false)
    setStatus('all')
    setSearch('')
    setPage(1)
  }

  const SortHead = ({ field, label }: { field: string; label: string }) =>
    ebs ? (
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className="inline-flex items-center gap-1 text-left font-semibold hover:text-[var(--ttdk-brand-strong)]"
      >
        <span>{label}</span>
        <ArrowUpDown className={`h-3 w-3 ${sortBy === field ? 'text-[var(--ttdk-brand-strong)]' : 'opacity-40'}`} />
      </button>
    ) : (
      <>{label}</>
    )

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Transaksi"
        title={def.title}
        subtitle={subtitle || def.description}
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
            {ebs && (
              <>
                <div className="relative">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    onClick={() => setExportMenuOpen((o) => !o)}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Cetak / Export
                  </TtdkButton>
                  {exportMenuOpen && (
                    <div className="absolute right-0 z-40 mt-1.5 w-44 overflow-hidden rounded-xl border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] py-1 shadow-xl">
                      <button
                        type="button"
                        onClick={exportExcelCsv}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-bg-base-secondary)]"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                        MS-Excel (.csv)
                      </button>
                      <button
                        type="button"
                        onClick={printTablePdf}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-bg-base-secondary)]"
                      >
                        <Printer className="h-3.5 w-3.5 text-rose-600" />
                        Cetak / PDF
                      </button>
                    </div>
                  )}
                </div>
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
                  data-testid="ebs-open-filter"
                >
                  <Filter className="mr-1.5 h-3.5 w-3.5" />
                  Filter Lanjutan
                  {activeFilterCount > 0 && (
                    <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ttdk-brand-strong)] px-1 text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </TtdkButton>
              </>
            )}
            {input && (
              <Link href={`${def.listHref}/baru`} data-testid={`lap-add-${def.jenis}`}>
                <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                  <FilePlus2 className="mr-1.5 h-4 w-4" />
                  {def.addLabel}
                </TtdkButton>
              </Link>
            )}
          </>
        }
      />

      <div className="skdr-card space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full max-w-sm">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v)
                setPage(1)
              }}
              placeholder={
                ebs
                  ? 'Cari No EBS, No PE, penyakit, unit, domisili…'
                  : ind
                    ? 'Cari nomor, pasien, NIK, penyakit, unit, kab/kota…'
                    : 'Cari nomor, minggu, petugas, unit, kab/kota…'
              }
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'draf', 'dikirim'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s)
                  setPage(1)
                }}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${status === s
                  ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-strong)] text-white'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)]'
                  }`}
              >
                {s === 'all' ? 'Semua' : STATUS_LABEL[s]} {s === 'all' ? allCount : byStatus[s] || 0}
              </button>
            ))}
          </div>

          {ebs && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAdaKematian((v) => !v)
                  setPage(1)
                }}
                data-testid="ebs-filter-kematian"
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${adaKematian
                  ? 'border-rose-500 bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:border-rose-300 hover:text-rose-700'
                  }`}
              >
                <HeartPulse className="h-3.5 w-3.5" />
                Ada Kematian
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyKlb((v) => !v)
                  setPage(1)
                }}
                data-testid="ebs-filter-klb"
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${onlyKlb
                  ? 'border-amber-500 bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:border-amber-300 hover:text-amber-700'
                  }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Status KLB
              </button>
            </div>
          )}

          <div className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total: <span className="font-bold text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
          </div>
        </div>

        {ebs && (filterChips.length > 0 || adaKematian || onlyKlb) && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--ttdk-stroke-subtle)] pt-2">
            <span className="text-[11px] font-semibold text-[var(--ttdk-text-icon-secondary)]">Filter aktif:</span>
            {filterChips.map((c) => (
              <span
                key={c.key}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--ttdk-brand-200,#99e1dc)] bg-[var(--ttdk-brand-50,#f0fbfa)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ttdk-brand-700,#0d6b67)]"
              >
                {c.label}
                <button
                  type="button"
                  onClick={() => clearOneChip(c.key)}
                  className="rounded-full p-0.5 hover:bg-black/5"
                  aria-label={`Hapus filter ${c.label}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Reset semua
            </button>
          </div>
        )}

        {ebs && input && selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <span className="font-semibold">{selectedIds.size} laporan dipilih</span>
            <div className="flex items-center gap-2">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                onClick={() => setSelectedIds(new Set())}
              >
                Batal pilih
              </TtdkButton>
              <TtdkButton
                type="button"
                variant="danger"
                size="sm"
                rounded="md"
                onClick={() => setBulkDelOpen(true)}
                iconLeft={<Trash2 className="h-3.5 w-3.5" />}
              >
                Hapus Terpilih ({selectedIds.size})
              </TtdkButton>
            </div>
          </div>
        )}
      </div>

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                {ebs && input && (
                  <TtdkTableHead className="w-10">
                    <TtdkCheckbox
                      size="sm"
                      checked={allOnPageSelected}
                      onChange={toggleAllOnPage}
                      aria-label="Pilih semua baris di halaman ini"
                    />
                  </TtdkTableHead>
                )}
                <TtdkTableHead>
                  <SortHead field="no_laporan" label={ebs ? 'No EBS / No PE' : 'Nomor'} />
                </TtdkTableHead>
                {ebs ? (
                  <>
                    <TtdkTableHead>
                      <SortHead field="tgl_laporan" label="Tgl Laporan" />
                    </TtdkTableHead>
                    <TtdkTableHead>
                      <SortHead field="unit" label="Unit Pelapor" />
                    </TtdkTableHead>
                    <TtdkTableHead>
                      <SortHead field="tgl_rumor" label="Tgl Bergejala / Rumor" />
                    </TtdkTableHead>
                    <TtdkTableHead>
                      <SortHead field="penyakit" label="Penyakit Rumor / Terverifikasi" />
                    </TtdkTableHead>
                    <TtdkTableHead>
                      <SortHead field="status_kejadian" label="Status Rumor & KLB" />
                    </TtdkTableHead>
                    <TtdkTableHead>
                      <SortHead field="kasus" label="Kasus / Mati" />
                    </TtdkTableHead>
                    <TtdkTableHead>Respon Awal (7 Komponen)</TtdkTableHead>
                    <TtdkTableHead>Domisili Kasus</TtdkTableHead>
                  </>
                ) : ind ? (
                  <>
                    <TtdkTableHead>Pasien</TtdkTableHead>
                    <TtdkTableHead>Penyakit Agregat</TtdkTableHead>
                    <TtdkTableHead>Tgl Periksa</TtdkTableHead>
                    <TtdkTableHead>Periode</TtdkTableHead>
                    <TtdkTableHead>Unit · Wilayah</TtdkTableHead>
                  </>
                ) : (
                  <>
                    <TtdkTableHead>Periode</TtdkTableHead>
                    <TtdkTableHead>Kasus / Mati</TtdkTableHead>
                    <TtdkTableHead>Kunjungan</TtdkTableHead>
                    <TtdkTableHead>Unit · Wilayah</TtdkTableHead>
                  </>
                )}
                <TtdkTableHead>Status & Riwayat</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const draft = r.status === 'draf'
                const canEditRow = input && (ebs || draft)
                const wk = !ebs && r.tahun && r.minggu ? weeksOf(r.tahun)[r.minggu - 1] : null
                const periode = r.minggu ? (
                  <>
                    Minggu {r.minggu}/{r.tahun}
                    {wk && <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{wk.label}</span>}
                  </>
                ) : (
                  '—'
                )
                const domParts = [r.dom_kecamatan, r.dom_kabkota, r.dom_provinsi].filter(Boolean)
                return (
                  <TtdkTableRow key={r.id}>
                    {ebs && input && (
                      <TtdkTableCell>
                        <TtdkCheckbox
                          size="sm"
                          checked={selectedIds.has(r.id)}
                          onChange={(c) => toggleRow(r.id, c)}
                          aria-label={`Pilih laporan ${r.no_laporan}`}
                        />
                      </TtdkTableCell>
                    )}
                    <TtdkTableCell>
                      <Link
                        href={`${def.listHref}/${r.id}${canEditRow ? '' : '?mode=lihat'}`}
                        className="font-sans text-xs font-semibold tabular-nums text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_laporan}
                      </Link>
                      {ebs && r.no_pe && (
                        <span className="mt-0.5 block font-sans text-[10.5px] tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                          PE: {r.no_pe}
                        </span>
                      )}
                    </TtdkTableCell>
                    {ebs ? (
                      <>
                        <TtdkTableCell className="whitespace-nowrap font-sans text-xs tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                          {r.tgl_laporan || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.unit || '—'}</div>
                          {r.jenis_unit && (
                            <span className="block text-[10.5px] font-medium text-[var(--ttdk-brand-700,#0d6b67)]">
                              {r.jenis_unit}
                            </span>
                          )}
                          {(r.kecamatan || r.kabkota || r.provinsi) && (
                            <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="whitespace-nowrap font-sans text-[11px] tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                          <div>
                            <span className="text-[10px] text-slate-400">Gejala:</span> {r.tgl_onset || '—'}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400">Rumor:</span> {r.tgl_rumor || '—'}
                          </div>
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.penyakit || '—'}</div>
                          {r.penyakit_terverifikasi && r.penyakit_terverifikasi !== r.penyakit && (
                            <span className="block text-[10.5px] text-[var(--ttdk-color-brand-blue-600,#1e81e8)]">
                              Verif: {r.penyakit_terverifikasi}
                            </span>
                          )}
                          {r.penyakit_terverifikasi && r.penyakit_terverifikasi === r.penyakit && (
                            <span className="block text-[10px] text-emerald-700">✓ Terverifikasi sama</span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="flex flex-col items-start gap-1">
                            {r.status_kejadian ? (
                              <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                                {r.status_kejadian.length > 26
                                  ? `${r.status_kejadian.slice(0, 24)}…`
                                  : r.status_kejadian}
                              </TtdkBadge>
                            ) : (
                              <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">—</span>
                            )}
                            {r.klb === 'Ya' ? (
                              <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
                                KLB{r.klb_status ? ` · ${r.klb_status}` : ''}
                              </TtdkBadge>
                            ) : r.klb === 'Tidak' ? (
                              <span className="text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">Non-KLB</span>
                            ) : null}
                          </div>
                        </TtdkTableCell>
                        <TtdkTableCell className="whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.kasus ?? '—'}</span>
                          <span className="mx-1 text-slate-300">/</span>
                          <span className={(r.kematian ?? 0) > 0 ? 'rounded bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700' : 'text-[var(--ttdk-text-icon-secondary)]'}>
                            {r.kematian ?? 0}
                          </span>
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <ResponAwalBadges flags={r.respon_awal} compact />
                        </TtdkTableCell>
                        <TtdkTableCell>
                          {domParts.length > 0 ? (
                            <div className="max-w-[180px] text-xs">
                              <div className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.dom_kabkota || r.kabkota || '—'}</div>
                              {r.dom_kecamatan && (
                                <div className="text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">Kec. {r.dom_kecamatan}</div>
                              )}
                              {r.dom_provinsi && (
                                <div className="text-[10px] uppercase text-slate-400">{r.dom_provinsi}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">{r.kabkota || '—'}</span>
                          )}
                        </TtdkTableCell>
                      </>
                    ) : ind ? (
                      <>
                        <TtdkTableCell>
                          <span className="font-medium">{r.nama_pasien || '—'}</span>
                          {(r.kelamin || r.umur) && (
                            <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kelamin ? LP[r.kelamin] || r.kelamin : null, r.umur].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <span>{r.penyakit_label || r.penyakit || '—'}</span>
                          {r.status_akhir === 'Meninggal' && (
                            <span className="block text-[10px] font-bold text-rose-600">Meninggal</span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="font-sans tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                          {r.tgl_periksa || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>{periode}</TtdkTableCell>
                        <TtdkTableCell>
                          <div>{r.unit || '—'}</div>
                          {r.kabkota && <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{r.kabkota}</span>}
                        </TtdkTableCell>
                      </>
                    ) : (
                      <>
                        <TtdkTableCell>{periode}</TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">
                          {r.kasus ?? 0} / {r.kematian ?? 0}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">{r.kunjungan ?? '—'}</TtdkTableCell>
                        <TtdkTableCell>
                          <div>{r.unit || '—'}</div>
                          {r.kabkota && <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{r.kabkota}</span>}
                          {r.petugas && <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">Petugas: {r.petugas}</span>}
                        </TtdkTableCell>
                      </>
                    )}
                    <TtdkTableCell>
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-1.5">
                          <TtdkBadge variant={statusVariant(r.status)} appearance="soft" size="sm" rounded="full" dot>
                            {STATUS_LABEL[r.status] || r.status}
                          </TtdkBadge>
                          {ebs && (
                            <span
                              className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold tabular-nums ${
                                (r.update_count ?? 0) > 0
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                              title={(r.update_count ?? 0) > 0 ? `Diperbarui ${r.update_count} kali` : 'Belum diupdate'}
                            >
                              {(r.update_count ?? 0) > 0 ? `U${r.update_count}` : 'Baru'}
                            </span>
                          )}
                        </div>
                        <span className={`text-[10.5px] ${r.error_count === 0 ? 'font-medium text-emerald-700' : 'text-amber-700'}`}>
                          {r.error_count === 0 ? 'Lengkap' : `${r.error_count} belum valid`}
                        </span>
                        <span className="font-sans text-[10.5px] tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                          {r.updated_at ? `${r.updated_at.slice(0, 16)} WIB` : '—'}
                        </span>
                      </div>
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`${def.listHref}/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_laporan}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {canEditRow && (
                          <Link href={`${def.listHref}/${r.id}`} aria-label={`Edit ${r.no_laporan}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title={draft ? 'Lanjutkan pengisian' : 'Edit laporan'}>
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        )}
                        {ebs && (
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
                        )}
                        {(draft || ebs) && input && (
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

      {/* Advanced Search Modal (EBS) with Smart Searchable Selects */}
      {ebs && (
        <Modal open={filterOpen} title="Filter Lanjutan — Formulir EBS" onClose={() => setFilterOpen(false)} maxW="max-w-3xl">
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tanggal Laporan (Dari)</label>
                <input
                  type="date"
                  className={inputCls}
                  value={draftFilters.tgl_dari}
                  onChange={(e) => setDraftFilters((f) => ({ ...f, tgl_dari: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tanggal Laporan (Sampai)</label>
                <input
                  type="date"
                  className={inputCls}
                  value={draftFilters.tgl_sampai}
                  onChange={(e) => setDraftFilters((f) => ({ ...f, tgl_sampai: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tahun Laporan</label>
                <SearchSelect
                  options={tahunOpts}
                  value={draftFilters.tahun || null}
                  placeholder="Semua tahun…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, tahun: v || '' }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Bulan Laporan</label>
                <SearchSelect
                  options={BULAN_OPTIONS}
                  value={draftFilters.bulan || null}
                  placeholder="Semua bulan…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, bulan: v || '' }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Jenis Unit Pelapor</label>
                <SearchSelect
                  options={jenisUnitOpts}
                  value={draftFilters.jenis_unit || null}
                  placeholder="Cari jenis unit…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, jenis_unit: v || '', unit: '' }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Status Kejadian</label>
                <SearchSelect
                  options={statusKejadianOpts}
                  value={draftFilters.status_kejadian || null}
                  placeholder="Semua status kejadian…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, status_kejadian: v || '' }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Provinsi</label>
                <SearchSelect
                  options={geo.provinces || []}
                  loading={!geo.provinces && geo.loading('prov')}
                  value={draftFilters.provinsi_id || null}
                  placeholder="Cari dari 38 provinsi…"
                  onOpen={geo.loadProvinces}
                  onChange={(v) =>
                    setDraftFilters((f) => ({
                      ...f,
                      provinsi_id: v || '',
                      kabkota_id: '',
                      kecamatan: '',
                      unit: '',
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Kab/Kota</label>
                <SearchSelect
                  options={geo.kab[draftFilters.provinsi_id || 'all'] || []}
                  loading={geo.loading(`kab:${draftFilters.provinsi_id || 'all'}`)}
                  value={draftFilters.kabkota_id || null}
                  placeholder={draftFilters.provinsi_id ? 'Cari kab/kota…' : 'Cari langsung dari 514 kab/kota…'}
                  onOpen={() => geo.loadKab(draftFilters.provinsi_id || 'all')}
                  onChange={(v, o) =>
                    setDraftFilters((f) => ({
                      ...f,
                      provinsi_id: f.provinsi_id || (o && 'province_id' in o ? String((o as any).province_id) : ''),
                      kabkota_id: v || '',
                      kecamatan: '',
                      unit: '',
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Kecamatan</label>
                <SearchSelect
                  options={draftFilters.kabkota_id ? geo.kec[draftFilters.kabkota_id] || [] : []}
                  loading={!!draftFilters.kabkota_id && geo.loading(`kec:${draftFilters.kabkota_id}`)}
                  disabled={!draftFilters.kabkota_id}
                  disabledHint="Pilih Kab/Kota dulu"
                  value={draftFilters.kecamatan || null}
                  placeholder="Cari kecamatan…"
                  onOpen={() => draftFilters.kabkota_id && geo.loadKec(draftFilters.kabkota_id)}
                  onChange={(v) => setDraftFilters((f) => ({ ...f, kecamatan: v || '', unit: '' }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Unit Pelapor</label>
                <input
                  type="text"
                  className={inputCls}
                  value={draftFilters.unit}
                  placeholder="Ketik nama unit / puskesmas / RS…"
                  onChange={(e) => setDraftFilters((f) => ({ ...f, unit: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Penyakit Rumor</label>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <SearchSelect
                      options={penyakitOpts}
                      value={draftFilters.penyakit_rumor || null}
                      placeholder={`Cari dari ${penyakitOpts.length} penyakit…`}
                      onChange={(v) => setDraftFilters((f) => ({ ...f, penyakit_rumor: v || '' }))}
                    />
                  </div>
                  <TtdkButton
                    type="button"
                    variant="primary"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    disabled={!draftFilters.penyakit_rumor}
                    onClick={() => setSopPenyakit(draftFilters.penyakit_rumor)}
                    iconLeft={<BookOpen className="h-3.5 w-3.5" />}
                  >
                    SOP
                  </TtdkButton>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Penyakit Terverifikasi</label>
                <SearchSelect
                  options={penyakitOpts}
                  value={draftFilters.penyakit_terverifikasi || null}
                  placeholder={`Cari dari ${penyakitOpts.length} penyakit…`}
                  onChange={(v) => setDraftFilters((f) => ({ ...f, penyakit_terverifikasi: v || '' }))}
                />
              </div>
            </div>

            <TtdkAlert
              variant="info"
              appearance="soft"
              rounded="md"
              description="Catatan: Untuk export Excel dengan filter Tanggal, maksimal rentang adalah 1 bulan (31 hari)."
            />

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
              <div className="flex items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={() => setFilterOpen(false)}
                >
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
      )}

      <EbsSopModal open={!!sopPenyakit} penyakit={sopPenyakit} onClose={() => setSopPenyakit(null)} />

      {/* Single Delete Modal */}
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
              <TtdkButton
                type="button"
                variant="danger"
                size="sm"
                rounded="md"
                onClick={doDelete}
                loading={deleting}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {deleting ? 'Menghapus…' : 'Hapus'}
              </TtdkButton>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Delete Modal */}
      <Modal open={bulkDelOpen} title="Hapus laporan terpilih" onClose={() => !deleting && setBulkDelOpen(false)}>
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            title={`Hapus ${selectedIds.size} laporan EBS yang dipilih?`}
            description="Laporan yang dihapus disembunyikan dari daftar (soft delete) dan tercatat di riwayat."
          />
          <div className="flex justify-end gap-2">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={() => setBulkDelOpen(false)}
              disabled={deleting}
            >
              Batal
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="danger"
              size="sm"
              rounded="md"
              onClick={doBulkDelete}
              loading={deleting}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              {deleting ? 'Menghapus…' : `Hapus ${selectedIds.size} Laporan`}
            </TtdkButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
