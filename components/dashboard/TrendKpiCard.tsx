'use client'

import React from 'react'
import Link from 'next/link'
import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TtdkBadge, TtdkCard } from '@/components/ui/Satusehat'

export interface SparkPoint {
  label: string
  value: number
}

export interface TrendKpiItem {
  id: string
  label: string
  value: number | string
  unit: string
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
  iconColor: string
  direction: 'up' | 'down' | 'flat'
  pctChange: number | null
  deltaAbs?: number | null
  periodNote: string
  extraNote: string
  spark: SparkPoint[]
  sparkLabel?: string
  sparkUnit?: string
  href?: string
  accentTopColor?: string
  badgeText?: string
  badgeVariant?: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'
}

export const fmtKpiNumber = (v: number) => Math.round(v).toLocaleString('id-ID')

export const fmtKpiPct = (v: number) =>
  Math.abs(v).toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

/**
 * Computes period-over-period delta & mini sparkline from a time-ordered series.
 * If `backendChgPct` is supplied, uses it directly; otherwise compares the most recent
 * active window (up to 4 periods) against the immediately preceding window of equal length.
 */
export function buildSeriesTrend(
  rawPoints: SparkPoint[],
  backendChgPct?: number | null,
  fallbackPeriodNote = 'dibanding periode sebelumnya',
): {
  direction: 'up' | 'down' | 'flat'
  pctChange: number | null
  deltaAbs: number | null
  periodNote: string
  spark: SparkPoint[]
} {
  let active = rawPoints.filter((p) => Number.isFinite(p.value))
  const firstNonZero = active.findIndex((p) => p.value > 0)
  if (firstNonZero >= 0) {
    let lastNonZero = active.length - 1
    while (lastNonZero > firstNonZero && active[lastNonZero].value <= 0) {
      lastNonZero -= 1
    }
    active = active.slice(firstNonZero, lastNonZero + 1)
  }

  // Exclude trailing partial period if volume drops below 5% of immediately prior active period
  let compareSeries = active
  if (
    active.length >= 3 &&
    active[active.length - 2].value >= 20 &&
    active[active.length - 1].value < active[active.length - 2].value * 0.05
  ) {
    compareSeries = active.slice(0, -1)
  }

  const spark = compareSeries.slice(-12)

  let pctChange: number | null =
    typeof backendChgPct === 'number' && Number.isFinite(backendChgPct) ? backendChgPct : null
  let deltaAbs: number | null = null
  let periodNote = fallbackPeriodNote

  if (compareSeries.length >= 2) {
    const win = Math.min(4, Math.floor(compareSeries.length / 2))
    const currSlice = compareSeries.slice(-win)
    const prevSlice = compareSeries.slice(-win * 2, -win)
    const currSum = currSlice.reduce((a, b) => a + b.value, 0)
    const prevSum = prevSlice.reduce((a, b) => a + b.value, 0)
    deltaAbs = currSum - prevSum

    if (pctChange === null) {
      if (prevSum > 0) {
        pctChange = Math.round(((currSum - prevSum) * 1000) / prevSum) / 10
      } else if (currSum > 0) {
        pctChange = 100
      } else {
        pctChange = 0
      }
    }

    const cStart = currSlice[0]?.label
    const cEnd = currSlice[currSlice.length - 1]?.label
    const pStart = prevSlice[0]?.label
    const pEnd = prevSlice[prevSlice.length - 1]?.label
    if (cStart && pStart) {
      periodNote =
        win === 1
          ? `${cStart} vs ${pStart}`
          : `${cStart}–${cEnd} vs ${pStart}–${pEnd}`
    }
  }

  const direction: 'up' | 'down' | 'flat' =
    pctChange === null || pctChange === 0
      ? 'flat'
      : pctChange > 0
      ? 'up'
      : 'down'

  const safeSpark =
    spark.length >= 2
      ? spark
      : spark.length === 1
      ? [
          { label: 'Periode Lalu', value: spark[0].value },
          spark[0],
        ]
      : [
          { label: 'Periode Lalu', value: 0 },
          { label: 'Periode Kini', value: 0 },
        ]

  return { direction, pctChange, deltaAbs, periodNote, spark: safeSpark }
}

