'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Download,
  Droplets,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Filter,
  HeartHandshake,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  School,
  ShieldCheck,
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
import { peFetch } from '@/lib/pe-api'
import {
  JENJANG_SEKOLAH_OPTIONS,
  STATUS_UKS_OPTIONS,
  STATUS_VERIF_PUSKESMAS_OPTIONS,
  type SekolahRecord,
} from '@/lib/program-mbg/reference'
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

interface SekolahSummary {
  total: number
  uks_minimal: number
  uks_aktif: number
  ctps: number
  terverifikasi: number
}

interface SekolahFilters {
  jenjang: string
  npsn: string
  provinsi_id: string
  kabkota_id: string
  kecamatan: string
  nama_sekolah: string
  status_minimal_uks: string
  status_uks_aktif: string
  sarana_ctps: string
  status_verifikasi_puskesmas: string
}

const EMPTY_FILTERS: SekolahFilters = {
  jenjang: '',
  npsn: '',
  provinsi_id: '',
  kabkota_id: '',
  kecamatan: '',
  nama_sekolah: '',
  status_minimal_uks: '',
  status_uks_aktif: '',
  sarana_ctps: '',
  status_verifikasi_puskesmas: '',
}

const csvEsc = (v: unknown) => {
  const s = String(v ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function StatusPill({ v }: { v: string }) {
  if (!v) return <span className="text-xs text-[var(--ttdk-text-icon-disabled)]">N/A</span>
  const good = v === 'Memenuhi' || v === 'Terverifikasi'
  return (
    <TtdkBadge variant={good ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full">
      {v}
    </TtdkBadge>
  )
}

export default function SekolahManager() {
  const { can } = useAuth()
  const geo = useGeo()
  const input = can('pe_input')

  const [rows, setRows] = useState<SekolahRecord[]>([])
  const [summary, setSummary] = useState<SekolahSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [quickVerif, setQuickVerif] = useState<'' | 'Terverifikasi' | 'Tidak Terverifikasi'>('')
  const [filters, setFilters] = useState<SekolahFilters>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<SekolahFilters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  // Add / Edit / View Modal (16 legacy fields)
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<Partial<SekolahRecord>>({})
  const [saving, setSaving] = useState(false)
  const [del, setDel] = useState<SekolahRecord | null>(null)
  const [bulkDelOpen, setBulkDelOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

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
    if (formOpen) {
      if (form.provinsi_id) geo.loadKab(String(form.provinsi_id))
      if (form.kabkota_id) geo.loadKec(String(form.kabkota_id))
    }
  }, [formOpen, form.provinsi_id, form.kabkota_id]) // eslint-disable-line react-hooks/exhaustive-deps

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
      if (quickVerif) qs.set('status_verifikasi_puskesmas', quickVerif)
      for (const [k, v] of Object.entries(filters)) {
        if (v.trim()) qs.set(k, v.trim())
      }
      return qs
    },
    [page, perPage, search, quickVerif, filters],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const j = await peFetch<{ data: SekolahRecord[]; total: number; total_pages: number; summary: SekolahSummary }>(
        `/api/v1/program-mbg/sekolah?${buildQs()}`,
      )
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

  const openAdd = () => {
    setFormMode('add')
    setEditingId(null)
    setForm({
      jenjang: '',
      npsn: '',
      nama_sekolah: '',
      provinsi_id: null,
      provinsi_nama: '',
      kabkota_id: null,
      kabkota_nama: '',
      kecamatan: '',
      status_minimal_uks: '',
      status_uks_aktif: '',
      sarana_ctps: '',
      status_verifikasi_puskesmas: '',
    })
    setFormOpen(true)
  }

  const openEdit = (r: SekolahRecord, mode: 'edit' | 'view') => {
    setFormMode(mode)
    setEditingId(r.id)
    setForm({ ...r })
    setFormOpen(true)
  }

  const saveForm = async () => {
    if (!form.jenjang || !form.provinsi_id || !form.kabkota_id || !form.kecamatan || !form.nama_sekolah?.trim()) {
      toast.warning('Jenjang, Provinsi, Kab/Kota, Kecamatan, dan Nama Sekolah wajib diisi.')
      return
    }
    setSaving(true)
    try {
      if (formMode === 'edit' && editingId) {
        await peFetch(`/api/v1/program-mbg/sekolah/${editingId}`, { method: 'PUT', body: form })
        toast.success(`Data sekolah "${form.nama_sekolah}" diperbarui`)
      } else {
        await peFetch('/api/v1/program-mbg/sekolah', { method: 'POST', body: form })
        toast.success(`Sekolah "${form.nama_sekolah}" berhasil ditambahkan`)
      }
      setFormOpen(false)
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await peFetch(`/api/v1/program-mbg/sekolah/${del.id}`, { method: 'DELETE' })
      toast.success(`Sekolah "${del.nama_sekolah}" dihapus`)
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
          await peFetch(`/api/v1/program-mbg/sekolah/${id}`, { method: 'DELETE' })
          ok++
        } catch {}
      }
      toast.success(`${ok} sekolah berhasil dihapus`)
      setBulkDelOpen(false)
      setSelectedIds(new Set())
      load()
    } finally {
      setDeleting(false)
    }
  }

  const exportCsv = async () => {
    try {
      const j = await peFetch<{ data: SekolahRecord[] }>(`/api/v1/program-mbg/sekolah?${buildQs(1000)}`)
      const items = j.data || rows
      const headers = ['Jenjang', 'NPSN', 'Nama Sekolah', 'Provinsi', 'Kab/Kota', 'Kecamatan', 'Status Minimal UKS', 'Status UKS Aktif', 'Memiliki Sarana CTPS', 'Status Verifikasi Puskesmas']
      const lines = [
        headers.map(csvEsc).join(','),
        ...items.map((r) => [r.jenjang, r.npsn, r.nama_sekolah, r.provinsi_nama, r.kabkota_nama, r.kecamatan, r.status_minimal_uks || 'N/A', r.status_uks_aktif || 'N/A', r.sarana_ctps || 'N/A', r.status_verifikasi_puskesmas || 'N/A'].map(csvEsc).join(',')),
      ]
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `sekolah-mbg-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Export Excel/CSV (${items.length} sekolah) berhasil diunduh`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const jenjangOpts = JENJANG_SEKOLAH_OPTIONS.map((x) => ({ value: x, label: x }))
  const uksOpts = STATUS_UKS_OPTIONS.map((x) => ({ value: x, label: x }))
  const verifOpts = STATUS_VERIF_PUSKESMAS_OPTIONS.map((x) => ({ value: x, label: x }))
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
        eyebrow="Program MBG · Penerima Manfaat"
        title="Sekolah Penerima Program MBG"
        subtitle="Pengelolaan data sekolah sasaran MBG (19 jenjang pendidikan, NPSN, pemadanan wilayah SKDR, status UKS Minimal & Aktif, sarana CTPS, serta verifikasi Puskesmas)."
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
              onClick={() => { setDraftFilters(filters); setFilterOpen(true) }}
              data-testid="sekolah-open-filter"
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
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={openAdd} data-testid="sekolah-add">
                <FilePlus2 className="mr-1.5 h-4 w-4" />
                Tambah Sekolah
              </TtdkButton>
            )}
          </>
        }
      />

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { l: 'Total Sekolah', v: summary?.total, s: 'sasaran terdaftar', Icon: School, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]' },
          { l: 'UKS Minimal', v: summary?.uks_minimal, s: 'memenuhi standar', Icon: HeartHandshake, cls: 'bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]' },
          { l: 'UKS Aktif', v: summary?.uks_aktif, s: 'berjalan aktif', Icon: CheckCircle2, cls: 'bg-[var(--ttdk-color-green-100)] text-[var(--ttdk-color-green-700)]' },
          { l: 'Sarana CTPS', v: summary?.ctps, s: 'cuci tangan pakai sabun', Icon: Droplets, cls: 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]' },
          { l: 'Verifikasi PKM', v: summary?.terverifikasi, s: 'terverifikasi puskesmas', Icon: ShieldCheck, cls: 'bg-[var(--ttdk-color-green-100)] text-[var(--ttdk-color-green-700)]' },
        ].map(({ l, v, s, Icon, cls }) => (
          <TtdkCard key={l} variant="bordered" rounded="md" size="md" className="h-full p-4">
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
        ))}
      </div>

      {/* Toolbar */}
      <div className="skdr-card space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full max-w-sm">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Cari jenjang, NPSN, nama sekolah, wilayah…" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([['', 'Semua'], ['Terverifikasi', 'Terverifikasi PKM'], ['Tidak Terverifikasi', 'Belum Verifikasi']] as const).map(([v, l]) => (
              <TtdkChip
                key={l}
                size="sm"
                rounded="full"
                variant={quickVerif === v ? (v === 'Terverifikasi' ? 'success' : v === 'Tidak Terverifikasi' ? 'warning' : 'primary') : 'neutral'}
                appearance={quickVerif === v ? 'solid' : 'outline'}
                selected={quickVerif === v}
                label={l}
                onClick={() => { setQuickVerif(v); setPage(1) }}
              />
            ))}
          </div>
          <span className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            Total: <span className="font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
          </span>
        </div>

        {input && selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-color-red-200)] bg-[var(--ttdk-color-red-100)] px-3 py-2 text-xs text-[var(--ttdk-text-icon-status-error-strong)]">
            <span className="font-semibold tabular-nums">{selectedIds.size} sekolah dipilih</span>
            <div className="flex gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setSelectedIds(new Set())}>Batal pilih</TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={() => setBulkDelOpen(true)} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>Hapus Terpilih ({selectedIds.size})</TtdkButton>
            </div>
          </div>
        )}
      </div>

      {/* Tabel 12 kolom paritas penuh */}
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
                <TtdkTableHead>Jenjang &amp; NPSN</TtdkTableHead>
                <TtdkTableHead>Nama Sekolah</TtdkTableHead>
                <TtdkTableHead>Wilayah (Provinsi · Kab/Kota · Kec)</TtdkTableHead>
                <TtdkTableHead>UKS Minimal</TtdkTableHead>
                <TtdkTableHead>UKS Aktif</TtdkTableHead>
                <TtdkTableHead>Sarana CTPS</TtdkTableHead>
                <TtdkTableHead>Verifikasi Puskesmas</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => (
                <TtdkTableRow key={r.id}>
                  {input && (
                    <TtdkTableCell>
                      <TtdkCheckbox size="sm" checked={selectedIds.has(r.id)} onChange={(c) => toggleOne(r.id, c)} aria-label={`Pilih ${r.nama_sekolah}`} />
                    </TtdkTableCell>
                  )}
                  <TtdkTableCell>
                    <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">{r.jenjang}</TtdkBadge>
                    <span className="mt-0.5 block font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">{r.npsn || '—'}</span>
                  </TtdkTableCell>
                  <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">{r.nama_sekolah}</TtdkTableCell>
                  <TtdkTableCell>
                    <div className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.provinsi_nama}</div>
                    <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{[r.kabkota_nama, r.kecamatan].filter(Boolean).join(' · ')}</span>
                  </TtdkTableCell>
                  <TtdkTableCell><StatusPill v={r.status_minimal_uks} /></TtdkTableCell>
                  <TtdkTableCell><StatusPill v={r.status_uks_aktif} /></TtdkTableCell>
                  <TtdkTableCell><StatusPill v={r.sarana_ctps} /></TtdkTableCell>
                  <TtdkTableCell><StatusPill v={r.status_verifikasi_puskesmas} /></TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1">
                      <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat" onClick={() => openEdit(r, 'view')}>
                        <Eye className="h-3.5 w-3.5" />
                      </TtdkButton>
                      {input && (
                        <>
                          <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Edit" onClick={() => openEdit(r, 'edit')}>
                            <Pencil className="h-3.5 w-3.5" />
                          </TtdkButton>
                          <TtdkButton type="button" variant="danger" appearance="soft" size="sm" rounded="md" iconOnly title="Hapus" onClick={() => setDel(r)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </>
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

      {/* Filter Lanjutan Modal (10 filter paritas penuh legacy Search Sekolah) */}
      <Modal open={filterOpen} title="Filter Lanjutan — Data Sekolah MBG" onClose={() => setFilterOpen(false)} maxW="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Jenjang (19 opsi)</label>
              <SearchSelect options={jenjangOpts} value={draftFilters.jenjang || null} placeholder="Semua jenjang…" onChange={(v) => setDraftFilters((f) => ({ ...f, jenjang: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="NPSN" value={draftFilters.npsn} onChange={(e: any) => setDraftFilters((f) => ({ ...f, npsn: e.target.value }))} />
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
            <TtdkInput size="sm" rounded="lg" block label="Nama Sekolah" value={draftFilters.nama_sekolah} onChange={(e: any) => setDraftFilters((f) => ({ ...f, nama_sekolah: e.target.value }))} />
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Status Minimal UKS</label>
              <SearchSelect options={uksOpts} value={draftFilters.status_minimal_uks || null} placeholder="Semua…" onChange={(v) => setDraftFilters((f) => ({ ...f, status_minimal_uks: v || '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Status UKS Aktif</label>
              <SearchSelect options={uksOpts} value={draftFilters.status_uks_aktif || null} placeholder="Semua…" onChange={(v) => setDraftFilters((f) => ({ ...f, status_uks_aktif: v || '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Memiliki Sarana CTPS</label>
              <SearchSelect options={uksOpts} value={draftFilters.sarana_ctps || null} placeholder="Semua…" onChange={(v) => setDraftFilters((f) => ({ ...f, sarana_ctps: v || '' }))} />
            </div>
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">Status Verifikasi Puskesmas</label>
              <SearchSelect options={verifOpts} value={draftFilters.status_verifikasi_puskesmas || null} placeholder="Semua…" onChange={(v) => setDraftFilters((f) => ({ ...f, status_verifikasi_puskesmas: v || '' }))} />
            </div>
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

      {/* Modal Tambah / Edit / Lihat Sekolah (16 Field paritas penuh legacy /sekolah/add) */}
      <Modal
        open={formOpen}
        title={formMode === 'add' ? 'Tambah Sekolah Penerima MBG' : formMode === 'edit' ? 'Edit Data Sekolah MBG' : 'Detail Data Sekolah MBG'}
        onClose={() => !saving && setFormOpen(false)}
        maxW="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ttdk-form-item">
              <label className="ttdk-form-label">1. Jenjang <span className="ttdk-form-required">*</span></label>
              <SearchSelect options={jenjangOpts} value={form.jenjang || null} disabled={formMode === 'view'} placeholder="Pilih dari 19 jenjang…" onChange={(v) => setForm((f) => ({ ...f, jenjang: v || '' }))} />
            </div>
            <TtdkInput size="sm" rounded="lg" block label="2. NPSN" optional disabled={formMode === 'view'} value={form.npsn || ''} placeholder="8 digit NPSN…" onChange={(e: any) => setForm((f) => ({ ...f, npsn: e.target.value }))} />
          </div>

          {formMode !== 'add' && form.mbg_provinsi && (
            <TtdkCard variant="bordered" size="sm" rounded="md" title="A. Data Lokasi Asli dari Server MBG (Hanya Baca)">
              <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">3–4. Provinsi</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{form.mbg_provinsi} ({form.mbg_kode_prov || '—'})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">5–6. Kabupaten</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{form.mbg_kabupaten} ({form.mbg_kode_kab || '—'})</dd></div>
                <div><dt className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">7–8. Kecamatan</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{form.mbg_kecamatan} ({form.mbg_kode_kec || '—'})</dd></div>
              </dl>
            </TtdkCard>
          )}

          <TtdkCard variant="bordered" size="sm" rounded="md" title="B. Lokasi Sinkronisasi SKDR & Identitas Sekolah">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">9. Provinsi <span className="ttdk-form-required">*</span></label>
                <SearchSelect
                  options={geo.provinces || []}
                  value={form.provinsi_id ? String(form.provinsi_id) : null}
                  disabled={formMode === 'view'}
                  onOpen={geo.loadProvinces}
                  onChange={(v, o) => setForm((f) => ({ ...f, provinsi_id: v ? Number(v) : null, provinsi_nama: o?.label || '', kabkota_id: null, kabkota_nama: '', kecamatan: '' }))}
                />
              </div>
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">10. Kab/Kota <span className="ttdk-form-required">*</span></label>
                <SearchSelect
                  options={form.provinsi_id ? geo.kab[String(form.provinsi_id)] || [] : []}
                  value={form.kabkota_id ? String(form.kabkota_id) : null}
                  disabled={formMode === 'view' || !form.provinsi_id}
                  onOpen={() => form.provinsi_id && geo.loadKab(String(form.provinsi_id))}
                  onChange={(v, o) => setForm((f) => ({ ...f, kabkota_id: v ? Number(v) : null, kabkota_nama: o?.label || '', kecamatan: '' }))}
                />
              </div>
              <div className="ttdk-form-item">
                <label className="ttdk-form-label">11. Kecamatan <span className="ttdk-form-required">*</span></label>
                <SearchSelect
                  options={form.kabkota_id ? geo.kec[String(form.kabkota_id)] || [] : []}
                  value={form.kecamatan || null}
                  disabled={formMode === 'view' || !form.kabkota_id}
                  onOpen={() => form.kabkota_id && geo.loadKec(String(form.kabkota_id))}
                  onChange={(v, o) => setForm((f) => ({ ...f, kecamatan: o?.label || v || '' }))}
                />
              </div>
              <TtdkInput size="sm" rounded="lg" block label="12. Nama Sekolah" required disabled={formMode === 'view'} value={form.nama_sekolah || ''} placeholder="Contoh: SDN 1 Sukamaju" onChange={(e: any) => setForm((f) => ({ ...f, nama_sekolah: e.target.value }))} />
            </div>
          </TtdkCard>

          <TtdkCard variant="bordered" size="sm" rounded="md" title="C. Data Status UKS, CTPS & Verifikasi Puskesmas">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([
                ['status_minimal_uks', '13. Status Minimal UKS', STATUS_UKS_OPTIONS],
                ['status_uks_aktif', '14. Status UKS Aktif', STATUS_UKS_OPTIONS],
                ['sarana_ctps', '15. Memiliki Sarana CTPS', STATUS_UKS_OPTIONS],
                ['status_verifikasi_puskesmas', '16. Status Verifikasi Puskesmas', STATUS_VERIF_PUSKESMAS_OPTIONS],
              ] as const).map(([key, label, opts]) => (
                <div key={key} className="ttdk-form-item">
                  <label className="ttdk-form-label">{label}</label>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {opts.map((o) => {
                      const on = form[key] === o
                      const good = o === 'Memenuhi' || o === 'Terverifikasi'
                      return (
                        <TtdkChip
                          key={o}
                          size="sm"
                          rounded="md"
                          variant={on ? (good ? 'success' : 'warning') : 'neutral'}
                          appearance={on ? 'solid' : 'outline'}
                          selected={on}
                          disabled={formMode === 'view'}
                          label={o}
                          onClick={() => formMode !== 'view' && setForm((f) => ({ ...f, [key]: on ? '' : o }))}
                        />
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </TtdkCard>

          <div className="flex justify-end gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setFormOpen(false)} disabled={saving}>
              Tutup
            </TtdkButton>
            {formMode !== 'view' && (
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" loading={saving} onClick={saveForm}>
                {formMode === 'add' ? 'Simpan Sekolah' : 'Simpan Perubahan'}
              </TtdkButton>
            )}
          </div>
        </div>
      </Modal>

      <Modal open={!!del} title="Hapus Sekolah" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert variant="danger" appearance="soft" rounded="md" title={`Hapus "${del.nama_sekolah}"?`} description="Data sekolah disembunyikan dari daftar (soft delete)." />
            <div className="flex justify-end gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setDel(null)} disabled={deleting}>Batal</TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>Hapus</TtdkButton>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={bulkDelOpen} title="Hapus Sekolah Terpilih" onClose={() => !deleting && setBulkDelOpen(false)}>
        <div className="space-y-4">
          <TtdkAlert variant="danger" appearance="soft" rounded="md" title={`Hapus ${selectedIds.size} sekolah terpilih?`} description="Data sekolah disembunyikan dari daftar." />
          <div className="flex justify-end gap-2">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => setBulkDelOpen(false)} disabled={deleting}>Batal</TtdkButton>
            <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doBulkDelete} loading={deleting} iconLeft={<Trash2 className="h-3.5 w-3.5" />}>Hapus {selectedIds.size} Sekolah</TtdkButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
