'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bug,
  Building2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  FileSpreadsheet,
  Filter,
  HeartPulse,
  LayoutDashboard,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Stethoscope,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '@/components/PageHeader'
import DashboardEbsView from '@/components/dashboard/DashboardEbsView'
import DashboardIbsView from '@/components/dashboard/DashboardIbsView'
import DashboardMbgView from '@/components/dashboard/DashboardMbgView'
import DashboardPemetaanRisikoView from '@/components/dashboard/DashboardPemetaanRisikoView'
import DashboardZoonosisView from '@/components/dashboard/DashboardZoonosisView'
import TrendKpiCard, {
  buildSeriesTrend,
  type SparkPoint,
  type TrendKpiItem,
} from '@/components/dashboard/TrendKpiCard'
import { ErrorState, SkeletonChart } from '@/components/ui/Skeleton'
import {
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkRadio,
  TtdkSelectbox,
  TtdkText,
} from '@/components/ui/Satusehat'
import { fetchKeracunanDash, type KeracunanDashData } from '@/lib/dasbor-mbg-api'
import { peFetch } from '@/lib/pe-api'
import { useAuth } from '@/lib/skdr-auth'
import type { SpasialResp } from '@/lib/spasial-api'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  SATUSEHAT_SEMANTIC,
} from '@/lib/satusehat-theme'
import type {
  ComplianceItem,
  KinerjaApiResponse,
  PeringatanDiniItem,
} from '@/components/dasbor-menu/KinerjaView'
import type { AlertMapAnalysisProps } from '@/components/dashboard/AlertVerificationMap'

const AlertVerificationMap = dynamic(
  () => import('@/components/dashboard/AlertVerificationMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] items-center justify-center rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] text-xs font-medium text-[#62686f]">
        Memuat peta hasil verifikasi peringatan dini…
      </div>
    ),
  },
)

const QUICK_MODULE_NAV = [
  { key: 'home', label: 'Home Dashboard', href: '/dashboard', portalHref: '/dashboard-skdr', icon: LayoutDashboard },
  { key: 'ibs', label: 'IBS', href: '/dashboard?modul=ibs', portalHref: '/dashboard-skdr/ibs', icon: FileSpreadsheet },
  { key: 'ebs', label: 'EBS', href: '/dashboard?modul=ebs', portalHref: '/dashboard-skdr/ebs', icon: Radio },
  { key: 'mbg', label: 'MBG', href: '/dashboard?modul=mbg', portalHref: '/dashboard-skdr/mbg', icon: Utensils },
  { key: 'zoonosis', label: 'Zoonosis', href: '/dashboard?modul=zoonosis', portalHref: '/dashboard-skdr/zoonosis', icon: Bug },
  { key: 'spasial', label: 'Pemetaan Risiko', href: '/dashboard?modul=risiko', portalHref: '/dashboard-skdr/pemetaan-risiko', icon: MapPin },
] as const

export interface DashboardExecutiveViewProps {
  portalMode?: boolean
  activeModuleOverride?: 'home' | 'ibs' | 'ebs' | 'mbg' | 'zoonosis' | 'risiko'
}

type BadgeVariant = 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'

interface KpiMetricCardProps {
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

const fmtId = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : v.toLocaleString('id-ID')

function KpiMetricCard({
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
}: KpiMetricCardProps) {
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

function MiniStatTile({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string
  value: string
  sub?: string
  tone?: 'default' | 'primary' | 'success' | 'danger' | 'warning'
}) {
  const valueCls =
    tone === 'primary'
      ? 'text-[#0d6b67]'
      : tone === 'success'
      ? 'text-[#047b5d]'
      : tone === 'danger'
      ? 'text-[#d93025]'
      : tone === 'warning'
      ? 'text-[#b45309]'
      : 'text-[#141313]'

  return (
    <div className="rounded-xl border border-[#e4e5e7] bg-[#f7f8f9] px-3 py-2">
      <div className="truncate text-[10px] font-bold uppercase tracking-wider text-[#62686f]">
        {label}
      </div>
      <div className={`mt-0.5 text-base font-bold tabular-nums ${valueCls}`}>{value}</div>
      {sub && <div className="truncate text-[10px] text-[#62686f]">{sub}</div>}
    </div>
  )
}

function AlertTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload as PeringatanDiniItem
  return (
    <div className="min-w-[215px] space-y-1.5 rounded-lg border border-[#e4e5e7] bg-white p-3 text-xs shadow-md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 font-bold text-[#141313]">
        <span>{label}</span>
        <span className="ssds-mono text-[10px] font-medium text-[#62686f]">{item?.kode}</span>
      </div>
      <div className="flex items-center justify-between text-[#0d6b67]">
        <span>Sudah Terverifikasi</span>
        <strong className="tabular-nums">{(item?.sudah_verifikasi ?? 0).toLocaleString('id-ID')}</strong>
      </div>
      <div className="flex items-center justify-between text-[#d93025]">
        <span>Belum Terverifikasi</span>
        <strong className="tabular-nums">{(item?.belum_verifikasi ?? 0).toLocaleString('id-ID')}</strong>
      </div>
      <div className="flex items-center justify-between text-[#1e81e8]">
        <span>% Verifikasi</span>
        <strong className="tabular-nums">{Number(item?.verif_pct ?? 0).toFixed(1)}%</strong>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 font-semibold text-[#141313]">
        <span>Total Alert</span>
        <span className="tabular-nums">{(item?.total ?? 0).toLocaleString('id-ID')}</span>
      </div>
    </div>
  )
}

function ComplianceTooltip({
  active,
  payload,
  label,
  mode,
}: {
  active?: boolean
  payload?: any[]
  label?: string
  mode: 'kelengkapan' | 'ketepatan'
}) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload as ComplianceItem
  const pct = mode === 'kelengkapan' ? item.kelengkapan_pct : item.ketepatan_pct
  const count = mode === 'kelengkapan' ? item.unit_melapor : item.unit_tepat

  return (
    <div className="min-w-[215px] space-y-1.5 rounded-lg border border-[#e4e5e7] bg-white p-3 text-xs shadow-md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 font-bold text-[#141313]">
        <span>{label}</span>
        <span className="ssds-mono text-[10px] font-semibold text-[#0d6b67]">{item?.status}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[#62686f]">
          {mode === 'kelengkapan' ? 'Kelengkapan' : 'Ketepatan'}:
        </span>
        <strong className="tabular-nums text-[#141313]">{pct ?? 0}%</strong>
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#62686f]">
        <span>{mode === 'kelengkapan' ? 'Unit Melapor' : 'Unit Tepat Waktu'}:</span>
        <span className="tabular-nums font-semibold text-[#141313]">
          {(count ?? 0).toLocaleString('id-ID')} / {(item?.unit_total ?? 0).toLocaleString('id-ID')}
        </span>
      </div>
      <div className="border-t border-slate-100 pt-1 text-[10.5px] text-[#62686f]">
        Target Nasional: <strong className="text-[#141313]">≥ 80.0%</strong>
      </div>
    </div>
  )
}

function PanelHeader({
  title,
  subtitle,
  icon: Icon,
  accentColor,
  badgeBg,
  collapsed,
  onToggleCollapse,
  onRefresh,
  extra,
}: {
  title: string
  subtitle: string
  icon: any
  accentColor: string
  badgeBg: string
  collapsed: boolean
  onToggleCollapse: () => void
  onRefresh: () => void
  extra?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e5e7] pb-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: badgeBg, color: accentColor }}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold tracking-[-0.01em] text-[#141313]">
            {title}
          </h2>
          <p className="truncate text-[11.5px] text-[#62686f]">{subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {extra}
        <button
          type="button"
          onClick={onRefresh}
          aria-label={`Muat ulang ${title}`}
          title="Muat ulang data"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e4e5e7] bg-white text-[#62686f] transition hover:bg-[#f7f8f9] hover:text-[#141313]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? `Bentangkan ${title}` : `Perkecil ${title}`}
          title={collapsed ? 'Bentangkan panel' : 'Perkecil panel'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e4e5e7] bg-white text-[#62686f] transition hover:bg-[#f7f8f9] hover:text-[#141313]"
        >
          {collapsed ? <Plus className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  )
}

export default function DashboardExecutiveView({
  portalMode = false,
  activeModuleOverride,
}: DashboardExecutiveViewProps = {}) {
  const { user, loading: authLoading } = useAuth()
  const scope = user?.scope || null
  const scopeKey = scope ? `${scope.level}:${scope.province_id}:${scope.kabkota_id || ''}` : 'nasional'

  const searchParams = useSearchParams()
  const activeModul = activeModuleOverride
    ? activeModuleOverride === 'home'
      ? ''
      : activeModuleOverride
    : (searchParams.get('modul') || '').toLowerCase()
  const homeHref = portalMode ? '/dashboard-skdr' : '/dashboard'
  const risikoHref = portalMode ? '/dashboard-skdr/pemetaan-risiko' : '/dashboard?modul=risiko'
  const isIbsModul = activeModul === 'ibs'
  const isEbsModul = activeModul === 'ebs'
  const isMbgModul = activeModul === 'mbg'
  const isZoonosisModul = activeModul === 'zoonosis'
  const isRisikoModul = activeModul === 'risiko' || activeModul === 'spasial'

  const [data, setData] = useState<KinerjaApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [mbgData, setMbgData] = useState<KeracunanDashData | null>(null)
  const [mbgLoading, setMbgLoading] = useState(true)

  const [spasialData, setSpasialData] = useState<SpasialResp | null>(null)
  const [spasialLoading, setSpasialLoading] = useState(true)
  const [spasialSource, setSpasialSource] = useState<'semua' | 'ibs' | 'ebs'>('semua')

  const [selectedYear, setSelectedYear] = useState<number>(2026)
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null)
  const [selectedProv, setSelectedProv] = useState<string | null>(null)
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [collapsedPanels, setCollapsedPanels] = useState<Record<string, boolean>>({})
  const [diniTab, setDiniTab] = useState<'all' | 'top15' | 'unverified'>('all')
  const [kelShowKetepatan, setKelShowKetepatan] = useState(true)
  const [ketViewMode, setKetViewMode] = useState<'bar' | 'rank'>('bar')

  const fetchKinerja = useCallback(
    async (minggu: number | null, tahun: number) => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams()
        if (tahun) params.set('tahun', String(tahun))
        if (minggu != null) params.set('minggu', String(minggu))
        if (scope?.province_id) params.set('prov', String(scope.province_id))
        if (scope?.kabkota_id) params.set('kab', String(scope.kabkota_id))
        const qs = params.toString() ? `?${params.toString()}` : ''
        const res = await peFetch<KinerjaApiResponse>(`/api/v1/dasbor/skdr/kinerja${qs}`)
        setData(res)
        if (minggu == null && res?.meta?.minggu) {
          setSelectedWeek(res.meta.minggu)
        }
      } catch (e: any) {
        setError(e?.message || 'Data dashboard belum berhasil dimuat. Silakan coba muat ulang.')
      } finally {
        setLoading(false)
      }
    },
    [scope?.province_id, scope?.kabkota_id],
  )

