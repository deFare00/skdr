'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import { TtdkCheckbox } from '@/components/ui/Satusehat'

export type MsOption = { value: string; label: string; group?: string }

type Props = {
  id: string
  options: MsOption[]
  value: string[]
  onChange: (v: string[]) => void
  allLabel: string
  countLabel: (n: number) => string
  searchPlaceholder: string
  selectAllLabel: string
  clearLabel: string
  emptyLabel: string
  disabled?: boolean
  disabledLabel?: string
}

export default function MultiSelect({
  id,
  options,
  value,
  onChange,
  allLabel,
  countLabel,
  searchPlaceholder,
  selectAllLabel,
  clearLabel,
  emptyLabel,
  disabled,
  disabledLabel,
}: Props) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const sel = useMemo(() => new Set(value), [value])

  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return s
      ? options.filter((o) => o.label.toLowerCase().includes(s) || (o.group || '').toLowerCase().includes(s))
      : options
  }, [options, q])

  const groups = useMemo(() => {
    const m = new Map<string, MsOption[]>()
    for (const o of shown) {
      const g = o.group || ''
      if (!m.has(g)) m.set(g, [])
      m.get(g)!.push(o)
    }
    return Array.from(m.entries())
  }, [shown])

  const toggle = (v: string) => onChange(sel.has(v) ? value.filter((x) => x !== v) : [...value, v])
  const all = options.length > 0 && value.length === options.length
  const commit = (v: string[]) => onChange(v.length === options.length ? [] : v)

  const label = disabled
    ? disabledLabel || allLabel
    : value.length === 0 || all
      ? allLabel
      : value.length === 1
        ? options.find((o) => o.value === value[0])?.label ?? countLabel(1)
        : countLabel(value.length)

  return (
    <div ref={root} className="relative h-10 min-w-0" data-testid={`ms-${id}`}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className="flex h-full w-full items-center gap-2 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-3 text-left text-xs font-bold text-[var(--ttdk-text-icon-primary)] outline-none transition hover:border-[var(--ttdk-brand-300)] focus-visible:border-[var(--ttdk-brand-strong)] focus-visible:ring-2 focus-visible:ring-[var(--ttdk-brand-100)] disabled:cursor-not-allowed disabled:bg-[var(--ttdk-bg-secondary-disabled)] disabled:text-[var(--ttdk-text-icon-secondary)]"
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {value.length > 0 && !all && !disabled ? (
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--ttdk-brand-default)]" aria-hidden />
        ) : null}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--ttdk-text-icon-secondary)] transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open ? (
        <div
          className="skdr-card absolute left-0 z-50 mt-1 w-full min-w-[16rem] p-2 shadow-lg"
          role="listbox"
          aria-multiselectable="true"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ttdk-text-icon-secondary)]" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-8 w-full rounded-[var(--ttdk-radius-xs)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)] pl-8 pr-7 text-xs outline-none focus:border-[var(--ttdk-brand-strong)]"
            />
            {q ? (
              <button
                type="button"
                aria-label={clearLabel}
                onClick={() => setQ('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-b border-[var(--ttdk-stroke-subtle)] pb-2 text-[11px] font-bold">
            <button
              type="button"
              className="text-[var(--ttdk-brand-strong)] hover:underline"
              onClick={() => commit(Array.from(new Set([...value, ...shown.map((o) => o.value)])))}
            >
              {selectAllLabel}
            </button>
            <button
              type="button"
              className="text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)] hover:underline"
              onClick={() => onChange(q ? value.filter((v) => !shown.some((o) => o.value === v)) : [])}
            >
              {clearLabel}
            </button>
          </div>

          <div className="mt-1 max-h-72 overflow-y-auto pr-1">
            {groups.length === 0 ? (
              <div className="px-2 py-3 text-xs text-[var(--ttdk-text-icon-secondary)]">{emptyLabel}</div>
            ) : (
              groups.map(([g, opts]) => (
                <div key={g || '_'}>
                  {g ? (
                    <div className="sticky top-0 bg-[var(--ttdk-bg-card)] px-2 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
                      {g}
                    </div>
                  ) : null}
                  {opts.map((o) => (
                    <div
                      key={o.value}
                      className="rounded-[var(--ttdk-radius-xs)] px-2 py-1 hover:bg-[var(--ttdk-brand-50)]"
                    >
                      <TtdkCheckbox
                        size="sm"
                        checked={sel.has(o.value)}
                        onChange={() => toggle(o.value)}
                        label={o.label}
                      />
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
