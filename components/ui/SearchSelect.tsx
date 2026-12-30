'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { TtdkBottomSheet } from '@/components/ui/Satusehat'

export interface SelectOption {
  value: string
  label: string
  hint?: string
  disabled?: boolean
  badge?: string
}

type Single = {
  multiple?: false
  value: string | null | undefined
  onChange: (value: string | null, opt: SelectOption | null) => void
}
type Multi = {
  multiple: true
  value: string[] | null | undefined
  onChange: (value: string[], opt: SelectOption | null) => void
}

export type SearchSelectProps = (Single | Multi) & {
  options: SelectOption[]
  id?: string
  placeholder?: string
  disabled?: boolean
  disabledHint?: string
  loading?: boolean
  invalid?: boolean
  ariaLabel?: string
  ariaDescribedBy?: string
  recentKey?: string
  emptyText?: string
  clearable?: boolean
  onOpen?: () => void
  onBlur?: () => void
  footer?: ReactNode
  testId?: string
}

const MAX_RENDER = 150
export const normText = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

export function filterOptions(options: SelectOption[], q: string): SelectOption[] {
  const tokens = normText(q).split(' ').filter(Boolean)
  if (!tokens.length) return options
  const scored: { o: SelectOption; s: number; i: number }[] = []
  options.forEach((o, i) => {
    const l = normText(o.label)
    const h = o.hint ? normText(o.hint) : ''
    if (!tokens.every((t) => l.includes(t) || h.includes(t))) return
    const s = l.startsWith(tokens[0]) ? 0 : l.split(' ').some((w) => w.startsWith(tokens[0])) ? 1 : 2
    scored.push({ o, s, i })
  })
  return scored.sort((a, b) => a.s - b.s || a.i - b.i).map((x) => x.o)
}

function readRecent(key?: string): string[] {
  if (!key || typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(`skdr-ss-recent:${key}`) || '[]')
  } catch {
    return []
  }
}

function pushRecent(key: string | undefined, v: string) {
  if (!key || !v) return
  try {
    localStorage.setItem(
      `skdr-ss-recent:${key}`,
      JSON.stringify([v, ...readRecent(key).filter((x) => x !== v)].slice(0, 5)),
    )
  } catch {}
}