  const fetchMbgSummary = useCallback(async () => {
    setMbgLoading(true)
    try {
      const mbg = await fetchKeracunanDash({
        province_id: scope?.province_id ? String(scope.province_id) : undefined,
        kabkota_id: scope?.kabkota_id ? String(scope.kabkota_id) : undefined,
      })
      setMbgData(mbg || null)
    } catch {
      setMbgData(null)
    } finally {
      setMbgLoading(false)
    }
  }, [scope?.province_id, scope?.kabkota_id])

  const fetchSpasialTrend = useCallback(
    async (ew: number, yr: number, src: 'semua' | 'ibs' | 'ebs') => {
      setSpasialLoading(true)
      try {
        const params = new URLSearchParams({
          sumber: src,
          sy: String(yr),
          ey: String(yr),
          sw: '1',
          ew: String(Math.max(8, Math.min(52, ew))),
        })
        if (scope?.province_id) params.set('prov', String(scope.province_id))
        if (scope?.kabkota_id) params.set('kab', String(scope.kabkota_id))
        const res = await peFetch<SpasialResp>(`/api/v1/analisa/spasial?${params.toString()}`)
        if (res && typeof res === 'object' && Array.isArray(res.wilayah)) {
          setSpasialData(res)
        } else {
          setSpasialData(null)
        }
      } catch {
        setSpasialData(null)
      } finally {
        setSpasialLoading(false)
      }
    },
    [scope?.province_id, scope?.kabkota_id],
  )

  useEffect(() => {
    setSelectedWeek(null)
    setSelectedProv(null)
  }, [scopeKey])

  useEffect(() => {
    if (isIbsModul || isEbsModul || isMbgModul || isZoonosisModul || isRisikoModul || authLoading) return
    fetchKinerja(selectedWeek, selectedYear)
  }, [fetchKinerja, isIbsModul, isEbsModul, isMbgModul, isZoonosisModul, isRisikoModul, authLoading, selectedWeek, selectedYear, scopeKey])

  useEffect(() => {
    if (isIbsModul || isEbsModul || isMbgModul || isZoonosisModul || isRisikoModul || authLoading) return
    fetchMbgSummary()
  }, [fetchMbgSummary, isIbsModul, isEbsModul, isMbgModul, isZoonosisModul, isRisikoModul, authLoading, scopeKey])

  const activeWeekForSpasial = selectedWeek ?? data?.meta?.minggu ?? 48
  useEffect(() => {
    if (isIbsModul || isEbsModul || isMbgModul || isZoonosisModul || isRisikoModul || authLoading) return
    fetchSpasialTrend(activeWeekForSpasial, selectedYear, spasialSource)
  }, [
    fetchSpasialTrend,
    isIbsModul,
    isEbsModul,
    isMbgModul,
    isZoonosisModul,
    isRisikoModul,
    authLoading,
    activeWeekForSpasial,
    selectedYear,
    spasialSource,
    scopeKey,
  ])

  const togglePanel = (key: string) =>
    setCollapsedPanels((prev) => ({ ...prev, [key]: !prev[key] }))

  const charts = data?.charts
  const meta = data?.meta
  const kpi = data?.kpi
  const mbgKpi = mbgData?.kpis
  const activeWeek = selectedWeek ?? meta?.minggu ?? 48
  const activeYear = meta?.tahun ?? selectedYear

  const totals = useMemo(() => {
    const list = charts?.peringatan_dini || []
    return {
      belum: list.reduce((a, c) => a + (c.belum_verifikasi || 0), 0),
      sudah: list.reduce((a, c) => a + (c.sudah_verifikasi || 0), 0),
    }
  }, [charts?.peringatan_dini])

  // PUSKRIS /situasi-krisis style derived chart datasets (using live SKDR Kinerja data)
  const diniChartRows = useMemo(() => {
    const list = charts?.peringatan_dini || []
    if (diniTab === 'top15') {
      return [...list].sort((a, b) => (b.total || 0) - (a.total || 0)).slice(0, 15)
    }
    if (diniTab === 'unverified') {
      const unv = [...list]
        .filter((x) => (x.belum_verifikasi || 0) > 0)
        .sort((a, b) => (b.belum_verifikasi || 0) - (a.belum_verifikasi || 0))
        .slice(0, 15)
      return unv.length > 0 ? unv : [...list].sort((a, b) => (b.total || 0) - (a.total || 0)).slice(0, 15)
    }
    return list
  }, [charts?.peringatan_dini, diniTab])

  const diniRankRows = useMemo(() => {
    const list = charts?.peringatan_dini || []
    return [...list].sort((a, b) => (b.total || 0) - (a.total || 0)).slice(0, 10)
  }, [charts?.peringatan_dini])

  const complianceMergedRows = useMemo(() => {
    const kelList = charts?.kelengkapan || []
    const ketMap = new Map<string, ComplianceItem>(
      (charts?.ketepatan || []).map((k) => [k.kode || k.provinsi, k]),
    )
    return kelList.map((k) => {
      const km = ketMap.get(k.kode || k.provinsi)
      return {
        ...k,
        ketepatan_pct: km?.ketepatan_pct ?? 0,
        unit_tepat: km?.unit_tepat ?? 0,
        target_line: 80,
      }
    })
  }, [charts?.kelengkapan, charts?.ketepatan])

