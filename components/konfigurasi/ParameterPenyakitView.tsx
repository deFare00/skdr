'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Download,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import Modal from '@/components/Modal'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkCheckbox,
  TtdkDropdown,
  TtdkInput,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'
import {
  buildSeedPenyakitRows,
  exportPenyakitRowsToCsv,
  formatDenominator,
  formatTriStateLabel,
  loadPenyakitParameterRows,
  savePenyakitParameterRows,
  sortPenyakitRows,
  type PenyakitParameterRow,
  type SortDir,
  type SortKey,
  type TriStateChoice,
} from '@/lib/parameter-penyakit'

type StatusTab = 'all' | 'active' | 'inactive'

export default function ParameterPenyakitView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const highlightCode = (searchParams.get('highlight') || '').trim()

  const [rows, setRows] = useState<PenyakitParameterRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [sortKey, setSortKey] = useState<SortKey>('urut')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTargets, setDeleteTargets] = useState<PenyakitParameterRow[]>([])

  const loadData = useCallback(async (forceResetFromIbs = false) => {
    setLoading(true)
    setError(null)
    try {
      const nextRows = await loadPenyakitParameterRows(forceResetFromIbs)
      setRows(nextRows)
      setSelectedIds([])

      if (forceResetFromIbs) {
        await savePenyakitParameterRows(nextRows)
        ttdkToast.success('Daftar parameter penyakit dikembalikan ke standar IBS.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Data parameter penyakit belum berhasil dimuat. Silakan muat ulang halaman.'
      )
      setRows((prev) => (prev.length > 0 ? prev : buildSeedPenyakitRows(null)))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Auto-jump to the newly saved disease page when redirected back with ?highlight=...
  useEffect(() => {
    if (!highlightCode || rows.length === 0) return
    const sorted = sortPenyakitRows(rows, sortKey, sortDir)
    const idx = sorted.findIndex(
      (r) =>
        r.id.toLowerCase() === highlightCode.toLowerCase() ||
        r.code.toLowerCase() === highlightCode.toLowerCase()
    )
    if (idx >= 0) {
      setPage(Math.floor(idx / perPage) + 1)
    }
  }, [highlightCode, perPage, rows, sortDir, sortKey])

  const persistRows = useCallback(
    async (nextRows: PenyakitParameterRow[], successMessage: string) => {
      const prevRows = rows
      setRows(nextRows)
      setSaving(true)
      try {
        await savePenyakitParameterRows(nextRows)
        ttdkToast.success(successMessage)
        return true
      } catch (err) {
        setRows(prevRows)
        ttdkToast.error(
          err instanceof Error
            ? err.message
            : 'Perubahan belum berhasil disimpan. Periksa hak akses Tata Kelola Anda.'
        )
        return false
      } finally {
        setSaving(false)
      }
    },
    [rows]
  )

  const counts = useMemo(() => {
    const active = rows.filter((r) => r.aktif_status === 'ya').length
    const inactive = rows.filter((r) => r.aktif_status !== 'ya').length
    return { all: rows.length, active, inactive }
  }, [rows])

  const effectiveQuery = (searchInput || appliedSearch).trim().toLowerCase()

  const filteredRows = useMemo(() => {
    const filtered = rows.filter((r) => {
      if (statusTab === 'active' && r.aktif_status !== 'ya') return false
      if (statusTab === 'inactive' && r.aktif_status === 'ya') return false
      if (!effectiveQuery) return true
      return [r.code, r.kode_sms, r.nama_penyakit, r.title, r.type_alert, String(r.urut)]
        .join(' ')
        .toLowerCase()
        .includes(effectiveQuery)
    })
    return sortPenyakitRows(filtered, sortKey, sortDir)
  }, [rows, statusTab, effectiveQuery, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / perPage))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * perPage
    return filteredRows.slice(start, start + perPage)
  }, [filteredRows, safePage, perPage])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const pageSelectedCount = pageRows.filter((r) => selectedSet.has(r.id)).length
  const allPageSelected = pageRows.length > 0 && pageSelectedCount === pageRows.length
  const somePageSelected = pageSelectedCount > 0 && pageSelectedCount < pageRows.length

  const toggleSelectAllPage = (checked: boolean) => {
    const pageIds = new Set(pageRows.map((r) => r.id))
    setSelectedIds((prev) => {
      if (checked) return Array.from(new Set([...prev, ...pageIds]))
      return prev.filter((id) => !pageIds.has(id))
    })
  }

  const toggleRowSelection = (id: string, checked: boolean) => {
    setSelectedIds((prev) => (checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id)))
  }

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ttdk-text-icon-disabled)]" />
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
    )
  }

  const navigateAdd = () => {
    router.push('/konfigurasi/parameter/umum/penyakit/tambah')
  }

  const navigateEdit = (row: PenyakitParameterRow) => {
    router.push(`/konfigurasi/parameter/umum/penyakit/edit?code=${encodeURIComponent(row.id)}`)
  }

  const handleRowAction = async (row: PenyakitParameterRow, action: string | number) => {
    if (action === 'edit') {
      navigateEdit(row)
      return
    }
    if (action === 'toggle') {
      const nextStatus: TriStateChoice = row.aktif_status === 'ya' ? 'tidak' : 'ya'
      const nextRows = rows.map((r) =>
        r.id === row.id ? { ...r, aktif: nextStatus === 'ya', aktif_status: nextStatus } : r
      )
      await persistRows(
        nextRows,
        `${row.nama_penyakit} ${nextStatus === 'ya' ? 'diaktifkan' : 'dinonaktifkan'}.`
      )
      return
    }
    if (action === 'delete') {
      setDeleteTargets([row])
    }
  }

  const handleConfirmDelete = async () => {
    if (deleteTargets.length === 0) return
    const removeIds = new Set(deleteTargets.map((t) => t.id))
    const nextRows = rows.filter((r) => !removeIds.has(r.id))
    const ok = await persistRows(
      nextRows,
      `${deleteTargets.length} parameter penyakit berhasil dihapus.`
    )
    if (ok) {
      setSelectedIds((prev) => prev.filter((id) => !removeIds.has(id)))
      setDeleteTargets([])
    }
  }

  const handlePrintAction = (action?: string | number) => {
    if (action === 'print') {
      window.print()
      return
    }
    if (action === 'csv') {
      exportPenyakitRowsToCsv(filteredRows)
      ttdkToast.success('File CSV parameter penyakit berhasil diunduh.')
      return
    }
    if (action === 'reload') {
      loadData(false)
      return
    }
    if (action === 'reset') {
      loadData(true)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedSearch(searchInput)
    setPage(1)
  }

  const handleBulkDeleteOpen = () => {
    const targets = rows.filter((r) => selectedSet.has(r.id))
    if (targets.length === 0) return
    setDeleteTargets(targets)
  }

  const startIndex = filteredRows.length === 0 ? 0 : (safePage - 1) * perPage + 1
  const endIndex = Math.min(safePage * perPage, filteredRows.length)

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum"
        title="Penyakit"
        subtitle="Daftar parameter penyakit SKDR mencakup Code, Kode SMS, Title laporan, Denominator, urutan tampil, dan status aktif."
      />

      {error && (
        <TtdkAlert
          variant="warning"
          appearance="soft"
          rounded="md"
          title="Perhatian Sinkronisasi Data"
          description={error}
        />
      )}

      {/* Top Action Toolbar: Tambah, Hapus, Cetak & Cari */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <TtdkButton
            type="button"
            variant="primary"
            appearance="solid"
            size="sm"
            rounded="lg"
            onClick={navigateAdd}
            disabled={saving}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah
          </TtdkButton>

          <TtdkButton
            type="button"
            variant="danger"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={handleBulkDeleteOpen}
            disabled={selectedIds.length === 0 || saving}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Hapus{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </TtdkButton>

          <TtdkDropdown
            className="w-fit shrink-0"
            style={{ width: 'auto' }}
            placement="bottom-start"
            arrow={false}
            listStyle={{ width: 'auto', minWidth: '210px' }}
            onSelect={(opt) => handlePrintAction(opt.value)}
            options={[
              { label: 'Cetak Halaman', value: 'print', icon: <Printer className="h-4 w-4" /> },
              { label: 'Unduh CSV', value: 'csv', icon: <Download className="h-4 w-4" /> },
              { label: 'Muat Ulang Data', value: 'reload', icon: <RefreshCw className="h-4 w-4" />, divider: true },
              { label: 'Pulihkan Bawaan IBS', value: 'reset', icon: <RotateCcw className="h-4 w-4" /> },
            ]}
          >
            <span
              className="ttdk-button inline-flex items-center gap-1.5"
              data-variant="neutral"
              data-appearance="outline"
              data-size="sm"
              data-rounded="lg"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--ttdk-text-icon-secondary)]" />
            </span>
          </TtdkDropdown>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full items-center gap-2 sm:w-auto">
          <div className="w-full sm:w-72">
            <TtdkInput
              size="sm"
              rounded="lg"
              placeholder="Cari code, kode SMS, nama, atau title..."
              value={searchInput}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setSearchInput(e.target.value)
                setAppliedSearch(e.target.value)
                setPage(1)
              }}
              iconLeft={<Search className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
              iconRight={
                searchInput ? (
                  <button
                    type="button"
                    aria-label="Bersihkan pencarian"
                    onClick={() => {
                      setSearchInput('')
                      setAppliedSearch('')
                      setPage(1)
                    }}
                    className="rounded-full p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)] hover:text-[#141313]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>
          <TtdkButton type="submit" variant="primary" appearance="solid" size="sm" rounded="lg">
            <Search className="mr-1.5 h-3.5 w-3.5" />
            Cari
          </TtdkButton>
        </form>
      </div>

      {/* Main Matrix Table Card */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        bodyStyle={{ padding: 0 }}
        className="overflow-hidden bg-white"
      >
        {/* Table Sub-Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
            <span>Menampilkan</span>
            <div className="w-[82px]">
              <TtdkSelectbox
                size="sm"
                rounded="lg"
                value={String(perPage)}
                options={[
                  { label: '10', value: '10' },
                  { label: '25', value: '25' },
                  { label: '50', value: '50' },
                  { label: '100', value: '100' },
                ]}
                onChange={(val) => {
                  const next = Number(val)
                  setPerPage(Number.isFinite(next) && next > 0 ? next : 10)
                  setPage(1)
                }}
              />
            </div>
            <span>data per halaman</span>
            <span className="hidden text-[var(--ttdk-stroke-strong)] sm:inline">•</span>
            <span className="text-[var(--ttdk-text-icon-secondary)]">
              Menampilkan {startIndex}–{endIndex} dari {filteredRows.length} data
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: `Semua (${counts.all})` },
                { key: 'active', label: `Aktif (${counts.active})` },
                { key: 'inactive', label: `Tidak Aktif (${counts.inactive})` },
              ] as const
            ).map((tab) => {
              const active = statusTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab.key)
                    setPage(1)
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]'
                      : 'border-[var(--ttdk-stroke-subtle)] bg-white text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Data Matrix */}
        <div className="overflow-x-auto">
          <TtdkTable
            variant="default"
            size="md"
            shadow="none"
            rounded="none"
            hoverable
            loading={loading}
            className="!border-0"
          >
            <TtdkTableHeader>
              <TtdkTableRow className="bg-[var(--ttdk-bg-base-secondary)]">
                <TtdkTableHead align="center" width="48px" className="print:hidden">
                  <div className="flex justify-center">
                    <TtdkCheckbox
                      size="sm"
                      rounded="sm"
                      checked={allPageSelected}
                      indeterminate={somePageSelected}
                      onChange={toggleSelectAllPage}
                      aria-label="Pilih semua baris di halaman ini"
                    />
                  </div>
                </TtdkTableHead>
                <TtdkTableHead sortable onClick={() => toggleSort('code')} width="110px">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Code</span>
                    {renderSortIcon('code')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="center" sortable onClick={() => toggleSort('kode_sms')} width="108px">
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span>Kode Sms</span>
                    {renderSortIcon('kode_sms')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead sortable onClick={() => toggleSort('nama_penyakit')}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>Nama Penyakit</span>
                    {renderSortIcon('nama_penyakit')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead sortable onClick={() => toggleSort('title')}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>Title</span>
                    {renderSortIcon('title')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="right" sortable onClick={() => toggleSort('denominator')} width="140px">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <span>Denominator</span>
                    {renderSortIcon('denominator')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="center" sortable onClick={() => toggleSort('urut')} width="84px">
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span>Urut</span>
                    {renderSortIcon('urut')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="center" sortable onClick={() => toggleSort('aktif')} width="110px">
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span>Aktif</span>
                    {renderSortIcon('aktif')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="center" width="136px" className="print:hidden">
                  Aksi
                </TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>

            <TtdkTableBody>
              {pageRows.length === 0 ? (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={9} className="py-12 text-center">
                    <TtdkText as="p" size="sm" weight="medium" className="text-[var(--ttdk-text-icon-secondary)]">
                      {loading
                        ? 'Sedang memuat parameter penyakit...'
                        : 'Belum ada data parameter penyakit yang sesuai dengan pencarian Anda.'}
                    </TtdkText>
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                pageRows.map((row) => {
                  const isChecked = selectedSet.has(row.id)
                  const isHighlighted =
                    Boolean(highlightCode) &&
                    (row.id.toLowerCase() === highlightCode.toLowerCase() ||
                      row.code.toLowerCase() === highlightCode.toLowerCase())
                  const badgeVariant =
                    row.aktif_status === 'ya'
                      ? 'primary'
                      : row.aktif_status === 'tidak'
                      ? 'danger'
                      : 'neutral'
                  return (
                    <TtdkTableRow
                      key={row.id}
                      className={
                        isChecked || isHighlighted ? 'bg-[var(--ttdk-brand-subtle)]/50' : undefined
                      }
                    >
                      <TtdkTableCell align="center" className="print:hidden">
                        <div className="flex justify-center">
                          <TtdkCheckbox
                            size="sm"
                            rounded="sm"
                            checked={isChecked}
                            onChange={(checked) => toggleRowSelection(row.id, checked)}
                            aria-label={`Pilih ${row.nama_penyakit}`}
                          />
                        </div>
                      </TtdkTableCell>

                      <TtdkTableCell>
                        <span className="font-mono text-[13px] font-semibold tracking-tight text-[#141313]">
                          {row.code}
                        </span>
                      </TtdkTableCell>

                      <TtdkTableCell align="center">
                        {row.kode_sms ? (
                          <TtdkBadge
                            variant="neutral"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            className="font-mono font-semibold"
                          >
                            {row.kode_sms}
                          </TtdkBadge>
                        ) : (
                          <span className="text-xs text-[var(--ttdk-text-icon-disabled)]">—</span>
                        )}
                      </TtdkTableCell>

                      <TtdkTableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[13px] font-medium text-[#141313]">{row.nama_penyakit}</span>
                          {(row.type_alert || row.sts_share !== '-') && (
                            <span className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                              {[
                                row.type_alert ? `Alert: ${row.type_alert}` : '',
                                row.sts_share !== '-' ? `Share: ${formatTriStateLabel(row.sts_share)}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </div>
                      </TtdkTableCell>

                      <TtdkTableCell>
                        <span className="text-[13px] text-[var(--ttdk-text-icon-secondary)]">{row.title}</span>
                      </TtdkTableCell>

                      <TtdkTableCell align="right">
                        <span className="font-mono text-[13px] font-medium tabular-nums text-[#141313]">
                          {formatDenominator(row.denominator)}
                        </span>
                      </TtdkTableCell>

                      <TtdkTableCell align="center">
                        <span className="text-[13px] font-semibold tabular-nums text-[#141313]">
                          {row.urut}
                        </span>
                      </TtdkTableCell>

                      <TtdkTableCell align="center">
                        <TtdkBadge
                          variant={badgeVariant}
                          appearance="soft"
                          size="sm"
                          rounded="full"
                          dot={row.aktif_status !== '-'}
                        >
                          {formatTriStateLabel(row.aktif_status)}
                        </TtdkBadge>
                      </TtdkTableCell>

                      <TtdkTableCell align="center" className="print:hidden">
                        <div className="inline-flex items-center justify-center gap-1">
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="outline"
                            size="sm"
                            rounded="lg"
                            onClick={() => navigateEdit(row)}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </TtdkButton>

                          <TtdkDropdown
                            className="w-fit shrink-0"
                            style={{ width: 'auto' }}
                            placement="bottom-end"
                            arrow={false}
                            listStyle={{ width: 'auto', minWidth: '175px' }}
                            onSelect={(opt) => handleRowAction(row, opt.value)}
                            options={[
                              { label: 'Edit Parameter', value: 'edit' },
                              {
                                label:
                                  row.aktif_status === 'ya'
                                    ? 'Nonaktifkan (Tidak)'
                                    : 'Aktifkan (Ya)',
                                value: 'toggle',
                              },
                              { label: 'Hapus', value: 'delete', danger: true, divider: true },
                            ]}
                          >
                            <span
                              className="ttdk-button inline-flex items-center justify-center px-2"
                              data-variant="neutral"
                              data-appearance="outline"
                              data-size="sm"
                              data-rounded="lg"
                              title={`Aksi lain untuk ${row.nama_penyakit}`}
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </span>
                          </TtdkDropdown>
                        </div>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  )
                })
              )}
            </TtdkTableBody>
          </TtdkTable>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 pb-4 print:hidden">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            total={filteredRows.length}
            perPage={perPage}
            perPageOptions={[10, 25, 50, 100]}
            onPage={setPage}
            onPerPage={(n) => {
              setPerPage(n)
              setPage(1)
            }}
          />
        </div>
      </TtdkCard>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={deleteTargets.length > 0}
        onClose={() => setDeleteTargets([])}
        title="Konfirmasi Hapus Parameter Penyakit"
        subtitle="Tindakan ini menghapus baris terpilih dari daftar konfigurasi parameter penyakit umum."
      >
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            description={
              deleteTargets.length === 1
                ? `Anda akan menghapus parameter ${deleteTargets[0]?.code} — ${deleteTargets[0]?.nama_penyakit}.`
                : `Anda akan menghapus ${deleteTargets.length} parameter penyakit terpilih (${deleteTargets
                    .slice(0, 4)
                    .map((t) => t.code)
                    .join(', ')}${deleteTargets.length > 4 ? ', ...' : ''}).`
            }
          />

          <div className="flex items-center justify-end gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-4">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="md"
              rounded="lg"
              onClick={() => setDeleteTargets([])}
            >
              Batal
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="danger"
              appearance="solid"
              size="md"
              rounded="lg"
              loading={saving}
              onClick={handleConfirmDelete}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Hapus
            </TtdkButton>
          </div>
        </div>
      </Modal>
    </div>
  )
}
