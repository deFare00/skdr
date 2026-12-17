'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarChart3, ChevronLeft, ChevronRight, Info, X } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_TOOLTIP_STYLE,
  SATUSEHAT_SEMANTIC,
} from '@/lib/satusehat-theme'

export type AnalysisDockTab = 'ringkasan' | 'hotspot' | 'detail'

export interface CurveDatum {
  label: string
  value: number
  secondary?: number
}

export interface CurveFooterMetric {
  label: string
  value: string
  tone?: 'default' | 'danger' | 'success' | 'primary'
}

export interface HotspotItem {
  id: string
  name: string
  value: number
  valueLabel: string
  subLabel?: string
  deltaText?: string
  deltaTone?: 'danger' | 'success' | 'neutral'
  barColor?: string
}

export interface RegionDetailPayload {
  id: string
  name: string
  subtitle?: string
  badgeText?: string
  badgeVariant?: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  metrics: Array<{
    label: string
    value: string
    tone?: 'default' | 'danger' | 'success' | 'primary' | 'warning'
  }>
  breakdownTitle?: string
  breakdownRows?: Array<{
    label: string
    value: string
    badgeVariant?: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  }>
  curveTitle?: string
  curveData?: CurveDatum[]
  actionButton?: {
    label: string
    href?: string
    onClick?: () => void
  }
}

export interface MapRegionAnalysisDockProps {
  open: boolean
  onToggleOpen: () => void
  title: string
  subtitle: string
  summaryBullets: string[]
  curveTitle: string
  curveTooltip?: string
  curveData: CurveDatum[]
  curveSeriesLabel?: string
  curveFooter?: [CurveFooterMetric, CurveFooterMetric, CurveFooterMetric]
  hotspotTitle?: string
  hotspotSubtitle?: string
  hotspots: HotspotItem[]
  selectedId: string | null
  selectedDetail: RegionDetailPayload | null
  emptyDetailHint?: string
  onSelectHotspot: (id: string) => void
  onClearSelection: () => void
}

function toneClass(tone?: 'default' | 'danger' | 'success' | 'primary' | 'warning' | 'neutral') {
  switch (tone) {
    case 'danger':
      return 'text-[#d93025]'
    case 'success':
      return 'text-[#047b5d]'
    case 'primary':
      return 'text-[#0d6b67]'
    case 'warning':
      return 'text-[#b45309]'
    case 'neutral':
      return 'text-[#62686f]'
    default:
      return 'text-[#141313]'
  }
}

