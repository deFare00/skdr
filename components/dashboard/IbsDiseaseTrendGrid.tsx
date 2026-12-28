'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSun,
  MapPin,
  Minus,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { CuacaDailyPoint, CuacaRiskTag, CuacaWeeklyPoint } from '@/app/api/cuaca/route'
import { ErrorState, SkeletonChart } from '@/components/ui/Skeleton'
import { SatusehatEmpty, TtdkBadge, TtdkCard, TtdkText } from '@/components/ui/Satusehat'
import { getWeeksInYear } from '@/lib/epi-week'
import { peFetch } from '@/lib/pe-api'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { DKI_KABKOTA_META, JAKBAR_KECAMATAN_META, type UserRegionScope } from '@/lib/region-scope'
import { RECHARTS_GRID_STROKE, RECHARTS_TOOLTIP_STYLE, SATUSEHAT_SEMANTIC } from '@/lib/satusehat-theme'

export interface TrendFilterInput {
  penyakit: string[]
  kelompok: string
  provinsi: string
  kabkota: string
  kecamatan: string
  unit: string
  sy: number
  ey: number
  sw: number
  ew: number
}

export interface GeoOptionMeta {
  label: string
  value: string
  latitude?: number | null
  longitude?: number | null
}

export interface TrendDiseaseCatalogItem {
  code: string
  name: string
}

interface RawPoint {
  year: number
  week: number
  diseaseKey: string
  kasus: number
}

interface CuacaApiResponse {
  success?: boolean
  label?: string
  source?: string
  forecast?: CuacaDailyPoint[]
  risks?: CuacaRiskTag[]
  weekly?: Record<string, CuacaWeeklyPoint>
}

interface Props {
  filter: TrendFilterInput
  filterApplied: boolean
  penyakitTouched: boolean
  scope: UserRegionScope | null
  provinces: GeoOptionMeta[]
  kabkotaList: GeoOptionMeta[]
  diseaseCatalog: TrendDiseaseCatalogItem[]
  matchDiseaseCode: (rawKey: string, rawName: string) => string
  parseEpiYearWeek: (mingguLabel: string, wsKey?: string) => { year: number; week: number } | null
  normText: (s: string | null | undefined) => string
}

export const PRIORITY_IBS_CARDS: { code: string; fallbackName: string }[] = [
  { code: 'ISPA', fallbackName: 'ISPA' },
  { code: '01AWD', fallbackName: 'Diare Akut' },
  { code: '04ARI', fallbackName: 'Pneumonia' },
  { code: '21STF', fallbackName: 'Suspek Demam Tifoid' },
  { code: '16SDF', fallbackName: 'Suspek Dengue' },
  { code: '08DBT', fallbackName: 'Gigitan Hewan Penular Rabies' },
  { code: '24ILI', fallbackName: 'ILI (Penyakit Serupa Influenza)' },
  { code: '27HFMD', fallbackName: 'Suspek HFMD' },
]

function shortenRegionHeadline(raw: string): string {
  return raw
    .replace(/^Kota Administrasi\s+/i, '')
    .replace(/^Administrasi\s+/i, '')
    .replace(/^Provinsi\s+/i, '')
    .trim()
    .toUpperCase()
}

function WeatherCodeIcon({ code }: { code: number }) {
  if (code >= 95) return <CloudLightning className="mx-auto h-5 w-5 text-[#f37024]" aria-hidden="true" />
  if (code >= 51) return <CloudRain className="mx-auto h-5 w-5 text-[#1e81e8]" aria-hidden="true" />
  if (code === 0 || code === 1) return <Sun className="mx-auto h-5 w-5 text-[#f3a11e]" aria-hidden="true" />
  if (code === 2) return <CloudSun className="mx-auto h-5 w-5 text-[#16b3ac]" aria-hidden="true" />
  return <Cloud className="mx-auto h-5 w-5 text-[#62686f]" aria-hidden="true" />
}