  const complianceStats = useMemo(() => {
    const kel = charts?.kelengkapan || []
    const ket = charts?.ketepatan || []
    const kelAvg =
      kel.length > 0
        ? kel.reduce((a, b) => a + Number(b.kelengkapan_pct || 0), 0) / kel.length
        : 0
    const ketAvg =
      ket.length > 0
        ? ket.reduce((a, b) => a + Number(b.ketepatan_pct || 0), 0) / ket.length
        : 0
    return {
      kelAvg,
      kelPass: kel.filter((x) => Number(x.kelengkapan_pct || 0) >= 80).length,
      kelFail: kel.filter((x) => Number(x.kelengkapan_pct || 0) < 80).length,
      kelUnits: kel.reduce((a, b) => a + Number(b.unit_melapor || 0), 0),
      ketAvg,
      ketPass: ket.filter((x) => Number(x.ketepatan_pct || 0) >= 80).length,
      ketFail: ket.filter((x) => Number(x.ketepatan_pct || 0) < 80).length,
      ketUnits: ket.reduce((a, b) => a + Number(b.unit_tepat || 0), 0),
    }
  }, [charts?.kelengkapan, charts?.ketepatan])

  const weekOptions = useMemo(() => {
    const list = meta?.daftar_minggu?.length ? meta.daftar_minggu : [activeWeek]
    return list.map((w) => ({ label: `Minggu ${w}`, value: String(w) }))
  }, [meta?.daftar_minggu, activeWeek])

