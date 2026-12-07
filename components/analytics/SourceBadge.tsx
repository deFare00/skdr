'use client'

import React from 'react'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { SOURCE_COLOR } from '@/lib/theme'
import type { Sumber, UkuranEbs } from '@/lib/use-sumber'

export type Source = 'ebs' | 'pe'
export { SOURCE_COLOR }

export function SourceKey({
  source,
  label,
  className = '',
}: {
  source: Source
  label?: string
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ttdk-text-icon-primary)] ${className}`}
      title={t(`skdr.source.${source}Hint`)}
    >
      {source === 'ebs' ? (
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SOURCE_COLOR.ebs }} />
      ) : (
        <span className="mx-px h-2 w-2 rotate-45" style={{ backgroundColor: SOURCE_COLOR.pe }} />
      )}
      {label ?? t(`skdr.source.${source}`)}
    </span>
  )
}

export function SourceFilter({
  value,
  onChange,
  labels,
}: {
  value: Sumber | string
  onChange: (v: Sumber) => void
  labels?: Partial<Record<Sumber, string>>
}) {
  const { t } = useTranslation()
  return (
    <div
      role="radiogroup"
      aria-label={t('skdr.source.filter')}
      className="inline-flex rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-0.5 text-xs font-bold"
      data-testid="global-source-filter"
    >
      {(['all', 'ebs', 'pe'] as const).map((s) => {
        const active = value === s
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s)}
            data-value={s}
            className={`inline-flex items-center gap-1.5 rounded-[var(--ttdk-radius-sm)] px-3.5 py-1.5 transition ${
              active
                ? 'bg-[var(--ttdk-brand-strong)] text-white shadow-2xs'
                : 'text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)] hover:text-[var(--ttdk-text-icon-primary)]'
            }`}
          >
            {s === 'ebs' ? (
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? '#ffffff' : SOURCE_COLOR.ebs }}
              />
            ) : s === 'pe' ? (
              <span
                className="h-1.5 w-1.5 rotate-45"
                style={{ backgroundColor: active ? '#ffffff' : SOURCE_COLOR.pe }}
              />
            ) : null}
            {labels?.[s] ?? (s === 'all' ? t('skdr.source.all') : t(`skdr.source.${s}`))}
          </button>
        )
      })}
    </div>
  )
}

export function UkuranFilter({ value, onChange }: { value: UkuranEbs; onChange: (v: UkuranEbs) => void }) {
  const { t } = useTranslation()
  return (
    <div
      role="radiogroup"
      aria-label={t('skdr.source.measure')}
      className="inline-flex rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-0.5 text-xs font-bold"
      data-testid="global-measure-filter"
    >
      {(['alert', 'kasus'] as const).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
          className={`rounded-[var(--ttdk-radius-sm)] px-3 py-1.5 transition ${
            value === s
              ? 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]'
              : 'text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)]'
          }`}
        >
          {t(s === 'alert' ? 'skdr.charts.metricAlerts' : 'skdr.charts.metricEbsCases')}
        </button>
      ))}
    </div>
  )
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  right,
}: {
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  right?: React.ReactNode
}) {
  return (
    <header className="skdr-section-head">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow ? <div className="skdr-section-eyebrow mb-0.5">{eyebrow}</div> : null}
          {title ? <h2 className="skdr-section-title">{title}</h2> : null}
          {description ? <p className="skdr-section-desc">{description}</p> : null}
        </div>
        {right ? <div className="flex flex-wrap items-center gap-3">{right}</div> : null}
      </div>
    </header>
  )
}

export function Panel({
  title,
  children,
  className = '',
  right,
  testId,
  legend,
  eyebrow,
  description,
}: {
  title: React.ReactNode
  children: React.ReactNode
  className?: string
  right?: React.ReactNode
  testId?: string
  legend?: React.ReactNode
  eyebrow?: React.ReactNode
  description?: React.ReactNode
}) {
  return (
    <section data-testid={testId} className={`flex h-full min-w-0 flex-col gap-4 ${className}`}>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        right={
          legend || right ? (
            <>
              {legend}
              {right}
            </>
          ) : null
        }
      />
      {children}
    </section>
  )
}

export function Section({
  eyebrow,
  title,
  description,
  children,
  right,
  testId,
  className = '',
}: {
  eyebrow: string
  title?: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  right?: React.ReactNode
  testId?: string
  className?: string
}) {
  return (
    <section data-testid={testId} className={`min-w-0 space-y-4 ${className}`}>
      {title ? (
        <SectionHeader eyebrow={eyebrow} title={title} description={description} right={right} />
      ) : (
        <SectionHeader title={eyebrow} description={description} right={right} />
      )}
      <div>{children}</div>
    </section>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-[120px] items-center justify-center rounded-[var(--ttdk-radius-md)] border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)] px-4 py-6 text-center text-xs text-[var(--ttdk-text-icon-secondary)]"
      data-testid="empty-state"
    >
      {children}
    </div>
  )
}

export function MutedNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs italic text-[var(--ttdk-text-icon-secondary)]" data-testid="muted-note">
      {children}
    </p>
  )
}
