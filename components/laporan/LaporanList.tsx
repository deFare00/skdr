'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  GitBranch,
  HeartPulse,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import SearchSelect from '@/components/ui/SearchSelect'
import { TableState } from '@/components/master/MasterUi'
import { useAuth } from '@/lib/skdr-auth'
import type { FormDef, Refs } from '@/lib/laporan/engine'
import { weeksOf } from '@/lib/laporan/engine'
import { lapFetch, STATUS_LABEL, useGeo } from '@/lib/laporan/api'
import type { ResponAwalFlags } from '@/lib/laporan/local-store'
import { EBS_OPSI, EBS_PENYAKIT_LIST } from '@/lib/laporan/ebs-reference'
import EbsSopModal from './EbsSopModal'
import {
  DiagramAlurModal,
  downloadNonEpuskTemplate,
  SyncAgregatModal,
  UploadEpuskModal,
} from './IndividuToolsModals'
import { ResponAwalBadges } from './ResponAwalBadges'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCalendar,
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

interface Row {
  id: number
  no_laporan: string
  no_pe?: string | null
  no_epid?: string | null
  no_ebs?: string | null
  status: string
  sts_simpan?: 'Web' | 'WA' | 'E-PUSK' | null
  sts_tepat?: 'Ya' | 'Tidak' | null
  alert_belum?: number
  alert_verif?: number
  synced?: boolean
  alert_count?: number
  upload_oleh?: string | null
  tgl_upload?: string | null
  tahun: number | null
  minggu: number | null
  tgl_laporan: string | null
  tgl_onset?: string | null
  tgl_rumor: string | null
  penyakit: string | null
  penyakit_terverifikasi: string | null
  kasus: number | null
  kematian: number | null
  lab?: number | null
  kunjungan: number | null
  unit: string | null
  jenis_unit: string | null
  kelompok?: string | null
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
  nik?: string | null
  kelamin?: string | null
  umur?: string | null
  penyakit_label?: string | null
  keluhan?: string | null
  lama_sakit?: string | null
  icdx?: string | null
  diagnosa?: string | null
  tgl_periksa?: string | null
  status_akhir?: string | null
  error_count: number
  updated_at: string | null
  created_by_name?: string | null
}

interface ListFilters {
  tgl_dari: string
  tgl_sampai: string
  tahun: string
  bulan: string
  minggu: string
  jenis_unit: string
  kelompok: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  unit: string
  penyakit_rumor: string
  penyakit_terverifikasi: string
  status_kejadian: string
  sts_simpan: string
  sts_tepat: string
  penyakit: string
  status_akhir: string
  synced: string
}