function MiniBarCurve({
  rows,
  seriesLabel = 'Jumlah',
  height = 122,
}: {
  rows: CurveDatum[]
  seriesLabel?: string
  height?: number
}) {
  if (!rows || rows.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-[#e4e5e7] bg-[#f7f8f9] text-[11px] text-[#62686f]"
        style={{ height }}
      >
        Belum ada data seri untuk periode ini
      </div>
    )
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={RECHARTS_GRID_STROKE} />
          <XAxis
            dataKey="label"
            tick={{ ...RECHARTS_AXIS_TICK, fontSize: 9.5 }}
            interval="preserveStartEnd"
          />
          <YAxis tick={{ ...RECHARTS_AXIS_TICK, fontSize: 9.5 }} allowDecimals={false} />
          <Tooltip
            formatter={(val: any) => Number(val ?? 0).toLocaleString('id-ID')}
            labelStyle={{ fontSize: 11, fontWeight: 700, color: '#141313' }}
            contentStyle={{ ...RECHARTS_TOOLTIP_STYLE, fontSize: 11 }}
          />
          <Bar
            dataKey="value"
            name={seriesLabel}
            fill={SATUSEHAT_SEMANTIC.brandStrong}
            radius={[2, 2, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function MapRegionAnalysisDock({
  open,
  onToggleOpen,
  title,
  subtitle,
  summaryBullets,
  curveTitle,
  curveTooltip,
  curveData,
  curveSeriesLabel = 'Jumlah',
  curveFooter,
  hotspotTitle = 'Hotspot Wilayah',
  hotspotSubtitle = 'Klik wilayah untuk melihat detail & fokus peta',
  hotspots,
  selectedId,
  selectedDetail,
  emptyDetailHint = 'Klik wilayah pada peta atau pilih baris di tab Hotspot untuk menampilkan detail profil wilayah.',
  onSelectHotspot,
  onClearSelection,
}: MapRegionAnalysisDockProps) {
  const [tab, setTab] = useState<AnalysisDockTab>('ringkasan')

  // Automatically jump to Detail wilayah when user clicks a region on map or hotspot list
  useEffect(() => {
    if (selectedDetail) {
      setTab('detail')
    }
  }, [selectedDetail?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const maxHotspotVal = Math.max(1, ...hotspots.map((h) => Math.abs(h.value || 0)))

  if (!open) {
    return (
      <aside
        className="flex h-full w-11 shrink-0 flex-col items-center justify-between border-r border-[#e4e5e7] bg-[#f7f8f9] py-2.5"
        aria-label="Panel Analisa Wilayah tertutup"
        data-testid="map-analysis-dock-collapsed"
      >
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onToggleOpen}
            title="Buka Ringkasan, Hotspot & Detail Wilayah"
            aria-label="Buka Ringkasan, Hotspot & Detail Wilayah"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e5e7] bg-white text-[#0d6b67] shadow-2xs transition hover:bg-[#e1fbfa]"
            data-testid="map-analysis-dock-open-btn"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
        <span
          className="select-none text-[10px] font-bold uppercase tracking-widest text-[#62686f]"
          style={{ writingMode: 'vertical-rl' }}
        >
          Analisa Wilayah
        </span>
      </aside>
    )
  }

  return (
    <aside
      className="flex h-full w-[332px] max-w-full shrink-0 flex-col border-r border-[#e4e5e7] bg-[#f7f8f9]"
      aria-label="Analisa Wilayah Peta"
      data-testid="map-analysis-dock"
    >
      {/* Header matching Dashboard-SKDR SpasialPanel with SATUSEHAT tokens */}
      <div className="flex items-start justify-between gap-2 border-b border-[#e4e5e7] bg-white px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-bold leading-snug text-[#141313]">
            {selectedDetail ? selectedDetail.name : title}
          </p>
          <p className="truncate text-[11px] text-[#62686f]">
            {selectedDetail?.subtitle || subtitle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {selectedDetail && (
            <button
              type="button"
              onClick={() => {
                onClearSelection()
                setTab('ringkasan')
              }}
              title="Hapus pilihan wilayah"
              className="inline-flex items-center gap-0.5 rounded-md border border-[#e4e5e7] bg-white px-1.5 py-1 text-[10.5px] font-semibold text-[#62686f] transition hover:bg-[#f7f8f9] hover:text-[#141313]"
              data-testid="map-analysis-clear-region"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Wilayah
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Sembunyikan panel analisa"
            aria-label="Sembunyikan panel analisa"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#62686f] transition hover:bg-[#f1f2f3] hover:text-[#141313]"
            data-testid="map-analysis-dock-close-btn"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3-Tab Segmented Switch: Ringkasan | Hotspot | Detail wilayah */}
      <div
        role="tablist"
        aria-label="Tab Analisa Wilayah"
        className="grid grid-cols-3 gap-1 border-b border-[#e4e5e7] bg-white px-2.5 py-1.5"
      >
        {(
          [
            ['ringkasan', 'Ringkasan'],
            ['hotspot', 'Hotspot'],
            ['detail', 'Detail wilayah'],
          ] as Array<[AnalysisDockTab, string]>
        ).map(([key, label]) => {
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              data-testid={`map-analysis-tab-${key}`}
              className={`rounded-md px-2 py-1.5 text-[11.5px] font-semibold transition ${
                active
                  ? 'bg-[#e1fbfa] text-[#0d6b67]'
                  : 'bg-transparent text-[#4a4f53] hover:bg-[#f7f8f9]'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-[11.5px] text-[#141313]">
        {/* TAB 1: RINGKASAN */}
        {tab === 'ringkasan' && (
          <>
            <section
              className="rounded-xl border border-[#e4e5e7] bg-white p-3"
              data-testid="map-analysis-ringkasan"
            >
              <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-[#62686f]">
                Ringkasan
              </p>
              {summaryBullets.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-4 leading-relaxed text-[#2c2f33]">
                  {summaryBullets.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#62686f]">Memuat ringkasan data wilayah…</p>
              )}
            </section>

            <section className="rounded-xl border border-[#e4e5e7] bg-white p-3">
              <div className="mb-1.5 flex items-center gap-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#62686f]">
                  {curveTitle}
                </p>
                {curveTooltip && (
                  <span title={curveTooltip} className="inline-flex text-[#8c9298]">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>

              <MiniBarCurve rows={curveData} seriesLabel={curveSeriesLabel} height={128} />

              {curveFooter && (
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-[#f1f2f3] pt-2 text-center">
                  {curveFooter.map((item) => (
                    <div key={item.label}>
                      <p className="truncate text-[10.5px] text-[#62686f]">{item.label}</p>
                      <p className={`text-[12.5px] font-bold tabular-nums ${toneClass(item.tone)}`}>
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: HOTSPOT */}
        {tab === 'hotspot' && (
          <section
            className="rounded-xl border border-[#e4e5e7] bg-white p-3"
            data-testid="map-analysis-hotspot"
          >
            <div className="mb-2">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#62686f]">
                {hotspotTitle}
              </p>
              <p className="text-[10.5px] text-[#8c9298]">{hotspotSubtitle}</p>
            </div>

            {hotspots.length > 0 ? (
              <ol className="space-y-1.5">
                {hotspots.slice(0, 20).map((item, idx) => {
                  const isSelected = selectedId === item.id
                  const widthPct = Math.max(4, Math.min(100, (Math.abs(item.value || 0) / maxHotspotVal) * 100))
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectHotspot(item.id)}
                        data-testid="map-hotspot-row"
                        className={`w-full rounded-lg border px-2 py-1.5 text-left transition ${
                          isSelected
                            ? 'border-[#16b3ac] bg-[#e1fbfa]/60'
                            : 'border-transparent hover:border-[#e4e5e7] hover:bg-[#f7f8f9]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="w-4 shrink-0 text-right font-mono text-[10.5px] font-bold text-[#8c9298]">
                              {idx + 1}
                            </span>
                            <span className="truncate font-semibold text-[#141313]">
                              {item.name}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <strong className="tabular-nums text-[#141313]">{item.valueLabel}</strong>
                            {item.deltaText && (
                              <span
                                className={`ml-1 text-[10px] font-bold ${toneClass(item.deltaTone)}`}
                              >
                                {item.deltaText}
                              </span>
                            )}
                          </span>
                        </div>
                        {item.subLabel && (
                          <div className="ml-5.5 truncate text-[10px] text-[#62686f]">
                            {item.subLabel}
                          </div>
                        )}
                        <div className="ml-5.5 mt-1 h-1.5 w-auto overflow-hidden rounded-full bg-[#edf1f3]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: item.barColor || SATUSEHAT_SEMANTIC.brandStrong,
                            }}
                          />
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="py-4 text-center text-[#62686f]">
                Belum ada wilayah hotspot untuk filter aktif.
              </p>
            )}
          </section>
        )}

        {/* TAB 3: DETAIL WILAYAH */}
        {tab === 'detail' && (
          <div className="space-y-3" data-testid="map-analysis-detail">
            {!selectedDetail ? (
              <div className="rounded-xl border border-dashed border-[#cdd1d5] bg-white p-4 text-center leading-relaxed text-[#62686f]">
                {emptyDetailHint}
              </div>
            ) : (
              <>
                <section className="rounded-xl border border-[#16b3ac]/40 bg-white p-3">
                  <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-[#f1f2f3] pb-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-[#141313]">
                        {selectedDetail.name}
                      </p>
                      {selectedDetail.subtitle && (
                        <p className="truncate text-[10.5px] text-[#62686f]">
                          {selectedDetail.subtitle}
                        </p>
                      )}
                    </div>
                    {selectedDetail.badgeText && (
                      <TtdkBadge
                        variant={selectedDetail.badgeVariant || 'primary'}
                        appearance="soft"
                        size="sm"
                        rounded="full"
                        className="shrink-0"
                      >
                        {selectedDetail.badgeText}
                      </TtdkBadge>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    {selectedDetail.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-lg border border-[#f1f2f3] bg-[#f9fafb] px-1.5 py-2"
                      >
                        <p className="truncate text-[10px] text-[#62686f]">{m.label}</p>
                        <p className={`mt-0.5 text-[13px] font-bold tabular-nums ${toneClass(m.tone)}`}>
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {selectedDetail.curveData && selectedDetail.curveData.length > 0 && (
                    <div className="mt-3 border-t border-[#f1f2f3] pt-2.5">
                      {selectedDetail.curveTitle && (
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#62686f]">
                          {selectedDetail.curveTitle}
                        </p>
                      )}
                      <MiniBarCurve rows={selectedDetail.curveData} height={106} />
                    </div>
                  )}

                  {selectedDetail.actionButton && (
                    <div className="mt-3">
                      {selectedDetail.actionButton.href ? (
                        <Link href={selectedDetail.actionButton.href} className="block">
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="soft"
                            size="sm"
                            block
                          >
                            {selectedDetail.actionButton.label}
                          </TtdkButton>
                        </Link>
                      ) : (
                        <TtdkButton
                          type="button"
                          variant="primary"
                          appearance="soft"
                          size="sm"
                          block
                          onClick={selectedDetail.actionButton.onClick}
                        >
                          {selectedDetail.actionButton.label}
                        </TtdkButton>
                      )}
                    </div>
                  )}
                </section>

                {selectedDetail.breakdownRows && selectedDetail.breakdownRows.length > 0 && (
                  <section className="rounded-xl border border-[#e4e5e7] bg-white p-3">
                    <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-[#62686f]">
                      {selectedDetail.breakdownTitle || 'Rincian Indikator'}
                    </p>
                    <div className="space-y-1.5">
                      {selectedDetail.breakdownRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2 border-t border-[#f1f2f3] pt-1.5 first:border-t-0 first:pt-0"
                        >
                          <span className="truncate font-medium text-[#141313]">{row.label}</span>
                          {row.badgeVariant ? (
                            <TtdkBadge
                              variant={row.badgeVariant}
                              appearance="soft"
                              size="sm"
                              rounded="full"
                              className="shrink-0"
                            >
                              {row.value}
                            </TtdkBadge>
                          ) : (
                            <strong className="shrink-0 tabular-nums text-[#141313]">
                              {row.value}
                            </strong>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