function compactInt(v: number): string {
  if (!Number.isFinite(v)) return '0'
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`
  if (v >= 10_000) return `${Math.round(v / 1_000)}rb`
  return v.toLocaleString('id-ID')
}

interface CardSlotDatum {
  key: string
  year: number
  week: number
  shortLabel: string
  fullLabel: string
  kasus: number | null
  rainScaled: number
  climateIdx: number
  precipMm: number
  tempMean: number
}

interface TrendCardTooltipProps {
  active?: boolean
  payload?: { payload?: CardSlotDatum }[]
}

function DiseaseTrendTooltip({ active, payload }: TrendCardTooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div style={RECHARTS_TOOLTIP_STYLE} className="border px-2.5 py-2 text-[11px] leading-snug">
      <div className="font-bold text-[#141313]">{row.fullLabel}</div>
      <div className="mt-1 space-y-0.5 text-[#4a4f53]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#1e81e8] font-medium">Kasus IBS:</span>
          <span className="font-bold tabular-nums text-[#141313]">
            {row.kasus === null ? 'Belum lapor' : row.kasus.toLocaleString('id-ID')}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#d97706]">Kelembapan / Suhu:</span>
          <span className="font-semibold tabular-nums">
            {row.climateIdx}% · {row.tempMean}°C
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#3899fe]">Curah Hujan:</span>
          <span className="font-semibold tabular-nums">{row.precipMm} mm</span>
        </div>
      </div>
    </div>
  )
}

export default function IbsDiseaseTrendGrid({
  filter,
  filterApplied,
  penyakitTouched,
  scope,
  provinces,
  kabkotaList,
  diseaseCatalog,
  matchDiseaseCode,
  parseEpiYearWeek,
  normText,
}: Props) {
  const [cardMode, setCardMode] = useState<'priority' | 'filtered'>('priority')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rawPoints, setRawPoints] = useState<RawPoint[]>([])
  const [reportedWeekKeys, setReportedWeekKeys] = useState<string[]>([])
  const [cuaca, setCuaca] = useState<CuacaApiResponse | null>(null)

  useEffect(() => {
    if (filterApplied && penyakitTouched) {
      setCardMode('filtered')
    } else if (!filterApplied) {
      setCardMode('priority')
    }
  }, [filterApplied, penyakitTouched])

  const sy = Math.min(filter.sy, filter.ey)
  const ey = Math.max(filter.sy, filter.ey)
  const sw = sy === ey ? Math.min(filter.sw, filter.ew) : filter.sw
  const ew = sy === ey ? Math.max(filter.sw, filter.ew) : filter.ew

  const effectiveProv = filter.provinsi || (scope ? String(scope.province_id) : '')
  const effectiveKab = filter.kabkota || (scope?.kabkota_id ? String(scope.kabkota_id) : '')

  const weatherTarget = useMemo(() => {
    const provMatch = provinces.find((p) => p.value === effectiveProv)
    const kabMatch =
      kabkotaList.find((k) => k.value === effectiveKab) ||
      DKI_KABKOTA_META.find((k) => String(k.id) === effectiveKab)

    let lat = -6.202166
    let lng = 106.835944
    let headline = 'INDONESIA (JAKARTA)'
    let badge = 'Nasional'

    if (
      effectiveProv === '11' ||
      scope?.province_code === '31' ||
      normText(provMatch?.label) === 'jakarta'
    ) {
      lat = -6.202166
      lng = 106.835944
      headline = 'DKI JAKARTA'
      badge = 'Provinsi DKI Jakarta'
    } else if (provMatch) {
      if (typeof provMatch.latitude === 'number' && typeof provMatch.longitude === 'number') {
        lat = provMatch.latitude
        lng = provMatch.longitude
      }
      headline = shortenRegionHeadline(provMatch.label)
      badge = provMatch.label
    } else if (scope) {
      lat = scope.mapCenter[1]
      lng = scope.mapCenter[0]
      headline = shortenRegionHeadline(scope.province_name)
      badge = scope.province_name
    }

    if (effectiveKab) {
      if (kabMatch && typeof kabMatch.latitude === 'number' && typeof kabMatch.longitude === 'number') {
        lat = kabMatch.latitude
        lng = kabMatch.longitude
      } else if (scope?.kabkota_id && String(scope.kabkota_id) === effectiveKab) {
        lat = scope.mapCenter[1]
        lng = scope.mapCenter[0]
      }
      const kLabel =
        ('label' in (kabMatch || {}) ? (kabMatch as GeoOptionMeta).label : (kabMatch as { name?: string })?.name) ||
        scope?.kabkota_name ||
        ''
      if (kLabel) {
        headline = shortenRegionHeadline(kLabel)
        badge = kLabel
      }
    }

    if (filter.kecamatan) {
      const kecMeta = JAKBAR_KECAMATAN_META.find(
        (k) => normText(k.name) === normText(filter.kecamatan)
      )
      if (kecMeta) {
        lat = kecMeta.latitude
        lng = kecMeta.longitude
      }
      headline = `${filter.kecamatan.toUpperCase()} — ${headline}`
      badge = `Kec. ${filter.kecamatan}`
    }

    if (filter.unit) {
      badge = filter.unit
    }

    return { lat, lng, headline, badge }
  }, [
    effectiveProv,
    effectiveKab,
    filter.kecamatan,
    filter.unit,
    provinces,
    kabkotaList,
    scope,
    normText,
  ])

  const loadData = useMemo(
    () => async () => {
      setLoading(true)
      setError(null)
      try {
        const common = new URLSearchParams({
          sumber: 'ibs',
          sy: String(sy),
          sw: String(sw),
          ey: String(ey),
          ew: String(ew),
        })
        if (effectiveProv) common.set('prov', effectiveProv)
        if (effectiveKab) common.set('kab', effectiveKab)
        if (filter.kecamatan) common.set('kec', filter.kecamatan)
        if (filter.kelompok && filter.kelompok !== '-') common.set('kelompok', filter.kelompok)

        const weatherQs = new URLSearchParams({
          lat: String(weatherTarget.lat),
          lng: String(weatherTarget.lng),
          label: weatherTarget.headline,
          sy: String(sy),
          sw: String(sw),
          ey: String(ey),
          ew: String(ew),
        })

        const fetchCases = async () => {
          if (filter.unit) {
            const daftarQs = new URLSearchParams(common)
            daftarQs.set('jenis', 'agregat')
            daftarQs.set('per', '10000')
            daftarQs.set('q', filter.unit)
            const res = await peFetch<{
              data?: { minggu?: string; unit?: string; penyakit?: string; kasus?: number }[]
            }>(`/api/v1/analisa/daftar?${daftarQs.toString()}`)
            const targetUnitNorm = normText(filter.unit)
            const pts: RawPoint[] = []
            const wks = new Set<string>()
            for (const row of res?.data || []) {
              if (normText(row.unit) !== targetUnitNorm) continue
              const yw = parseEpiYearWeek(String(row.minggu || ''))
              if (!yw) continue
              const rawName = String(row.penyakit || '').trim()
              const code = matchDiseaseCode(rawName, rawName)
              pts.push({
                year: yw.year,
                week: yw.week,
                diseaseKey: code,
                kasus: Number(row.kasus || 0),
              })
              wks.add(`${yw.year}-${yw.week}`)
            }
            return { pts, wks: Array.from(wks) }
          }

          const pivQs = new URLSearchParams(common)
          pivQs.set('baris', 'periode')
          pivQs.set('kolom', 'penyakit')
          pivQs.set('periode', 'minggu')
          const res = await peFetch<{ data?: (string | number)[][] }>(
            `/api/v1/analisa/pivot?${pivQs.toString()}`
          )
          const pts: RawPoint[] = []
          const wks = new Set<string>()
          for (const row of res?.data || []) {
            const label = String(row[0] || '')
            const key = String(row[1] || '')
            const pLabel = String(row[2] || '').trim()
            const pKey = String(row[3] || '').trim()
            const yw = parseEpiYearWeek(label, key)
            if (!yw) continue
            const code = matchDiseaseCode(pKey, pLabel)
            pts.push({
              year: yw.year,
              week: yw.week,
              diseaseKey: code,
              kasus: Number(row[5] || 0),
            })
            wks.add(`${yw.year}-${yw.week}`)
          }
          return { pts, wks: Array.from(wks) }
        }

        const fetchWeather = async (): Promise<CuacaApiResponse | null> => {
          try {
            const res = await fetch(`${PUBLIC_BASE_PATH}/api/cuaca?${weatherQs.toString()}`, {
              cache: 'no-store',
            })
            if (!res.ok) return null
            return (await res.json()) as CuacaApiResponse
          } catch {
            return null
          }
        }

        const [caseRes, weatherRes] = await Promise.all([fetchCases(), fetchWeather()])
        setRawPoints(caseRes.pts)
        setReportedWeekKeys(caseRes.wks)
        if (weatherRes) setCuaca(weatherRes)
      } catch (err: any) {
        setError(err?.message || 'Gagal memuat ringkasan tren penyakit IBS SKDR.')
      } finally {
        setLoading(false)
      }
    },
    [
      sy,
      sw,
      ey,
      ew,
      effectiveProv,
      effectiveKab,
      filter.kecamatan,
      filter.kelompok,
      filter.unit,
      weatherTarget.lat,
      weatherTarget.lng,
      weatherTarget.headline,
      matchDiseaseCode,
      parseEpiYearWeek,
      normText,
    ]
  )

  useEffect(() => {
    loadData()
  }, [loadData])

  const cards = useMemo(() => {
    const slots: { key: string; year: number; week: number; shortLabel: string; fullLabel: string }[] = []
    const multiYear = sy !== ey
    for (let y = sy; y <= ey; y += 1) {
      const maxW = getWeeksInYear(y)
      const wFrom = y === sy ? Math.max(1, Math.min(maxW, sw)) : 1
      const wTo = y === ey ? Math.max(1, Math.min(maxW, ew)) : maxW
      for (let w = wFrom; w <= wTo; w += 1) {
        slots.push({
          key: `${y}-${w}`,
          year: y,
          week: w,
          shortLabel: multiYear ? `${String(y).slice(-2)}-M${w}` : `M-${w}`,
          fullLabel: `Minggu ${w}, ${y}`,
        })
      }
    }

    if (slots.length === 0) return []

    const reportedSet = new Set(reportedWeekKeys)
    let latestIdx = -1
    for (let i = slots.length - 1; i >= 0; i -= 1) {
      if (reportedSet.has(slots[i].key)) {
        latestIdx = i
        break
      }
    }
    const activeEndIdx = latestIdx >= 0 ? latestIdx : slots.length - 1

    const lookup = new Map<string, number>()
    for (const pt of rawPoints) {
      const k = `${pt.diseaseKey}|${pt.year}-${pt.week}`
      lookup.set(k, (lookup.get(k) || 0) + pt.kasus)
    }

    const weeklyWeather = cuaca?.weekly || {}
    const maxPrecip = Math.max(
      20,
      ...slots.map((sl) => weeklyWeather[sl.key]?.precipMm ?? 0)
    )

    const targetList: { code: string; name: string }[] =
      cardMode === 'filtered' && filter.penyakit.length > 0
        ? filter.penyakit.map((code) => ({
            code,
            name: diseaseCatalog.find((d) => d.code === code)?.name || code,
          }))
        : PRIORITY_IBS_CARDS.map((p) => ({
            code: p.code,
            name: diseaseCatalog.find((d) => d.code === p.code)?.name || p.fallbackName,
          }))

    const yearRangeText = sy === ey ? String(sy) : `${sy}–${ey}`

    return targetList.map((item, idx) => {
      let totalKasus = 0
      const series: CardSlotDatum[] = slots.map((sl, sIdx) => {
        const isAfterLastReport = latestIdx >= 0 && sIdx > activeEndIdx
        const rawVal = lookup.get(`${item.code}|${sl.key}`) || 0
        if (!isAfterLastReport) totalKasus += rawVal
        const wInfo = weeklyWeather[sl.key]
        const precipMm = wInfo?.precipMm ?? 0
        const humidityPct = wInfo?.humidityPct ?? 72
        const tempMean = wInfo?.tempMean ?? 28
        const rainScaled = Math.min(100, Math.round((precipMm / maxPrecip) * 85))
        return {
          key: sl.key,
          year: sl.year,
          week: sl.week,
          shortLabel: sl.shortLabel,
          fullLabel: sl.fullLabel,
          kasus: isAfterLastReport ? null : rawVal,
          rainScaled,
          climateIdx: humidityPct,
          precipMm,
          tempMean,
        }
      })

      const last4Start = Math.max(0, activeEndIdx - 3)
      const prev4Start = Math.max(0, last4Start - 4)
      const last4Slice = series.slice(last4Start, activeEndIdx + 1)
      const prev4Slice = series.slice(prev4Start, last4Start)

      const sumSlice = (arr: CardSlotDatum[]) =>
        arr.reduce((acc, row) => acc + (row.kasus ?? 0), 0)
      const last4Sum = sumSlice(last4Slice)
      const prev4Sum = sumSlice(prev4Slice)

      let trend: 'turun' | 'stabil' | 'naik' = 'stabil'
      if (prev4Slice.length === 0) {
        trend = 'stabil'
      } else if (prev4Sum === 0) {
        trend = last4Sum > 0 ? 'naik' : 'stabil'
      } else {
        const pct = ((last4Sum - prev4Sum) / prev4Sum) * 100
        if (pct > 10) trend = 'naik'
        else if (pct < -10) trend = 'turun'
      }

      const latestPoint = series[activeEndIdx]
      const latestCases = latestPoint?.kasus ?? 0
      const latestLabel = latestPoint?.shortLabel || `M-${ew}`

      return {
        rank: idx + 1,
        code: item.code,
        gradId: `ibs-card-${item.code.replace(/[^a-zA-Z0-9_-]/g, '_')}-${idx}`,
        name: item.name,
        trend,
        totalKasus,
        yearRangeText,
        latestLabel,
        latestCases,
        series,
        last4Slice,
      }
    })
  }, [sy, ey, sw, ew, rawPoints, reportedWeekKeys, cuaca, cardMode, filter.penyakit, diseaseCatalog])

  const forecastList = cuaca?.forecast || []
  const maxForecastRain = Math.max(10, ...forecastList.map((f) => f.precipMm))

  return (
    <div className="space-y-5" data-testid="ibs-disease-trend-section">
      {/* Header Tren Penyakit IBS SKDR + Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-4 w-4 text-[#0d6b67]" aria-hidden="true" />
            <TtdkText as="h3" size="md" weight="bold" className="text-[#141313]">
              Tren Penyakit IBS SKDR
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              <MapPin className="mr-1 inline h-3 w-3" aria-hidden="true" />
              {weatherTarget.badge}
            </TtdkBadge>
            <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
              {sy === ey ? `Tahun ${sy} · M${sw}–M${ew}` : `${sy} M${sw} – ${ey} M${ew}`}
            </TtdkBadge>
            {filter.kelompok !== '-' && (
              <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                Kelompok: {filter.kelompok}
              </TtdkBadge>
            )}
          </div>
          <p className="mt-1 text-xs text-[#62686f]">
            Prakiraan cuaca wilayah dan tren mingguan indikator IBS beserta evaluasi 4 minggu epidemiologi terakhir.
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] p-1 text-xs">
          <button
            type="button"
            onClick={() => setCardMode('priority')}
            className={`rounded-md px-3 py-1.5 font-semibold transition ${
              cardMode === 'priority'
                ? 'bg-[#16b3ac] text-white shadow-xs'
                : 'text-[#62686f] hover:text-[#141313]'
            }`}
            data-testid="ibs-trend-mode-priority"
          >
            8 Penyakit Utama SKDR
          </button>
          <button
            type="button"
            onClick={() => setCardMode('filtered')}
            disabled={filter.penyakit.length === 0}
            className={`rounded-md px-3 py-1.5 font-semibold transition disabled:opacity-50 ${
              cardMode === 'filtered'
                ? 'bg-[#16b3ac] text-white shadow-xs'
                : 'text-[#62686f] hover:text-[#141313]'
            }`}
            data-testid="ibs-trend-mode-filtered"
          >
            Sesuai Filter ({filter.penyakit.length})
          </button>
        </div>
      </div>

      {/* Weather Strip — SATUSEHAT Design System Card */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="sm"
        className="bg-[#f8fbfb] border-[#d6eeee]"
        data-testid="ibs-weather-card"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d6b67]">
              <CloudRain className="h-4 w-4 shrink-0 text-[#16b3ac]" aria-hidden="true" />
              <span>Prakiraan Cuaca 7 Hari ke Depan — {weatherTarget.headline}</span>
            </div>
            <span className="text-[11px] font-medium text-[#62686f]">
              Sumber: {cuaca?.source || 'Open-Meteo'}
            </span>
          </div>

          {loading && forecastList.length === 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[92px] animate-pulse rounded-lg border border-[#e4e5e7] bg-white/80"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {forecastList.map((day) => {
                const barHeightPct = Math.max(12, Math.round((day.precipMm / maxForecastRain) * 100))
                return (
                  <div
                    key={day.date}
                    className="flex flex-col items-center justify-between rounded-lg border border-[#e4e5e7] bg-white px-2.5 py-2 text-center shadow-2xs"
                  >
                    <WeatherCodeIcon code={day.weatherCode} />
                    <div className="mt-1 text-xs font-bold tabular-nums text-[#141313]">
                      {day.tempMax}°/{day.tempMin}°
                    </div>
                    <div className="mt-1.5 flex h-5 w-full items-end overflow-hidden rounded-[4px] bg-[#edf2f7]">
                      <div
                        className="w-full rounded-t-[4px] bg-[#1e81e8] transition-all"
                        style={{ height: `${barHeightPct}%` }}
                        title={`${day.precipMm} mm`}
                      />
                    </div>
                    <div className="mt-1 text-[11px] font-medium tabular-nums text-[#4a4f53]">
                      {day.precipMm.toFixed(1)}mm
                    </div>
                    <div className="text-[10.5px] text-[#62686f]">{day.dayLabel}</div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e1eeee] pt-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#4a4f53]">Risiko Kesehatan:</span>
              {(cuaca?.risks || []).map((r) => (
                <TtdkBadge
                  key={r.code}
                  variant={r.severity}
                  appearance="soft"
                  size="sm"
                  rounded="full"
                >
                  <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  {r.label}
                </TtdkBadge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#62686f]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-3 rounded-[2px] bg-[#1e81e8]" />
                <span>Kasus Mingguan</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-3 rounded-[2px] bg-[#7cb7f7]" />
                <span>Curah Hujan</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-[#f3a11e]" />
                <span>Kelembapan (%)</span>
              </span>
            </div>
          </div>
        </div>
      </TtdkCard>

      {/* Grid 2-Kolom Kartu Penyakit IBS SKDR */}
      {loading && rawPoints.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-[#e4e5e7] bg-white p-4">
              <SkeletonChart />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : cards.length === 0 ? (
        <SatusehatEmpty
          icon={<Activity className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
          title="Belum ada data penyakit IBS pada filter ini"
          description="Sesuaikan kembali pilihan penyakit, wilayah, atau rentang minggu di atas."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-testid="ibs-disease-cards-grid">
          {cards.map((card) => (
            <TtdkCard
              key={card.code}
              variant="bordered"
              rounded="md"
              size="sm"
              className="bg-white"
              data-testid={`ibs-disease-card-${card.code}`}
            >
              <div className="space-y-2.5">
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-sm font-bold text-[#0d6b67]">
                    {card.rank}. {card.name}
                  </h4>
                  <TtdkBadge
                    variant={
                      card.trend === 'naik'
                        ? 'danger'
                        : card.trend === 'turun'
                        ? 'success'
                        : 'info'
                    }
                    appearance="soft"
                    size="sm"
                    rounded="full"
                    className="shrink-0"
                  >
                    {card.trend === 'naik' ? (
                      <>
                        <TrendingUp className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        Meningkat
                      </>
                    ) : card.trend === 'turun' ? (
                      <>
                        <TrendingDown className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        Menurun
                      </>
                    ) : (
                      <>
                        <Minus className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        Stabil
                      </>
                    )}
                  </TtdkBadge>
                </div>

                {/* Inner Chart Body: Multi-week Trend + 4 MINGGU AKHIR Inset */}
                <div className="flex items-stretch gap-2.5">
                  <div className="h-[138px] min-w-0 flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={card.series}
                        margin={{ top: 6, right: 2, left: -8, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id={card.gradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={SATUSEHAT_SEMANTIC.blue} stopOpacity={0.22} />
                            <stop offset="95%" stopColor={SATUSEHAT_SEMANTIC.blue} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="2 2"
                          stroke={RECHARTS_GRID_STROKE}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{ fontSize: 9.5, fill: '#62686f' }}
                          interval="preserveStartEnd"
                          minTickGap={22}
                          axisLine={{ stroke: '#e4e5e7' }}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="kasus"
                          width={38}
                          allowDecimals={false}
                          tick={{ fontSize: 9.5, fill: '#62686f' }}
                          tickFormatter={(v) => compactInt(Number(v || 0))}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="weather"
                          orientation="right"
                          width={24}
                          domain={[0, 100]}
                          ticks={[0, 25, 50, 75, 100]}
                          tick={{ fontSize: 9, fill: '#d97706' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<DiseaseTrendTooltip />} />
                        <Bar
                          yAxisId="weather"
                          dataKey="rainScaled"
                          fill="#7cb7f7"
                          fillOpacity={0.55}
                          radius={[2, 2, 0, 0]}
                          maxBarSize={7}
                          isAnimationActive={false}
                        />
                        <Area
                          yAxisId="kasus"
                          type="monotone"
                          dataKey="kasus"
                          stroke="#1e81e8"
                          strokeWidth={1.8}
                          fill={`url(#${card.gradId})`}
                          dot={false}
                          activeDot={{ r: 3.5, fill: '#1e81e8' }}
                          connectNulls={false}
                          isAnimationActive={false}
                        />
                        <Line
                          yAxisId="weather"
                          type="monotone"
                          dataKey="climateIdx"
                          stroke="#f3a11e"
                          strokeWidth={1.3}
                          strokeDasharray="3 3"
                          dot={false}
                          isAnimationActive={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Inset Box: 4 MINGGU AKHIR */}
                  <div className="flex w-[114px] shrink-0 flex-col justify-between border-l border-[#e4e5e7] pl-2.5">
                    <div className="rounded bg-[#094845] px-1.5 py-0.5 text-center text-[9px] font-bold tracking-wider text-white uppercase">
                      4 Minggu Akhir
                    </div>
                    <div className="mt-1 h-[108px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                          data={card.last4Slice}
                          margin={{ top: 6, right: 4, left: 4, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="2 2"
                            stroke="#eef0f2"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="shortLabel"
                            tick={{ fontSize: 8.5, fill: '#62686f' }}
                            interval="preserveStartEnd"
                            axisLine={{ stroke: '#e4e5e7' }}
                            tickLine={false}
                          />
                          <YAxis yAxisId="kasus" hide domain={['auto', 'auto']} />
                          <YAxis yAxisId="weather" orientation="right" hide domain={[0, 100]} />
                          <Tooltip content={<DiseaseTrendTooltip />} />
                          <Bar
                            yAxisId="weather"
                            dataKey="rainScaled"
                            fill="#7cb7f7"
                            fillOpacity={0.45}
                            radius={[2, 2, 0, 0]}
                            maxBarSize={10}
                            isAnimationActive={false}
                          />
                          <Line
                            yAxisId="kasus"
                            type="monotone"
                            dataKey="kasus"
                            stroke="#1e81e8"
                            strokeWidth={1.8}
                            dot={{ r: 2.3, fill: '#1e81e8', strokeWidth: 0 }}
                            connectNulls={false}
                            isAnimationActive={false}
                          />
                          <Line
                            yAxisId="weather"
                            type="monotone"
                            dataKey="climateIdx"
                            stroke="#f3a11e"
                            strokeWidth={1.2}
                            strokeDasharray="2 2"
                            dot={false}
                            isAnimationActive={false}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-[#eef0f2] pt-2 text-[11.5px] text-[#62686f]">
                  <span>
                    Total {card.yearRangeText}:{' '}
                    <strong className="font-bold tabular-nums text-[#141313]">
                      {card.totalKasus.toLocaleString('id-ID')}
                    </strong>
                  </span>
                  <span>
                    {card.latestLabel}:{' '}
                    <strong className="font-bold tabular-nums text-[#141313]">
                      {card.latestCases.toLocaleString('id-ID')}
                    </strong>{' '}
                    kasus
                  </span>
                </div>
              </div>
            </TtdkCard>
          ))}
        </div>
      )}
    </div>
  )
}