export default function SearchSelect(props: SearchSelectProps) {
  const {
    options,
    placeholder = '- Pilih -',
    disabled,
    disabledHint,
    loading,
    invalid,
    ariaLabel,
    recentKey,
    emptyText = 'Tidak ada pilihan yang cocok',
    clearable = true,
  } = props

  const uid = useId()
  const id = props.id || `ss-${uid}`
  const listId = `${id}-list`
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [mobile, setMobile] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; width: number; up: boolean }>({
    top: 0,
    left: 0,
    width: 280,
    up: false,
  })
  const wrap = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const selected: string[] = props.multiple
    ? props.value || []
    : props.value != null && props.value !== ''
      ? [String(props.value)]
      : []

  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options])
  const recent = useMemo(
    () =>
      open && !q
        ? readRecent(recentKey)
            .map((v) => byValue.get(v))
            .filter((o): o is SelectOption => !!o && !o.disabled)
        : [],
    [open, q, recentKey, byValue],
  )
  const filtered = useMemo(() => filterOptions(options, q), [options, q])
  const list = useMemo(() => {
    const recentSet = new Set(recent.map((r) => r.value))
    return [...recent, ...filtered.filter((o) => !recentSet.has(o.value))].slice(0, MAX_RENDER)
  }, [recent, filtered])
  const hidden = Math.max(0, filtered.length - list.filter((x) => !recent.includes(x)).length)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const on = () => setMobile(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const updatePos = () => {
    if (!trigger.current) return
    const r = trigger.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - r.bottom
    const up = spaceBelow < 260 && r.top > spaceBelow
    const next = {
      top: Math.round(up ? r.top - 4 : r.bottom + 4),
      left: Math.round(Math.min(r.left, Math.max(8, window.innerWidth - Math.max(r.width, 280) - 8))),
      width: Math.round(Math.max(r.width, 240)),
      up,
    }
    setPos((prev) =>
      prev.top === next.top && prev.left === next.left && prev.width === next.width && prev.up === next.up
        ? prev
        : next,
    )
  }

  const closeRef = useRef<(refocus?: boolean) => void>(() => {})

  useEffect(() => {
    if (!open || mobile) return
    updatePos()
    const h = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node
      if (wrap.current?.contains(t) || panel.current?.contains(t)) return
      closeRef.current(false)
    }
    const onScroll = () => updatePos()
    document.addEventListener('mousedown', h)
    document.addEventListener('touchstart', h)
    window.addEventListener('resize', onScroll)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('mousedown', h)
      document.removeEventListener('touchstart', h)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, mobile]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setActive(0)
  }, [q])

  useEffect(() => {
    if (!open) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const openPanel = (initial = '') => {
    if (disabled) return
    if (!open) {
      updatePos()
      props.onOpen?.()
    }
    setQ(initial)
    setOpen(true)
    requestAnimationFrame(() => input.current?.focus())
  }

  const close = (refocus = true) => {
    if (!open) return
    setOpen(false)
    setQ('')
    props.onBlur?.()
    if (refocus) requestAnimationFrame(() => trigger.current?.focus())
  }
  closeRef.current = close

  const pick = (opt: SelectOption) => {
    if (opt.disabled) return
    pushRecent(recentKey, opt.value)
    if (props.multiple) {
      const has = selected.includes(opt.value)
      const next = has ? selected.filter((v) => v !== opt.value) : [...selected, opt.value]
      props.onChange(next, opt)
    } else {
      props.onChange(opt.value, opt)
      close(true)
    }
  }

  const clear = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled) return
    if (props.multiple) props.onChange([], null)
    else props.onChange(null, null)
  }

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      openPanel('')
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      openPanel(e.key)
    }
  }

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(list.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(Math.max(0, list.length - 1))
    } else if (e.key === 'PageDown') {
      e.preventDefault()
      setActive((a) => Math.min(list.length - 1, a + 8))
    } else if (e.key === 'PageUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 8))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (list[active]) pick(list[active])
    } else if (e.key === 'Tab') {
      close(false)
    }
  }

  const summary = useMemo(() => {
    if (disabled && disabledHint) return disabledHint
    if (!selected.length) return placeholder
    if (!props.multiple) return byValue.get(selected[0])?.label || selected[0]
    if (selected.length === 1) return byValue.get(selected[0])?.label || selected[0]
    return `${selected.length} dipilih`
  }, [disabled, disabledHint, selected, placeholder, props.multiple, byValue])

  const panelBody = (
    <div className="flex max-h-[320px] flex-col font-sans">
      <div className="border-b border-[var(--ttdk-stroke-subtle)] p-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ttdk-text-icon-disabled)]" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Ketik untuk mencari..."
            className="h-8 w-full rounded-[var(--ttdk-radius-input-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)] pl-8 pr-7 text-xs font-normal text-[var(--ttdk-text-icon-primary)] placeholder:text-[var(--ttdk-text-icon-disabled)] outline-none focus:border-[var(--ttdk-stroke-border-focus)]"
            aria-label="Cari pilihan"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ('')}
              className="absolute right-2 rounded p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
              aria-label="Hapus kata kunci"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {props.multiple && options.length > 0 && (
        <div className="flex items-center justify-between border-b border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-secondary-disabled)] px-3 py-1.5 text-[11px] font-semibold">
          <button
            type="button"
            className="text-[var(--ttdk-brand-strong)] hover:underline"
            onClick={() => {
              const vals = Array.from(new Set([...selected, ...filtered.filter((o) => !o.disabled).map((o) => o.value)]))
              props.onChange(vals, null)
            }}
          >
            Pilih semua
          </button>
          <button
            type="button"
            className="text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)] hover:underline"
            onClick={() => props.onChange([], null)}
          >
            Hapus pilihan
          </button>
        </div>
      )}

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-multiselectable={props.multiple || undefined}
        className="flex-1 overflow-y-auto p-1.5"
      >
        {loading ? (
          <li className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-[var(--ttdk-text-icon-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--ttdk-brand-default)]" />
            <span>Memuat data...</span>
          </li>
        ) : list.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-[var(--ttdk-text-icon-secondary)]">{emptyText}</li>
        ) : (
          list.map((opt, idx) => {
            const isSel = selected.includes(opt.value)
            const isAct = idx === active
            const showRecentHeader = recent.length > 0 && idx === 0 && !q
            const showRestHeader = recent.length > 0 && idx === recent.length && !q
            return (
              <li key={`${opt.value}-${idx}`} data-idx={idx} role="option" aria-selected={isSel}>
                {showRecentHeader && (
                  <div className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
                    Terakhir dipakai
                  </div>
                )}
                {showRestHeader && (
                  <div className="mt-1 border-t border-[var(--ttdk-stroke-subtle)] px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
                    Semua pilihan
                  </div>
                )}
                <button
                  type="button"
                  disabled={opt.disabled}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => pick(opt)}
                  className={`flex w-full items-center justify-between gap-2 rounded-[var(--ttdk-radius-input-md)] px-2.5 py-2 text-left text-xs transition ${
                    opt.disabled
                      ? 'cursor-not-allowed opacity-45'
                      : isSel
                        ? 'bg-[var(--ttdk-brand-subtle)] font-semibold text-[var(--ttdk-brand-700)]'
                        : isAct
                          ? 'bg-[var(--ttdk-bg-secondary-disabled)] text-[var(--ttdk-text-icon-primary)]'
                          : 'text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-bg-secondary-disabled)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{opt.label}</div>
                    {opt.hint && (
                      <div className="truncate text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                        {opt.hint}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {opt.badge && (
                      <span className="rounded-full bg-[var(--ttdk-bg-secondary-disabled)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ttdk-text-icon-secondary)]">
                        {opt.badge}
                      </span>
                    )}
                    {isSel && <Check className="h-3.5 w-3.5 text-[var(--ttdk-brand-default)]" />}
                  </div>
                </button>
              </li>
            )
          })
        )}
        {hidden > 0 && (
          <li className="px-2.5 py-2 text-center text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
            +{hidden} opsi lain — ketik untuk mempersempit hasil
          </li>
        )}
      </ul>

      {props.footer && (
        <div className="border-t border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-secondary-disabled)] p-2">
          {props.footer}
        </div>
      )}
    </div>
  )

  return (
    <div ref={wrap} className="relative min-w-0" data-testid={props.testId}>
      <button
        ref={trigger}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-describedby={props.ariaDescribedBy}
        onClick={() => (open ? close(true) : openPanel(''))}
        onKeyDown={onTriggerKey}
        data-size="sm"
        data-rounded="lg"
        data-error={invalid ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
        data-filled={selected.length > 0 && !disabled && !invalid ? 'true' : undefined}
        className={`ttdk-input-wrapper flex h-9 w-full min-w-0 !items-center justify-between gap-2 px-3 text-left font-sans text-xs transition outline-none ${
          open ? '!border-[var(--ttdk-stroke-border-focus)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--ttdk-stroke-border-focus)_15%,transparent)]' : ''
        }`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selected.length === 0
              ? 'font-normal text-[var(--ttdk-text-icon-disabled)]'
              : 'font-normal text-[var(--ttdk-text-icon-primary)]'
          }`}
        >
          {summary}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && selected.length > 0 && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Hapus pilihan"
              onClick={clear}
              className="rounded-full p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-secondary-disabled)] hover:text-[var(--ttdk-text-icon-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-[var(--ttdk-text-icon-disabled)] transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && !mobile && typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={panel}
            style={{
              position: 'fixed',
              top: pos.up ? undefined : pos.top,
              bottom: pos.up ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: pos.width,
              zIndex: 80,
              boxShadow: 'var(--ttdk-shadow-md)',
            }}
            className="overflow-hidden rounded-[var(--ttdk-radius-input-lg)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)]"
          >
            {panelBody}
          </div>,
          document.body,
        )}

      {open && mobile && (
        <TtdkBottomSheet
          open={open}
          onClose={() => close(true)}
          title={ariaLabel || placeholder}
        >
          {panelBody}
        </TtdkBottomSheet>
      )}
    </div>
  )
}
