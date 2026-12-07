'use client'

import React from 'react'
import { TtdkPagination, TtdkText } from '@/components/ui/Satusehat'

interface PaginationProps {
  page: number
  totalPages: number
  total?: number
  perPage?: number
  pageSize?: number
  onPage?: (p: number) => void
  onGoTo?: (p: number) => void
  onPrev?: () => void
  onNext?: () => void
  onPerPage?: (n: number) => void
  onPageSizeChange?: (n: number) => void
  summary?: string
  perPageOptions?: number[]
  pageSizeOptions?: number[]
}

export default function Pagination({
  page,
  totalPages,
  total,
  perPage,
  pageSize,
  onPage,
  onGoTo,
  onPrev,
  onNext,
  onPerPage,
  onPageSizeChange,
  summary,
  perPageOptions,
  pageSizeOptions,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages || 1)
  const safePage = Math.min(Math.max(1, page || 1), safeTotal)
  const effectivePerPage = perPage ?? pageSize
  const effectiveOnPage = onPage ?? onGoTo ?? (() => {})
  const effectiveOnPerPage = onPerPage ?? onPageSizeChange
  const effectiveOptions = perPageOptions ?? pageSizeOptions ?? [10, 20, 50, 100]

  const summaryText =
    summary ??
    (typeof total === 'number'
      ? `Total ${total.toLocaleString('id-ID')} data · Halaman ${safePage} dari ${safeTotal}`
      : `Halaman ${safePage} dari ${safeTotal}`)

  if (safeTotal <= 1 && !effectiveOnPerPage && typeof total !== 'number') return null

  return (
    <div className="flex flex-col gap-3 border-t border-[var(--ttdk-stroke-subtle)] pt-3 sm:flex-row sm:items-center sm:justify-between">
      <TtdkText as="p" size="xs" weight="medium" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
        {summaryText}
      </TtdkText>

      <div className="flex flex-wrap items-center gap-2">
        <TtdkPagination
          page={safePage}
          totalPages={safeTotal}
          canPrevPage={safePage > 1}
          canNextPage={safePage < safeTotal}
          onPageChange={effectiveOnPage}
          onFirstPage={() => effectiveOnPage(1)}
          onPrevPage={() => (onPrev ? onPrev() : effectiveOnPage(Math.max(1, safePage - 1)))}
          onNextPage={() => (onNext ? onNext() : effectiveOnPage(Math.min(safeTotal, safePage + 1)))}
          onLastPage={() => effectiveOnPage(safeTotal)}
          showEdges
          showPageNumbers
          showLimit={Boolean(effectiveOnPerPage && effectivePerPage)}
          limit={effectivePerPage}
          limitOptions={effectiveOptions}
          onLimitChange={effectiveOnPerPage}
          limitLabel="Baris"
          size="sm"
        />
      </div>
    </div>
  )
}
