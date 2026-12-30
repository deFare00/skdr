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
  buildSeedSimpleParameterRows,
  exportSimpleParameterRowsToCsv,
  loadSimpleParameterRows,
  saveSimpleParameterRows,
  sortSimpleParameterRows,
  type SimpleParameterConfig,
  type SimpleParameterRow,
  type SimpleParameterSortKey,
  type SortDir,
} from '@/lib/parameter-simple'

type StatusTab = 'all' | 'active' | 'inactive'

export default function ParameterSimpleListView({ config }: { config: SimpleParameterConfig }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const highlightCode = (searchParams.get('highlight') || '').trim()
  const dataLabel = config.dataLabel || 'Data'

  const [rows, setRows] = useState<SimpleParameterRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [sortKey, setSortKey] = useState<SimpleParameterSortKey | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTargets, setDeleteTargets] = useState<SimpleParameterRow[]>([])

  const loadData = useCallback(
    async (forceReset = false) => {
      setLoading(true)
      setError(null)
      try {
        const nextRows = await loadSimpleParameterRows(config, forceReset)
        setRows(nextRows)
        setSelectedIds([])

        if (forceReset) {
          await saveSimpleParameterRows(config, nextRows)
          ttdkToast.success(`Daftar parameter ${config.title} dikembalikan ke bawaan standar.`)
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Data parameter ${config.title} belum berhasil dimuat. Silakan muat ulang halaman.`
        )
        setRows((prev) => (prev.length > 0 ? prev : buildSeedSimpleParameterRows(config)))
      } finally {
        setLoading(false)
      }
    },
    [config]
  )

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!highlightCode || rows.length === 0) return
    const sorted = sortSimpleParameterRows(rows, sortKey, sortDir)
    const idx = sorted.findIndex(
      (r) =>
        r.id.toLowerCase() === highlightCode.toLowerCase() ||
        r.data.toLowerCase() === highlightCode.toLowerCase()
    )
    if (idx >= 0) {
      setPage(Math.floor(idx / perPage) + 1)
    }
  }, [highlightCode, perPage, rows, sortDir, sortKey])

  const persistRows = useCallback(
    async (nextRows: SimpleParameterRow[], successMessage: string) => {
      const prevRows = rows
      setRows(nextRows)
      setSaving(true)
      try {
        await saveSimpleParameterRows(config, nextRows)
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
    [config, rows]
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
      return [r.data, formatTriStateLabel(r.aktif_status)]
        .join(' ')
        .toLowerCase()
        .includes(effectiveQuery)
    })
    return sortSimpleParameterRows(filtered, sortKey, sortDir)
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

  const toggleSort = (key: SimpleParameterSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const renderSortIcon = (key: SimpleParameterSortKey) => {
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
    router.push(`${config.basePath}/tambah`)
  }

  const navigateEdit = (row: SimpleParameterRow) => {
    router.push(`${config.basePath}/edit?code=${encodeURIComponent(row.id)}`)
  }

  const handleRowAction = async (row: SimpleParameterRow, action: string | number) => {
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
        `${config.title} "${row.data}" ${nextStatus === 'ya' ? 'diaktifkan' : 'dinonaktifkan'}.`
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
      `${deleteTargets.length} data ${config.title} berhasil dihapus.`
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
      exportSimpleParameterRowsToCsv(config, filteredRows)
      ttdkToast.success(`File CSV parameter ${config.title} berhasil diunduh.`)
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
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid={`parameter-${config.slug}-view`}>
      <PageHeader
        eyebrow={config.listEyebrow}
        title={config.title}
        subtitle={config.listSubtitle}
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
            data-testid={`${config.slug}-add-btn`}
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
              placeholder={`Cari ${config.title}...`}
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
                <TtdkTableHead sortable onClick={() => toggleSort('data')}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>{dataLabel}</span>
                    {renderSortIcon('data')}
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
                    <div className="flex flex-col items-center justify-center gap-2">
                      <TtdkText
                        as="p"
                        size="sm"
                        weight="medium"
                        className="text-[var(--ttdk-text-icon-secondary)]"
                      >
                        {loading
                          ? `Sedang memuat parameter ${config.title}...`
                          : effectiveQuery
                          ? `Tidak ada data ${config.title} yang sesuai dengan pencarian "${searchInput}".`
                          : config.emptyMessage || 'Tidak ada data di database.'}
                      </TtdkText>
                      {!loading && !effectiveQuery && rows.length === 0 && (
                        <TtdkButton
                          type="button"
                          variant="primary"
                          appearance="outline"
                          size="sm"
                          rounded="lg"
                          onClick={navigateAdd}
                        >
                          <Plus className="mr-1.5 h-3.5 w-3.5" />
                          Tambah {config.title}
                        </TtdkButton>
                      )}
                    </div>
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                pageRows.map((row) => {
                  const isChecked = selectedSet.has(row.id)
                  const isHighlighted =
                    Boolean(highlightCode) &&
                    (row.id.toLowerCase() === highlightCode.toLowerCase() ||
                      row.data.toLowerCase() === highlightCode.toLowerCase())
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
                            aria-label={`Pilih ${row.data}`}
                          />
                        </div>
                      </TtdkTableCell>

                      <TtdkTableCell>
                        <span className="text-[13px] font-semibold text-[#141313]">
                          {row.data}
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
                              title={`Aksi lain untuk ${row.data}`}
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
        title={`Konfirmasi Hapus ${config.title}`}
        subtitle={`Tindakan ini menghapus baris terpilih dari daftar master ${config.title}.`}
      >
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            description={
              deleteTargets.length === 1
                ? `Anda akan menghapus ${config.title} "${deleteTargets[0]?.data}".`
                : `Anda akan menghapus ${deleteTargets.length} data ${config.title} terpilih (${deleteTargets
                    .slice(0, 4)
                    .map((t) => t.data)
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