const EMPTY_FILTERS: ListFilters = {
  tgl_dari: '',
  tgl_sampai: '',
  tahun: '',
  bulan: '',
  minggu: '',
  jenis_unit: '',
  kelompok: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  unit: '',
  penyakit_rumor: '',
  penyakit_terverifikasi: '',
  status_kejadian: '',
  sts_simpan: '',
  sts_tepat: '',
  penyakit: '',
  status_akhir: '',
  synced: '',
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

const LP: Record<string, string> = { L: 'Laki-laki', P: 'Perempuan', Pria: 'Laki-laki', Wanita: 'Perempuan' }

function statusVariant(s: string): 'primary' | 'success' | 'warning' | 'danger' | 'neutral' {
  if (s === 'terkirim' || s === 'dikirim' || s === 'final' || s === 'terverifikasi') return 'success'
  if (s === 'draf') return 'warning'
  if (s === 'ditolak') return 'danger'
  return 'neutral'
}

function kanalVariant(k?: string | null): 'primary' | 'success' | 'info' | 'neutral' {
  if (k === 'WA') return 'success'
  if (k === 'E-PUSK') return 'info'
  if (k === 'Web') return 'primary'
  return 'neutral'
}

function csvEscape(v: unknown): string {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toIsoDate(v: string | Date | null | undefined): string {
  if (!v) return ''
  if (typeof v === 'string') return v.slice(0, 10)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`
}

export default function LaporanList({ def, subtitle }: { def: FormDef; subtitle?: string }) {
  const { can } = useAuth()
  const ebs = def.jenis === 'ebs'
  const ibs = def.jenis === 'ibs'
  const ind = def.jenis === 'individu'
  const geo = useGeo()

  const [rows, setRows] = useState<Row[]>([])
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  // Quick toggles per module
  const [adaKematian, setAdaKematian] = useState(false)
  const [onlyKlb, setOnlyKlb] = useState(false)
  const [onlyTerlambat, setOnlyTerlambat] = useState(false)
  const [onlyAdaAlert, setOnlyAdaAlert] = useState(false)
  const [onlyBelumSinkron, setOnlyBelumSinkron] = useState(false)
  const [onlyMeninggal, setOnlyMeninggal] = useState(false)

  const [sortBy, setSortBy] = useState('updated_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Advanced filter state (shared for EBS, IBS, Individu)
  const [filters, setFilters] = useState<ListFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<ListFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [sopPenyakit, setSopPenyakit] = useState<string | null>(null)
  const [refs, setRefs] = useState<Refs | null>(null)

  // Individu tool modals
  const [uploadOpen, setUploadOpen] = useState(false)
  const [syncOpen, setSyncOpen] = useState(false)
  const [diagramOpen, setDiagramOpen] = useState(false)

  // Selection & delete
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [del, setDel] = useState<Row | null>(null)
  const [bulkDelOpen, setBulkDelOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Load reference options once for all 3 modes
  useEffect(() => {
    let off = false
    lapFetch<{ data: Refs }>('/api/v1/laporan-ref/opsi')
      .then((r) => {
        if (!off) setRefs(r.data)
      })
      .catch(() => {})
    return () => {
      off = true
    }
  }, [])

  // Cascade geo options when filter modal is open
  useEffect(() => {
    if (!filterOpen) return
    geo.loadProvinces()
    if (draftFilters.provinsi_id) geo.loadKab(draftFilters.provinsi_id)
    if (draftFilters.kabkota_id) geo.loadKec(draftFilters.kabkota_id)
    if (draftFilters.jenis_unit && draftFilters.kabkota_id) {
      geo.loadUnit(draftFilters.jenis_unit, draftFilters.kabkota_id, draftFilters.provinsi_id, draftFilters.kecamatan)
    }
  }, [
    filterOpen,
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
      if (sortBy) qs.set('sort_by', sortBy)
      if (sortDir) qs.set('sort_dir', sortDir)
      if (ebs) {
        if (adaKematian) qs.set('ada_kematian', '1')
        if (onlyKlb) qs.set('klb', 'Ya')
      }
      if (ibs) {
        if (onlyTerlambat) qs.set('terlambat', '1')
        if (onlyAdaAlert) qs.set('ada_alert', '1')
      }
      if (ind) {
        if (onlyBelumSinkron) qs.set('belum_sinkron', '1')
        if (onlyMeninggal) qs.set('meninggal', '1')
      }
      for (const [k, v] of Object.entries(filters)) {
        if (v.trim()) qs.set(k, v.trim())
      }
      return qs
    },
    [
      page,
      perPage,
      status,
      search,
      ebs,
      ibs,
      ind,
      adaKematian,
      onlyKlb,
      onlyTerlambat,
      onlyAdaAlert,
      onlyBelumSinkron,
      onlyMeninggal,
      sortBy,
      sortDir,
      filters,
    ],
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
    if (ebs && filters.tgl_dari && filters.tgl_sampai) {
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
      let headers: string[] = []
      let body: string[] = []

      if (ebs) {
        headers = [
          'No EBS', 'No PE', 'Tanggal Laporan', 'Jenis Unit Pelapor', 'Unit Pelapor',
          'Tgl Mulai Bergejala', 'Tgl Rumor Diketahui', 'Penyakit Rumor', 'Penyakit Terverifikasi',
          'Status Kejadian', 'KLB', 'Status KLB Saat Ini', 'Jumlah Kasus', 'Jumlah Kematian',
          'Respon PE', 'Respon TLK', 'Respon TGC', 'Respon FR', 'Respon KR', 'Respon KLP', 'Respon LAB',
          'Provinsi Domisili Kasus', 'Kab/Kota Domisili Kasus', 'Kecamatan Domisili Kasus',
          'Status', 'Riwayat Update',
        ]
        body = items.map((r) =>
          [
            r.no_laporan, r.no_pe || '', r.tgl_laporan || '', r.jenis_unit || '', r.unit || '',
            r.tgl_onset || '', r.tgl_rumor || '', r.penyakit || '', r.penyakit_terverifikasi || '',
            r.status_kejadian || '', r.klb || '', r.klb_status || '', r.kasus ?? 0, r.kematian ?? 0,
            r.respon_awal?.pe ? 'Ya' : 'Tidak', r.respon_awal?.tlk ? 'Ya' : 'Tidak', r.respon_awal?.tgc ? 'Ya' : 'Tidak',
            r.respon_awal?.fr ? 'Ya' : 'Tidak', r.respon_awal?.kr ? 'Ya' : 'Tidak', r.respon_awal?.klp ? 'Ya' : 'Tidak',
            r.respon_awal?.lab ? 'Ya' : 'Tidak',
            r.dom_provinsi || r.provinsi || '', r.dom_kabkota || r.kabkota || '', r.dom_kecamatan || r.kecamatan || '',
            STATUS_LABEL[r.status] || r.status, r.update_count ? `U${r.update_count}` : 'Belum diupdate',
          ]
            .map(csvEscape)
            .join(','),
        )
      } else if (ibs) {
        headers = [
          'No Laporan', 'Jenis Unit', 'Kelompok', 'Kanal Simpan', 'Provinsi', 'Kab/Kota', 'Kecamatan',
          'Puskesmas / Unit', 'Nama Petugas', 'Minggu Epid', 'Tahun', 'Sts Tepat',
          'Total Kasus', 'Total Kematian', 'Total Lab', 'Total Kunjungan',
          'Alert Belum Verif', 'Alert Terverif', 'Status', 'Riwayat Update', 'Diperbarui',
        ]
        body = items.map((r) =>
          [
            r.no_laporan, r.jenis_unit || '', r.kelompok || '', r.sts_simpan || 'Web',
            r.provinsi || '', r.kabkota || '', r.kecamatan || '', r.unit || '', r.petugas || '',
            r.minggu ?? '', r.tahun ?? '', r.sts_tepat || 'Ya',
            r.kasus ?? 0, r.kematian ?? 0, r.lab ?? 0, r.kunjungan ?? '',
            r.alert_belum ?? 0, r.alert_verif ?? 0,
            STATUS_LABEL[r.status] || r.status, r.update_count ? `U${r.update_count}` : 'Baru', r.updated_at || '',
          ]
            .map(csvEscape)
            .join(','),
        )
      } else {
        headers = [
          'No Laporan', 'No Epid', 'No EBS', 'Tahun', 'Minggu', 'Jenis Unit', 'Provinsi', 'Kab/Kota', 'Kecamatan',
          'Puskesmas / Unit', 'Tgl Periksa', 'Nama Pasien', 'NIK', 'L/P', 'Umur', 'Penyakit Agregat',
          'Keluhan Utama', 'Lama Sakit', 'ICD-X Terpilih', 'Diagnosa 1', 'Status Akhir',
          'Alert', 'Status Sinkron', 'Upload Oleh', 'Tgl Upload', 'Status',
        ]
        body = items.map((r) =>
          [
            r.no_laporan, r.no_epid || '', r.no_ebs || '', r.tahun ?? '', r.minggu ?? '',
            r.jenis_unit || '', r.provinsi || '', r.kabkota || '', r.kecamatan || '',
            r.unit || '', r.tgl_periksa || '', r.nama_pasien || '', r.nik || '',
            r.kelamin ? LP[r.kelamin] || r.kelamin : '', r.umur || '',
            r.penyakit_label || r.penyakit || '', r.keluhan || '', r.lama_sakit || '',
            r.icdx || '', r.diagnosa || '', r.status_akhir || '',
            r.alert_count ?? 0, r.synced ? 'Tersinkron' : 'Belum Sinkron',
            r.upload_oleh || '', r.tgl_upload || '', STATUS_LABEL[r.status] || r.status,
          ]
            .map(csvEscape)
            .join(','),
        )
      }

      const lines = [headers.map(csvEscape).join(','), ...body]
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `skdr-${def.jenis}-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Export Excel/CSV (${items.length} baris) berhasil diunduh`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const printTablePdf = () => {
    if (typeof window === 'undefined') return
    window.print()
  }

  const printSingleRow = (r: Row) => {
    if (typeof window === 'undefined') return
    const w = window.open('', '_blank', 'width=840,height=680')
    if (!w) return
    const esc = (s: unknown) => String(s ?? '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

    let heading = 'Formulir SKDR'
    let rowsHtml = ''
    if (ebs) {
      heading = 'Formulir Surveilans Berbasis Kejadian (SKDR-EBS)'
      const ra = r.respon_awal || {}
      const raText = [
        `PE: ${ra.pe ? '✓' : '✗'}`, `TLK: ${ra.tlk ? '✓' : '✗'}`, `TGC: ${ra.tgc ? '✓' : '✗'}`,
        `FR: ${ra.fr ? '✓' : '✗'}`, `KR: ${ra.kr ? '✓' : '✗'}`, `KLP: ${ra.klp ? '✓' : '✗'}`, `LAB: ${ra.lab ? '✓' : '✗'}`,
      ].join(' · ')
      rowsHtml = `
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
        <tr><th>Domisili Kasus</th><td>${esc([r.dom_kecamatan, r.dom_kabkota, r.dom_provinsi].filter(Boolean).join(', ') || r.kabkota || '-')}</td></tr>`
    } else if (ibs) {
      heading = 'Laporan Agregat Mingguan (SKDR-IBS)'
      rowsHtml = `
        <tr><th>Periode</th><td>Minggu ${esc(r.minggu)} / ${esc(r.tahun)}</td></tr>
        <tr><th>Kanal Simpan / Ketepatan</th><td>${esc(r.sts_simpan || 'Web')} · ${r.sts_tepat === 'Tidak' ? 'Terlambat' : 'Tepat Waktu'}</td></tr>
        <tr><th>Unit Pelapor</th><td>${esc(r.unit)} (${esc(r.jenis_unit)}${r.kelompok ? ` · ${esc(r.kelompok)}` : ''})</td></tr>
        <tr><th>Wilayah</th><td>${esc([r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', '))}</td></tr>
        <tr><th>Nama Petugas</th><td>${esc(r.petugas || '-')}</td></tr>
        <tr><th>Total Kasus / Kematian / Lab</th><td>${esc(r.kasus ?? 0)} kasus · ${esc(r.kematian ?? 0)} kematian · ${esc(r.lab ?? 0)} lab</td></tr>
        <tr><th>Total Kunjungan (X · TOTA)</th><td>${esc(r.kunjungan ?? '-')}</td></tr>
        <tr><th>Status Alert</th><td>${esc(r.alert_belum ?? 0)} belum verif · ${esc(r.alert_verif ?? 0)} terverifikasi</td></tr>`
    } else {
      heading = 'Laporan Individu Pasien (SKDR-IBS)'
      rowsHtml = `
        <tr><th>No. Epid / No. EBS</th><td>${esc(r.no_epid || '-')} / ${esc(r.no_ebs || '-')}</td></tr>
        <tr><th>Periode</th><td>Minggu ${esc(r.minggu)} / ${esc(r.tahun)} (Tgl Periksa: ${esc(r.tgl_periksa || '-')})</td></tr>
        <tr><th>Unit & Wilayah</th><td>${esc(r.unit)} · ${esc([r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', '))}</td></tr>
        <tr><th>Pasien</th><td>${esc(r.nama_pasien)} (${esc(r.kelamin ? LP[r.kelamin] || r.kelamin : '-')}, ${esc(r.umur || '-')})</td></tr>
        <tr><th>NIK</th><td>${esc(r.nik || '-')}</td></tr>
        <tr><th>Penyakit Agregat</th><td>${esc(r.penyakit_label || r.penyakit)}</td></tr>
        <tr><th>ICD-X / Diagnosa</th><td>${esc(r.icdx || '-')} · ${esc(r.diagnosa || '-')}</td></tr>
        <tr><th>Keluhan Utama / Lama Sakit</th><td>${esc(r.keluhan || '-')} (${esc(r.lama_sakit || '-')})</td></tr>
        <tr><th>Status Akhir</th><td>${esc(r.status_akhir || '-')}</td></tr>
        <tr><th>Status Sinkronisasi</th><td>${r.synced ? 'Tersinkron ke Data Agregat' : 'Belum Sinkron'}</td></tr>`
    }

    w.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8" /><title>${esc(heading)} ${esc(r.no_laporan)}</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color:#141313; margin:28px; }
  h1 { font-size:18px; margin:0 0 4px; color:#0D6B67; }
  .sub { font-size:12px; color:#62686f; margin-bottom:16px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { border:1px solid #e4e5e7; padding:8px 10px; text-align:left; vertical-align:top; }
  th { width:34%; background:#f6f7f8; color:#475569; font-weight:600; }
</style></head><body>
  <h1>${esc(heading)}</h1>
  <div class="sub">Nomor: <b>${esc(r.no_laporan)}</b> · Status: <b>${esc(STATUS_LABEL[r.status] || r.status)}</b></div>
  <table>${rowsHtml}
    <tr><th>Diperbarui</th><td>${esc(r.updated_at || '-')} (${r.update_count ? `U${r.update_count}` : 'Baru'})</td></tr>
  </table>
  <script>window.onload = () => { window.print(); }</script>
</body></html>`)
    w.document.close()
  }

  const jenisUnitOpts = useMemo(
    () => (refs?.opsi?.jenis_unit?.length ? refs.opsi.jenis_unit : EBS_OPSI.jenis_unit),
    [refs],
  )
  const kelompokOpts = useMemo(
    () => (refs?.opsi?.kelompok_unit?.length ? refs.opsi.kelompok_unit : EBS_OPSI.kelompok_unit),
    [refs],
  )
  const kanalOpts = useMemo(
    () => (refs?.opsi?.kanal_simpan?.length ? refs.opsi.kanal_simpan : EBS_OPSI.kanal_simpan),
    [refs],
  )
  const statusAkhirOpts = useMemo(
    () => (refs?.opsi?.status_akhir?.length ? refs.opsi.status_akhir : EBS_OPSI.status_akhir),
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
  const ibsPenyakitOpts = useMemo(
    () =>
      (refs?.ibs_penyakit || [])
        .filter((p) => !p.is_total)
        .map((p) => ({ value: p.kode, label: `${p.kode_sms} — ${p.nama}`, hint: p.kode })),
    [refs],
  )
  const tahunOpts = useMemo(() => {
    const cur = new Date().getFullYear() + 1
    return Array.from({ length: cur - 2011 }, (_, i) => ({ value: String(cur - i), label: String(cur - i) }))
  }, [])
  const mingguOpts = useMemo(() => {
    const y = Number(draftFilters.tahun || new Date().getFullYear())
    return weeksOf(y).map((w) => ({ value: String(w.week), label: `Minggu ${w.week}`, hint: w.label }))
  }, [draftFilters.tahun])

  const filterChips = useMemo(() => {
    const chips: { key: keyof ListFilters; label: string }[] = []
    if (filters.tgl_dari || filters.tgl_sampai) {
      chips.push({ key: 'tgl_dari', label: `Tanggal: ${filters.tgl_dari || '…'} s/d ${filters.tgl_sampai || '…'}` })
    }
    if (filters.tahun) chips.push({ key: 'tahun', label: `Tahun: ${filters.tahun}` })
    if (filters.bulan) {
      const b = BULAN_OPTIONS.find((x) => x.value === filters.bulan)?.label || filters.bulan
      chips.push({ key: 'bulan', label: `Bulan: ${b}` })
    }
    if (filters.minggu) chips.push({ key: 'minggu', label: `Minggu: M${filters.minggu}` })
    if (filters.jenis_unit) chips.push({ key: 'jenis_unit', label: `Jenis Unit: ${filters.jenis_unit}` })
    if (filters.kelompok) chips.push({ key: 'kelompok', label: `Kelompok: ${filters.kelompok}` })
    if (filters.sts_simpan) chips.push({ key: 'sts_simpan', label: `Kanal: ${filters.sts_simpan}` })
    if (filters.sts_tepat) chips.push({ key: 'sts_tepat', label: `Ketepatan: ${filters.sts_tepat === 'Ya' ? 'Tepat' : 'Terlambat'}` })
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
    if (filters.penyakit_terverifikasi) chips.push({ key: 'penyakit_terverifikasi', label: `Terverifikasi: ${filters.penyakit_terverifikasi}` })
    if (filters.status_kejadian) chips.push({ key: 'status_kejadian', label: `Status: ${filters.status_kejadian}` })
    if (filters.penyakit) {
      const d = ibsPenyakitOpts.find((x) => x.value === filters.penyakit)?.label || filters.penyakit
      chips.push({ key: 'penyakit', label: `Penyakit: ${d}` })
    }
    if (filters.status_akhir) chips.push({ key: 'status_akhir', label: `Status Akhir: ${filters.status_akhir}` })
    if (filters.synced) chips.push({ key: 'synced', label: filters.synced === '1' ? 'Tersinkron' : 'Belum Sinkron' })
    return chips
  }, [filters, geo.provinces, geo.kab, ibsPenyakitOpts])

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

  const clearOneChip = (key: keyof ListFilters) => {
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
    setOnlyTerlambat(false)
    setOnlyAdaAlert(false)
    setOnlyBelumSinkron(false)
    setOnlyMeninggal(false)
    setStatus('all')
    setSearch('')
    setPage(1)
  }

  const hasAnyActiveFilter =
    filterChips.length > 0 ||
    adaKematian ||
    onlyKlb ||
    onlyTerlambat ||
    onlyAdaAlert ||
    onlyBelumSinkron ||
    onlyMeninggal

  const SortHead = ({ field, label }: { field: string; label: string }) => (
    <button
      type="button"
      onClick={() => toggleSort(field)}
      className="inline-flex items-center gap-1 text-left font-semibold hover:text-[var(--ttdk-brand-strong)]"
    >
      <span>{label}</span>
      <ArrowUpDown className={`h-3 w-3 ${sortBy === field ? 'text-[var(--ttdk-brand-strong)]' : 'opacity-40'}`} />
    </button>
  )

  const exportOptions = [
    {
      label: 'MS-Excel (.csv)',
      value: 'csv',
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--ttdk-color-green-600)]" />,
      onClick: () => exportExcelCsv(),
    },
    {
      label: 'Cetak / PDF',
      value: 'pdf',
      icon: <Printer className="h-3.5 w-3.5 text-[var(--ttdk-color-red-500)]" />,
      onClick: () => printTablePdf(),
    },
    ...(ind
      ? [
          {
            label: 'Template Non-E-PUSK (.csv)',
            value: 'template',
            icon: <Download className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />,
            onClick: () => downloadNonEpuskTemplate(),
          },
        ]
      : []),
  ]

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={def.eyebrow}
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

            {ind && (
              <TtdkDropdown
                placement="bottom-end"
                options={[
                  {
                    label: 'Upload E-PUSK & Uji Format',
                    value: 'upload',
                    icon: <Upload className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />,
                    onClick: () => setUploadOpen(true),
                  },
                  {
                    label: 'Sinkronkan ke Data Agregat',
                    value: 'sync',
                    icon: <Database className="h-3.5 w-3.5 text-[var(--ttdk-color-brand-blue-600,#1e81e8)]" />,
                    onClick: () => setSyncOpen(true),
                  },
                  {
                    label: 'Diagram Alur Integrasi',
                    value: 'diagram',
                    icon: <GitBranch className="h-3.5 w-3.5 text-[var(--ttdk-text-icon-secondary)]" />,
                    onClick: () => setDiagramOpen(true),
                  },
                ]}
              >
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  iconLeft={<Wrench className="h-3.5 w-3.5" />}
                  data-testid="individu-tools-menu"
                >
                  Alat E-PUSK &amp; Sinkron
                </TtdkButton>
              </TtdkDropdown>
            )}

            <TtdkDropdown placement="bottom-end" options={exportOptions}>
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                iconLeft={<Download className="h-3.5 w-3.5" />}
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
              data-testid={`${def.jenis}-open-filter`}
            >
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Filter Lanjutan
              {activeFilterCount > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ttdk-brand-strong)] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </TtdkButton>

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
                    ? 'Cari nomor, pasien, NIK, No Epid, ICD-X, unit…'
                    : 'Cari nomor, minggu, kanal, petugas, unit, wilayah…'
              }
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'draf', 'dikirim'].map((s) => (
              <TtdkChip
                key={s}
                size="sm"
                rounded="full"
                variant={status === s ? 'primary' : 'neutral'}
                appearance={status === s ? 'solid' : 'outline'}
                selected={status === s}
                label={`${s === 'all' ? 'Semua' : STATUS_LABEL[s]} ${s === 'all' ? allCount : byStatus[s] || 0}`}
                onClick={() => {
                  setStatus(s)
                  setPage(1)
                }}
              />
            ))}
          </div>

          {ebs && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span data-testid="ebs-filter-kematian" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={adaKematian ? 'danger' : 'neutral'}
                  appearance={adaKematian ? 'soft' : 'outline'}
                  selected={adaKematian}
                  label="Ada Kematian"
                  onClick={() => {
                    setAdaKematian((v) => !v)
                    setPage(1)
                  }}
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
              <span data-testid="ebs-filter-klb" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={onlyKlb ? 'warning' : 'neutral'}
                  appearance={onlyKlb ? 'soft' : 'outline'}
                  selected={onlyKlb}
                  label="Status KLB"
                  onClick={() => {
                    setOnlyKlb((v) => !v)
                    setPage(1)
                  }}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
            </div>
          )}

          {ibs && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span data-testid="ibs-filter-terlambat" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={onlyTerlambat ? 'warning' : 'neutral'}
                  appearance={onlyTerlambat ? 'soft' : 'outline'}
                  selected={onlyTerlambat}
                  label="Terlambat"
                  onClick={() => {
                    setOnlyTerlambat((v) => !v)
                    setPage(1)
                  }}
                >
                  <Clock className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
              <span data-testid="ibs-filter-alert" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={onlyAdaAlert ? 'danger' : 'neutral'}
                  appearance={onlyAdaAlert ? 'soft' : 'outline'}
                  selected={onlyAdaAlert}
                  label="Ada Alert"
                  onClick={() => {
                    setOnlyAdaAlert((v) => !v)
                    setPage(1)
                  }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
            </div>
          )}

          {ind && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span data-testid="ind-filter-unsynced" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={onlyBelumSinkron ? 'warning' : 'neutral'}
                  appearance={onlyBelumSinkron ? 'soft' : 'outline'}
                  selected={onlyBelumSinkron}
                  label="Belum Sinkron"
                  onClick={() => {
                    setOnlyBelumSinkron((v) => !v)
                    setPage(1)
                  }}
                >
                  <Database className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
              <span data-testid="ind-filter-meninggal" className="inline-flex">
                <TtdkChip
                  size="sm"
                  rounded="full"
                  variant={onlyMeninggal ? 'danger' : 'neutral'}
                  appearance={onlyMeninggal ? 'soft' : 'outline'}
                  selected={onlyMeninggal}
                  label="Meninggal"
                  onClick={() => {
                    setOnlyMeninggal((v) => !v)
                    setPage(1)
                  }}
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                </TtdkChip>
              </span>
            </div>
          )}

          <div className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total:{' '}
            <span className="font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">
              {total.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {hasAnyActiveFilter && (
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
                onClose={() => clearOneChip(c.key)}
              />
            ))}
            <TtdkButton
              type="button"
              variant="danger"
              appearance="ghost"
              size="sm"
              rounded="md"
              onClick={resetAllFilters}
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
                {input && (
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
                  <SortHead
                    field="no_laporan"
                    label={ebs ? 'No EBS / No PE' : ind ? 'Nomor / Epid' : 'Nomor & Kanal'}
                  />
                </TtdkTableHead>
                {ebs ? (
                  <>
                    <TtdkTableHead><SortHead field="tgl_laporan" label="Tgl Laporan" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="unit" label="Unit Pelapor" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="tgl_rumor" label="Tgl Bergejala / Rumor" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="penyakit" label="Penyakit Rumor / Terverifikasi" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="status_kejadian" label="Status Rumor & KLB" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="kasus" label="Kasus / Mati" /></TtdkTableHead>
                    <TtdkTableHead className="whitespace-nowrap">Respon Awal</TtdkTableHead>
                    <TtdkTableHead>Domisili Kasus</TtdkTableHead>
                  </>
                ) : ind ? (
                  <>
                    <TtdkTableHead><SortHead field="nama_pasien" label="Pasien & NIK" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="penyakit" label="Penyakit & Klinis" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="tgl_periksa" label="Tgl Periksa & Periode" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="unit" label="Unit · Wilayah" /></TtdkTableHead>
                    <TtdkTableHead>Sinkron &amp; Upload</TtdkTableHead>
                  </>
                ) : (
                  <>
                    <TtdkTableHead><SortHead field="minggu" label="Periode" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="unit" label="Unit · Wilayah" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="petugas" label="Petugas" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="kasus" label="Kasus / Mati / Lab" /></TtdkTableHead>
                    <TtdkTableHead><SortHead field="kunjungan" label="Kunjungan (X)" /></TtdkTableHead>
                    <TtdkTableHead>Ketepatan &amp; Alert</TtdkTableHead>
                  </>
                )}
                <TtdkTableHead>Status &amp; Riwayat</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const draft = r.status === 'draf'
                const canEditRow = input
                const wk = !ebs && r.tahun && r.minggu ? weeksOf(r.tahun)[r.minggu - 1] : null
                const periode = r.minggu ? (
                  <>
                    <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                      Minggu {r.minggu}/{r.tahun}
                    </span>
                    {wk && (
                      <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{wk.label}</span>
                    )}
                  </>
                ) : (
                  '—'
                )
                const domParts = [r.dom_kecamatan, r.dom_kabkota, r.dom_provinsi].filter(Boolean)
                return (
                  <TtdkTableRow key={r.id}>
                    {input && (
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
                      {ibs && (
                        <div className="mt-1">
                          <TtdkBadge variant={kanalVariant(r.sts_simpan)} appearance="soft" size="sm" rounded="full">
                            {r.sts_simpan || 'Web'}
                          </TtdkBadge>
                        </div>
                      )}
                      {ind && (
                        <div className="mt-0.5 space-y-0.5">
                          {r.no_epid && (
                            <span className="block font-sans text-[10.5px] tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                              Epid: {r.no_epid}
                            </span>
                          )}
                          {r.no_ebs && (
                            <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                              EBS: {r.no_ebs}
                            </TtdkBadge>
                          )}
                        </div>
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
                            <span className="text-[10px] text-[var(--ttdk-text-icon-disabled)]">Gejala:</span> {r.tgl_onset || '—'}
                          </div>
                          <div>
                            <span className="text-[10px] text-[var(--ttdk-text-icon-disabled)]">Rumor:</span> {r.tgl_rumor || '—'}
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
                            <span className="block text-[10px] text-[var(--ttdk-color-green-600)]">✓ Terverifikasi sama</span>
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
                          <span className="mx-1 text-[var(--ttdk-stroke-divider)]">/</span>
                          <span className={(r.kematian ?? 0) > 0 ? 'rounded bg-[var(--ttdk-color-red-100)] px-1.5 py-0.5 font-bold text-[var(--ttdk-text-icon-status-error-strong)]' : 'text-[var(--ttdk-text-icon-secondary)]'}>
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
                                <div className="text-[10px] uppercase text-[var(--ttdk-text-icon-disabled)]">{r.dom_provinsi}</div>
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
                          <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.nama_pasien || '—'}</div>
                          {(r.kelamin || r.umur) && (
                            <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kelamin ? LP[r.kelamin] || r.kelamin : null, r.umur].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          {r.nik && (
                            <span className="block font-sans text-[10.5px] tabular-nums text-[var(--ttdk-text-icon-disabled)]">
                              NIK: {r.nik}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                              {r.penyakit_label || r.penyakit || '—'}
                            </span>
                            {r.icdx && (
                              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                                <span className="font-mono text-[10px]">{r.icdx}</span>
                              </TtdkBadge>
                            )}
                          </div>
                          {r.diagnosa && (
                            <span className="block max-w-[220px] truncate text-[11px] text-[var(--ttdk-text-icon-secondary)]" title={r.diagnosa}>
                              {r.diagnosa}
                            </span>
                          )}
                          {(r.keluhan || r.lama_sakit) && (
                            <span className="block max-w-[220px] truncate text-[10.5px] text-[var(--ttdk-text-icon-disabled)]" title={r.keluhan || ''}>
                              {[r.keluhan, r.lama_sakit].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          {r.status_akhir && (
                            <div className="mt-1">
                              <TtdkBadge
                                variant={r.status_akhir === 'Meninggal' ? 'danger' : r.status_akhir === 'Sehat' ? 'success' : 'warning'}
                                appearance="soft"
                                size="sm"
                                rounded="full"
                              >
                                {r.status_akhir}
                              </TtdkBadge>
                            </div>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="whitespace-nowrap">
                          <div className="font-sans text-xs tabular-nums text-[var(--ttdk-text-icon-primary)]">
                            {r.tgl_periksa || '—'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">{periode}</div>
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.unit || '—'}</div>
                          {r.jenis_unit && (
                            <span className="block text-[10.5px] font-medium text-[var(--ttdk-brand-700,#0d6b67)]">
                              {r.jenis_unit}
                            </span>
                          )}
                          {(r.kecamatan || r.kabkota || r.provinsi) && (
                            <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="flex flex-col items-start gap-1">
                            <TtdkBadge variant={r.synced ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full">
                              <span className="inline-flex items-center gap-1">
                                {r.synced ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                                {r.synced ? 'Tersinkron' : 'Belum Sinkron'}
                              </span>
                            </TtdkBadge>
                            {(r.alert_count ?? 0) > 0 && (
                              <Link href="/dashboard/skdr/tren">
                                <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
                                  {r.alert_count} Alert
                                </TtdkBadge>
                              </Link>
                            )}
                            {r.upload_oleh && (
                              <span className="text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                                {r.upload_oleh}
                                {r.tgl_upload ? ` · ${r.tgl_upload.slice(0, 10)}` : ''}
                              </span>
                            )}
                          </div>
                        </TtdkTableCell>
                      </>
                    ) : (
                      <>
                        <TtdkTableCell className="whitespace-nowrap">{periode}</TtdkTableCell>
                        <TtdkTableCell>
                          <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.unit || '—'}</div>
                          {(r.jenis_unit || r.kelompok) && (
                            <span className="block text-[10.5px] font-medium text-[var(--ttdk-brand-700,#0d6b67)]">
                              {[r.jenis_unit, r.kelompok].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          {(r.kecamatan || r.kabkota || r.provinsi) && (
                            <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kecamatan, r.kabkota, r.provinsi].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-[var(--ttdk-text-icon-primary)]">
                          {r.petugas || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell className="whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.kasus ?? 0}</span>
                          <span className="mx-1 text-[var(--ttdk-stroke-divider)]">/</span>
                          <span className={(r.kematian ?? 0) > 0 ? 'rounded bg-[var(--ttdk-color-red-100)] px-1.5 py-0.5 font-bold text-[var(--ttdk-text-icon-status-error-strong)]' : 'text-[var(--ttdk-text-icon-secondary)]'}>
                            {r.kematian ?? 0}
                          </span>
                          <span className="mx-1 text-[var(--ttdk-stroke-divider)]">/</span>
                          <span className="text-[var(--ttdk-text-icon-secondary)]">{r.lab ?? 0}</span>
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums font-semibold text-[var(--ttdk-text-icon-primary)]">
                          {r.kunjungan != null ? r.kunjungan.toLocaleString('id-ID') : '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="flex flex-col items-start gap-1">
                            <TtdkBadge
                              variant={r.sts_tepat === 'Tidak' ? 'warning' : 'success'}
                              appearance="soft"
                              size="sm"
                              rounded="full"
                            >
                              {r.sts_tepat === 'Tidak' ? 'Terlambat' : 'Tepat Waktu'}
                            </TtdkBadge>
                            <div className="flex flex-wrap items-center gap-1">
                              {(r.alert_belum ?? 0) > 0 && (
                                <Link href="/dashboard/skdr/tren">
                                  <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
                                    {r.alert_belum} belum
                                  </TtdkBadge>
                                </Link>
                              )}
                              {(r.alert_verif ?? 0) > 0 && (
                                <Link href="/dashboard/skdr/tren">
                                  <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                                    {r.alert_verif} verif
                                  </TtdkBadge>
                                </Link>
                              )}
                              {(r.alert_belum ?? 0) === 0 && (r.alert_verif ?? 0) === 0 && (
                                <span className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">Tidak ada alert</span>
                              )}
                            </div>
                          </div>
                        </TtdkTableCell>
                      </>
                    )}

                    <TtdkTableCell>
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-1.5">
                          <TtdkBadge variant={statusVariant(r.status)} appearance="soft" size="sm" rounded="full" dot>
                            {STATUS_LABEL[r.status] || r.status}
                          </TtdkBadge>
                          <TtdkBadge
                            variant={(r.update_count ?? 0) > 0 ? 'info' : 'neutral'}
                            appearance="soft"
                            size="sm"
                            rounded="full"
                          >
                            {(r.update_count ?? 0) > 0 ? `U${r.update_count}` : 'Baru'}
                          </TtdkBadge>
                        </div>
                        <span className={`text-[10.5px] ${r.error_count === 0 ? 'font-medium text-[var(--ttdk-color-green-600)]' : 'text-[var(--ttdk-text-icon-status-warning-strong)]'}`}>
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

      {/* Advanced Search Modal (EBS, IBS, & Individu) */}
      <Modal open={filterOpen} title={`Filter Lanjutan — ${def.title}`} onClose={() => setFilterOpen(false)} maxW="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ebs && (
              <div className="ttdk-form-item sm:col-span-2">
                <TtdkDropdown
                  size="sm"
                  rounded="md"
                  block
                  clearable
                  label="Rentang Tanggal Laporan"
                  optional
                  placeholder="Pilih rentang tanggal (Dari s/d Sampai)…"
                  icon={<CalendarDays className="h-4 w-4 text-[var(--ttdk-text-icon-disabled)]" />}
                  value={draftFilters.tgl_dari || draftFilters.tgl_sampai || undefined}
                  displayValue={
                    draftFilters.tgl_dari || draftFilters.tgl_sampai
                      ? `${draftFilters.tgl_dari || '…'} s/d ${draftFilters.tgl_sampai || '…'}`
                      : undefined
                  }
                  onChange={(val: any) => {
                    if (!val) setDraftFilters((f) => ({ ...f, tgl_dari: '', tgl_sampai: '' }))
                  }}
                  panelContent={({ close }: { close?: () => void }) => (
                    <div className="p-2">
                      <TtdkCalendar
                        range
                        numberOfMonths={2}
                        value={{
                          start: draftFilters.tgl_dari || null,
                          end: draftFilters.tgl_sampai || null,
                        }}
                        onValueChange={(next: any) => {
                          const start = toIsoDate(next?.start)
                          const end = toIsoDate(next?.end)
                          setDraftFilters((f) => ({ ...f, tgl_dari: start, tgl_sampai: end }))
                          if (start && end) close?.()
                        }}
                      />
                    </div>
                  )}
                />
              </div>
            )}

            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Tahun</label>
              <SearchSelect
                options={tahunOpts}
                value={draftFilters.tahun || null}
                placeholder="Semua tahun (2012–2027)…"
                onChange={(v) => setDraftFilters((f) => ({ ...f, tahun: v || '', minggu: '' }))}
              />
            </div>

            {ebs ? (
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">Bulan Laporan</label>
                <SearchSelect
                  options={BULAN_OPTIONS}
                  value={draftFilters.bulan || null}
                  placeholder="Semua bulan…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, bulan: v || '' }))}
                />
              </div>
            ) : (
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">Minggu Epid (1–52)</label>
                <SearchSelect
                  options={mingguOpts}
                  value={draftFilters.minggu || null}
                  placeholder="Semua minggu epid…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, minggu: v || '' }))}
                />
              </div>
            )}

            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Jenis Unit Pelapor</label>
              <SearchSelect
                options={jenisUnitOpts}
                value={draftFilters.jenis_unit || null}
                placeholder="Cari jenis unit…"
                onChange={(v) => setDraftFilters((f) => ({ ...f, jenis_unit: v || '', unit: '' }))}
              />
            </div>

            {ibs && (
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">Kelompok Unit</label>
                <SearchSelect
                  options={kelompokOpts}
                  value={draftFilters.kelompok || null}
                  placeholder="Semua kelompok…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, kelompok: v || '' }))}
                />
              </div>
            )}

            {ibs && (
              <>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Kanal Simpan</label>
                  <SearchSelect
                    options={kanalOpts}
                    value={draftFilters.sts_simpan || null}
                    placeholder="Semua kanal (Web / WA / E-PUSK)…"
                    onChange={(v) => setDraftFilters((f) => ({ ...f, sts_simpan: v || '' }))}
                  />
                </div>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Ketepatan Laporan</label>
                  <SearchSelect
                    options={[
                      { value: 'Ya', label: 'Tepat Waktu' },
                      { value: 'Tidak', label: 'Terlambat' },
                    ]}
                    value={draftFilters.sts_tepat || null}
                    placeholder="Semua ketepatan…"
                    onChange={(v) => setDraftFilters((f) => ({ ...f, sts_tepat: v || '' }))}
                  />
                </div>
              </>
            )}

            {ebs && (
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">Status Kejadian</label>
                <SearchSelect
                  options={statusKejadianOpts}
                  value={draftFilters.status_kejadian || null}
                  placeholder="Semua status kejadian…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, status_kejadian: v || '' }))}
                />
              </div>
            )}

            {ind && (
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">Penyakit Agregat (24 Penyakit)</label>
                <SearchSelect
                  options={ibsPenyakitOpts}
                  value={draftFilters.penyakit || null}
                  placeholder="Cari penyakit agregat…"
                  onChange={(v) => setDraftFilters((f) => ({ ...f, penyakit: v || '' }))}
                />
              </div>
            )}

            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Provinsi</label>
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

            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kab/Kota</label>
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

            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kecamatan</label>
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

            <div className="ttdk-form-item">
              <TtdkInput
                type="text"
                label="Puskesmas / Unit Pelapor"
                size="sm"
                rounded="lg"
                block
                value={draftFilters.unit}
                placeholder="Ketik nama unit / puskesmas / RS…"
                onChange={(e: any) => setDraftFilters((f) => ({ ...f, unit: e.target.value }))}
              />
            </div>

            {ind && (
              <>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Status Akhir Pasien</label>
                  <SearchSelect
                    options={statusAkhirOpts}
                    value={draftFilters.status_akhir || null}
                    placeholder="Semua status akhir…"
                    onChange={(v) => setDraftFilters((f) => ({ ...f, status_akhir: v || '' }))}
                  />
                </div>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Status Sinkronisasi</label>
                  <SearchSelect
                    options={[
                      { value: '1', label: 'Tersinkron ke Agregat' },
                      { value: '0', label: 'Belum Sinkron' },
                    ]}
                    value={draftFilters.synced || null}
                    placeholder="Semua status sinkron…"
                    onChange={(v) => setDraftFilters((f) => ({ ...f, synced: v || '' }))}
                  />
                </div>
              </>
            )}

            {ebs && (
              <>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Penyakit Rumor</label>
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
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Penyakit Terverifikasi</label>
                  <SearchSelect
                    options={penyakitOpts}
                    value={draftFilters.penyakit_terverifikasi || null}
                    placeholder={`Cari dari ${penyakitOpts.length} penyakit…`}
                    onChange={(v) => setDraftFilters((f) => ({ ...f, penyakit_terverifikasi: v || '' }))}
                  />
                </div>
              </>
            )}
          </div>

          {ebs && (
            <TtdkAlert
              variant="info"
              appearance="soft"
              rounded="md"
              description="Catatan: Untuk export Excel dengan filter Tanggal, maksimal rentang adalah 1 bulan (31 hari)."
            />
          )}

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

      <EbsSopModal open={!!sopPenyakit} penyakit={sopPenyakit} onClose={() => setSopPenyakit(null)} />

      {ind && (
        <>
          <UploadEpuskModal open={uploadOpen} onClose={() => setUploadOpen(false)} onImported={load} />
          <SyncAgregatModal open={syncOpen} onClose={() => setSyncOpen(false)} onSynced={load} />
          <DiagramAlurModal open={diagramOpen} onClose={() => setDiagramOpen(false)} />
        </>
      )}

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
            title={`Hapus ${selectedIds.size} laporan ${def.short} yang dipilih?`}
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