  const focusRegionOptions = useMemo(() => {
    const pts = charts?.peta_verifikasi || []
    return [
      { label: scope ? `Semua Wilayah (${scope.label})` : 'Semua Provinsi (Nasional)', value: '' },
      ...pts
        .map((p) => ({ label: p.provinsi, value: p.provinsi }))
        .sort((a, b) => a.label.localeCompare(b.label, 'id')),
    ]
  }, [charts?.peta_verifikasi, scope])

  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (spasialSource !== 'semua') n += 1
    if (ketViewMode !== 'bar') n += 1
    if (!kelShowKetepatan) n += 1
    return n
  }, [spasialSource, ketViewMode, kelShowKetepatan])

  const handleResetFilters = useCallback(() => {
    setSelectedYear(2026)
    setSelectedWeek(null)
    setSelectedProv(null)
    setDiniTab('all')
    setSpasialSource('semua')
    setKetViewMode('bar')
    setKelShowKetepatan(true)
  }, [])

  // Bagian 1: 6 SATUSEHAT Trend KPI Cards SKDR (Provinsi, Kab/Kota, Kecamatan, Unit Pelapor, Alert, Lap.Minggu)
  const skdrTrendCards: TrendKpiItem[] = useMemo(() => {
    const alertTotal = kpi?.alert?.nilai ?? totals.belum + totals.sudah
    const r = spasialData?.ringkasan || {}
    const kurva: Array<{
      label?: string
      kasus?: number
      alert?: number
      kematian?: number
      klb?: number
    }> = Array.isArray(r.kurva) ? r.kurva : []
    const weeksMeta = Array.isArray(spasialData?.minggu) ? spasialData!.minggu : []
    const wilayahList = Array.isArray(spasialData?.wilayah) ? spasialData!.wilayah : []

    const kasusSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.kasus || 0),
    }))
    const alertSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.alert || 0),
    }))
    const weeklyLaporan: SparkPoint[] = weeksMeta.map((wm, idx) => ({
      label: wm.label || `M${idx + 1}`,
      value: wilayahList.reduce((acc, w) => acc + Number(w.seri?.l?.[idx] || 0), 0),
    }))
    const klbSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.klb || 0),
    }))
    const hasVariation = (pts: SparkPoint[]) => {
      const vals = pts.map((p) => p.value)
      return vals.length >= 2 && Math.max(...vals) > Math.min(...vals)
    }

    const activeWilayahSeries: SparkPoint[] = weeksMeta.map((wm, idx) => ({
      label: wm.label || `M${idx + 1}`,
      value: wilayahList.reduce(
        (acc, w) => acc + ((w.seri?.k?.[idx] || 0) > 0 || (w.seri?.l?.[idx] || 0) > 0 ? 1 : 0),
        0,
      ),
    }))

    const lapBase = hasVariation(weeklyLaporan) ? weeklyLaporan : kasusSeries
    const wilayahBase = hasVariation(activeWilayahSeries) ? activeWilayahSeries : lapBase
    const kecBase = hasVariation(kasusSeries) ? kasusSeries : lapBase
    const alertBase = hasVariation(alertSeries) ? alertSeries : klbSeries

    return [
      {
        id: 'skdr-provinsi',
        label: 'Provinsi',
        value: kpi?.provinsi?.nilai ?? 0,
        unit: kpi?.provinsi?.satuan || 'provinsi',
        icon: MapPin,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: scope ? (scope.level === 'provinsi' ? 'Provinsi' : 'Terdaftar') : 'Nasional',
        sparkLabel: hasVariation(activeWilayahSeries) ? 'Wilayah Melapor' : 'Laporan Masuk',
        sparkUnit: hasVariation(activeWilayahSeries) ? 'wilayah' : 'laporan',
        ...buildSeriesTrend(wilayahBase, r.chg?.laporan),
      },
      {
        id: 'skdr-kabkota',
        label: 'Kab/Kota',
        value: kpi?.kabkota?.nilai ?? 0,
        unit: kpi?.kabkota?.satuan || 'kab/kota',
        icon: Building2,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: 'Wilayah aktif',
        sparkLabel: 'Laporan Masuk',
        sparkUnit: 'laporan',
        ...buildSeriesTrend(lapBase, r.chg?.laporan),
      },
      {
        id: 'skdr-kecamatan',
        label: 'Kecamatan',
        value: kpi?.kecamatan?.nilai ?? 0,
        unit: kpi?.kecamatan?.satuan || 'kecamatan',
        icon: Navigation,
        iconBg: '#e1fbfa',
        iconColor: '#128f8a',
        extraNote: 'Area surveilans',
        sparkLabel: hasVariation(kasusSeries) ? 'Kasus Mingguan' : 'Laporan Masuk',
        sparkUnit: hasVariation(kasusSeries) ? 'kasus' : 'laporan',
        ...buildSeriesTrend(kecBase, r.chg?.kasus),
      },
      {
        id: 'skdr-unit',
        label: 'Unit Pelapor',
        value: kpi?.unit_pelapor?.nilai ?? 0,
        unit: kpi?.unit_pelapor?.satuan || 'fasyankes',
        icon: Stethoscope,
        iconBg: '#fff3e0',
        iconColor: '#f88000',
        extraNote: `${complianceStats.kelAvg.toFixed(0)}% kelengkapan`,
        sparkLabel: 'Laporan Masuk',
        sparkUnit: 'laporan',
        ...buildSeriesTrend(lapBase, r.chg?.laporan),
      },
      {
        id: 'skdr-alert',
        label: 'Alert',
        value: alertTotal,
        unit: kpi?.alert?.satuan || 'sinyal',
        icon: AlertTriangle,
        iconBg: '#fdecec',
        iconColor: '#f02d2d',
        extraNote: `${totals.sudah.toLocaleString('id-ID')} verifikasi`,
        sparkLabel: 'Alert Mingguan',
        sparkUnit: 'sinyal',
        ...buildSeriesTrend(alertBase, r.chg?.alert),
      },
      {
        id: 'skdr-lap-minggu',
        label: 'Laporan Minggu',
        value: kpi?.lap_minggu?.nilai ?? 0,
        unit: kpi?.lap_minggu?.satuan || 'laporan',
        icon: FileCheck2,
        iconBg: '#e6f7f0',
        iconColor: '#047b5d',
        extraNote: `M-${activeWeek} · ${activeYear}`,
        sparkLabel: 'Laporan Masuk',
        sparkUnit: 'laporan',
        ...buildSeriesTrend(lapBase, r.chg?.laporan),
      },
    ]
  }, [activeWeek, activeYear, complianceStats.kelAvg, kpi, scope, spasialData, totals.belum, totals.sudah])

  // Bagian 2: 5 SATUSEHAT Trend KPI Cards Kerpang MBG (Provinsi, Kab/Kota, Kejadian, Kasus, Kematian)
  const mbgTrendCards: TrendKpiItem[] = useMemo(() => {
    const cfrText = mbgKpi?.cfr_pct != null ? `CFR ${mbgKpi.cfr_pct.toFixed(2)}%` : 'CFR 0,00%'
    const weekly = mbgData?.weekly_trend || []
    const hmWeeks = mbgData?.heatmap?.weeks || []
    const hmProvs = mbgData?.heatmap?.by_province || []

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

    return [
      {
        id: 'exec-mbg-provinsi',
        label: 'Provinsi',
        value: mbgKpi?.provinsi_unik ?? 0,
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
        id: 'exec-mbg-kabkota',
        label: 'Kab/Kota',
        value: mbgKpi?.kabkota_unik ?? 0,
        unit: 'kab/kota',
        icon: Building2,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtId(mbgKpi?.sppg_unik)} SPPG`,
        sparkLabel: 'Kejadian Mingguan',
        sparkUnit: 'kejadian',
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(kejadianSeries),
      },
      {
        id: 'exec-mbg-kejadian',
        label: 'Kejadian',
        value: mbgKpi?.total_kejadian ?? 0,
        unit: 'kejadian',
        icon: ShieldAlert,
        iconBg: '#fff3e0',
        iconColor: '#f88000',
        extraNote: `${fmtId(mbgKpi?.dilaporkan)} lapor · ${fmtId(mbgKpi?.ditutup)} tutup`,
        href: '/keracunan-mbg',
        ...buildSeriesTrend(kejadianSeries),
      },
      {
        id: 'exec-mbg-kasus',
        label: 'Kasus',
        value: mbgKpi?.total_kasus ?? 0,
        unit: 'orang',
        icon: Users,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: `${fmtId(mbgKpi?.rawat_inap)} rawat inap · ${fmtId(mbgKpi?.total_sekolah_terdampak)} sekolah`,
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(kasusSeries),
      },
      {
        id: 'exec-mbg-kematian',
        label: 'Kematian',
        value: mbgKpi?.total_meninggal ?? 0,
        unit: 'kasus',
        icon: HeartPulse,
        iconBg: '#f1f2f3',
        iconColor: '#4a4f53',
        extraNote: `${cfrText} · ${fmtId(mbgKpi?.sembuh)} sembuh`,
        href: '/dashboard/mbg/keracunan',
        ...buildSeriesTrend(meninggalSeries),
      },
    ]
  }, [mbgKpi, mbgData?.weekly_trend, mbgData?.heatmap])

  const regionScopeLabel = scope ? scope.label : 'Nasional'
  const breakdownUnitLabel =
    scope?.level === 'kabkota'
      ? `Kecamatan di ${scope.kabkota_name || scope.label}`
      : scope?.level === 'provinsi'
      ? `Kab/Kota di ${scope.province_name}`
      : 'Provinsi'

  const dashboardMapAnalysis = useMemo<AlertMapAnalysisProps>(() => {
    const pts = charts?.peta_verifikasi || []
    const sorted = [...pts].sort((a, b) => (b.total_alert || 0) - (a.total_alert || 0))
    const totalAlert =
      totals.sudah + totals.belum || sorted.reduce((acc, p) => acc + (p.total_alert || 0), 0)
    const totalVerif = totals.sudah || sorted.reduce((acc, p) => acc + (p.terverifikasi || 0), 0)
    const totalBelum = totals.belum || sorted.reduce((acc, p) => acc + (p.belum_verifikasi || 0), 0)
    const verifPct = totalAlert > 0 ? ((totalVerif / totalAlert) * 100).toFixed(1) : '0.0'
    const areaUnit =
      scope?.level === 'kabkota' ? 'kecamatan' : scope?.level === 'provinsi' ? 'kab/kota' : 'provinsi'

    const top3Text = sorted
      .slice(0, 3)
      .map((p) => {
        const share = totalAlert > 0 ? ((p.total_alert / totalAlert) * 100).toFixed(1) : '0.0'
        return `${p.provinsi} (${p.total_alert.toLocaleString('id-ID')}; ${share}%)`
      })
      .join(', ')

    const unverifiedList = [...pts]
      .filter((p) => (p.belum_verifikasi || 0) > 0)
      .sort((a, b) => b.belum_verifikasi - a.belum_verifikasi)

    const kelList = charts?.kelengkapan || []
    const ketList = charts?.ketepatan || []
    const avgKel =
      kelList.length > 0
        ? (kelList.reduce((acc, x) => acc + Number(x.kelengkapan_pct || 0), 0) / kelList.length).toFixed(1)
        : '—'
    const avgKet =
      ketList.length > 0
        ? (ketList.reduce((acc, x) => acc + Number(x.ketepatan_pct || 0), 0) / ketList.length).toFixed(1)
        : '—'

    const summaryBullets: string[] = [
      `Minggu ${activeWeek}/${activeYear}: ${totalAlert.toLocaleString('id-ID')} alert peringatan dini tersebar di ${pts.length} ${areaUnit}; ${totalVerif.toLocaleString('id-ID')} (${verifPct}%) terverifikasi dan ${totalBelum.toLocaleString('id-ID')} belum terverifikasi.`,
      ...(top3Text ? [`Alert terbanyak: ${top3Text}.`] : []),
      ...(unverifiedList.length > 0
        ? [
            `${unverifiedList.length} ${areaUnit} masih memiliki alert belum terverifikasi; prioritas tertinggi: ${unverifiedList
              .slice(0, 3)
              .map((u) => `${u.provinsi} (${u.belum_verifikasi.toLocaleString('id-ID')})`)
              .join(', ')}.`,
          ]
        : [`Seluruh alert pada periode Minggu ${activeWeek} telah diverifikasi.`]),
      `Unit pelapor & kepatuhan: ${fmtId(kpi?.unit_pelapor?.nilai)} fasyankes terdaftar, ${fmtId(kpi?.lap_minggu?.nilai)} laporan mingguan masuk (kelengkapan rata-rata ${avgKel}%, ketepatan ${avgKet}%).`,
    ]

    const curveData = sorted.slice(0, 12).map((p) => ({
      label: p.provinsi.length > 10 ? `${p.provinsi.slice(0, 9)}…` : p.provinsi,
      value: p.total_alert || 0,
    }))

    const hotspots = sorted.slice(0, 20).map((p) => {
      const pct =
        p.total_alert > 0 ? Math.round((p.terverifikasi / p.total_alert) * 100) : 100
      return {
        id: p.provinsi,
        name: p.provinsi,
        value: p.total_alert || 0,
        valueLabel: (p.total_alert || 0).toLocaleString('id-ID'),
        subLabel: `${p.terverifikasi.toLocaleString('id-ID')} terverifikasi · ${p.belum_verifikasi.toLocaleString('id-ID')} belum`,
        deltaText: `${pct}%`,
        deltaTone: (pct >= 80 ? 'success' : pct >= 50 ? 'neutral' : 'danger') as
          | 'success'
          | 'neutral'
          | 'danger',
        barColor:
          p.total_alert >= 250 ? '#f3511b' : p.total_alert >= 50 ? '#ff8806' : '#16b3ac',
      }
    })

    const activePt = selectedProv ? pts.find((p) => p.provinsi === selectedProv) || null : null
    let selectedDetail: AlertMapAnalysisProps['selectedDetail'] = null
    if (activePt) {
      const rankIdx = sorted.findIndex((p) => p.provinsi === activePt.provinsi)
      const kelMatch = kelList.find(
        (k) => k.provinsi.toUpperCase() === activePt.provinsi.toUpperCase(),
      )
      const ketMatch = ketList.find(
        (k) => k.provinsi.toUpperCase() === activePt.provinsi.toUpperCase(),
      )
      const vPct =
        activePt.total_alert > 0
          ? ((activePt.terverifikasi / activePt.total_alert) * 100).toFixed(1)
          : '100.0'
      selectedDetail = {
        id: activePt.provinsi,
        name: activePt.provinsi,
        subtitle: `Minggu ${activeWeek}/${activeYear} · Peringkat #${rankIdx + 1} Alert`,
        badgeText: `${vPct}% Verifikasi`,
        badgeVariant: Number(vPct) >= 80 ? 'success' : Number(vPct) >= 50 ? 'warning' : 'danger',
        metrics: [
          { label: 'Total Alert', value: activePt.total_alert.toLocaleString('id-ID'), tone: 'primary' },
          { label: 'Terverifikasi', value: activePt.terverifikasi.toLocaleString('id-ID'), tone: 'success' },
          {
            label: 'Belum Verifikasi',
            value: activePt.belum_verifikasi.toLocaleString('id-ID'),
            tone: activePt.belum_verifikasi > 0 ? 'danger' : 'default',
          },
          { label: '% Verifikasi', value: `${vPct}%`, tone: Number(vPct) >= 80 ? 'success' : 'warning' },
          {
            label: 'Kelengkapan',
            value: kelMatch ? `${Number(kelMatch.kelengkapan_pct || 0).toFixed(1)}%` : '—',
            tone: 'default',
          },
          {
            label: 'Ketepatan',
            value: ketMatch ? `${Number(ketMatch.ketepatan_pct || 0).toFixed(1)}%` : '—',
            tone: 'default',
          },
        ],
        breakdownTitle: 'Rincian Kepatuhan & Verifikasi',
        breakdownRows: [
          {
            label: 'Status Verifikasi Alert',
            value: activePt.belum_verifikasi === 0 ? 'Tuntas 100%' : `${activePt.belum_verifikasi} Menunggu`,
            badgeVariant: activePt.belum_verifikasi === 0 ? 'success' : 'danger',
          },
          {
            label: 'Proporsi Terhadap Total',
            value:
              totalAlert > 0
                ? `${((activePt.total_alert / totalAlert) * 100).toFixed(1)}%`
                : '0%',
          },
          {
            label: 'Peringkat Sebaran',
            value: `#${rankIdx + 1} dari ${sorted.length} ${areaUnit}`,
          },
          ...(kelMatch
            ? [
                {
                  label: 'Kelengkapan Laporan',
                  value: `${Number(kelMatch.kelengkapan_pct || 0).toFixed(1)}%`,
                  badgeVariant: (Number(kelMatch.kelengkapan_pct || 0) >= 80 ? 'success' : 'warning') as
                    | 'success'
                    | 'warning',
                },
              ]
            : []),
        ],
        actionButton: {
          label: 'Buka di Pemetaan Risiko →',
          href: risikoHref,
        },
      }
    }

    return {
      title: scope ? scope.label : 'Indonesia',
      subtitle: `M${activeWeek} ${activeYear} · Peringatan Dini SKDR`,
      summaryBullets,
      curveTitle: `SEBARAN ALERT (${breakdownUnitLabel.toUpperCase()} TOP 12)`,
      curveTooltip: 'Distribusi jumlah alert peringatan dini per wilayah pada minggu pemantauan aktif.',
      curveData,
      curveSeriesLabel: 'Total Alert',
      curveFooter: [
        { label: 'Total Alert', value: totalAlert.toLocaleString('id-ID'), tone: 'default' },
        { label: 'Terverifikasi', value: totalVerif.toLocaleString('id-ID'), tone: 'success' },
        {
          label: 'Belum Verifikasi',
          value: totalBelum.toLocaleString('id-ID'),
          tone: totalBelum > 0 ? 'danger' : 'success',
        },
      ],
      hotspotTitle: `Hotspot ${breakdownUnitLabel}`,
      hotspotSubtitle: 'Peringkat berdasarkan jumlah alert peringatan dini',
      hotspots,
      selectedDetail,
      emptyDetailHint: `Klik klaster ${areaUnit} pada peta atau pilih baris di tab Hotspot untuk melihat rincian verifikasi, kelengkapan, dan ketepatan laporan.`,
    }
  }, [charts, totals, activeWeek, activeYear, scope, kpi, selectedProv, breakdownUnitLabel, risikoHref])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="dashboard-executive">
      <PageHeader
        eyebrow={
          isIbsModul
            ? `Dashboard IBS · ${regionScopeLabel}`
            : isEbsModul
            ? `Dashboard EBS · ${regionScopeLabel}`
            : isMbgModul
            ? `Dashboard MBG · ${regionScopeLabel}`
            : isZoonosisModul
            ? `Dashboard Zoonosis · ${regionScopeLabel}`
            : isRisikoModul
            ? `Pemetaan Risiko · ${regionScopeLabel}`
            : `Ringkasan Kewaspadaan ${regionScopeLabel} · Minggu ke-${activeWeek} Tahun ${activeYear}`
        }
        title={
          isIbsModul
            ? scope
              ? `Dashboard IBS · ${scope.label}`
              : 'Dashboard IBS'
            : isEbsModul
            ? scope
              ? `Dashboard EBS · ${scope.label}`
              : 'Dashboard EBS'
            : isMbgModul
            ? scope
              ? `Dashboard MBG · ${scope.label}`
              : 'Dashboard MBG'
            : isZoonosisModul
            ? scope
              ? `Dashboard Zoonosis · ${scope.label}`
              : 'Dashboard Zoonosis'
            : isRisikoModul
            ? scope
              ? `Pemetaan Risiko · ${scope.label}`
              : 'Pemetaan Risiko'
            : scope
            ? `Dashboard SKDR · ${scope.label}`
            : 'Dashboard SKDR'
        }
        subtitle={
          isIbsModul
            ? 'Analisis tren mingguan penyakit potensial KLB berdasarkan filter penyakit, kelompok, wilayah, serta rentang tahun & minggu.'
            : isEbsModul
            ? 'Analisa Kinerja EBS (WHO 7-1-7 Framework) untuk kecepatan Deteksi (≤7 hari), Notifikasi (≤1 hari), dan Respon (≤7 hari).'
            : isMbgModul
            ? 'Ringkasan KPI Keracunan Pangan MBG, Rekap SLHS, serta analisis kejadian, kasus, dan kematian keracunan pangan Program MBG.'
            : isZoonosisModul
            ? 'Rabies · Flu Burung · Antraks · Leptospirosis — ringkasan kasus, CFR, kelengkapan Form PE, laboratorium, ketepatan respons 7-1-7, tren, peta sebaran, dan klaster.'
            : isRisikoModul
            ? 'Pemetaan risiko Penyakit Infeksi Emerging (PIE) dan surveilans spasial SKDR dengan filter dinamis Provinsi, Kab/Kota, penyakit, tingkat risiko, serta drilldown peta interaktif.'
            : scope
            ? `Pemantauan peringatan dini, verifikasi spasial, kelengkapan, dan ketepatan laporan unit pelapor wilayah ${scope.label}.`
            : 'Pemantauan peringatan dini, verifikasi spasial provinsi, kelengkapan, dan ketepatan laporan unit pelapor mingguan.'
        }
        meta={
          <div className="flex flex-wrap items-center gap-3">
            {scope && (
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot data-testid="user-region-scope-badge">
                Cakupan Akun: {scope.level === 'kabkota' ? `${scope.kabkota_name} (${scope.province_name})` : scope.label}
              </TtdkBadge>
            )}
            {(isIbsModul || isEbsModul || isMbgModul || isZoonosisModul || isRisikoModul) && (
              <Link
                href={homeHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d6b67] transition hover:underline"
                data-testid="back-dashboard-overview"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Kembali ke Ringkasan Dashboard SKDR
              </Link>
            )}
          </div>
        }
        wideActions
        actions={
          <nav
            aria-label="Navigasi Modul Dashboard SKDR"
            className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-6 2xl:w-auto"
            data-testid="dashboard-module-tabs"
          >
            {QUICK_MODULE_NAV.map((nav) => {
              const Icon = nav.icon
              const targetHref = portalMode ? nav.portalHref : nav.href
              const isHomeOverview =
                !isIbsModul && !isEbsModul && !isMbgModul && !isZoonosisModul && !isRisikoModul
              const isActive = isHomeOverview
                ? nav.key === 'home'
                : isIbsModul
                ? nav.key === 'ibs'
                : isEbsModul
                ? nav.key === 'ebs'
                : isMbgModul
                ? nav.key === 'mbg'
                : isZoonosisModul
                ? nav.key === 'zoonosis'
                : isRisikoModul
                ? nav.key === 'spasial'
                : false
              return (
                <Link
                  key={targetHref}
                  href={targetHref}
                  className="block w-full min-w-0 2xl:w-[144px]"
                >
                  <TtdkButton
                    type="button"
                    variant={isActive ? 'primary' : 'neutral'}
                    appearance={isActive ? 'solid' : 'outline'}
                    size="sm"
                    rounded="lg"
                    block
                    className="skdr-module-tab-btn"
                    aria-pressed={isActive ? true : undefined}
                    data-testid={`module-btn-${nav.key}`}
                    iconLeft={<Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  >
                    {nav.label}
                  </TtdkButton>
                </Link>
              )
            })}
          </nav>
        }
      />

      {isIbsModul ? (
        <DashboardIbsView />
      ) : isEbsModul ? (
        <DashboardEbsView />
      ) : isMbgModul ? (
        <DashboardMbgView />
      ) : isZoonosisModul ? (
        <DashboardZoonosisView />
      ) : isRisikoModul ? (
        <DashboardPemetaanRisikoView />
      ) : (
        <>

      {/* Bagian 1: Compact & Collapsible Filter Dashboard SKDR (Default Terbuka) */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={filterOpen}
        data-testid="skdr-filter-card"
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Dashboard SKDR
                </TtdkText>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  Minggu {activeWeek} · {activeYear}
                </TtdkBadge>
                {!filterOpen && (
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    {selectedProv || regionScopeLabel} · Alert: {(totals.belum + totals.sudah).toLocaleString('id-ID')}
                  </TtdkBadge>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Saring periode pemantauan mingguan, fokus wilayah peta, dan indikator peringatan dini SKDR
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
            data-testid="skdr-filter-toggle"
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
          <div className="space-y-3.5">
            {/* Compact Primary Row (4 Core Inputs) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Minggu Epidemiologi
                </label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  value={String(activeWeek)}
                  onChange={(v: any) => setSelectedWeek(Number(v))}
                  options={weekOptions}
                  aria-label="Pilih Minggu Epidemiologi"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">Tahun</label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  value={String(selectedYear)}
                  onChange={(v: any) => {
                    setSelectedYear(Number(v))
                    setSelectedWeek(null)
                  }}
                  options={[
                    { label: '2026', value: '2026' },
                    { label: '2025', value: '2025' },
                    { label: '2024', value: '2024' },
                  ]}
                  aria-label="Pilih Tahun"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Fokus Wilayah Peta
                </label>
                <TtdkSelectbox
                  searchable
                  clearable
                  size="sm"
                  rounded="md"
                  block
                  placeholder={scope ? `Semua (${scope.label})` : 'Semua Provinsi (Nasional)'}
                  searchPlaceholder="Cari wilayah..."
                  value={selectedProv || ''}
                  onChange={(v: any) => setSelectedProv(v ? String(v) : null)}
                  options={focusRegionOptions}
                  aria-label="Fokus Wilayah Peta"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Tampilan Peringatan Dini
                </label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  value={diniTab}
                  onChange={(v: any) => setDiniTab((v as 'all' | 'top15' | 'unverified') || 'all')}
                  options={[
                    { label: 'Semua Wilayah', value: 'all' },
                    { label: 'Top 15 Alert', value: 'top15' },
                    { label: 'Belum Terverifikasi', value: 'unverified' },
                  ]}
                  aria-label="Tampilan Peringatan Dini"
                />
              </div>
            </div>

            {/* Expandable Advanced Filter Section */}
            {showMoreFilters && (
              <div
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-3.5 sm:grid-cols-2 lg:grid-cols-3"
                data-testid="skdr-advanced-filters"
              >
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Sumber Tren Indikator KPI
                  </label>
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    value={spasialSource}
                    onChange={(v: any) =>
                      setSpasialSource((v as 'semua' | 'ibs' | 'ebs') || 'semua')
                    }
                    options={[
                      { label: 'Semua Surveilans (IBS + EBS)', value: 'semua' },
                      { label: 'IBS (Laporan Agregat)', value: 'ibs' },
                      { label: 'EBS (Laporan Kejadian)', value: 'ebs' },
                    ]}
                    aria-label="Sumber Tren Indikator KPI"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Mode Grafik Ketepatan
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Mode Grafik Ketepatan"
                    className="flex min-h-[38px] flex-wrap items-center gap-4 rounded-lg border border-[#e4e5e7] bg-white px-3 py-1.5"
                  >
                    <TtdkRadio
                      name="skdr-ket-mode"
                      size="sm"
                      label="Grafik Batang"
                      checked={ketViewMode === 'bar'}
                      onChange={(c: boolean) => {
                        if (c) setKetViewMode('bar')
                      }}
                    />
                    <TtdkRadio
                      name="skdr-ket-mode"
                      size="sm"
                      label="Peringkat"
                      checked={ketViewMode === 'rank'}
                      onChange={(c: boolean) => {
                        if (c) setKetViewMode('rank')
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Bandingkan Ketepatan pada Kelengkapan
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Bandingkan Ketepatan"
                    className="flex min-h-[38px] flex-wrap items-center gap-4 rounded-lg border border-[#e4e5e7] bg-white px-3 py-1.5"
                  >
                    <TtdkRadio
                      name="skdr-kel-compare"
                      size="sm"
                      label="Ya"
                      checked={kelShowKetepatan}
                      onChange={(c: boolean) => {
                        if (c) setKelShowKetepatan(true)
                      }}
                    />
                    <TtdkRadio
                      name="skdr-kel-compare"
                      size="sm"
                      label="Tidak"
                      checked={!kelShowKetepatan}
                      onChange={(c: boolean) => {
                        if (c) setKelShowKetepatan(false)
                      }}
                    />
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
                  loading={loading}
                  onClick={() => {
                    fetchKinerja(selectedWeek, selectedYear)
                    fetchMbgSummary()
                    fetchSpasialTrend(activeWeek, selectedYear, spasialSource)
                  }}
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
                  onClick={handleResetFilters}
                  data-testid="skdr-filter-reset"
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Reset
                </TtdkButton>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  data-testid="skdr-more-filters-toggle"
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

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#62686f]">
                <span>
                  Alert Minggu Ini:{' '}
                  <strong className="tabular-nums text-[#141313]">
                    {(totals.belum + totals.sudah).toLocaleString('id-ID')}
                  </strong>
                </span>
                <span className="text-[#c9cbc8]">|</span>
                <span>
                  Cakupan:{' '}
                  <strong className="font-semibold text-[#141313]">
                    {selectedProv || regionScopeLabel}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62686f]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#141313]">Filter aktif:</span>
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                Minggu {activeWeek} · {activeYear}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Wilayah: {selectedProv || regionScopeLabel}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Alert: {(totals.belum + totals.sudah).toLocaleString('id-ID')}
              </TtdkBadge>
            </div>
          </div>
        )}
      </TtdkCard>

      {/* Bagian 2A: KPI Cards SKDR (6 SATUSEHAT Trend KPI Cards dengan Sparkline Periode Sebelumnya) */}
      <section className="space-y-3" data-testid="skdr-kpi-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              Indikator Kewaspadaan Dini (SKDR)
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              Minggu {activeWeek} · {activeYear}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Cakupan wilayah, unit pelapor, dan perbandingan tren terhadap periode sebelumnya
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {skdrTrendCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={(loading && !data) || (spasialLoading && !spasialData)}
              idPrefix="skdr-exec"
            />
          ))}
        </div>
      </section>

      {/* Bagian 2B: KPI Cards Keracunan Pangan MBG (5 SATUSEHAT Trend KPI Cards dengan Sparkline Periode Sebelumnya) */}
      <section className="space-y-3" data-testid="kerpang-mbg-kpi-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              Keracunan Pangan MBG
            </TtdkText>
            <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
              Program MBG
            </TtdkBadge>
          </div>
          <Link
            href="/dashboard/mbg/keracunan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d6b67] transition hover:underline"
          >
            <span>Lihat Detail Keracunan Pangan MBG</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {mbgTrendCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={mbgLoading && !mbgData}
              idPrefix="skdr-mbg"
            />
          ))}
        </div>
      </section>

      {/* Bagian 3: Peta Verifikasi Peringatan Dini (Ditempatkan Langsung di Bawah KPI Cards!) + Visualisasi Chart */}
      {error ? (
        <ErrorState message={error} onRetry={() => fetchKinerja(selectedWeek, selectedYear)} />
      ) : loading && !data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonChart height={380} />
          <SkeletonChart height={340} />
          <SkeletonChart height={340} />
          <SkeletonChart height={340} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Directly Below KPI Cards: Peta Update Hasil Verifikasi Peringatan Dini (3-Pane Full Width) */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#16b3ac] p-5 lg:col-span-2"
            data-testid="panel-peta-verifikasi"
          >
            <PanelHeader
              title={`Update Hasil Verifikasi Peringatan Dini pada Minggu ke ${activeWeek} - ${activeYear}`}
              subtitle={
                scope
                  ? `Sebaran klaster alert peringatan dini wilayah ${scope.label}`
                  : 'Sebaran klaster alert peringatan dini di seluruh provinsi Indonesia'
              }
              icon={MapPin}
              accentColor="#0d6b67"
              badgeBg="#e1fbfa"
              collapsed={Boolean(collapsedPanels.peta)}
              onToggleCollapse={() => togglePanel('peta')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
              extra={
                selectedProv && (
                  <button
                    type="button"
                    onClick={() => setSelectedProv(null)}
                    className="rounded-full bg-[#e1fbfa] px-2.5 py-1 text-[11px] font-semibold text-[#0d6b67] transition hover:bg-[#b2eeec]"
                  >
                    Filter: {selectedProv} ✕
                  </button>
                )
              }
            />

            {!collapsedPanels.peta && (
              <div className="mt-4 space-y-2.5">
                <AlertVerificationMap
                  points={charts?.peta_verifikasi || []}
                  selectedProv={selectedProv}
                  onSelectProv={setSelectedProv}
                  focusCenter={scope?.mapCenter}
                  focusZoom={scope?.mapZoom}
                  entityLabel={
                    scope?.level === 'kabkota'
                      ? 'kecamatan'
                      : scope?.level === 'provinsi'
                      ? 'kab/kota'
                      : 'provinsi'
                  }
                  height={560}
                  analysis={dashboardMapAnalysis}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62686f]">
                  <span>Klik titik klaster untuk memperbesar sebaran wilayah.</span>
                  <Link
                    href={risikoHref}
                    className="font-semibold text-[#0d6b67] hover:underline"
                  >
                    Buka Pemetaan Risiko →
                  </Link>
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 2. Peringatan Dini (PUSKRIS Dual-Axis ComposedChart + Top 10 Sebaran Alert Ranking) */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#16b3ac] p-5 lg:col-span-2"
            data-testid="panel-peringatan-dini"
          >
            <PanelHeader
              title="Peringatan Dini"
              subtitle={`Peringatan Dini ${regionScopeLabel} Menurut ${breakdownUnitLabel} Minggu ${activeWeek}`}
              icon={AlertOctagon}
              accentColor="#0d6b67"
              badgeBg="#e1fbfa"
              collapsed={Boolean(collapsedPanels.dini)}
              onToggleCollapse={() => togglePanel('dini')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
            />

            {!collapsedPanels.dini && (
              <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left 8 cols: PUSKRIS Dual-Axis ComposedChart + Tab Switcher + 4 Stat Tiles */}
                <div className="space-y-3 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['all', 'Semua Wilayah'],
                          ['top15', 'Top 15 Alert'],
                          ['unverified', 'Belum Terverifikasi'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDiniTab(key)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            diniTab === key
                              ? 'bg-[#0d6b67] text-white'
                              : 'bg-[#f1f2f3] text-[#4a4f53] hover:bg-[#e4e5e7]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-[#62686f]">
                      Klik batang untuk fokus wilayah pada peta
                    </span>
                  </div>

                  <div className="h-[320px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={diniChartRows}
                        margin={{ top: 8, right: 8, left: -12, bottom: 62 }}
                        onClick={(state) => {
                          if (state?.activeLabel) {
                            const clicked = String(state.activeLabel)
                            setSelectedProv((prev) => (prev === clicked ? null : clicked))
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                        <XAxis
                          dataKey="provinsi"
                          tick={{ fontSize: 9.5, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                          angle={-55}
                          textAnchor="end"
                          interval={0}
                          height={68}
                        />
                        <YAxis yAxisId="left" tick={RECHARTS_AXIS_TICK} allowDecimals={false} />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 100]}
                          tick={RECHARTS_AXIS_TICK}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip content={<AlertTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                        <Bar
                          yAxisId="left"
                          dataKey="sudah_verifikasi"
                          name="Sudah Terverifikasi"
                          fill="#0d6b67"
                          radius={[4, 4, 0, 0]}
                          barSize={diniTab === 'all' ? 10 : 16}
                        />
                        <Bar
                          yAxisId="left"
                          dataKey="belum_verifikasi"
                          name="Belum Terverifikasi"
                          fill="#d93025"
                          radius={[4, 4, 0, 0]}
                          barSize={diniTab === 'all' ? 10 : 16}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="verif_pct"
                          name="% Verifikasi"
                          stroke="#1e81e8"
                          strokeWidth={2.2}
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 4.5 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>

                  {/* 4 Derived Mini Stat Tiles (PUSKRIS DampakPenduduk style) */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <MiniStatTile
                      label="Total Alert"
                      value={(totals.sudah + totals.belum).toLocaleString('id-ID')}
                      sub={`Minggu ${activeWeek}/${activeYear}`}
                      tone="primary"
                    />
                    <MiniStatTile
                      label="Sudah Verifikasi"
                      value={totals.sudah.toLocaleString('id-ID')}
                      sub={`${
                        totals.sudah + totals.belum > 0
                          ? ((totals.sudah / (totals.sudah + totals.belum)) * 100).toFixed(1)
                          : '0.0'
                      }% dari total`}
                      tone="success"
                    />
                    <MiniStatTile
                      label="Belum Verifikasi"
                      value={totals.belum.toLocaleString('id-ID')}
                      sub="Memerlukan tindak lanjut"
                      tone={totals.belum > 0 ? 'danger' : 'success'}
                    />
                    <MiniStatTile
                      label="Wilayah Terpantau"
                      value={(charts?.peringatan_dini || []).length.toLocaleString('id-ID')}
                      sub={breakdownUnitLabel}
                      tone="default"
                    />
                  </div>
                </div>

                {/* Right 4 cols: PUSKRIS JenisBars Horizontal Proportional Ranking */}
                <div className="flex flex-col rounded-xl border border-[#e4e5e7] bg-[#f7f8f9]/65 p-3.5 lg:col-span-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#141313]">
                        Top 10 Sebaran Alert
                      </h3>
                      <p className="text-[10.5px] text-[#62686f]">
                        Klik wilayah untuk menyaring peta
                      </p>
                    </div>
                    {selectedProv && (
                      <button
                        type="button"
                        onClick={() => setSelectedProv(null)}
                        className="text-[10.5px] font-semibold text-[#0d6b67] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <ul className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                    {(() => {
                      const maxTotal = Math.max(1, ...diniRankRows.map((x) => x.total || 0))
                      return diniRankRows.map((row, idx) => {
                        const active = selectedProv === row.provinsi
                        const pct = Math.max(4, ((row.total || 0) / maxTotal) * 100)
                        return (
                          <li key={row.kode || row.provinsi}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedProv((prev) => (prev === row.provinsi ? null : row.provinsi))
                              }
                              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                                active
                                  ? 'bg-[#e1fbfa] ring-1 ring-[#16b3ac]'
                                  : 'bg-white hover:bg-[#f1f2f3]'
                              }`}
                            >
                              <span className="w-4 shrink-0 text-right font-mono text-[10px] font-bold text-[#8c9298]">
                                {idx + 1}
                              </span>
                              <span className="w-[42%] truncate text-[11px] font-semibold text-[#141313]">
                                {row.provinsi}
                              </span>
                              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e4e5e7]">
                                <span
                                  className="block h-full rounded-full"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor:
                                      (row.belum_verifikasi || 0) > (row.sudah_verifikasi || 0)
                                        ? '#d93025'
                                        : '#16b3ac',
                                  }}
                                />
                              </span>
                              <span className="w-11 shrink-0 text-right text-[11px] font-bold tabular-nums text-[#141313]">
                                {(row.total || 0).toLocaleString('id-ID')}
                              </span>
                            </button>
                          </li>
                        )
                      })
                    })()}
                  </ul>
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 3. Bottom-Left: Kelengkapan (PUSKRIS Multi-Series LineChart + Dashed Target Line + 4 Stat Tiles) */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#f88000] p-5"
            data-testid="panel-kelengkapan"
          >
            <PanelHeader
              title="Kelengkapan"
              subtitle={`Kelengkapan Unit Pelapor Menurut ${breakdownUnitLabel} Minggu ${activeWeek} Tahun ${activeYear}`}
              icon={AlertTriangle}
              accentColor="#f88000"
              badgeBg="#fff3e0"
              collapsed={Boolean(collapsedPanels.kelengkapan)}
              onToggleCollapse={() => togglePanel('kelengkapan')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
              extra={
                <button
                  type="button"
                  onClick={() => setKelShowKetepatan((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    kelShowKetepatan
                      ? 'bg-[#e1fbfa] text-[#0d6b67]'
                      : 'bg-[#f1f2f3] text-[#62686f] hover:bg-[#e4e5e7]'
                  }`}
                >
                  {kelShowKetepatan ? 'Bandingkan Ketepatan: ON' : 'Bandingkan Ketepatan'}
                </button>
              }
            />

            {!collapsedPanels.kelengkapan && (
              <div className="mt-4 space-y-3">
                <div className="h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={complianceMergedRows}
                      margin={{ top: 8, right: 12, left: -12, bottom: 62 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                      <XAxis
                        dataKey="provinsi"
                        tick={{ fontSize: 9, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                        angle={-60}
                        textAnchor="end"
                        interval={0}
                        height={68}
                      />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 20, 40, 60, 80, 100]}
                        tick={RECHARTS_AXIS_TICK}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <ReferenceLine y={80} stroke="#64748b" strokeDasharray="4 4" strokeWidth={1.3} />
                      <Tooltip content={<ComplianceTooltip mode="kelengkapan" />} />
                      <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                      <Line
                        type="monotone"
                        dataKey="kelengkapan_pct"
                        name="Kelengkapan (%)"
                        stroke="#0d6b67"
                        strokeWidth={2.2}
                        dot={{ r: 2.5 }}
                        activeDot={{ r: 4.5 }}
                      />
                      {kelShowKetepatan && (
                        <Line
                          type="monotone"
                          dataKey="ketepatan_pct"
                          name="Ketepatan (%)"
                          stroke="#1e81e8"
                          strokeWidth={1.8}
                          dot={false}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="target_line"
                        name="Target Nasional (80%)"
                        stroke="#64748b"
                        strokeWidth={1.4}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <MiniStatTile
                    label="Rata-rata"
                    value={`${complianceStats.kelAvg.toFixed(1)}%`}
                    tone={complianceStats.kelAvg >= 80 ? 'success' : 'warning'}
                  />
                  <MiniStatTile
                    label="Target ≥ 80%"
                    value={`${complianceStats.kelPass}`}
                    sub="wilayah"
                    tone="success"
                  />
                  <MiniStatTile
                    label="Di Bawah 80%"
                    value={`${complianceStats.kelFail}`}
                    sub="wilayah"
                    tone={complianceStats.kelFail > 0 ? 'danger' : 'success'}
                  />
                  <MiniStatTile
                    label="Unit Melapor"
                    value={complianceStats.kelUnits.toLocaleString('id-ID')}
                    tone="primary"
                  />
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 4. Bottom-Right: Ketepatan (PUSKRIS Grouped Rounded BarChart + JenisBars Ranking Switch + 4 Stat Tiles) */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#10a868] p-5"
            data-testid="panel-ketepatan"
          >
            <PanelHeader
              title="Ketepatan"
              subtitle={`Ketepatan Unit Pelapor Menurut ${breakdownUnitLabel} Minggu ${activeWeek} Tahun ${activeYear}`}
              icon={AlertTriangle}
              accentColor="#10a868"
              badgeBg="#e6f7f0"
              collapsed={Boolean(collapsedPanels.ketepatan)}
              onToggleCollapse={() => togglePanel('ketepatan')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
              extra={
                <div className="inline-flex items-center gap-1 rounded-lg bg-[#f1f2f3] p-0.5">
                  <button
                    type="button"
                    onClick={() => setKetViewMode('bar')}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      ketViewMode === 'bar' ? 'bg-[#0d6b67] text-white' : 'text-[#4a4f53]'
                    }`}
                  >
                    Grafik Batang
                  </button>
                  <button
                    type="button"
                    onClick={() => setKetViewMode('rank')}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      ketViewMode === 'rank' ? 'bg-[#0d6b67] text-white' : 'text-[#4a4f53]'
                    }`}
                  >
                    Peringkat
                  </button>
                </div>
              }
            />

            {!collapsedPanels.ketepatan && (
              <div className="mt-4 space-y-3">
                {ketViewMode === 'bar' ? (
                  <div className="h-[310px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={complianceMergedRows}
                        margin={{ top: 8, right: 8, left: -12, bottom: 62 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                        <XAxis
                          dataKey="provinsi"
                          tick={{ fontSize: 9, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                          angle={-60}
                          textAnchor="end"
                          interval={0}
                          height={68}
                        />
                        <YAxis
                          domain={[0, 100]}
                          ticks={[0, 20, 40, 60, 80, 100]}
                          tick={RECHARTS_AXIS_TICK}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <ReferenceLine y={80} stroke="#0d6b67" strokeDasharray="4 4" strokeWidth={1.3} />
                        <Tooltip content={<ComplianceTooltip mode="ketepatan" />} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                        <Bar
                          dataKey="ketepatan_pct"
                          name="Ketepatan (%)"
                          fill="#1e81e8"
                          radius={[4, 4, 0, 0]}
                        >
                          {complianceMergedRows.map((entry, idx) => (
                            <Cell
                              key={`ket-${entry.kode || idx}`}
                              fill={(entry.ketepatan_pct ?? 0) >= 80 ? '#1e81e8' : '#d93025'}
                            />
                          ))}
                        </Bar>
                        <Bar
                          dataKey="kelengkapan_pct"
                          name="Kelengkapan (%)"
                          fill="#94a3b8"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <ul className="h-[310px] space-y-1.5 overflow-y-auto pr-1">
                    {[...(charts?.ketepatan || [])]
                      .sort((a, b) => Number(b.ketepatan_pct || 0) - Number(a.ketepatan_pct || 0))
                      .map((row, idx) => {
                        const pct = Math.max(0, Math.min(100, Number(row.ketepatan_pct || 0)))
                        return (
                          <li
                            key={row.kode || row.provinsi}
                            className="flex items-center gap-2 rounded-lg border border-[#e4e5e7] bg-[#f7f8f9]/60 px-2.5 py-1.5"
                          >
                            <span className="w-5 shrink-0 text-right font-mono text-[10px] font-bold text-[#8c9298]">
                              {idx + 1}
                            </span>
                            <span className="w-[38%] truncate text-[11px] font-semibold text-[#141313]">
                              {row.provinsi}
                            </span>
                            <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e4e5e7]">
                              <span
                                className="block h-full rounded-full"
                                style={{
                                  width: `${Math.max(2, pct)}%`,
                                  backgroundColor: pct >= 80 ? '#1e81e8' : '#d93025',
                                }}
                              />
                            </span>
                            <span className="w-12 shrink-0 text-right text-[11px] font-bold tabular-nums text-[#141313]">
                              {pct.toFixed(1)}%
                            </span>
                          </li>
                        )
                      })}
                  </ul>
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <MiniStatTile
                    label="Rata-rata"
                    value={`${complianceStats.ketAvg.toFixed(1)}%`}
                    tone={complianceStats.ketAvg >= 80 ? 'success' : 'warning'}
                  />
                  <MiniStatTile
                    label="Target ≥ 80%"
                    value={`${complianceStats.ketPass}`}
                    sub="wilayah"
                    tone="success"
                  />
                  <MiniStatTile
                    label="Di Bawah 80%"
                    value={`${complianceStats.ketFail}`}
                    sub="wilayah"
                    tone={complianceStats.ketFail > 0 ? 'danger' : 'success'}
                  />
                  <MiniStatTile
                    label="Unit Tepat"
                    value={complianceStats.ketUnits.toLocaleString('id-ID')}
                    tone="primary"
                  />
                </div>
              </div>
            )}
          </TtdkCard>
        </div>
      )}
        </>
      )}
    </div>
  )
}
