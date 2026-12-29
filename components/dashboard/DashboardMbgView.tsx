'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Filter,
  HeartPulse,
  MapPin,
  Minus,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MbgMapSection from '@/components/dashboard/MbgMapSection'
import TrendKpiCard, {
  buildSeriesTrend,
  type SparkPoint,
  type TrendKpiItem,
} from '@/components/dashboard/TrendKpiCard'
import { ErrorState, SkeletonChart } from '@/components/ui/Skeleton'
import {
  SatusehatEmpty,
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCalendar,
  TtdkCard,
  TtdkInput,
  TtdkPopover,
  TtdkRadio,
  TtdkSelectbox,
  TtdkText,
} from '@/components/ui/Satusehat'
import {
  fetchGiziDash,
  fetchKeracunanDash,
  type GiziDashData,
  type KeracunanDashData,
  type MbgRankRow,
} from '@/lib/dasbor-mbg-api'
import { MONTHS_ID } from '@/lib/epi-week'
import { peFetch } from '@/lib/pe-api'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  SATUSEHAT_SEMANTIC,
} from '@/lib/satusehat-theme'
import { useAuth } from '@/lib/skdr-auth'

export type MbgJenisAnalisa = 'kejadian' | 'kasus' | 'meninggal'
export type MbgGranularity = 'tahun' | 'bulan' | 'minggu' | 'harian'
export type MbgTipeGrafik = 'column' | 'line' | 'bar'
export type MbgDataLabelMode = 'ya' | 'tidak'
export type MbgSortMode = 'nama' | 'tertinggi' | 'terendah'

interface MbgFilterState {
  jenisAnalisa: MbgJenisAnalisa
  provinsi: string
  kabkota: string
  kecamatan: string
  granularity: MbgGranularity
  from: string
  to: string
  tipeGrafik: MbgTipeGrafik
  showDataLabel: MbgDataLabelMode
  urut: MbgSortMode
}

interface SelectOpt {
  label: string
  value: string
  code?: string
}

interface ChartDatum {
  key: string
  label: string
  fullLabel: string
  parent?: string | null
  kejadian: number
  kasus: number
  meninggal: number
  terpapar: number
  value: number
}

type BadgeVariant = 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'

interface MbgKpiCardProps {
  label: string
  value: number | null | undefined
  unit: string
  detail: string
  badgeText: string
  badgeVariant: BadgeVariant
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
  iconColor: string
  loading: boolean
  href?: string
}

const JENIS_ANALISA_OPTIONS: SelectOpt[] = [
  { label: 'Jumlah Kejadian', value: 'kejadian' },
  { label: 'Jumlah Kasus', value: 'kasus' },
  { label: 'Jumlah Meninggal', value: 'meninggal' },
]

const GRANULARITY_OPTIONS: SelectOpt[] = [
  { label: 'Tahun', value: 'tahun' },
  { label: 'Bulan', value: 'bulan' },
  { label: 'Minggu Epidemiologi', value: 'minggu' },
  { label: 'Harian', value: 'harian' },
]

const URUT_OPTIONS: SelectOpt[] = [
  { label: 'Nama Daerah', value: 'nama' },
  { label: 'Tertinggi', value: 'tertinggi' },
  { label: 'Terendah', value: 'terendah' },
]

const JENIS_META: Record<
  MbgJenisAnalisa,
  { label: string; titleNoun: string; unit: string; color: string }
> = {
  kejadian: {
    label: 'Jumlah Kejadian',
    titleNoun: 'Kejadian',
    unit: 'kejadian',
    color: '#16b3ac',
  },
  kasus: {
    label: 'Jumlah Kasus',
    titleNoun: 'Kasus',
    unit: 'kasus',
    color: '#3899fe',
  },
  meninggal: {
    label: 'Jumlah Meninggal',
    titleNoun: 'Kematian',
    unit: 'meninggal',
    color: '#d93025',
  },
}

const DEFAULT_FROM = '2026-01-01'
const DEFAULT_TO = '2026-12-31'

const fmtId = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : Number(v).toLocaleString('id-ID')

function formatDisplayDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

