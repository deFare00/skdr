'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, CheckCircle2, Circle } from 'lucide-react'
import { TtdkBadge, TtdkText } from '@/components/ui/Satusehat'
import type { ResponAwalFlags } from '@/lib/laporan/local-store'

export const RESPON_AWAL_ITEMS: { key: keyof ResponAwalFlags; code: string; short: string; label: string }[] = [
  { key: 'pe', code: 'PE', short: 'PE', label: 'Penyelidikan Epidemiologi' },
  { key: 'tlk', code: 'TLK', short: 'Tata Laksana', label: 'Tata Laksana Kasus' },
  { key: 'tgc', code: 'TGC', short: 'TGC', label: 'Mobilisasi Tim Gerak Cepat' },
  { key: 'fr', code: 'FR', short: 'Faktor Risiko', label: 'Pengendalian Faktor Risiko' },
  { key: 'kr', code: 'KR', short: 'Kom. Risiko', label: 'Komunikasi Risiko' },
  { key: 'klp', code: 'KLP', short: 'Lintas Sektor', label: 'Koordinasi Lintas Sektor / LP' },
  { key: 'lab', code: 'LAB', short: 'Spesimen Lab', label: 'Pengambilan Spesimen Lab' },
]

export function ResponAwalBadges({
  flags,
  compact = true,
  showCount = false,
}: {
  flags?: Partial<ResponAwalFlags> | null
  compact?: boolean
  showCount?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean }>({ top: 0, left: 0, up: false })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || !compact) return
    const update = () => {
      if (!triggerRef.current) return
      const r = triggerRef.current.getBoundingClientRect()
      const popW = 276
      const spaceBelow = window.innerHeight - r.bottom
      const up = spaceBelow < 260 && r.top > spaceBelow
      const next = {
        top: Math.round(up ? r.top - 6 : r.bottom + 6),
        left: Math.round(Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - popW - 8))),
        up,
      }
      setPos((p) => (p.top === next.top && p.left === next.left && p.up === next.up ? p : next))
    }
    update()
    const onOutside = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node
      if (triggerRef.current?.contains(t) || popoverRef.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('touchstart', onOutside)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('touchstart', onOutside)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open, compact])

  if (!flags) {
    return <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">—</span>
  }

  const f = flags
  const doneItems = RESPON_AWAL_ITEMS.filter((it) => Boolean(f[it.key]))
  const done = doneItems.length
  const total = RESPON_AWAL_ITEMS.length
  const isComplete = done === total
  const isNone = done === 0

  const badgeVariant: 'success' | 'primary' | 'neutral' = isComplete
    ? 'success'
    : isNone
      ? 'neutral'
      : 'primary'
  const statusLabel = isComplete ? 'Lengkap' : isNone ? 'Belum' : 'Sebagian'
  const barActiveColor = isComplete
    ? 'bg-[var(--ttdk-color-green-500)]'
    : 'bg-[var(--ttdk-brand-default)]'
  const countColor = isComplete
    ? 'text-[var(--ttdk-color-green-600)]'
    : isNone
      ? 'text-[var(--ttdk-text-icon-secondary)]'
      : 'text-[var(--ttdk-brand-700)]'

  // Sidebar / full mode: clean vertical checklist using official TTDK tokens & TtdkBadge
  if (!compact) {
    return (
      <div className="space-y-3 font-sans">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <TtdkText as="span" size="xs" weight="semibold" className="tabular-nums text-[var(--ttdk-text-icon-primary)]">
              {done}/{total} komponen
            </TtdkText>
            <TtdkBadge variant={badgeVariant} appearance="soft" size="sm" rounded="full">
              {statusLabel}
            </TtdkBadge>
          </div>
          <div className="grid grid-cols-7 gap-1" aria-label={`Respon awal ${done} dari ${total}`}>
            {RESPON_AWAL_ITEMS.map((it) => {
              const ok = Boolean(f[it.key])
              return (
                <span
                  key={it.key}
                  title={`${it.label}: ${ok ? 'Sudah' : 'Belum'}`}
                  className={`h-1.5 rounded-full transition-colors ${ok ? barActiveColor : 'bg-[var(--ttdk-color-neutral-100)]'}`}
                />
              )
            })}
          </div>
        </div>

        <ul className="space-y-1.5">
          {RESPON_AWAL_ITEMS.map((it) => {
            const ok = Boolean(f[it.key])
            return (
              <li key={it.key} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  {ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ttdk-color-green-600)]" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--ttdk-color-neutral-200)]" />
                  )}
                  <span className={`truncate ${ok ? 'font-medium text-[var(--ttdk-text-icon-primary)]' : 'text-[var(--ttdk-text-icon-secondary)]'}`}>
                    {it.label}
                  </span>
                </span>
                <span className={`shrink-0 text-[10px] font-semibold ${ok ? 'text-[var(--ttdk-color-green-600)]' : 'text-[var(--ttdk-text-icon-disabled)]'}`}>
                  {it.code}
                </span>
              </li>
            )
          })}
        </ul>

        {showCount && (
          <p className="ttdk-form-helper-text">
            Terisi otomatis dari isian Lab, Tata Laksana, PE, TGC, dan Tindakan.
          </p>
        )}
      </div>
    )
  }

  // Table compact mode: 7-segment progress indicator + TtdkBadge + interactive checklist popover
  const activeSummary =
    done === 0
      ? 'Belum ada tindakan'
      : done === total
        ? 'Semua 7 respon terlaksana'
        : doneItems.map((x) => x.code).join(' · ')

  return (
    <div className="inline-block font-sans">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-expanded={open}
        aria-label={`Respon awal: ${done} dari ${total} komponen terlaksana`}
        className="group flex w-[144px] flex-col gap-1.5 rounded-[var(--ttdk-radius-sm)] border border-transparent px-2 py-1.5 text-left transition hover:border-[var(--ttdk-stroke-subtle)] hover:bg-[var(--ttdk-bg-secondary-disabled)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-bold tabular-nums leading-none ${countColor}`}>
            {done}/{total}
          </span>
          <TtdkBadge variant={badgeVariant} appearance="soft" size="sm" rounded="full">
            {statusLabel}
          </TtdkBadge>
        </div>

        <div className="grid w-full grid-cols-7 gap-1">
          {RESPON_AWAL_ITEMS.map((it) => {
            const ok = Boolean(f[it.key])
            return (
              <span
                key={it.key}
                className={`h-1.5 rounded-full transition-colors ${ok ? barActiveColor : 'bg-[var(--ttdk-color-neutral-100)]'}`}
              />
            )
          })}
        </div>

        <span className="truncate text-[11px] leading-tight text-[var(--ttdk-text-icon-secondary)]">
          {activeSummary}
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            style={{
              position: 'fixed',
              top: pos.up ? undefined : pos.top,
              bottom: pos.up ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: 276,
              zIndex: 90,
              boxShadow: 'var(--ttdk-shadow-md)',
            }}
            className="rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-3 font-sans"
          >
            <div className="mb-2 flex items-center justify-between border-b border-[var(--ttdk-stroke-subtle)] pb-2">
              <TtdkText as="span" size="xs" weight="bold" className="text-[var(--ttdk-text-icon-primary)]">
                Respon Awal ({done}/{total})
              </TtdkText>
              <TtdkBadge variant={badgeVariant} appearance="soft" size="sm" rounded="full">
                {statusLabel}
              </TtdkBadge>
            </div>
            <ul className="space-y-1.5">
              {RESPON_AWAL_ITEMS.map((it) => {
                const ok = Boolean(f[it.key])
                return (
                  <li key={it.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          ok
                            ? 'bg-[var(--ttdk-color-green-500)] text-[var(--ttdk-text-icon-stay-white)]'
                            : 'border border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-primary)] text-transparent'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      <span className={`truncate ${ok ? 'font-medium text-[var(--ttdk-text-icon-primary)]' : 'text-[var(--ttdk-text-icon-secondary)]'}`}>
                        {it.label}
                      </span>
                    </span>
                    <span className={`shrink-0 text-[10px] font-semibold ${ok ? 'text-[var(--ttdk-color-green-600)]' : 'text-[var(--ttdk-text-icon-disabled)]'}`}>
                      {ok ? 'Sudah' : 'Belum'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  )
}
