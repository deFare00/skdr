'use client'

import React, { type ReactNode } from 'react'
import { Loader2, Pencil, Plus, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import SearchInput from '@/components/SearchInput'
import { TtdkAlert, TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'

export const inputCls =
  'h-9 w-full rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-3 py-1.5 text-sm text-[var(--ttdk-text-icon-primary)] outline-none transition placeholder:text-[var(--ttdk-text-icon-secondary)] focus:border-[var(--ttdk-brand-strong)] focus:ring-2 focus:ring-[var(--ttdk-brand-100)] disabled:cursor-not-allowed disabled:bg-[var(--ttdk-bg-secondary-disabled)]'

export function MasterHeader({
  title,
  subtitle,
  loading,
  onRefresh,
  onAdd,
  addLabel,
}: {
  title: string
  subtitle: string
  loading: boolean
  onRefresh: () => void
  onAdd?: () => void
  addLabel?: string
}) {
  return (
    <PageHeader
      eyebrow="Master Data"
      title={title}
      subtitle={subtitle}
      actions={
        <>
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat ulang
          </TtdkButton>
          {onAdd && addLabel && (
            <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={onAdd}>
              <Plus className="mr-1.5 h-4 w-4" />
              {addLabel}
            </TtdkButton>
          )}
        </>
      }
    />
  )
}

export function MasterToolbar({
  search,
  setSearch,
  placeholder,
  status,
  setStatus,
  total,
  totalLabel = 'Total',
  children,
}: {
  search: string
  setSearch: (v: string) => void
  placeholder: string
  status?: 'all' | 'active' | 'inactive'
  setStatus?: (v: 'all' | 'active' | 'inactive') => void
  total: number
  totalLabel?: string
  children?: ReactNode
}) {
  return (
    <div className="skdr-card flex flex-wrap items-center gap-3 p-3">
      <div className="w-full max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder={placeholder} />
      </div>

      {children}

      {status && setStatus && (
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'active', 'inactive'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                status === s
                  ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-strong)] text-white'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)]'
              }`}
            >
              {s === 'all' ? 'Semua' : s === 'active' ? 'Aktif' : 'Nonaktif'}
            </button>
          ))}
        </div>
      )}

      <div className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
        {totalLabel}:{' '}
        <span className="font-bold text-[var(--ttdk-text-icon-primary)]">
          {total.toLocaleString('id-ID')}
        </span>
      </div>
    </div>
  )
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <TtdkBadge variant={active ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full" dot>
      {active ? 'Aktif' : 'Nonaktif'}
    </TtdkBadge>
  )
}

export function StatusToggle({
  active,
  onToggle,
  name,
}: {
  active: boolean
  onToggle: () => void
  name: string
}) {
  return (
    <TtdkButton
      type="button"
      variant={active ? 'warning' : 'primary'}
      appearance="soft"
      size="sm"
      rounded="md"
      onClick={onToggle}
      title={`${active ? 'Nonaktifkan' : 'Aktifkan'} ${name}`}
    >
      {active ? 'Nonaktifkan' : 'Aktifkan'}
    </TtdkButton>
  )
}

export function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <TtdkButton
      type="button"
      variant="neutral"
      appearance="outline"
      size="sm"
      rounded="md"
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <Pencil className="mr-1 h-3 w-3" />
      Edit
    </TtdkButton>
  )
}

export function TableState({
  loading,
  error,
  empty,
}: {
  loading: boolean
  error: string | null
  empty: boolean
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 border-t border-[var(--ttdk-stroke-subtle)] py-10 text-xs text-[var(--ttdk-text-icon-secondary)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--ttdk-brand-strong)]" />
        <span>Memuat data...</span>
      </div>
    )
  }
  if (error) {
    return (
      <div className="p-3">
        <TtdkAlert variant="danger" appearance="soft" rounded="md" description={error} />
      </div>
    )
  }
  if (empty) {
    return (
      <div className="border-t border-[var(--ttdk-stroke-subtle)] py-10 text-center text-xs text-[var(--ttdk-text-icon-secondary)]">
        Tidak ada data yang cocok dengan filter.
      </div>
    )
  }
  return null
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-[var(--ttdk-text-icon-primary)]">
        {label}
        {required && <span className="ml-0.5 text-[var(--ttdk-color-red-600,#d93025)]">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{hint}</p>}
    </div>
  )
}

export function FormActions({
  saving,
  onCancel,
}: {
  saving: boolean
  onCancel: () => void
}) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-4">
      <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={onCancel}>
        Batal
      </TtdkButton>
      <TtdkButton type="submit" variant="primary" size="sm" rounded="md" loading={saving}>
        Simpan
      </TtdkButton>
    </div>
  )
}

export const thCls = 'px-4 py-3 text-left'
export const tableHeadCls =
  'border-b border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] text-left text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]'