function normalizeCalendarDate(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
    return val.slice(0, 10)
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear()
    const m = String(val.getMonth() + 1).padStart(2, '0')
    const d = String(val.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return fallback
}

function formatShortDay(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const [y, m, d] = iso.split('-')
  const mIdx = Math.max(0, Math.min(11, Number(m) - 1))
  return `${d} ${MONTHS_ID[mIdx]} ${y}`
}

function MbgKpiCard({
  label,
  value,
  unit,
  detail,
  badgeText,
  badgeVariant,
  icon: Icon,
  iconBg,
  iconColor,
  loading,
  href,
}: MbgKpiCardProps) {
  const card = (
    <TtdkCard
      variant="bordered"
      rounded="md"
      size="sm"
      hoverable={Boolean(href)}
      clickable={Boolean(href)}
      loading={loading}
      headerBorder={false}
      headerStyle={{ paddingBottom: '2px' }}
      bodyStyle={{ paddingTop: '4px' }}
      className="h-full bg-white"
      title={
        <span className="truncate text-[13px] font-semibold text-[#141313]">
          {label}
        </span>
      }
      extra={
        <span
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: iconBg, color: iconColor }}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      }
    >
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-2xl leading-tight font-bold tracking-tight tabular-nums text-[#141313]">
          {fmtId(value)}
        </span>
        <span className="text-[11.5px] font-medium text-[#62686f]">{unit}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-[11.5px] text-[#62686f]" title={detail}>
          {detail}
        </p>
        <TtdkBadge variant={badgeVariant} appearance="soft" size="sm" rounded="full" className="shrink-0">
          {badgeText}
        </TtdkBadge>
      </div>
    </TtdkCard>
  )

  return href ? (
    <Link href={href} className="block h-full focus:outline-none">
      {card}
    </Link>
  ) : (
    card
  )
}

function MbgChartTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean
  payload?: any[]
  metric: MbgJenisAnalisa
}) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload as ChartDatum | undefined
  if (!row) return null
  const meta = JENIS_META[metric]

  return (
    <div className="min-w-[215px] space-y-1.5 rounded-lg border border-[#e4e5e7] bg-white p-3 text-xs shadow-md">
      <div className="border-b border-[#e4e5e7] pb-1.5">
        <p className="font-bold text-[#141313]">{row.fullLabel}</p>
        {row.parent && (
          <p className="text-[11px] font-medium text-[#62686f]">{row.parent}</p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold" style={{ color: meta.color }}>
          {meta.label}
        </span>
        <strong className="tabular-nums text-[#141313]">
          {fmtId(row.value)} {meta.unit}
        </strong>
      </div>
      <div className="space-y-1 border-t border-[#f1f2f3] pt-1.5 text-[11px] text-[#62686f]">
        <div className="flex items-center justify-between gap-4">
          <span>Jumlah Kejadian</span>
          <span className="tabular-nums font-semibold text-[#141313]">{fmtId(row.kejadian)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>Jumlah Kasus</span>
          <span className="tabular-nums font-semibold text-[#141313]">{fmtId(row.kasus)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>Jumlah Meninggal</span>
          <span className="tabular-nums font-semibold text-[#141313]">{fmtId(row.meninggal)}</span>
        </div>
        {row.terpapar > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span>Jumlah Terpapar</span>
            <span className="tabular-nums font-semibold text-[#141313]">{fmtId(row.terpapar)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function buildInitialFilter(scope?: { province_id?: number | null; kabkota_id?: number | null } | null): MbgFilterState {
  return {
    jenisAnalisa: 'kejadian',
    provinsi: scope?.province_id ? String(scope.province_id) : '',
    kabkota: scope?.kabkota_id ? String(scope.kabkota_id) : '',
    kecamatan: '',
    granularity: 'tahun',
    from: DEFAULT_FROM,
    to: DEFAULT_TO,
    tipeGrafik: 'column',
    showDataLabel: 'ya',
    urut: 'nama',
  }
}

export default function DashboardMbgView() {
  const { user, loading: authLoading } = useAuth()
  const scope = user?.scope || null
  const scopeKey = scope
    ? `${scope.level}:${scope.province_id}:${scope.kabkota_id || ''}`
    : 'nasional'

  const [draft, setDraft] = useState<MbgFilterState>(() => buildInitialFilter(scope))
  const [applied, setApplied] = useState<MbgFilterState>(() => buildInitialFilter(scope))

  const [kerData, setKerData] = useState<KeracunanDashData | null>(null)
  const [giziData, setGiziData] = useState<GiziDashData | null>(null)
  const [kerLoading, setKerLoading] = useState(true)
  const [giziLoading, setGiziLoading] = useState(true)
  const [error, setError] = useState('')

  const [collapsed, setCollapsed] = useState(false)
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [fromPopOpen, setFromPopOpen] = useState(false)
  const [toPopOpen, setToPopOpen] = useState(false)
  const [mapDrillProvCode, setMapDrillProvCode] = useState<string>(() =>
    scope?.province_code ? scope.province_code.padStart(2, '0') : ''
  )
  const [mapDrillKabCode, setMapDrillKabCode] = useState<string>(() =>
    scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : ''
  )

  // Cascading region master options
  const [provMaster, setProvMaster] = useState<SelectOpt[]>([])
  const [kabMaster, setKabMaster] = useState<SelectOpt[]>([])
  const [kecMaster, setKecMaster] = useState<SelectOpt[]>([])

  // Re-initialize filter when auth region scope changes
  useEffect(() => {
    if (authLoading) return
    const next = buildInitialFilter(scope)
    setDraft(next)
    setApplied(next)
  }, [authLoading, scopeKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load master provinces
  useEffect(() => {
    if (authLoading) return
    let active = true
    peFetch<{ data?: any[] }>('/api/v1/master/provinces?limit=100')
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.data) ? res.data : []
        const mapped = rows
          .filter((r) => r?.id != null && r?.name)
          .map((r) => ({
            value: String(r.id),
            label: String(r.name),
            code: r?.code ? String(r.code).replace(/\D/g, '').padStart(2, '0') : undefined,
          }))
          .sort((a, b) => a.label.localeCompare(b.label, 'id'))
        setProvMaster(mapped)
      })
      .catch(() => {
        if (active) setProvMaster([])
      })
    return () => {
      active = false
    }
  }, [authLoading, scopeKey])

  // Load master kab/kota when draft.provinsi changes
  useEffect(() => {
    if (authLoading) return
    const pid = draft.provinsi
    if (!pid) {
      setKabMaster([])
      return
    }
    let active = true
    peFetch<{ data?: any[] }>(`/api/v1/master/kabkota?province_id=${encodeURIComponent(pid)}&limit=200`)
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.data) ? res.data : []
        const mapped = rows
          .filter((r) => r?.id != null && r?.name)
          .map((r) => ({
            value: String(r.id),
            label: String(r.name),
            code: r?.code ? String(r.code).replace(/\D/g, '').padStart(4, '0') : undefined,
          }))
          .sort((a, b) => a.label.localeCompare(b.label, 'id'))
        setKabMaster(mapped)
      })
      .catch(() => {
        if (active) setKabMaster([])
      })
    return () => {
      active = false
    }
  }, [authLoading, draft.provinsi])

  // Load master kecamatan when draft.kabkota changes
  useEffect(() => {
    if (authLoading) return
    const kid = draft.kabkota
    if (!kid) {
      setKecMaster([])
      return
    }
    let active = true
    peFetch<{ data?: any }>(`/api/v1/analisa/opsi?kab=${encodeURIComponent(kid)}`)
      .then((res) => {
        if (!active) return
        const kecList = Array.isArray(res?.data?.kecamatan) ? res.data.kecamatan : []
        const mapped = kecList
          .map((k: any) => {
            const name = String(k?.label || k?.value || k?.name || '').trim()
            return name ? { value: name, label: name } : null
          })
          .filter(Boolean) as SelectOpt[]
        setKecMaster(mapped.sort((a, b) => a.label.localeCompare(b.label, 'id')))
      })
      .catch(() => {
        if (active) setKecMaster([])
      })
    return () => {
      active = false
    }
  }, [authLoading, draft.kabkota])

  const loadData = useCallback(
    async (f: MbgFilterState) => {
      setKerLoading(true)
      setGiziLoading(true)
      setError('')

      const effectiveProv = scope?.province_id ? String(scope.province_id) : f.provinsi
      const effectiveKab = scope?.kabkota_id ? String(scope.kabkota_id) : f.kabkota

      const kerParams = {
        from: f.from || undefined,
        to: f.to || undefined,
        province_id: effectiveProv || undefined,
        kabkota_id: effectiveKab || undefined,
        kecamatan: f.kecamatan || undefined,
      }

      const giziParams = {
        from: f.from || undefined,
        to: f.to || undefined,
        province_id: effectiveProv || undefined,
        kabkota_id: effectiveKab || undefined,
      }

      const [kerRes, giziRes] = await Promise.allSettled([
        fetchKeracunanDash(kerParams),
        fetchGiziDash(giziParams),
      ])

      if (kerRes.status === 'fulfilled' && kerRes.value && !Array.isArray(kerRes.value)) {
        setKerData(kerRes.value)
      } else {
        setKerData(null)
        if (kerRes.status === 'rejected') {
          setError(kerRes.reason?.message || 'Data Keracunan Pangan MBG belum berhasil dimuat.')
        }
      }
      setKerLoading(false)

      if (giziRes.status === 'fulfilled' && giziRes.value && !Array.isArray(giziRes.value)) {
        setGiziData(giziRes.value)
      } else {
        setGiziData(null)
      }
      setGiziLoading(false)
    },
    [scope?.province_id, scope?.kabkota_id],
  )

  useEffect(() => {
    if (authLoading) return
    loadData(applied)
  }, [authLoading, applied, loadData])

  // Merge API filter_options with master lists so dropdowns always have labels
  const provinceOptions: SelectOpt[] = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of provMaster) map.set(p.value, p.label)
    for (const p of kerData?.filter_options?.provinces || []) {
      if (p?.id != null && p?.name && !map.has(String(p.id))) {
        map.set(String(p.id), p.name)
      }
    }
    if (scope?.province_id && scope?.province_name && !map.has(String(scope.province_id))) {
      map.set(String(scope.province_id), scope.province_name)
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
  }, [provMaster, kerData?.filter_options?.provinces, scope?.province_id, scope?.province_name])

  const kabkotaOptions: SelectOpt[] = useMemo(() => {
    const map = new Map<string, string>()
    for (const k of kabMaster) map.set(k.value, k.label)
    const apiKabs = kerData?.filter_options?.kabkota || []
    for (const k of apiKabs) {
      if (
        k?.id != null &&
        k?.name &&
        (!draft.provinsi || String(k.province_id) === draft.provinsi) &&
        !map.has(String(k.id))
      ) {
        map.set(String(k.id), k.name)
      }
    }
    if (scope?.kabkota_id && scope?.kabkota_name && !map.has(String(scope.kabkota_id))) {
      map.set(String(scope.kabkota_id), scope.kabkota_name)
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
  }, [kabMaster, kerData?.filter_options?.kabkota, draft.provinsi, scope?.kabkota_id, scope?.kabkota_name])

  const kecamatanOptions: SelectOpt[] = useMemo(() => {
    const map = new Map<string, string>()
    for (const k of kecMaster) map.set(k.value, k.label)
    const apiKecs = kerData?.filter_options?.kecamatan || []
    for (const k of apiKecs) {
      const name = String(k?.name || '').trim()
      if (
        name &&
        (!draft.kabkota || k.kabkota_id == null || String(k.kabkota_id) === draft.kabkota) &&
        !map.has(name)
      ) {
        map.set(name, name)
      }
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
  }, [kecMaster, kerData?.filter_options?.kecamatan, draft.kabkota])

  const handleApply = () => {
    setApplied({ ...draft })
  }

  const handleReset = () => {
    const next = buildInitialFilter(scope)
    setDraft(next)
    setApplied(next)
    setMapDrillProvCode(scope?.province_code ? scope.province_code.padStart(2, '0') : '')
    setMapDrillKabCode(
      scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : '',
    )
  }

  // Sync map drilldown code with account scope or applied province filter
  useEffect(() => {
    if (scope?.province_code) {
      setMapDrillProvCode(scope.province_code.padStart(2, '0'))
    } else if (applied.provinsi) {
      const m = provMaster.find((p) => p.value === applied.provinsi)
      if (m?.code) setMapDrillProvCode(m.code)
    } else {
      setMapDrillProvCode('')
    }
    if (scope?.kemendagri_code) {
      setMapDrillKabCode(scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0'))
    } else if (applied.kabkota) {
      const mk = kabMaster.find((k) => k.value === applied.kabkota)
      if (mk?.code) setMapDrillKabCode(mk.code)
    } else {
      setMapDrillKabCode('')
    }
  }, [scope?.province_code, scope?.kemendagri_code, applied.provinsi, applied.kabkota, provMaster, kabMaster])

  const activeMapProvCode = scope?.province_code
    ? scope.province_code.padStart(2, '0')
    : mapDrillProvCode

  const activeMapProvName = useMemo(() => {
    if (scope?.province_name) return scope.province_name
    if (applied.provinsi) {
      return provinceOptions.find((p) => p.value === applied.provinsi)?.label || ''
    }
    if (activeMapProvCode) {
      return provMaster.find((p) => p.code === activeMapProvCode)?.label || ''
    }
    return ''
  }, [scope?.province_name, applied.provinsi, provinceOptions, activeMapProvCode, provMaster])

  const handleMapSelectProvince = useCallback(
    (provCode: string) => {
      if (scope?.province_id) return
      const clean = provCode.padStart(2, '0')
      setMapDrillProvCode(clean)
      setMapDrillKabCode('')
      const m = provMaster.find((p) => p.code === clean)
      if (m) {
        const next: MbgFilterState = {
          ...draft,
          provinsi: m.value,
          kabkota: '',
          kecamatan: '',
        }
        setDraft(next)
        setApplied(next)
      }
    },
    [scope?.province_id, provMaster, draft],
  )

  const handleMapResetNational = useCallback(() => {
    if (scope?.province_id) return
    setMapDrillProvCode('')
    setMapDrillKabCode('')
    const next: MbgFilterState = {
      ...draft,
      provinsi: '',
      kabkota: '',
      kecamatan: '',
    }
    setDraft(next)
    setApplied(next)
  }, [scope?.province_id, draft])

  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (!scope?.kabkota_id && draft.kabkota) n += 1
    if (draft.kecamatan) n += 1
    if (draft.tipeGrafik !== 'column') n += 1
    if (draft.showDataLabel !== 'ya') n += 1
    if (draft.urut !== 'nama') n += 1
    return n
  }, [draft.kabkota, draft.kecamatan, draft.tipeGrafik, draft.showDataLabel, draft.urut, scope?.kabkota_id])

  const kerKpi = kerData?.kpis
  const giziKpi = giziData?.kpis

  // Row 1: Kerpang MBG KPI Cards (5 SATUSEHAT TrendKpiCards with sparklines & period-over-period comparison)
  const kerpangTrendCards: TrendKpiItem[] = useMemo(() => {
    const cfrText = kerKpi?.cfr_pct != null ? `CFR ${kerKpi.cfr_pct.toFixed(2)}%` : 'CFR 0,00%'
    const weekly = kerData?.weekly_trend || []
    const hmWeeks = kerData?.heatmap?.weeks || []
    const hmProvs = kerData?.heatmap?.by_province || []

    const activeProvSeries: SparkPoint[] =
      hmWeeks.length > 0 && hmProvs.length > 0
        ? hmWeeks.map((wm, idx) => ({
            label: wm.label || `M${idx + 1}`,
            value: hmProvs.reduce(
              (acc, p) => acc + ((p.values_kejadian?.[idx] || 0) > 0 ? 1 : 0),
              0,
            ),
          }))
        : weekly.map((w) => ({
            label: w.label || `M${w.week}`,
            value: w.kejadian > 0 ? 1 : 0,
          }))

    const kejadianSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.kejadian || 0),
    }))
    const kasusSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.kasus || 0),
    }))
    const meninggalSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.meninggal || 0),
    }))
    const kabTrendSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.kejadian || 0),
    }))

    return [
      {
        id: 'kerpang-provinsi',
        label: 'Provinsi',
        value: kerKpi?.provinsi_unik ?? 0,
        unit: 'provinsi',
        icon: MapPin,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: 'Terdampak MBG',
        sparkLabel: 'Provinsi Terdampak',
        sparkUnit: 'provinsi',
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(activeProvSeries),
      },
      {
        id: 'kerpang-kabkota',
        label: 'Kab/Kota',
        value: kerKpi?.kabkota_unik ?? 0,
        unit: 'kab/kota',
        icon: Building2,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtId(kerKpi?.sppg_unik)} SPPG`,
        sparkLabel: 'Kejadian Mingguan',
        sparkUnit: 'kejadian',
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(kabTrendSeries),
      },
      {
        id: 'kerpang-kejadian',
        label: 'Kejadian',
        value: kerKpi?.total_kejadian ?? 0,
        unit: 'kejadian',
        icon: ShieldAlert,
        iconBg: '#fff3e0',
        iconColor: '#f88000',
        extraNote: `${fmtId(kerKpi?.dilaporkan)} lapor · ${fmtId(kerKpi?.ditutup)} tutup`,
        href: '/keracunan-mbg',
        ...buildSeriesTrend(kejadianSeries),
      },
      {
        id: 'kerpang-kasus',
        label: 'Kasus',
        value: kerKpi?.total_kasus ?? 0,
        unit: 'orang',
        icon: Users,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: `${fmtId(kerKpi?.rawat_inap)} rawat inap · ${fmtId(kerKpi?.total_sekolah_terdampak)} sekolah`,
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(kasusSeries),
      },
      {
        id: 'kerpang-kematian',
        label: 'Kematian',
        value: kerKpi?.total_meninggal ?? 0,
        unit: 'kasus',
        icon: HeartPulse,
        iconBg: '#f1f2f3',
        iconColor: '#4a4f53',
        extraNote: `${cfrText} · ${fmtId(kerKpi?.sembuh)} sembuh`,
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(meninggalSeries),
      },
    ]
  }, [kerKpi, kerData?.weekly_trend, kerData?.heatmap])

  // Row 2: Rekap SLHS KPI Cards (5 SATUSEHAT TrendKpiCards with sparklines & period-over-period comparison)
  const slhsTrendCards: TrendKpiItem[] = useMemo(() => {
    const totalPeriksa = giziKpi?.total_kunjungan ?? 0
    const baik = giziKpi?.rekap12_baik ?? 0
    const belumBaik = giziKpi?.rekap12_belum_baik ?? 0
    const pctBaik = totalPeriksa > 0 ? ((baik / totalPeriksa) * 100).toFixed(1) : '0.0'
    const pctBelum = totalPeriksa > 0 ? ((belumBaik / totalPeriksa) * 100).toFixed(1) : '0.0'

    const weekly = giziData?.weekly_trend || []
    const hmWeeks = giziData?.heatmap?.weeks || []
    const hmProvs = giziData?.heatmap?.by_province || []

    const activeProvSeries: SparkPoint[] =
      hmWeeks.length > 0 && hmProvs.length > 0
        ? hmWeeks.map((wm, idx) => ({
            label: wm.label || `M${idx + 1}`,
            value: hmProvs.reduce(
              (acc, p) => acc + ((p.values_kunjungan?.[idx] || 0) > 0 ? 1 : 0),
              0,
            ),
          }))
        : weekly.map((w) => ({
            label: w.label || `M${w.week}`,
            value: w.kunjungan > 0 ? 1 : 0,
          }))

    const kunjunganSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.kunjungan || 0),
    }))
    const baikSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.rekap12_baik || 0),
    }))
    const belumSeries: SparkPoint[] = weekly.map((w) => ({
      label: w.label || `M${w.week}`,
      value: Number(w.rekap12_belum_baik || 0),
    }))

    return [
      {
        id: 'slhs-provinsi',
        label: 'Provinsi',
        value: giziKpi?.provinsi_unik ?? 0,
        unit: 'provinsi',
        icon: MapPin,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: 'Cakupan SLHS',
        sparkLabel: 'Provinsi Aktif SLHS',
        sparkUnit: 'provinsi',
        href: '/dashboard/mbg/pengawasan',
        ...buildSeriesTrend(activeProvSeries),
      },
      {
        id: 'slhs-kabkota',
        label: 'Kab/Kota',
        value: giziKpi?.kabkota_unik ?? 0,
        unit: 'kab/kota',
        icon: Building2,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtId(giziKpi?.sppg_unik)} SPPG`,
        sparkLabel: 'Pemeriksaan SLHS',
        sparkUnit: 'pemeriksaan',
        href: '/dashboard/mbg/pengawasan',
        ...buildSeriesTrend(kunjunganSeries),
      },
      {
        id: 'slhs-pemeriksaan',
        label: 'Pemeriksaan',
        value: giziKpi?.total_kunjungan ?? 0,
        unit: 'pemeriksaan',
        icon: ClipboardCheck,
        iconBg: '#e1fbfa',
        iconColor: '#128f8a',
        extraNote: `${fmtId(giziKpi?.dikirim)} kirim · ${fmtId(giziKpi?.draf)} draf`,
        href: '/pengawasan-gizi',
        ...buildSeriesTrend(kunjunganSeries),
      },
      {
        id: 'slhs-rekomendasikan',
        label: 'Rekomendasikan',
        value: giziKpi?.rekap12_baik ?? 0,
        unit: 'unit laik',
        icon: CheckCircle2,
        iconBg: '#e6f7f0',
        iconColor: '#047b5d',
        extraNote: `${pctBaik}% laik SLHS`,
        href: '/dashboard/mbg/pengawasan',
        ...buildSeriesTrend(baikSeries),
      },
      {
        id: 'slhs-pembinaan',
        label: 'Tidak Direkomendasikan',
        value: giziKpi?.rekap12_belum_baik ?? 0,
        unit: 'pembinaan',
        icon: AlertTriangle,
        iconBg: '#fff3e0',
        iconColor: '#f88000',
        extraNote: `${pctBelum}% tindak lanjut`,
        href: '/dashboard/mbg/pengawasan',
        ...buildSeriesTrend(belumSeries),
      },
    ]
  }, [giziKpi, giziData?.weekly_trend, giziData?.heatmap])

  // Build chart data based on applied filter settings
  const chartData: ChartDatum[] = useMemo(() => {
    if (!kerData) return []
    const pickVal = (r: { kejadian: number; kasus: number; meninggal: number }) =>
      applied.jenisAnalisa === 'kasus'
        ? r.kasus
        : applied.jenisAnalisa === 'meninggal'
        ? r.meninggal
        : r.kejadian

    const sortRows = (rows: ChartDatum[], chronologicalDefault: boolean) => {
      const next = [...rows]
      if (applied.urut === 'tertinggi') {
        next.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'id'))
      } else if (applied.urut === 'terendah') {
        next.sort((a, b) => a.value - b.value || a.label.localeCompare(b.label, 'id'))
      } else if (!chronologicalDefault) {
        next.sort((a, b) => a.label.localeCompare(b.label, 'id'))
      }
      return next
    }

    if (applied.granularity === 'tahun') {
      const rankProv: MbgRankRow[] = kerData.ranking?.provinsi || []
      const rankKab: MbgRankRow[] = kerData.ranking?.kabkota || []
      const rankKec: MbgRankRow[] = kerData.ranking?.kecamatan || []

      let source: MbgRankRow[] = rankProv
      if (applied.kecamatan) {
        source = rankKec.length > 0 ? rankKec : rankKab.length > 0 ? rankKab : rankProv
      } else if (applied.kabkota) {
        source = rankKec.length > 0 ? rankKec : rankKab.length > 0 ? rankKab : rankProv
      } else if (applied.provinsi) {
        source = rankKab.length > 0 ? rankKab : rankProv
      }

      const mapped: ChartDatum[] = source.map((r, i) => ({
        key: `${r.id ?? i}-${r.name}`,
        label: r.name,
        fullLabel: r.name,
        parent: r.parent,
        kejadian: r.kejadian || 0,
        kasus: r.kasus || 0,
        meninggal: r.meninggal || 0,
        terpapar: r.terpapar || 0,
        value: pickVal(r),
      }))
      return sortRows(mapped, false)
    }

    if (applied.granularity === 'bulan') {
      const byMonth = new Map<
        string,
        { kejadian: number; kasus: number; meninggal: number; terpapar: number }
      >()
      const daily = kerData.daily_series || []
      if (daily.length > 0) {
        for (const d of daily) {
          const ym = String(d.tanggal || '').slice(0, 7)
          if (!/^\d{4}-\d{2}$/.test(ym)) continue
          const cur = byMonth.get(ym) || { kejadian: 0, kasus: 0, meninggal: 0, terpapar: 0 }
          cur.kejadian += d.kejadian || 0
          cur.kasus += d.kasus || 0
          cur.meninggal += d.meninggal || 0
          cur.terpapar += d.terpapar || 0
          byMonth.set(ym, cur)
        }
      } else {
        for (const w of kerData.weekly_trend || []) {
          const ym = String(w.week_start || '').slice(0, 7)
          if (!/^\d{4}-\d{2}$/.test(ym)) continue
          const cur = byMonth.get(ym) || { kejadian: 0, kasus: 0, meninggal: 0, terpapar: 0 }
          cur.kejadian += w.kejadian || 0
          cur.kasus += w.kasus || 0
          cur.meninggal += w.meninggal || 0
          cur.terpapar += w.terpapar || 0
          byMonth.set(ym, cur)
        }
      }

      const mapped: ChartDatum[] = Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([ym, v]) => {
          const [y, m] = ym.split('-')
          const mLabel = `${MONTHS_ID[Math.max(0, Math.min(11, Number(m) - 1))]} ${y}`
          return {
            key: ym,
            label: mLabel,
            fullLabel: `Bulan ${mLabel}`,
            kejadian: v.kejadian,
            kasus: v.kasus,
            meninggal: v.meninggal,
            terpapar: v.terpapar,
            value: pickVal(v),
          }
        })
      return sortRows(mapped, true)
    }

    if (applied.granularity === 'minggu') {
      const weeks = kerData.weekly_trend || []
      const mapped: ChartDatum[] = weeks.map((w) => ({
        key: `${w.year}-W${w.week}`,
        label: `M${String(w.week).padStart(2, '0')} ${w.year}`,
        fullLabel: `Minggu Epidemiologi ${w.week} · ${w.year} (${formatShortDay(w.week_start)})`,
        kejadian: w.kejadian || 0,
        kasus: w.kasus || 0,
        meninggal: w.meninggal || 0,
        terpapar: w.terpapar || 0,
        value: pickVal(w),
      }))
      return sortRows(mapped, true)
    }

    // Harian
    const daily = kerData.daily_series || []
    const mapped: ChartDatum[] = daily.map((d) => ({
      key: d.tanggal,
      label: formatDisplayDate(d.tanggal),
      fullLabel: formatShortDay(d.tanggal),
      kejadian: d.kejadian || 0,
      kasus: d.kasus || 0,
      meninggal: d.meninggal || 0,
      terpapar: d.terpapar || 0,
      value: pickVal(d),
    }))
    return sortRows(mapped, true)
  }, [kerData, applied])

  const activeMetric = JENIS_META[applied.jenisAnalisa]

  const regionTitleText = useMemo(() => {
    if (applied.kecamatan) return `Kecamatan ${applied.kecamatan}`
    if (applied.kabkota) {
      const kName =
        kabkotaOptions.find((k) => k.value === applied.kabkota)?.label ||
        scope?.kabkota_name ||
        `Kab/Kota #${applied.kabkota}`
      return kName
    }
    if (applied.provinsi) {
      const pName =
        provinceOptions.find((p) => p.value === applied.provinsi)?.label ||
        scope?.province_name ||
        `Provinsi #${applied.provinsi}`
      return `Provinsi ${pName}`
    }
    return 'seluruh Indonesia'
  }, [applied.kecamatan, applied.kabkota, applied.provinsi, kabkotaOptions, provinceOptions, scope])

  const periodTitleText = useMemo(() => {
    const yFrom = applied.from.slice(0, 4)
    const yTo = applied.to.slice(0, 4)
    const isFullSingleYear =
      yFrom === yTo && applied.from === `${yFrom}-01-01` && applied.to === `${yTo}-12-31`

    if (applied.granularity === 'tahun') {
      return isFullSingleYear
        ? `pada tahun ${yFrom}`
        : `periode ${formatDisplayDate(applied.from)} s.d. ${formatDisplayDate(applied.to)}`
    }
    const gLabel =
      applied.granularity === 'bulan'
        ? 'per Bulan'
        : applied.granularity === 'minggu'
        ? 'per Minggu Epidemiologi'
        : 'Harian'
    return isFullSingleYear
      ? `${gLabel} pada tahun ${yFrom}`
      : `${gLabel} (${formatDisplayDate(applied.from)} s.d. ${formatDisplayDate(applied.to)})`
  }, [applied.from, applied.to, applied.granularity])

  const chartTitle = `${activeMetric.titleNoun} Keracunan Pangan MBG ${regionTitleText} ${periodTitleText}`

  const chartSummary = useMemo(() => {
    const total = chartData.reduce((a, c) => a + c.value, 0)
    const maxItem = chartData.reduce<ChartDatum | null>(
      (best, cur) => (!best || cur.value > best.value ? cur : best),
      null,
    )
    return { total, count: chartData.length, maxItem }
  }, [chartData])

  const verticalBarHeight = Math.min(1100, Math.max(380, chartData.length * 32 + 90))
  const rotateXLabels = chartData.length > 8
  const xAxisHeight = rotateXLabels ? 128 : 44

  return (
    <div className="space-y-6" data-testid="dashboard-mbg-view">
      {/* Section 1: Compact & Collapsible Filter Card (Default Open) — SATUSEHAT Design System */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={filterOpen}
        data-testid="mbg-filter-card"
        title={
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: SATUSEHAT_SEMANTIC.brandSubtle, color: SATUSEHAT_SEMANTIC.brandDeep }}
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Dashboard Program MBG
                </TtdkText>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {activeMetric.label}
                </TtdkBadge>
                {!filterOpen && (
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    {formatDisplayDate(applied.from)} s.d. {formatDisplayDate(applied.to)} · {regionTitleText}
                  </TtdkBadge>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Saring indikator Keracunan Pangan MBG &amp; Rekap SLHS menurut wilayah, periode, dan tipe visualisasi
              </p>
            </div>
          </div>
        }
        extra={
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            onClick={() => setFilterOpen((v) => !v)}
            data-testid="mbg-filter-toggle"
            iconLeft={
              filterOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {filterOpen ? 'Sembunyikan Filter' : 'Buka Filter'}
          </TtdkButton>
        }
      >
        {filterOpen ? (
          <div className="space-y-3.5" data-testid="mbg-filter-form">
            {/* Compact Primary Row (4 Core Inputs) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Jenis Analisa * */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Jenis Analisa <span className="text-[#d93025]">*</span>
                </label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Jenis Analisa"
                  options={JENIS_ANALISA_OPTIONS}
                  value={draft.jenisAnalisa}
                  onChange={(v: any) =>
                    setDraft((prev) => ({
                      ...prev,
                      jenisAnalisa: (v as MbgJenisAnalisa) || 'kejadian',
                    }))
                  }
                />
              </div>

              {/* 2. Provinsi */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Provinsi
                </label>
                <TtdkSelectbox
                  searchable
                  clearable={!scope?.province_id}
                  disabled={Boolean(scope?.province_id)}
                  size="sm"
                  rounded="md"
                  block
                  placeholder="Semua Provinsi (Nasional)"
                  searchPlaceholder="Cari provinsi..."
                  aria-label="Provinsi"
                  options={provinceOptions}
                  value={draft.provinsi}
                  onChange={(v: any) =>
                    setDraft((prev) => ({
                      ...prev,
                      provinsi: String(v || ''),
                      kabkota: '',
                      kecamatan: '',
                    }))
                  }
                />
              </div>

              {/* 3. Tahun * (Granularitas Periode) */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Granularitas Periode <span className="text-[#d93025]">*</span>
                </label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Periode Pengelompokan Tahun"
                  options={GRANULARITY_OPTIONS}
                  value={draft.granularity}
                  onChange={(v: any) =>
                    setDraft((prev) => ({
                      ...prev,
                      granularity: (v as MbgGranularity) || 'tahun',
                    }))
                  }
                />
              </div>

              {/* 4. Rentang Tanggal */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Rentang Tanggal
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="min-w-0 flex-1">
                    <TtdkPopover
                      open={fromPopOpen}
                      onOpenChange={setFromPopOpen}
                      arrow
                      content={{ side: 'bottom', align: 'start', sideOffset: 6 }}
                      panel={
                        <div className="p-2">
                          <TtdkCalendar
                            locale="id-ID"
                            size="sm"
                            rounded="md"
                            variant="flat"
                            value={draft.from}
                            max={draft.to}
                            onValueChange={(val: unknown) => {
                              const nextFrom = normalizeCalendarDate(val, draft.from)
                              setDraft((prev) => ({
                                ...prev,
                                from: nextFrom,
                                to: nextFrom > prev.to ? nextFrom : prev.to,
                              }))
                              setFromPopOpen(false)
                            }}
                          />
                        </div>
                      }
                    >
                      <div className="cursor-pointer">
                        <TtdkInput
                          readOnly
                          size="sm"
                          rounded="md"
                          aria-label="Tanggal Mulai"
                          placeholder="DD-MM-YYYY"
                          value={formatDisplayDate(draft.from)}
                          iconRight={<CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                        />
                      </div>
                    </TtdkPopover>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-[#62686f]">s.d.</span>
                  <div className="min-w-0 flex-1">
                    <TtdkPopover
                      open={toPopOpen}
                      onOpenChange={setToPopOpen}
                      arrow
                      content={{ side: 'bottom', align: 'end', sideOffset: 6 }}
                      panel={
                        <div className="p-2">
                          <TtdkCalendar
                            locale="id-ID"
                            size="sm"
                            rounded="md"
                            variant="flat"
                            value={draft.to}
                            min={draft.from}
                            onValueChange={(val: unknown) => {
                              const nextTo = normalizeCalendarDate(val, draft.to)
                              setDraft((prev) => ({
                                ...prev,
                                to: nextTo,
                                from: nextTo < prev.from ? nextTo : prev.from,
                              }))
                              setToPopOpen(false)
                            }}
                          />
                        </div>
                      }
                    >
                      <div className="cursor-pointer">
                        <TtdkInput
                          readOnly
                          size="sm"
                          rounded="md"
                          aria-label="Tanggal Akhir"
                          placeholder="DD-MM-YYYY"
                          value={formatDisplayDate(draft.to)}
                          iconRight={<CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                        />
                      </div>
                    </TtdkPopover>
                  </div>
                </div>
              </div>
            </div>

            {/* Expandable Advanced Filter Panel */}
            {showMoreFilters && (
              <div
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-3.5 sm:grid-cols-2 lg:grid-cols-3"
                data-testid="mbg-advanced-filters"
              >
                {/* Kab/Kota */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">Kab/Kota</label>
                  <TtdkSelectbox
                    searchable
                    clearable={!scope?.kabkota_id}
                    disabled={Boolean(scope?.kabkota_id) || !draft.provinsi}
                    size="sm"
                    rounded="md"
                    block
                    placeholder={draft.provinsi ? '- Pilih Kab/Kota -' : 'Pilih Provinsi terlebih dahulu'}
                    searchPlaceholder="Cari kab/kota..."
                    aria-label="Kab/Kota"
                    options={kabkotaOptions}
                    value={draft.kabkota}
                    onChange={(v: any) =>
                      setDraft((prev) => ({
                        ...prev,
                        kabkota: String(v || ''),
                        kecamatan: '',
                      }))
                    }
                  />
                </div>

                {/* Kecamatan */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">Kecamatan</label>
                  <TtdkSelectbox
                    searchable
                    clearable
                    disabled={!draft.kabkota}
                    size="sm"
                    rounded="md"
                    block
                    placeholder={draft.kabkota ? '- Pilih Kecamatan -' : 'Pilih Kab/Kota terlebih dahulu'}
                    searchPlaceholder="Cari kecamatan..."
                    aria-label="Kecamatan"
                    options={kecamatanOptions}
                    value={draft.kecamatan}
                    onChange={(v: any) =>
                      setDraft((prev) => ({
                        ...prev,
                        kecamatan: String(v || ''),
                      }))
                    }
                  />
                </div>

                {/* Urut */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">Urutkan Grafik</label>
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Urutkan Grafik"
                    options={URUT_OPTIONS}
                    value={draft.urut}
                    onChange={(v: any) =>
                      setDraft((prev) => ({
                        ...prev,
                        urut: (v as MbgSortMode) || 'nama',
                      }))
                    }
                  />
                </div>

                {/* Tipe Grafik * */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Tipe Grafik <span className="text-[#d93025]">*</span>
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Tipe Grafik"
                    className="flex min-h-[38px] flex-wrap items-center gap-4 rounded-lg border border-[#e4e5e7] bg-white px-3 py-1.5"
                  >
                    {(
                      [
                        { value: 'column', label: 'Column' },
                        { value: 'line', label: 'Line' },
                        { value: 'bar', label: 'Bar' },
                      ] as const
                    ).map((opt) => (
                      <TtdkRadio
                        key={opt.value}
                        name="mbg-tipe-grafik"
                        size="sm"
                        label={opt.label}
                        checked={draft.tipeGrafik === opt.value}
                        onChange={(checked: boolean) => {
                          if (checked) {
                            setDraft((prev) => ({ ...prev, tipeGrafik: opt.value }))
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Tampilkan Data Label */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Tampilkan Data Label
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Tampilkan Data Label"
                    className="flex min-h-[38px] flex-wrap items-center gap-5 rounded-lg border border-[#e4e5e7] bg-white px-3 py-1.5"
                  >
                    {(
                      [
                        { value: 'ya', label: 'Ya' },
                        { value: 'tidak', label: 'Tidak' },
                      ] as const
                    ).map((opt) => (
                      <TtdkRadio
                        key={opt.value}
                        name="mbg-data-label"
                        size="sm"
                        label={opt.label}
                        checked={draft.showDataLabel === opt.value}
                        onChange={(checked: boolean) => {
                          if (checked) {
                            setDraft((prev) => ({ ...prev, showDataLabel: opt.value }))
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0f2] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  onClick={handleApply}
                  loading={kerLoading}
                  data-testid="mbg-filter-apply"
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Proses
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={handleReset}
                  data-testid="mbg-filter-reset"
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Reset
                </TtdkButton>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  data-testid="mbg-more-filters-toggle"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0d6b67] transition hover:bg-[#e1fbfa]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {showMoreFilters ? 'Sembunyikan Filter Lanjutan' : 'Tampilkan Filter Lanjutan'}
                  </span>
                  {activeAdvancedCount > 0 && (
                    <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#0d6b67] px-1 text-[10px] font-bold text-white">
                      {activeAdvancedCount}
                    </span>
                  )}
                  {showMoreFilters ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#62686f]">
                <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                  Rentang: {formatDisplayDate(draft.from)} s.d. {formatDisplayDate(draft.to)}
                </TtdkBadge>
                {scope && (
                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                    Wilayah Akun: {scope.label}
                  </TtdkBadge>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62686f]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#141313]">Filter aktif:</span>
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                {activeMetric.label}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {formatDisplayDate(applied.from)} s.d. {formatDisplayDate(applied.to)}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Wilayah: {regionTitleText}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Grafik: {applied.tipeGrafik.toUpperCase()}
              </TtdkBadge>
            </div>
          </div>
        )}
      </TtdkCard>

      {/* Section 2: Keracunan Pangan MBG KPI Cards (5 SATUSEHAT Trend KPI Cards with Sparklines) */}
      <section aria-label="KPI Keracunan Pangan MBG" className="space-y-3" data-testid="mbg-kpi-kerpang">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              Keracunan Pangan MBG
            </TtdkText>
            <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
              Program MBG
            </TtdkBadge>
          </div>
          <Link
            href="/dashboard/mbg/keracunan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d6b67] hover:underline"
          >
            Lihat Detail Keracunan Pangan MBG
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {kerpangTrendCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={kerLoading && !kerData}
              idPrefix="mbg-kerpang"
            />
          ))}
        </div>
      </section>

      {/* Section 3: Rekap SLHS KPI Cards (5 SATUSEHAT Trend KPI Cards with Sparklines) */}
      <section aria-label="KPI Rekap SLHS" className="space-y-3" data-testid="mbg-kpi-slhs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              Rekap SLHS
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              Sertifikat Laik Higiene Sanitasi
            </TtdkBadge>
          </div>
          <Link
            href="/dashboard/mbg/pengawasan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d6b67] hover:underline"
          >
            Lihat Pengawasan Gizi
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {slhsTrendCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={giziLoading && !giziData}
              idPrefix="mbg-slhs"
            />
          ))}
        </div>
      </section>

      {error && (
        <TtdkAlert variant="danger" appearance="soft" title="Gagal memuat data Keracunan Pangan MBG">
          {error}
        </TtdkAlert>
      )}

      {/* Section 4: Interactive 3-Pane Map Layer MBG (Ringkasan | Hotspot | Detail wilayah + Pengaturan Peta) */}
      <MbgMapSection
        kerData={kerData}
        giziData={giziData}
        loading={kerLoading || giziLoading}
        selectedProvCode={activeMapProvCode}
        selectedKabCode={mapDrillKabCode}
        selectedProvName={activeMapProvName}
        lockedProv={Boolean(scope?.province_id)}
        periodLabel={`${formatDisplayDate(applied.from)} s.d. ${formatDisplayDate(applied.to)}`}
        onSelectProvinceCode={handleMapSelectProvince}
        onSelectKabkotaCode={setMapDrillKabCode}
        onResetNational={handleMapResetNational}
      />

      {/* Section 5 (Preserved 100%): Panel KERACUNAN MAKAN MBG Chart Visualization */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={false}
        bodyStyle={{ padding: '20px' }}
        data-testid="mbg-keracunan-panel"
      >
        {/* Panel Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e5e7] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: SATUSEHAT_SEMANTIC.brandSubtle, color: SATUSEHAT_SEMANTIC.brandDeep }}
            >
              <Utensils className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold tracking-[0.02em] text-[#141313]">
                  KERACUNAN MAKAN MBG
                </h2>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {activeMetric.label}
                </TtdkBadge>
              </div>
              <p className="truncate text-[12px] text-[#62686f]">
                Analisis distribusi dan tren kejadian, kasus, serta kematian keracunan pangan Program MBG
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              aria-label="Muat ulang data Keracunan Makan MBG"
              title="Muat ulang data"
              onClick={() => loadData(applied)}
              loading={kerLoading}
              iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Muat Ulang
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              aria-label={collapsed ? 'Bentangkan panel Keracunan Makan MBG' : 'Perkecil panel Keracunan Makan MBG'}
              title={collapsed ? 'Bentangkan panel' : 'Perkecil panel'}
              onClick={() => setCollapsed((v) => !v)}
              style={{ width: '34px', minWidth: '34px', padding: 0 }}
            >
              {collapsed ? (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </TtdkButton>
          </div>
        </div>

        {!collapsed && (
          <div className="mt-5 space-y-6">
            {/* Chart Visualization Area */}
            <div className="space-y-4" data-testid="mbg-chart-section">
              <div className="flex flex-col items-center justify-between gap-2 text-center">
                <h3 className="text-sm font-bold text-[#141313] sm:text-[15px]">
                  {chartTitle}
                </h3>
                {!kerLoading && chartData.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#62686f]">
                    <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                      Total {activeMetric.label}: {fmtId(chartSummary.total)}
                    </TtdkBadge>
                    <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                      {chartSummary.count} {applied.granularity === 'tahun' ? 'wilayah' : 'periode'}
                    </TtdkBadge>
                    {chartSummary.maxItem && (
                      <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                        Tertinggi: {chartSummary.maxItem.label} ({fmtId(chartSummary.maxItem.value)})
                      </TtdkBadge>
                    )}
                  </div>
                )}
              </div>

              {kerLoading ? (
                <SkeletonChart />
              ) : error && chartData.length === 0 ? (
                <ErrorState message={error} onRetry={() => loadData(applied)} />
              ) : chartData.length === 0 ? (
                <SatusehatEmpty
                  icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                  title="Belum ada data Keracunan Pangan MBG"
                  description="Tidak ditemukan catatan kejadian pada kombinasi wilayah dan rentang tanggal yang dipilih. Ubah rentang tanggal atau tekan Reset untuk melihat seluruh data."
                  action={
                    <TtdkButton
                      type="button"
                      variant="primary"
                      appearance="outline"
                      size="sm"
                      rounded="md"
                      onClick={handleReset}
                    >
                      Reset Filter
                    </TtdkButton>
                  }
                />
              ) : (
                <div className="rounded-xl border border-[#e4e5e7] bg-white p-3 sm:p-5">
                  {applied.tipeGrafik === 'column' && (
                    <div className="h-[460px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData}
                          margin={{ top: 24, right: 16, left: 8, bottom: rotateXLabels ? 12 : 8 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                          <XAxis
                            dataKey="label"
                            interval={0}
                            height={xAxisHeight}
                            angle={rotateXLabels ? -90 : 0}
                            textAnchor={rotateXLabels ? 'end' : 'middle'}
                            tick={{ ...RECHARTS_AXIS_TICK, fontSize: chartData.length > 22 ? 10 : 11 }}
                            tickLine={false}
                            axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                            dy={rotateXLabels ? 4 : 8}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={RECHARTS_AXIS_TICK}
                            tickLine={false}
                            axisLine={false}
                            width={52}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(22, 179, 172, 0.08)' }}
                            content={<MbgChartTooltip metric={applied.jenisAnalisa} />}
                          />
                          <Legend
                            verticalAlign="bottom"
                            wrapperStyle={{ fontSize: '12px', paddingTop: '10px', color: '#141313' }}
                          />
                          <Bar
                            dataKey="value"
                            name={activeMetric.label}
                            fill={activeMetric.color}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={42}
                          >
                            {applied.showDataLabel === 'ya' && (
                              <LabelList
                                dataKey="value"
                                position="top"
                                formatter={(v: any) => fmtId(Number(v))}
                                style={{
                                  fontSize: chartData.length > 22 ? 10 : 11,
                                  fontWeight: 600,
                                  fill: '#141313',
                                }}
                              />
                            )}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {applied.tipeGrafik === 'line' && (
                    <div className="h-[460px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={chartData}
                          margin={{ top: 24, right: 20, left: 8, bottom: rotateXLabels ? 12 : 8 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                          <XAxis
                            dataKey="label"
                            interval={0}
                            height={xAxisHeight}
                            angle={rotateXLabels ? -90 : 0}
                            textAnchor={rotateXLabels ? 'end' : 'middle'}
                            tick={{ ...RECHARTS_AXIS_TICK, fontSize: chartData.length > 22 ? 10 : 11 }}
                            tickLine={false}
                            axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                            dy={rotateXLabels ? 4 : 8}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={RECHARTS_AXIS_TICK}
                            tickLine={false}
                            axisLine={false}
                            width={52}
                          />
                          <Tooltip content={<MbgChartTooltip metric={applied.jenisAnalisa} />} />
                          <Legend
                            verticalAlign="bottom"
                            wrapperStyle={{ fontSize: '12px', paddingTop: '10px', color: '#141313' }}
                          />
                          <Line
                            type="monotone"
                            dataKey="value"
                            name={activeMetric.label}
                            stroke={activeMetric.color}
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: activeMetric.color, strokeWidth: 2, stroke: '#ffffff' }}
                            activeDot={{ r: 6, fill: activeMetric.color, stroke: '#ffffff', strokeWidth: 2 }}
                          >
                            {applied.showDataLabel === 'ya' && (
                              <LabelList
                                dataKey="value"
                                position="top"
                                offset={8}
                                formatter={(v: any) => fmtId(Number(v))}
                                style={{
                                  fontSize: chartData.length > 22 ? 10 : 11,
                                  fontWeight: 600,
                                  fill: '#141313',
                                }}
                              />
                            )}
                          </Line>
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {applied.tipeGrafik === 'bar' && (
                    <div className="w-full" style={{ height: `${verticalBarHeight}px` }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData}
                          layout="vertical"
                          margin={{ top: 12, right: 48, left: 12, bottom: 16 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} horizontal={false} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={RECHARTS_AXIS_TICK}
                            tickLine={false}
                            axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                          />
                          <YAxis
                            type="category"
                            dataKey="label"
                            width={180}
                            interval={0}
                            tick={{ ...RECHARTS_AXIS_TICK, fontSize: 11 }}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(22, 179, 172, 0.08)' }}
                            content={<MbgChartTooltip metric={applied.jenisAnalisa} />}
                          />
                          <Legend
                            verticalAlign="bottom"
                            wrapperStyle={{ fontSize: '12px', paddingTop: '10px', color: '#141313' }}
                          />
                          <Bar
                            dataKey="value"
                            name={activeMetric.label}
                            fill={activeMetric.color}
                            radius={[0, 4, 4, 0]}
                            barSize={18}
                          >
                            {applied.showDataLabel === 'ya' && (
                              <LabelList
                                dataKey="value"
                                position="right"
                                offset={6}
                                formatter={(v: any) => fmtId(Number(v))}
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  fill: '#141313',
                                }}
                              />
                            )}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </TtdkCard>
    </div>
  )
}
