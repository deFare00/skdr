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
import { formatTriStateLabel, type TriStateChoice } from '@/lib/parameter-penyakit'
import {
  buildSeedWarnaGrafikRows,
  exportWarnaGrafikRowsToCsv,
  formatRgbLabel,
  loadWarnaGrafikRows,
  saveWarnaGrafikRows,
  sortWarnaGrafikRows,
  type SortDir,
  type WarnaGrafikRow,
  type WarnaGrafikSortKey,
} from '@/lib/parameter-warna-grafik'

type StatusTab = 'all' | 'active' | 'inactive'

export default function ParameterWarnaGrafikView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const highlightCode = (searchParams.get('highlight') || '').trim()

  const [rows, setRows] = useState<WarnaGrafikRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [sortKey, setSortKey] = useState<WarnaGrafikSortKey | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTargets, setDeleteTargets] = useState<WarnaGrafikRow[]>([])

  const loadData = useCallback(async (forceReset = false) => {
    setLoading(true)
    setError(null)
    try {
      const nextRows = await loadWarnaGrafikRows(forceReset)
      setRows(nextRows)
      setSelectedIds([])

      if (forceReset) {
        await saveWarnaGrafikRows(nextRows)
        ttdkToast.success('Daftar Warna Grafik Dashboard dikembalikan ke bawaan standar.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Data Warna Grafik Dashboard belum berhasil dimuat. Silakan muat ulang halaman.'
      )
      setRows((prev) => (prev.length > 0 ? prev : buildSeedWarnaGrafikRows()))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!highlightCode || rows.length === 0) return
    const sorted = sortWarnaGrafikRows(rows, sortKey, sortDir)
    const idx = sorted.findIndex(
      (r) =>
        r.id.toLowerCase() === highlightCode.toLowerCase() ||
        r.warna.toLowerCase() === highlightCode.toLowerCase()
    )
    if (idx >= 0) {
      setPage(Math.floor(idx / perPage) + 1)
    }
  }, [highlightCode, perPage, rows, sortDir, sortKey])

  const persistRows = useCallback(
    async (nextRows: WarnaGrafikRow[], successMessage: string) => {
      const prevRows = rows
      setRows(nextRows)
      setSaving(true)
      try {
        await saveWarnaGrafikRows(nextRows)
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
      return [r.warna, formatRgbLabel(r.r, r.g, r.b), formatTriStateLabel(r.aktif_status)]
        .join(' ')
        .toLowerCase()
        .includes(effectiveQuery)
    })
    return sortWarnaGrafikRows(filtered, sortKey, sortDir)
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
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id)
    )
  }

  const toggleSort = (key: WarnaGrafikSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const renderSortIcon = (key: WarnaGrafikSortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ttdk-text-icon-disabled)]" />
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
    )
  }

  const navigateAdd = () => {
    router.push('/konfigurasi/parameter/umum/warna-grafik-dashboard-2/tambah')
  }

  const navigateEdit = (row: WarnaGrafikRow) => {
    router.push(
      `/konfigurasi/parameter/umum/warna-grafik-dashboard-2/edit?code=${encodeURIComponent(row.id)}`
    )
  }

  const handleRowAction = async (row: WarnaGrafikRow, action: string | number) => {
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
        `Warna ${row.warna} ${nextStatus === 'ya' ? 'diaktifkan' : 'dinonaktifkan'}.`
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
      `${deleteTargets.length} warna grafik berhasil dihapus.`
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
      exportWarnaGrafikRowsToCsv(filteredRows)
      ttdkToast.success('File CSV Warna Grafik Dashboard berhasil diunduh.')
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
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-warna-grafik-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum"
        title="Warna Grafik Dashboard 2"
        subtitle="Daftar master palet warna standar (Hex & RGB) yang digunakan pada visualisasi grafik dashboard SKDR."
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
            data-testid="warna-grafik-add-btn"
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
              {
                label: 'Muat Ulang Data',
                value: 'reload',
                icon: <RefreshCw className="h-4 w-4" />,
                divider: true,
              },
              { label: 'Pulihkan Bawaan', value: 'reset', icon: <RotateCcw className="h-4 w-4" /> },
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
              placeholder="Cari kode Hex atau RGB..."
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
                <TtdkTableHead align="center" width="52px" className="print:hidden">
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
                <TtdkTableHead sortable onClick={() => toggleSort('warna')}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>Warna</span>
                    {renderSortIcon('warna')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead
                  align="center"
                  sortable
                  onClick={() => toggleSort('aktif')}
                  width="220px"
                >
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span>Aktif</span>
                    {renderSortIcon('aktif')}
                  </span>
                </TtdkTableHead>
                <TtdkTableHead align="center" width="180px" className="print:hidden">
                  Aksi
                </TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>

            <TtdkTableBody>
              {pageRows.length === 0 ? (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={4} className="py-12 text-center">
                    <TtdkText
                      as="p"
                      size="sm"
                      weight="medium"
                      className="text-[var(--ttdk-text-icon-secondary)]"
                    >
                      {loading
                        ? 'Sedang memuat daftar Warna Grafik Dashboard...'
                        : 'Belum ada data Warna Grafik Dashboard yang sesuai dengan pencarian Anda.'}
                    </TtdkText>
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                pageRows.map((row) => {
                  const isChecked = selectedSet.has(row.id)
                  const isHighlighted =
                    Boolean(highlightCode) &&
                    (row.id.toLowerCase() === highlightCode.toLowerCase() ||
                      row.warna.toLowerCase() === highlightCode.toLowerCase())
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
                            aria-label={`Pilih warna ${row.warna}`}
                          />
                        </div>
                      </TtdkTableCell>

                      <TtdkTableCell>
                        <div className="flex items-center gap-3">
                          <span
                            className="inline-block h-8 w-12 shrink-0 rounded-lg border border-black/10 shadow-2xs"
                            style={{ backgroundColor: row.warna }}
                            aria-label={`Pratinjau warna ${row.warna}`}
                          />
                          <div className="min-w-0">
                            <div className="font-mono text-[13px] font-bold tracking-tight text-[#141313]">
                              {row.warna}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)] tabular-nums">
                              {formatRgbLabel(row.r, row.g, row.b)}
                            </div>
                          </div>
                        </div>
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
                              title={`Aksi lain untuk ${row.warna}`}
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
        title="Konfirmasi Hapus Warna Grafik Dashboard"
        subtitle="Tindakan ini menghapus warna terpilih dari palet Warna Grafik Dashboard."
      >
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            description={
              deleteTargets.length === 1
                ? `Anda akan menghapus warna ${deleteTargets[0]?.warna} (${formatRgbLabel(
                    deleteTargets[0]?.r ?? 0,
                    deleteTargets[0]?.g ?? 0,
                    deleteTargets[0]?.b ?? 0
                  )}).`
                : `Anda akan menghapus ${deleteTargets.length} warna terpilih (${deleteTargets
                    .slice(0, 4)
                    .map((t) => t.warna)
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
