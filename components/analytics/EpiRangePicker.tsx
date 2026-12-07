'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { getCurrentEpiWeek, getEpiWeekDateRange, getWeeksInYear } from '@/lib/epi-week'
import { useTranslation } from '@/lib/i18n/LanguageContext'

export type EpiRange = { startYear: number; startWeek: number; endYear: number; endWeek: number }

const defaultRange = (): EpiRange => {
  const c = getCurrentEpiWeek()
  return { startYear: c.year, startWeek: 1, endYear: c.year, endWeek: c.week }
}

export function useEpiRange() {
  const [range, setRange] = useState<EpiRange>(defaultRange)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const num = (k: string) => {
      const v = Number(sp.get(k))
      return Number.isFinite(v) && v > 0 ? v : null
    }
    const d = defaultRange()
    setRange({
      startYear: num('startYear') ?? d.startYear,
      startWeek: num('startWeek') ?? d.startWeek,
      endYear: num('endYear') ?? d.endYear,
      endWeek: num('endWeek') ?? d.endWeek,
    })
    setReady(true)
  }, [])
  const update = useCallback((r: EpiRange) => {
    setRange(r)
    const url = new URL(window.location.href)
    Object.entries(r).forEach(([k, v]) => url.searchParams.set(k, String(v)))
    window.history.replaceState(window.history.state, '', url.toString())
  }, [])
  return { range, setRange: update, ready }
}

const sel =
  'h-9 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2.5 text-xs font-semibold text-[var(--ttdk-text-icon-primary)] outline-none focus:border-[var(--ttdk-brand-strong)]'

export default function EpiRangePicker({ value, onChange }: { value: EpiRange; onChange: (r: EpiRange) => void }) {
  const { t, locale } = useTranslation()
  const cur = getCurrentEpiWeek()
  const years = Array.from({ length: 4 }, (_, i) => cur.year - i)
  const weeks = (y: number) => Array.from({ length: y === cur.year ? cur.week : getWeeksInYear(y) }, (_, i) => i + 1)
  const a = getEpiWeekDateRange(value.startYear, value.startWeek, locale === 'en' ? 'en' : 'id')
  const b = getEpiWeekDateRange(value.endYear, value.endWeek, locale === 'en' ? 'en' : 'id')
  const invalid = value.startYear * 100 + value.startWeek > value.endYear * 100 + value.endWeek
  const set = (p: Partial<EpiRange>) => {
    const n = { ...value, ...p }
    n.startWeek = Math.min(n.startWeek, weeks(n.startYear).length)
    n.endWeek = Math.min(n.endWeek, weeks(n.endYear).length)
    onChange(n)
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="epi-range">
      <CalendarDays className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />
      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
        {t('skdr.filter.epiRange')}
      </span>
      <select
        aria-label={t('skdr.filter.startWeekAria')}
        className={sel}
        value={value.startWeek}
        onChange={(e) => set({ startWeek: Number(e.target.value) })}
      >
        {weeks(value.startYear).map((w) => (
          <option key={w} value={w}>
            {t('skdr.filter.weekShort', { week: w })}
          </option>
        ))}
      </select>
      <select
        aria-label={t('skdr.filter.startYearAria')}
        className={sel}
        value={value.startYear}
        onChange={(e) => set({ startYear: Number(e.target.value) })}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">–</span>
      <select
        aria-label={t('skdr.filter.endWeekAria')}
        className={sel}
        value={value.endWeek}
        onChange={(e) => set({ endWeek: Number(e.target.value) })}
      >
        {weeks(value.endYear).map((w) => (
          <option key={w} value={w}>
            {t('skdr.filter.weekShort', { week: w })}
          </option>
        ))}
      </select>
      <select
        aria-label={t('skdr.filter.endYearAria')}
        className={sel}
        value={value.endYear}
        onChange={(e) => set({ endYear: Number(e.target.value) })}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <span
        className={`text-[11px] ${
          invalid ? 'font-bold text-[var(--ttdk-color-red-600,#d93025)]' : 'text-[var(--ttdk-text-icon-secondary)]'
        }`}
      >
        {invalid ? t('skdr.filter.invalidRange') : `${a.startFormatted} — ${b.endFormatted}`}
      </span>
    </div>
  )
}
