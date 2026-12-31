'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileUp,
  Filter,
  MapPin,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Warehouse,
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
import { JENIS_SPPG_OPTIONS, type SppgRecord } from '@/lib/program-mbg/reference'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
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

interface SppgSummary {
  provinsi: number
  kabkota: number
  kecamatan: number
  total_sppg: number
  slhs: number
}

interface SppgFilters {
  jenis_sppg: string
  kode_sppg: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  nama_sppg: string
  alamat_sppg: string
  ka_sppg: string
  nama_yayasan: string
  alamat_yayasan: string
  status_sppg: string
  tgl_operasional: string
  status_slhs: string
}

const EMPTY_FILTERS: SppgFilters = {
  jenis_sppg: '',
  kode_sppg: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  nama_sppg: '',
  alamat_sppg: '',
  ka_sppg: '',
  nama_yayasan: '',
  alamat_yayasan: '',
  status_sppg: '',
  tgl_operasional: '',
  status_slhs: '',
}

const csvEsc = (v: unknown) => {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function SppgManager() {
  const { can } = useAuth()
  const geo = useGeo()
  const input = can('pe_input')

  const [rows, setRows] = useState<SppgRecord[]>([])
  const [summary, setSummary] = useState<SppgSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [slhsChip, setSlhsChip] = useState<'' | 'Ya' | 'Tidak'>('')
  const [filters, setFilters] = useState<SppgFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<SppgFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // Edit / View modal (all 22 legacy SPPG fields)
  const [activeRec, setActiveRec] = useState<SppgRecord | null>(null)
  const [viewOnly, setViewOnly] = useState(false)
  const [editProvId, setEditProvId] = useState<string | null>(null)
  const [editProvNama, setEditProvNama] = useState('')
  const [editKabId, setEditKabId] = useState<string | null>(null)
  const [editKabNama, setEditKabNama] = useState('')
  const [editKec, setEditKec] = useState<string | null>(null)
  const [editSlhs, setEditSlhs] = useState<'Ya' | 'Tidak' | ''>('')
  const [editCert, setEditCert] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const certRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    geo.loadProvinces()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (filterOpen) {
      if (draftFilters.provinsi_id) geo.loadKab(draftFilters.provinsi_id)
      if (draftFilters.kabkota_id) geo.loadKec(draftFilters.kabkota_id)
    }
  }, [filterOpen, draftFilters.provinsi_id, draftFilters.kabkota_id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeRec) {
      if (editProvId) geo.loadKab(editProvId)
      if (editKabId) geo.loadKec(editKabId)
    }
  }, [activeRec, editProvId, editKabId]) // eslint-disable-line react-hooks/exhaustive-deps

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
      if (search.trim()) qs.set('search', search.trim())
      if (slhsChip) qs.set('status_slhs', slhsChip)
      for (const [k, v] of Object.entries(filters)) {
        if (v.trim()) qs.set(k, v.trim())
      }
      return qs
    },
    [page, perPage, search, slhsChip, filters],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const j = await peFetch<{ data: SppgRecord[]; total: number; total_pages: number; summary: SppgSummary }>(
        `/api/v1/program-mbg/sppg?${buildQs()}`,
      )
      setRows(j.data || [])
      setTotal(j.total || 0)
      setTotalPages(j.total_pages || 1)
      setSummary(j.summary || null)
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

  const openModal = (r: SppgRecord, ro: boolean) => {
    setActiveRec(r)
    setViewOnly(ro)
    setEditProvId(r.provinsi_id ? String(r.provinsi_id) : null)
    setEditProvNama(r.provinsi_nama || '')
    setEditKabId(r.kabkota_id ? String(r.kabkota_id) : null)
    setEditKabNama(r.kabkota_nama || '')
    setEditKec(r.kecamatan || null)
    setEditSlhs(r.status_slhs || '')
    setEditCert(r.sertifikat_nama || null)
  }

  const saveEdit = async () => {
    if (!activeRec) return
    if (!editProvId || !editKabId || !editKec) {
      toast.warning('Provinsi, Kab/Kota, dan Kecamatan sinkronisasi SKDR wajib diisi.')
      return
    }
    setSaving(true)
    try {
      await peFetch(`/api/v1/program-mbg/sppg/${activeRec.id}`, {
        method: 'PUT',
        body: {
          provinsi_id: Number(editProvId),
          provinsi_nama: editProvNama,
          kabkota_id: Number(editKabId),
          kabkota_nama: editKabNama,
          kecamatan: editKec,
          status_slhs: editSlhs,
          sertifikat_nama: editCert,
        },
      })
      toast.success(`Data SPPG ${activeRec.nama_sppg} diperbarui`)
      setActiveRec(null)
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const exportCsv = async () => {
    try {
      const j = await peFetch<{ data: SppgRecord[] }>(`/api/v1/program-mbg/sppg?${buildQs(1000)}`)
      const items = j.data || rows
      const headers = ['Jenis SPPG', 'Kode SPPG', 'Nama SPPG', 'Nama Yayasan', 'Provinsi', 'Kab/Kota', 'Kecamatan', 'Kepala SPPG', 'Status SPPG', 'Tanggal Operasional', 'Status SLHS', 'Sertifikat']
      const lines = [
        headers.map(csvEsc).join(','),
        ...items.map((r) => [r.jenis_sppg, r.kode_sppg, r.nama_sppg, r.nama_yayasan, r.provinsi_nama, r.kabkota_nama, r.kecamatan, r.ka_sppg, r.status_sppg, r.tgl_operasional, r.status_slhs || 'Belum', r.sertifikat_nama || ''].map(csvEsc).join(',')),
      ]
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `direktori-sppg-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Export Excel/CSV (${items.length} SPPG) berhasil diunduh`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const jenisOpts = JENIS_SPPG_OPTIONS.map((x) => ({ value: x, label: x }))

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Program MBG · Direktori Unit"
        title="SPPG — Satuan Pelayanan Pemenuhan Gizi"
        subtitle="Daftar unit SPPG tersinkron dari server MBG beserta pemadanan wilayah SKDR, status sertifikasi SLHS, dan unggah sertifikat SLHS."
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
              data-testid="sppg-open-filter"
            >
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Filter Lanjutan
              {activeFilterCount > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ttdk-brand-strong)] px-1 text-[10px] font-bold text-[var(--ttdk-text-icon-stay-white)]">
                  {activeFilterCount}
                </span>
              )}
            </TtdkButton>
          </>
        }
      />

      {/* 5 KPI Cards (paritas legacy: Provinsi, Kab/Kota, Kecamatan, Total SPPG, SLHS) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { l: 'Provinsi', v: summary?.provinsi, s: 'tersebar nasional', Icon: MapPin, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]', onClick: () => setSlhsChip('') },
          { l: 'Kab / Kota', v: summary?.kabkota, s: 'cakupan kabupaten', Icon: MapPin, cls: 'bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]', onClick: () => setSlhsChip('') },
          { l: 'Kecamatan', v: summary?.kecamatan, s: 'cakupan kecamatan', Icon: MapPin, cls: 'bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]', onClick: () => setSlhsChip('') },
          { l: 'Total SPPG', v: summary?.total_sppg, s: 'unit tersinkron', Icon: Warehouse, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]', onClick: () => setSlhsChip('') },
          { l: 'Sudah SLHS', v: summary?.slhs, s: 'bersertifikat higiene', Icon: ShieldCheck, cls: 'bg-[var(--ttdk-color-green-100)] text-[var(--ttdk-color-green-700)]', onClick: () => { setSlhsChip('Ya'); setPage(1) } },
        ].map(({ l, v, s, Icon, cls, onClick }) => (
          <button key={l} type="button" onClick={onClick} className="h-full text-left">
            <TtdkCard variant="bordered" rounded="md" size="md" hoverable className="h-full p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">{l}</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{v === undefined ? '—' : v.toLocaleString('id-ID')}</p>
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
      <div className="skdr-card flex flex-wrap items-center gap-2.5 p-3">
        <div className="w-full max-w-sm">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Cari kode, nama SPPG, yayasan, kepala SPPG, wilayah…" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([['', 'Semua'], ['Ya', 'Sudah SLHS'], ['Tidak', 'Belum SLHS']] as const).map(([v, l]) => (
            <TtdkChip
              key={l}
              size="sm"
              rounded="full"
              variant={slhsChip === v ? (v === 'Ya' ? 'success' : v === 'Tidak' ? 'warning' : 'primary') : 'neutral'}
              appearance={slhsChip === v ? 'solid' : 'outline'}
              selected={slhsChip === v}
              label={l}
              onClick={() => { setSlhsChip(v); setPage(1) }}
            />
          ))}
        </div>
        <span className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
          Total: <span className="font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
        </span>
      </div>

      {/* Tabel */}
      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>Jenis &amp; Kode SPPG</TtdkTableHead>
                <TtdkTableHead>Nama SPPG &amp; Yayasan</TtdkTableHead>
                <TtdkTableHead>Wilayah (Sinkron SKDR)</TtdkTableHead>
                <TtdkTableHead>Kepala SPPG</TtdkTableHead>
                <TtdkTableHead>Operasional</TtdkTableHead>
                <TtdkTableHead>Status SLHS</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => (
                <TtdkTableRow key={r.id}>
                  <TtdkTableCell>
                    <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">{r.jenis_sppg}</TtdkBadge>
                    <span className="mt-1 block font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">{r.kode_sppg}</span>
                  </TtdkTableCell>
                  <TtdkTableCell className="max-w-[260px]">
                    <div className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.nama_sppg}</div>
                    <span className="block truncate text-[10.5px] text-[var(--ttdk-text-icon-secondary)]" title={r.nama_yayasan}>{r.nama_yayasan}</span>
                  </TtdkTableCell>
                  <TtdkTableCell className="max-w-[220px]">
                    <div className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.provinsi_nama}</div>
                    <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{[r.kabkota_nama, r.kecamatan].filter(Boolean).join(' · ')}</span>
                  </TtdkTableCell>
                  <TtdkTableCell className="text-xs text-[var(--ttdk-text-icon-primary)]">{r.ka_sppg || '—'}</TtdkTableCell>
                  <TtdkTableCell className="whitespace-nowrap text-xs tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                    <div>{r.tgl_operasional || '—'}</div>
                    <span className="block text-[10.5px] text-[var(--ttdk-color-green-600)]">{r.status_sppg}</span>
                  </TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge variant={r.status_slhs === 'Ya' ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full" dot>
                      {r.status_slhs === 'Ya' ? 'Ya (SLHS)' : 'Belum SLHS'}
                    </TtdkBadge>
                    {r.sertifikat_nama && <span className="mt-0.5 block text-[10px] text-[var(--ttdk-text-icon-disabled)]">{r.sertifikat_nama}</span>}
                  </TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1">
                      <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat detail" onClick={() => openModal(r, true)}>
                        <Eye className="h-3.5 w-3.5" />
                      </TtdkButton>
                      {input && (
                        <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Edit sinkronisasi & SLHS" onClick={() => openModal(r, false)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </TtdkButton>
                      )}
                    </div>
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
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

      {/* Modal Filter Lanjutan (12 filter paritas penuh legacy Search Sppg) */}
      <Modal open={filterOpen} title="Filter Lanjutan — Direktori SPPG" onClose={() => setFilterOpen(false)} maxW="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Jenis SPPG (9 opsi)</label>
              <SearchSelect options={jenisOpts} value={draftFilters.jenis_sppg || null} placeholder="Semua jenis SPPG…" onChange={(v) => setDraftFilters((f) => ({ ...f, jenis_sppg: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="Kode SPPG" value={draftFilters.kode_sppg} onChange={(e: any) => setDraftFilters((f) => ({ ...f, kode_sppg: e.target.value }))} />
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Provinsi</label>
              <SearchSelect options={geo.provinces || []} value={draftFilters.provinsi_id || null} placeholder="Cari provinsi…" onOpen={geo.loadProvinces} onChange={(v) => setDraftFilters((f) => ({ ...f, provinsi_id: v || '', kabkota_id: '', kecamatan: '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kab/Kota</label>
              <SearchSelect options={geo.kab[draftFilters.provinsi_id || 'all'] || []} value={draftFilters.kabkota_id || null} placeholder="Cari kab/kota…" onOpen={() => geo.loadKab(draftFilters.provinsi_id || 'all')} onChange={(v) => setDraftFilters((f) => ({ ...f, kabkota_id: v || '', kecamatan: '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Kecamatan</label>
              <SearchSelect options={draftFilters.kabkota_id ? geo.kec[draftFilters.kabkota_id] || [] : []} disabled={!draftFilters.kabkota_id} disabledHint="Pilih Kab/Kota dulu" value={draftFilters.kecamatan || null} placeholder="Cari kecamatan…" onOpen={() => draftFilters.kabkota_id && geo.loadKec(draftFilters.kabkota_id)} onChange={(v) => setDraftFilters((f) => ({ ...f, kecamatan: v || '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Status SLHS</label>
              <SearchSelect options={[{ value: 'Ya', label: 'Ya (Sudah SLHS)' }, { value: 'Tidak', label: 'Tidak (Belum SLHS)' }]} value={draftFilters.status_slhs || null} placeholder="Semua status SLHS…" onChange={(v) => setDraftFilters((f) => ({ ...f, status_slhs: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="Nama SPPG" value={draftFilters.nama_sppg} onChange={(e: any) => setDraftFilters((f) => ({ ...f, nama_sppg: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Alamat SPPG" value={draftFilters.alamat_sppg} onChange={(e: any) => setDraftFilters((f) => ({ ...f, alamat_sppg: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Kepala SPPG" value={draftFilters.ka_sppg} onChange={(e: any) => setDraftFilters((f) => ({ ...f, ka_sppg: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Nama Yayasan" value={draftFilters.nama_yayasan} onChange={(e: any) => setDraftFilters((f) => ({ ...f, nama_yayasan: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Alamat Yayasan" value={draftFilters.alamat_yayasan} onChange={(e: any) => setDraftFilters((f) => ({ ...f, alamat_yayasan: e.target.value }))} />
            <TtdkInput size="sm" rounded="lg" block label="Status SPPG / Tgl Operasional" value={draftFilters.status_sppg} placeholder="mis. Beroperasi…" onChange={(e: any) => setDraftFilters((f) => ({ ...f, status_sppg: e.target.value }))} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setDraftFilters(EMPTY_FILTERS)} iconLeft={<RotateCcw className="h-3.5 w-3.5" />}>Bersihkan Filter</TtdkButton>
            <div className="flex gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setFilterOpen(false)}>Tutup</TtdkButton>
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={() => { setFilters(draftFilters); setPage(1); setFilterOpen(false) }}>Terapkan Filter</TtdkButton>
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal Edit / Detail SPPG (22 Field paritas penuh legacy /sppg/edit/{id}) */}
      <Modal open={!!activeRec} title={viewOnly ? 'Detail Data SPPG' : 'Edit Sinkronisasi Wilayah & SLHS SPPG'} onClose={() => !saving && setActiveRec(null)} maxW="max-w-3xl">
        {activeRec && (
          <div className="space-y-4">
            <TtdkAlert
              variant="info"
              appearance="soft"
              rounded="md"
              title={`${activeRec.nama_sppg} (${activeRec.kode_sppg})`}
              description="Data inti SPPG & lokasi asli disinkronkan dari server MBG (hanya baca). Petugas dapat memperbarui pemadanan wilayah SKDR, Status SLHS, dan mengunggah Sertifikat SLHS."
            />

            {/* A. Data Lokasi Asli dari Server MBG (field 1-10 & 14-20, read-only) */}
            <TtdkCard variant="bordered" size="sm" rounded="md" title="A. Data Asli dari Server MBG (Hanya Baca)">
              <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">1. Jenis SPPG</dt><dd className="font-semibold text-[var(--ttdk-text-icon-primary)]">{activeRec.jenis_sppg}</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">2. Kode SPPG</dt><dd className="font-mono font-semibold text-[var(--ttdk-text-icon-primary)]">{activeRec.kode_sppg}</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">3–4. Provinsi Asli (Kode)</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.mbg_provinsi} ({activeRec.mbg_kode_prov})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">5–6. Kabupaten Asli (Kode)</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.mbg_kabupaten} ({activeRec.mbg_kode_kab})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">7–8. Kecamatan Asli (Kode)</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.mbg_kecamatan} ({activeRec.mbg_kode_kec})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">9–10. Kelurahan Asli (Kode)</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.mbg_kelurahan} ({activeRec.mbg_kode_kel})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">15. Alamat SPPG</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.alamat_sppg}</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">16. Kepala SPPG</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.ka_sppg}</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">17–18. Yayasan &amp; Alamat</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.nama_yayasan} · {activeRec.alamat_yayasan}</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">19–20. Status &amp; Tgl Operasional</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{activeRec.status_sppg} · {activeRec.tgl_operasional}</dd></div>
              </dl>
            </TtdkCard>

            {/* B. Data Lokasi Hasil Sinkronisasi SKDR & SLHS (field 11-13, 21-22, editable) */}
            <TtdkCard variant="bordered" size="sm" rounded="md" title="B. Sinkronisasi Wilayah SKDR & Sertifikasi SLHS">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Provinsi SKDR <span className="ttdk-form-required">*</span></label>
                  <SearchSelect
                    options={geo.provinces || []}
                    value={editProvId}
                    disabled={viewOnly}
                    onOpen={geo.loadProvinces}
                    onChange={(v, o) => { setEditProvId(v); setEditProvNama(o?.label || ''); setEditKabId(null); setEditKabNama(''); setEditKec(null) }}
                  />
                </div>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Kab/Kota SKDR <span className="ttdk-form-required">*</span></label>
                  <SearchSelect
                    options={editProvId ? geo.kab[editProvId] || [] : []}
                    value={editKabId}
                    disabled={viewOnly || !editProvId}
                    onOpen={() => editProvId && geo.loadKab(editProvId)}
                    onChange={(v, o) => { setEditKabId(v); setEditKabNama(o?.label || ''); setEditKec(null) }}
                  />
                </div>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">Kecamatan SKDR <span className="ttdk-form-required">*</span></label>
                  <SearchSelect
                    options={editKabId ? geo.kec[editKabId] || [] : []}
                    value={editKec}
                    disabled={viewOnly || !editKabId}
                    onOpen={() => editKabId && geo.loadKec(editKabId)}
                    onChange={(v, o) => setEditKec(o?.label || v)}
                  />
                </div>
                <div className="ttdk-form-item">
                  <label className="ttdk-form-label">21. Status SLHS</label>
                  <div className="flex gap-1.5 pt-1">
                    {(['Ya', 'Tidak'] as const).map((opt) => (
                      <TtdkChip
                        key={opt}
                        size="sm"
                        rounded="md"
                        variant={editSlhs === opt ? (opt === 'Ya' ? 'success' : 'danger') : 'neutral'}
                        appearance={editSlhs === opt ? 'solid' : 'outline'}
                        selected={editSlhs === opt}
                        disabled={viewOnly}
                        label={opt === 'Ya' ? 'Ya (Memiliki SLHS)' : 'Tidak'}
                        onClick={() => !viewOnly && setEditSlhs(opt)}
                      />
                    ))}
                  </div>
                </div>
                <div className="ttdk-form-item sm:col-span-2">
                  <label className="ttdk-form-label">22. Sertifikat SLHS <span className="ttdk-form-optional">(Opsional)</span></label>
                  <div className="flex flex-wrap items-center gap-2 rounded-[var(--ttdk-radius-sm)] border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)] px-3 py-2 text-xs">
                    <span className="min-w-0 flex-1 truncate text-[var(--ttdk-text-icon-primary)]">
                      {editCert ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ttdk-color-green-600)]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {editCert}
                        </span>
                      ) : (
                        <span className="text-[var(--ttdk-text-icon-disabled)]">Belum ada file sertifikat diunggah</span>
                      )}
                    </span>
                    {!viewOnly && (
                      <>
                        <input
                          ref={certRef}
                          type="file"
                          hidden
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) {
                              setEditCert(f.name)
                              toast.success(`File "${f.name}" siap disimpan`)
                            }
                            e.target.value = ''
                          }}
                        />
                        <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => certRef.current?.click()} iconLeft={<FileUp className="h-3.5 w-3.5" />}>
                          Pilih File Sertifikat
                        </TtdkButton>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </TtdkCard>

            <div className="flex items-center justify-between border-t border-[var(--ttdk-stroke-subtle)] pt-3 text-[11px] text-[var(--ttdk-text-icon-disabled)]">
              <span>Dibuat oleh: {activeRec.created_by_name} · {activeRec.created_at}</span>
              <div className="flex gap-2">
                <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setActiveRec(null)} disabled={saving}>
                  Tutup
                </TtdkButton>
                {!viewOnly && (
                  <TtdkButton type="button" variant="primary" size="sm" rounded="md" loading={saving} onClick={saveEdit}>
                    Simpan Perubahan
                  </TtdkButton>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