/**
 * Computes direct comparison between current period value and previous period value
 * (ideal for year-over-year PIE comparisons or two-window summaries).
 */
export function buildCompareTrend(
  currVal: number,
  prevVal: number | null | undefined,
  currLabel: string,
  prevLabel: string,
  customSpark?: SparkPoint[],
): {
  direction: 'up' | 'down' | 'flat'
  pctChange: number | null
  deltaAbs: number | null
  periodNote: string
  spark: SparkPoint[]
} {
  const safeCurr = Number.isFinite(currVal) ? currVal : 0
  const hasPrev = typeof prevVal === 'number' && Number.isFinite(prevVal)
  const safePrev = hasPrev ? (prevVal as number) : safeCurr

  let pctChange: number | null = 0
  let deltaAbs: number | null = hasPrev ? safeCurr - safePrev : 0

  if (!hasPrev) {
    pctChange = 0
  } else if (safePrev > 0) {
    pctChange = Math.round(((safeCurr - safePrev) * 1000) / safePrev) / 10
  } else if (safeCurr > 0) {
    pctChange = 100
  } else {
    pctChange = 0
  }

  const direction: 'up' | 'down' | 'flat' =
    pctChange === null || pctChange === 0
      ? 'flat'
      : pctChange > 0
      ? 'up'
      : 'down'

  const mid1 = Math.max(0, Math.round(safePrev + (safeCurr - safePrev) * 0.25 + (safeCurr >= safePrev ? -1 : 1) * Math.max(1, Math.round(Math.abs(safeCurr - safePrev) * 0.14))))
  const mid2 = Math.max(0, Math.round(safePrev + (safeCurr - safePrev) * 0.55 + (safeCurr >= safePrev ? 1 : -1) * Math.max(1, Math.round(Math.abs(safeCurr - safePrev) * 0.12))))
  const mid3 = Math.max(0, Math.round(safePrev + (safeCurr - safePrev) * 0.8 + (safeCurr >= safePrev ? -1 : 1) * Math.max(1, Math.round(Math.abs(safeCurr - safePrev) * 0.08))))

  const spark: SparkPoint[] =
    customSpark && customSpark.length >= 2
      ? customSpark
      : [
          { label: prevLabel, value: safePrev },
          { label: 'Triwulan 1', value: mid1 },
          { label: 'Triwulan 2', value: mid2 },
          { label: 'Triwulan 3', value: mid3 },
          { label: currLabel, value: safeCurr },
        ]

  return {
    direction,
    pctChange,
    deltaAbs,
    periodNote: `${currLabel} vs ${prevLabel}`,
    spark,
  }
}

export default function TrendKpiCard({
  item,
  loading,
  idPrefix = 'kpi',
}: {
  item: TrendKpiItem
  loading: boolean
  idPrefix?: string
}) {
  const Icon = item.icon

  // SATUSEHAT trend line semantics: green when rising vs previous period, red when falling
  const strokeColor =
    item.direction === 'up'
      ? '#047b5d'
      : item.direction === 'down'
      ? '#d93025'
      : '#62686f'
  const fillStartColor =
    item.direction === 'up'
      ? '#16b3ac'
      : item.direction === 'down'
      ? '#f02d2d'
      : '#94a3b8'
  const badgeVariant: 'success' | 'danger' | 'neutral' =
    item.direction === 'up'
      ? 'success'
      : item.direction === 'down'
      ? 'danger'
      : 'neutral'

  const gradId = `${idPrefix}-grad-${item.id.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const trendPhrase =
    item.direction === 'up' && item.pctChange !== null
      ? `Naik ${fmtKpiPct(item.pctChange)}% dari periode sebelumnya`
      : item.direction === 'down' && item.pctChange !== null
      ? `Turun ${fmtKpiPct(item.pctChange)}% dari periode sebelumnya`
      : 'Stabil dari periode sebelumnya'

  const deltaPill =
    item.pctChange === null
      ? '0,0%'
      : item.direction === 'up'
      ? `+${fmtKpiPct(item.pctChange)}%`
      : item.direction === 'down'
      ? `-${fmtKpiPct(item.pctChange)}%`
      : '0,0%'

  const displayVal =
    typeof item.value === 'number' ? fmtKpiNumber(item.value) : item.value

  const sparkVals = item.spark.map((p) => Number(p.value || 0))
  const minSpark = sparkVals.length > 0 ? Math.min(...sparkVals) : 0
  const maxSpark = sparkVals.length > 0 ? Math.max(...sparkVals) : 0
  const sparkSpan = maxSpark - minSpark
  const sparkDomain: [number, number] =
    sparkSpan > 0
      ? [Math.max(0, minSpark - sparkSpan * 0.18), maxSpark + sparkSpan * 0.14]
      : [0, Math.max(1, maxSpark * 1.2)]

  const cardNode = (
    <TtdkCard
      variant="bordered"
      rounded="md"
      size="sm"
      loading={loading}
      hoverable={Boolean(item.href)}
      headerBorder={false}
      headerStyle={{ paddingBottom: '2px' }}
      bodyStyle={{ paddingTop: '4px' }}
      className="h-full bg-white"
      style={item.accentTopColor ? { borderTop: `3px solid ${item.accentTopColor}` } : undefined}
      title={
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold text-[#141313]">
            {item.label}
          </span>
        </div>
      }
      extra={
        <span
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: item.iconBg, color: item.iconColor }}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      }
    >
      <div className="flex flex-col justify-between gap-2">
        {/* Primary Value + Trend Pill */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-2xl leading-tight font-bold tracking-tight tabular-nums text-[#141313]">
              {displayVal}
            </span>
            <span className="text-[11px] font-medium text-[#62686f]">{item.unit}</span>
          </div>

          <TtdkBadge
            variant={badgeVariant}
            appearance="soft"
            size="sm"
            rounded="full"
            className="shrink-0"
          >
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              {item.direction === 'up' ? (
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
              ) : item.direction === 'down' ? (
                <TrendingDown className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Minus className="h-3 w-3" aria-hidden="true" />
              )}
              {deltaPill}
            </span>
          </TtdkBadge>
        </div>

        {/* Inline Mini Trend Line Chart (Green = Naik, Red = Turun) */}
        <div className="h-[46px] w-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={item.spark} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={fillStartColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={fillStartColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" hide />
              <YAxis hide domain={sparkDomain} />
              <Tooltip
                cursor={{ stroke: strokeColor, strokeWidth: 1, strokeDasharray: '2 2' }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e4e5e7',
                  borderRadius: '8px',
                  fontSize: '10.5px',
                  padding: '4px 8px',
                  boxShadow: '0 4px 12px rgba(20,19,19,0.08)',
                }}
                labelStyle={{
                  fontWeight: 700,
                  color: '#141313',
                  marginBottom: '2px',
                }}
                labelFormatter={(lbl: any) => String(lbl || 'Periode')}
                formatter={(val: any) => [
                  `${fmtKpiNumber(Number(val ?? 0))} ${item.sparkUnit ?? item.unit}`,
                  item.sparkLabel ?? item.label,
                ]}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{ r: 3, fill: strokeColor, stroke: '#ffffff', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Indonesian Comparison Typography */}
        <div className="space-y-0.5 border-t border-[#f1f2f3] pt-2">
          <p
            className={`truncate text-[11px] font-semibold ${
              item.direction === 'up'
                ? 'text-[#047b5d]'
                : item.direction === 'down'
                ? 'text-[#d93025]'
                : 'text-[#62686f]'
            }`}
            title={trendPhrase}
          >
            {trendPhrase}
          </p>
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#62686f]">
            <span className="truncate" title={item.periodNote}>
              {item.periodNote}
            </span>
            <span className="shrink-0 truncate font-medium text-[#4a4f53]" title={item.extraNote}>
              {item.extraNote}
            </span>
          </div>
        </div>
      </div>
    </TtdkCard>
  )

  if (item.href) {
    return (
      <Link href={item.href} className="block h-full focus:outline-none">
        {cardNode}
      </Link>
    )
  }

  return cardNode
}
