'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  FileSpreadsheet,
  Filter,
  Layers,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  MapFeatureDatum,
  MapLegendItem,
  RisikoMapAnalysisProps,
} from '@/components/dashboard/PemetaanRisikoMap'
import TrendKpiCard, {
  buildCompareTrend,
  buildSeriesTrend,
  type SparkPoint,
  type TrendKpiItem,
} from '@/components/dashboard/TrendKpiCard'
import { SkeletonChart, SkeletonMap } from '@/components/ui/Skeleton'
import {
  SatusehatEmpty,
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkRadio,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkText,
} from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import {
  PIE_DISEASES,
  PIE_YEARS,
  type PieApiPayload,
  type PieDiseaseOption,
  type PieRecord,
} from '@/lib/risiko-pie'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  SATUSEHAT_SEMANTIC,
} from '@/lib/satusehat-theme'
import { useAuth } from '@/lib/skdr-auth'
import type { Area, SpasialResp } from '@/lib/spasial-api'
import { downloadXlsx, type Sheet } from '@/lib/xlsx-lite'

const PemetaanRisikoMap = dynamic(
  () => import('@/components/dashboard/PemetaanRisikoMap'),
  {
    ssr: false,
    loading: () => <SkeletonMap height={510} />,
  },
)

type RiskDashboardMode = 'pie' | 'skdr'
type PieRiskFilter = '' | 'Tinggi' | 'Sedang' | 'Rendah'
type SkdrSourceFilter = 'semua' | 'ibs' | 'ebs'
type SkdrIndicator = 'kasus' | 'alert' | 'klb' | 'kematian' | 'cfr'

interface GeoProvOption {
  code: string // 2-digit Kemendagri code ('31')
  name: string
  masterId?: number | null
}

interface GeoKabOption {
  code: string // 4-digit Kemendagri code ('3173')
  provCode: string
  name: string
}

interface PieRegionRow {
  code: string
  name: string
  highestLabel: 'Tinggi' | 'Sedang' | 'Rendah' | 'Belum Ada Data'
  highestScore: number
  tinggiCount: number
  sedangCount: number
  rendahCount: number
  kabCount: number
  recordCount: number
  byDisease: Record<string, 'Tinggi' | 'Sedang' | 'Rendah'>
}

const RISK_HEX = {
  Tinggi: '#d93025',
  Sedang: '#f3a11e',
  Rendah: '#16b3ac',
  'Belum Ada Data': '#cbd5e1',
} as const

const RISK_BADGE_VARIANT: Record<string, 'danger' | 'warning' | 'primary' | 'neutral'> = {
  Tinggi: 'danger',
  Sedang: 'warning',
  Rendah: 'primary',
  'Belum Ada Data': 'neutral',
}

const PIE_DISEASE_COLUMNS = [
  { key: 'POLIO', label: 'Polio' },
  { key: 'MERS', label: 'MERS' },
  { key: 'MENINGITIS MENINGOKOKUS', label: 'Meningitis' },
  { key: 'AVIAN INFLUENZA', label: 'Flu Burung' },
  { key: 'COVID-19', label: 'COVID-19' },
] as const

const SKDR_SCALE = ['#e1fbfa', '#5cdbd4', '#16b3ac', '#f3a11e', '#d93025'] as const

const fmtId = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : Number(v).toLocaleString('id-ID')

function normName(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/^(provinsi|dki|kota administrasi|kota|kabupaten|kab\.?|adm\.?)\s+/gi, '')
    .replace(/[^a-z0-9]/g, '')
}

function downloadCsvFile(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function RiskKpiCard({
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
}: {
  label: string
  value: string | number
  unit: string
  detail: string
  badgeText: string
  badgeVariant: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
  iconColor: string
  loading: boolean
}) {
  return (
    <TtdkCard
      variant="bordered"
      rounded="md"
      size="sm"
      loading={loading}
      headerBorder={false}
      headerStyle={{ paddingBottom: '2px' }}
      bodyStyle={{ paddingTop: '4px' }}
      className="h-full bg-white"
      title={<span className="truncate text-[13px] font-semibold text-[#141313]">{label}</span>}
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
        <span className="text-2xl font-bold tracking-tight tabular-nums text-[#141313]">
          {typeof value === 'number' ? fmtId(value) : value}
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
}

export default function DashboardPemetaanRisikoView() {
  const { user, loading: authLoading } = useAuth()
  const scope = user?.scope || null
  const scopeKey = scope
    ? `${scope.level}:${scope.province_id}:${scope.kabkota_id || ''}`
    : 'nasional'
  const lockedKabCode = scope?.kemendagri_code
    ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0')
    : ''

  // Geo catalogues loaded from public GeoJSON + master provinces
  const [provinces, setProvinces] = useState<GeoProvOption[]>([])
  const [allKabs, setAllKabs] = useState<GeoKabOption[]>([])
  const [geoLoaded, setGeoLoaded] = useState(false)

  // Dynamic filter state (updates map, KPIs, charts, and tables immediately!)
  const [mode, setMode] = useState<RiskDashboardMode>('pie')
  const [selectedProvCode, setSelectedProvCode] = useState<string>('')
  const [selectedKabCode, setSelectedKabCode] = useState<string>('')
  const [pieDisease, setPieDisease] = useState<PieDiseaseOption>('all')
  const [pieRiskLevel, setPieRiskLevel] = useState<PieRiskFilter>('')
  const [year, setYear] = useState<number>(2026)

  // SKDR spatial filters
  const [skdrSource, setSkdrSource] = useState<SkdrSourceFilter>('semua')
  const [skdrIndicator, setSkdrIndicator] = useState<SkdrIndicator>('kasus')

  // Table search & sorting
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'risiko' | 'nama'>('risiko')

  // Compact & collapsible Filter UX (default open; advanced filters tucked cleanly)
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  // Data states (current year + previous year for real PIE period-over-period comparison)
  const [pieData, setPieData] = useState<PieApiPayload | null>(null)
  const [prevPieData, setPrevPieData] = useState<PieApiPayload | null>(null)
  const [pieLoading, setPieLoading] = useState(true)
  const [pieErr, setPieErr] = useState('')

  const [spasialData, setSpasialData] = useState<SpasialResp | null>(null)
  const [spasialLoading, setSpasialLoading] = useState(false)
  const [spasialErr, setSpasialErr] = useState('')

  // 1. Load 38 Provinces & 514 Kab/Kota catalogues + master province ID mapping
  useEffect(() => {
    let active = true
    Promise.allSettled([
      fetch(`${PUBLIC_BASE_PATH}/data/indonesia-38-provinces.geojson`).then((r) => r.json()),
      fetch(`${PUBLIC_BASE_PATH}/data/indonesia-kabupaten.geojson`).then((r) => r.json()),
      peFetch<{ data?: any[] }>('/api/v1/master/provinces?limit=100'),
    ]).then(([provGeoRes, kabGeoRes, masterProvRes]) => {
      if (!active) return
      const masterList =
        masterProvRes.status === 'fulfilled' && Array.isArray(masterProvRes.value?.data)
          ? masterProvRes.value.data
          : []

      if (provGeoRes.status === 'fulfilled' && Array.isArray(provGeoRes.value?.features)) {
        const provMap = new Map<string, GeoProvOption>()
        for (const f of provGeoRes.value.features) {
          const code = String(f?.properties?.id_provinsi || '').padStart(2, '0')
          const name = String(f?.properties?.provinsi || '').trim()
          if (!code || !name || provMap.has(code)) continue
          const matchedMaster = masterList.find(
            (m: any) =>
              String(m?.code || '').padStart(2, '0') === code ||
              normName(m?.name) === normName(name),
          )
          provMap.set(code, {
            code,
            name,
            masterId: matchedMaster?.id ? Number(matchedMaster.id) : null,
          })
        }
        setProvinces(
          Array.from(provMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'id')),
        )
      }

      if (kabGeoRes.status === 'fulfilled' && Array.isArray(kabGeoRes.value?.features)) {
        const kabMap = new Map<string, GeoKabOption>()
        for (const f of kabGeoRes.value.features) {
          const code = String(f?.properties?.kode_kab || '').padStart(4, '0')
          const provCode = String(f?.properties?.kode_prov || code.slice(0, 2)).padStart(2, '0')
          const name = String(f?.properties?.nama_kab || '').trim()
          if (!code || !name || kabMap.has(code)) continue
          kabMap.set(code, { code, provCode, name })
        }
        setAllKabs(
          Array.from(kabMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'id')),
        )
      }

      setGeoLoaded(true)
    })

    return () => {
      active = false
    }
  }, [])

  // 2. Sync initial province/kabkota lock when user account has region scope
  useEffect(() => {
    if (authLoading || !geoLoaded) return
    if (scope?.province_code) {
      const pCode = String(scope.province_code).padStart(2, '0')
      setSelectedProvCode(pCode)
      if (lockedKabCode) {
        setSelectedKabCode(lockedKabCode)
      } else {
        setSelectedKabCode('')
      }
    } else if (!scope) {
      // Keep current interactive selection unless scope switched
    }
  }, [authLoading, geoLoaded, scopeKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // 3. Load Peta Risiko PIE data by year (+ previous year in parallel for real trend comparison)
  const loadPieData = useCallback(async (yr: number) => {
    setPieLoading(true)
    setPieErr('')
    const prevYr = (PIE_YEARS as readonly number[]).includes(yr - 1) ? yr - 1 : null
    try {
      const [currRes, prevRes] = await Promise.allSettled([
        fetch(`${PUBLIC_BASE_PATH}/api/risiko-pie?year=${yr}`, {
          credentials: 'same-origin',
          cache: 'no-store',
        }),
        prevYr
          ? fetch(`${PUBLIC_BASE_PATH}/api/risiko-pie?year=${prevYr}`, {
              credentials: 'same-origin',
              cache: 'no-store',
            })
          : Promise.resolve(null),
      ])

      if (currRes.status !== 'fulfilled' || !currRes.value.ok) {
        throw new Error(`HTTP ${currRes.status === 'fulfilled' ? currRes.value.status : 'ERROR'}`)
      }
      const json = (await currRes.value.json()) as PieApiPayload
      if (json && Array.isArray(json.records)) {
        setPieData(json)
      } else {
        setPieData(null)
        setPieErr('Data Peta Risiko PIE kosong atau belum tersedia.')
      }

      if (prevRes.status === 'fulfilled' && prevRes.value && prevRes.value.ok) {
        const pJson = (await prevRes.value.json().catch(() => null)) as PieApiPayload | null
        setPrevPieData(pJson && Array.isArray(pJson.records) ? pJson : null)
      } else {
        setPrevPieData(null)
      }
    } catch (e: any) {
      setPieData(null)
      setPrevPieData(null)
      setPieErr(e?.message || 'Gagal memuat data Peta Risiko PIE.')
    } finally {
      setPieLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    void loadPieData(year)
  }, [authLoading, year, loadPieData])

  // 4. Load SKDR Spasial data when Mode = 'skdr' (or when province/year/source changes)
  const selectedProvMeta = useMemo(
    () => provinces.find((p) => p.code === selectedProvCode) || null,
    [provinces, selectedProvCode],
  )

  const loadSpasialData = useCallback(async () => {
    if (mode !== 'skdr') return
    setSpasialLoading(true)
    setSpasialErr('')
    try {
      const sp = new URLSearchParams()
      sp.set('sumber', skdrSource)
      sp.set('sy', String(year))
      sp.set('ey', String(year))
      sp.set('sw', '1')
      sp.set('ew', '48')
      if (selectedProvCode) {
        sp.set('prov', selectedProvMeta?.masterId ? String(selectedProvMeta.masterId) : selectedProvCode)
      }
      const res = await peFetch<SpasialResp>(`/api/v1/analisa/spasial?${sp.toString()}`)
      if (res && typeof res === 'object' && Array.isArray(res.wilayah)) {
        setSpasialData(res)
      } else {
        setSpasialData(null)
      }
    } catch (e: any) {
      setSpasialData(null)
      setSpasialErr(e?.message || 'Gagal memuat data spasial surveilans SKDR.')
    } finally {
      setSpasialLoading(false)
    }
  }, [mode, skdrSource, year, selectedProvCode, selectedProvMeta?.masterId])

  useEffect(() => {
    if (authLoading || mode !== 'skdr') return
    void loadSpasialData()
  }, [authLoading, mode, loadSpasialData])

  // Cascading Kab/Kota options for selected province
  const kabOptionsForProv = useMemo(() => {
    if (!selectedProvCode) return []
    const pCode = selectedProvCode.padStart(2, '0')
    return allKabs
      .filter((k) => k.provCode === pCode)
      .filter((k) => (lockedKabCode ? k.code === lockedKabCode : true))
  }, [allKabs, selectedProvCode, lockedKabCode])

  const provinceSelectOptions = useMemo(() => {
    const filtered = scope?.province_code
      ? provinces.filter((p) => p.code === String(scope.province_code).padStart(2, '0'))
      : provinces
    return filtered.map((p) => ({ value: p.code, label: p.name }))
  }, [provinces, scope?.province_code])

  const kabSelectOptions = useMemo(
    () => kabOptionsForProv.map((k) => ({ value: k.code, label: k.name })),
    [kabOptionsForProv],
  )

  // --- PIE FILTERED RECORDS & AGGREGATION ---
  const filteredPieRecords = useMemo<PieRecord[]>(() => {
    const raw = pieData?.records || []
    const disObj = PIE_DISEASES.find((d) => d.id === pieDisease)
    const disKey = disObj?.keyInApi

    return raw.filter((r) => {
      if (selectedProvCode && String(r.kd_prop).padStart(2, '0') !== selectedProvCode) return false
      if (selectedKabCode && String(r.kode_kemendagri).padStart(4, '0') !== selectedKabCode) return false
      if (disKey && r.penyakit_nama.toUpperCase() !== disKey) return false
      if (pieRiskLevel && r.status_label !== pieRiskLevel) return false
      return true
    })
  }, [pieData?.records, selectedProvCode, selectedKabCode, pieDisease, pieRiskLevel])

  // Aggregate PIE rows either by Province (when Nasional) or by Kab/Kota (when Province is selected!)
  const pieRegionRows = useMemo<PieRegionRow[]>(() => {
    const isKabLevel = Boolean(selectedProvCode)
    const groupRecords = new Map<string, PieRecord[]>()

    for (const r of filteredPieRecords) {
      const code = isKabLevel
        ? String(r.kode_kemendagri || r.kode_kako).padStart(4, '0')
        : String(r.kd_prop).padStart(2, '0')
      const arr = groupRecords.get(code)
      if (arr) arr.push(r)
      else groupRecords.set(code, [r])
    }

    const baseEntities = isKabLevel
      ? (selectedKabCode
          ? kabOptionsForProv.filter((k) => k.code === selectedKabCode)
          : kabOptionsForProv
        ).map((k) => ({ code: k.code, name: k.name }))
      : provinces.map((p) => ({ code: p.code, name: p.name }))

    // Also include any codes present in records even if not in GeoJSON
    const seen = new Set(baseEntities.map((e) => e.code))
    for (const [code, recs] of groupRecords.entries()) {
      if (!seen.has(code)) {
        baseEntities.push({ code, name: recs[0]?.nama_kako || `Wilayah ${code}` })
      }
    }

    const rows: PieRegionRow[] = baseEntities.map((ent) => {
      const recs = groupRecords.get(ent.code) || []
      const byDis: Record<string, 'Tinggi' | 'Sedang' | 'Rendah'> = {}
      const kabHighest = new Map<string, number>()

      for (const r of recs) {
        const dKey = r.penyakit_nama.toUpperCase()
        const prev = byDis[dKey]
        const prevScore = prev === 'Tinggi' ? 3 : prev === 'Sedang' ? 2 : prev === 'Rendah' ? 1 : 0
        if (r.status_score > prevScore) byDis[dKey] = r.status_label

        const kCode = String(r.kode_kemendagri || r.kode_kako).padStart(4, '0')
        const prevKab = kabHighest.get(kCode) || 0
        if (r.status_score > prevKab) kabHighest.set(kCode, r.status_score)
      }

      const kabScores = Array.from(kabHighest.values())
      const tinggiCount = kabScores.filter((s) => s === 3).length
      const sedangCount = kabScores.filter((s) => s === 2).length
      const rendahCount = kabScores.filter((s) => s === 1).length
      const highestScore = kabScores.length > 0 ? Math.max(...kabScores) : 0
      const highestLabel: PieRegionRow['highestLabel'] =
        highestScore === 3
          ? 'Tinggi'
          : highestScore === 2
          ? 'Sedang'
          : highestScore === 1
          ? 'Rendah'
          : 'Belum Ada Data'

      return {
        code: ent.code,
        name: ent.name,
        highestLabel,
        highestScore,
        tinggiCount,
        sedangCount,
        rendahCount,
        kabCount: kabScores.length,
        recordCount: recs.length,
        byDisease: byDis,
      }
    })

    // If user explicitly filtered by Tingkat Risiko, hide regions with 0 matching records
    const visible = pieRiskLevel ? rows.filter((r) => r.recordCount > 0) : rows

    return visible.sort((a, b) => {
      if (sortBy === 'nama') return a.name.localeCompare(b.name, 'id')
      if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore
      if (b.tinggiCount !== a.tinggiCount) return b.tinggiCount - a.tinggiCount
      if (b.sedangCount !== a.sedangCount) return b.sedangCount - a.sedangCount
      return b.recordCount - a.recordCount || a.name.localeCompare(b.name, 'id')
    })
  }, [filteredPieRecords, selectedProvCode, selectedKabCode, kabOptionsForProv, provinces, pieRiskLevel, sortBy])

  // PIE KPI stats (always counted at Kab/Kota unique unit level for clinical accuracy!)
  const pieKpis = useMemo(() => {
    const kabMax = new Map<string, number>()
    const provSet = new Set<string>()
    for (const r of filteredPieRecords) {
      provSet.add(String(r.kd_prop).padStart(2, '0'))
      const kCode = String(r.kode_kemendagri || r.kode_kako).padStart(4, '0')
      const prev = kabMax.get(kCode) || 0
      if (r.status_score > prev) kabMax.set(kCode, r.status_score)
    }
    const scores = Array.from(kabMax.values())
    const totalKab = scores.length
    const tinggi = scores.filter((s) => s === 3).length
    const sedang = scores.filter((s) => s === 2).length
    const rendah = scores.filter((s) => s === 1).length
    return {
      provCount: provSet.size,
      totalKab,
      tinggi,
      sedang,
      rendah,
      totalRecords: filteredPieRecords.length,
    }
  }, [filteredPieRecords])

  // Previous-year PIE KPI stats with identical region/disease/risk filters for true YoY comparison
  const prevPieKpis = useMemo(() => {
    if (!prevPieData?.records?.length) return null
    const disObj = PIE_DISEASES.find((d) => d.id === pieDisease)
    const disKey = disObj?.keyInApi
    const filteredPrev = prevPieData.records.filter((r) => {
      if (selectedProvCode && String(r.kd_prop).padStart(2, '0') !== selectedProvCode) return false
      if (selectedKabCode && String(r.kode_kemendagri).padStart(4, '0') !== selectedKabCode) return false
      if (disKey && r.penyakit_nama.toUpperCase() !== disKey) return false
      if (pieRiskLevel && r.status_label !== pieRiskLevel) return false
      return true
    })
    const kabMax = new Map<string, number>()
    const provSet = new Set<string>()
    for (const r of filteredPrev) {
      provSet.add(String(r.kd_prop).padStart(2, '0'))
      const kCode = String(r.kode_kemendagri || r.kode_kako).padStart(4, '0')
      const prev = kabMax.get(kCode) || 0
      if (r.status_score > prev) kabMax.set(kCode, r.status_score)
    }
    const scores = Array.from(kabMax.values())
    return {
      provCount: provSet.size,
      totalKab: scores.length,
      tinggi: scores.filter((s) => s === 3).length,
      sedang: scores.filter((s) => s === 2).length,
      rendah: scores.filter((s) => s === 1).length,
      totalRecords: filteredPrev.length,
    }
  }, [prevPieData, selectedProvCode, selectedKabCode, pieDisease, pieRiskLevel])

  // PIE Chart 1: Breakdown by Disease (Tinggi / Sedang / Rendah)
  const pieByDiseaseChart = useMemo(() => {
    return PIE_DISEASE_COLUMNS.map((d) => {
      const recs = filteredPieRecords.filter((r) => r.penyakit_nama.toUpperCase() === d.key)
      return {
        penyakit: d.label,
        Tinggi: recs.filter((r) => r.status_label === 'Tinggi').length,
        Sedang: recs.filter((r) => r.status_label === 'Sedang').length,
        Rendah: recs.filter((r) => r.status_label === 'Rendah').length,
        total: recs.length,
      }
    })
  }, [filteredPieRecords])

  // PIE Chart 2: Top 12 Provinces (or Kab/Kota when Province selected)
  const pieTopRegionsChart = useMemo(() => {
    if (selectedProvCode) {
      return pieRegionRows
        .filter((r) => r.recordCount > 0)
        .slice(0, 12)
        .map((r) => {
          const recs = filteredPieRecords.filter(
            (rec) => String(rec.kode_kemendagri || rec.kode_kako).padStart(4, '0') === r.code,
          )
          return {
            name: r.name.replace(/^(KAB\.?|KOTA)\s+/i, ''),
            fullName: r.name,
            Tinggi: recs.filter((x) => x.status_label === 'Tinggi').length,
            Sedang: recs.filter((x) => x.status_label === 'Sedang').length,
            Rendah: recs.filter((x) => x.status_label === 'Rendah').length,
          }
        })
    }
    return pieRegionRows
      .filter((r) => r.kabCount > 0)
      .slice(0, 12)
      .map((r) => ({
        name: r.name,
        fullName: r.name,
        Tinggi: r.tinggiCount,
        Sedang: r.sedangCount,
        Rendah: r.rendahCount,
      }))
  }, [pieRegionRows, selectedProvCode, filteredPieRecords])

  // --- SKDR SPASIAL DERIVED DATA ---
  const skdrWilayahRows = useMemo<Area[]>(() => {
    const list = Array.isArray(spasialData?.wilayah) ? spasialData!.wilayah : []
    const filtered = selectedKabCode
      ? list.filter((w) => String(w.code || '').replace(/\D/g, '').padStart(4, '0') === selectedKabCode)
      : list
    const base = filtered.length > 0 ? filtered : list
    return [...base].sort((a, b) => {
      if (sortBy === 'nama') return (a.nama || '').localeCompare(b.nama || '', 'id')
      const va = Number((a as any)[skdrIndicator] || 0)
      const vb = Number((b as any)[skdrIndicator] || 0)
      return vb - va || (a.nama || '').localeCompare(b.nama || '', 'id')
    })
  }, [spasialData?.wilayah, selectedKabCode, skdrIndicator, sortBy])

  // --- MAP COLOR DATA & LEGEND ---
  const { mapDataByCode, mapLegend } = useMemo<{
    mapDataByCode: Record<string, MapFeatureDatum>
    mapLegend: MapLegendItem[]
  }>(() => {
    const out: Record<string, MapFeatureDatum> = {}

    if (mode === 'pie') {
      const counts = { Tinggi: 0, Sedang: 0, Rendah: 0, 'Belum Ada Data': 0 }
      for (const row of pieRegionRows) {
        counts[row.highestLabel] = (counts[row.highestLabel] || 0) + 1
        const color = RISK_HEX[row.highestLabel]
        const details: Array<{ label: string; value: string }> = selectedProvCode
          ? PIE_DISEASE_COLUMNS.filter((d) => row.byDisease[d.key]).map((d) => ({
              label: d.label,
              value: row.byDisease[d.key],
            }))
          : [
              { label: 'Kab/Kota Risiko Tinggi', value: `${row.tinggiCount} kab/kota` },
              { label: 'Kab/Kota Risiko Sedang', value: `${row.sedangCount} kab/kota` },
              { label: 'Kab/Kota Risiko Rendah', value: `${row.rendahCount} kab/kota` },
              { label: 'Total Penilaian PIE', value: `${fmtId(row.recordCount)} data` },
            ]

        out[row.code] = {
          code: row.code,
          name: row.name,
          color,
          badgeText: row.highestLabel.toUpperCase(),
          badgeColor: color,
          primaryStat: selectedProvCode
            ? `Status Risiko: ${row.highestLabel} (${row.recordCount} penilaian)`
            : `${row.kabCount} Kab/Kota terdata · Tertinggi: ${row.highestLabel}`,
          details,
        }
      }

      const legend: MapLegendItem[] = [
        { label: 'Tinggi', color: RISK_HEX.Tinggi, count: counts.Tinggi },
        { label: 'Sedang', color: RISK_HEX.Sedang, count: counts.Sedang },
        { label: 'Rendah', color: RISK_HEX.Rendah, count: counts.Rendah },
        { label: 'Belum Ada Data', color: RISK_HEX['Belum Ada Data'], count: counts['Belum Ada Data'] },
      ]
      return { mapDataByCode: out, mapLegend: legend }
    }

    // SKDR Mode
    const vals = skdrWilayahRows.map((w) => Number((w as any)[skdrIndicator] || 0))
    const maxV = Math.max(1, ...vals)
    const indLabel =
      skdrIndicator === 'kasus'
        ? 'Kasus'
        : skdrIndicator === 'alert'
        ? 'Alert'
        : skdrIndicator === 'klb'
        ? 'KLB'
        : skdrIndicator === 'kematian'
        ? 'Kematian'
        : 'CFR (%)'

    const tierCounts = [0, 0, 0, 0, 0]
    for (const w of skdrWilayahRows) {
      const cleanCode = String(w.code || '').replace(/\D/g, '')
      const code = selectedProvCode
        ? cleanCode.padStart(4, '0')
        : cleanCode.padStart(2, '0')
      const val = Number((w as any)[skdrIndicator] || 0)
      const ratio = val <= 0 ? 0 : val / maxV
      const tier =
        val <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4
      tierCounts[tier] += 1
      const color = SKDR_SCALE[tier]

      out[code] = {
        code,
        name: w.nama,
        color,
        badgeText: skdrIndicator === 'cfr' ? `${val.toFixed(1)}%` : fmtId(val),
        badgeColor: tier >= 3 ? color : '#0d6b67',
        primaryStat: `${indLabel}: ${skdrIndicator === 'cfr' ? `${val.toFixed(2)}%` : fmtId(val)}`,
        details: [
          { label: 'Kasus', value: fmtId(w.kasus) },
          { label: 'Alert / Sinyal', value: fmtId(w.alert) },
          { label: 'KLB', value: fmtId(w.klb) },
          { label: 'Kematian', value: fmtId(w.kematian) },
          { label: 'Unit Pelapor', value: fmtId(w.unit) },
        ],
      }
    }

    const legend: MapLegendItem[] = [
      { label: '0', color: SKDR_SCALE[0], count: tierCounts[0] },
      { label: 'Rendah', color: SKDR_SCALE[1], count: tierCounts[1] },
      { label: 'Menengah', color: SKDR_SCALE[2], count: tierCounts[2] },
      { label: 'Tinggi', color: SKDR_SCALE[3], count: tierCounts[3] },
      { label: 'Sangat Tinggi', color: SKDR_SCALE[4], count: tierCounts[4] },
    ]
    return { mapDataByCode: out, mapLegend: legend }
  }, [mode, pieRegionRows, skdrWilayahRows, skdrIndicator, selectedProvCode])

  // Search-filtered table rows
  const filteredPieTableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return pieRegionRows
    return pieRegionRows.filter((r) => r.name.toLowerCase().includes(q) || r.code.includes(q))
  }, [pieRegionRows, searchQuery])

  const filteredSkdrTableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return skdrWilayahRows
    return skdrWilayahRows.filter((w) => (w.nama || '').toLowerCase().includes(q))
  }, [skdrWilayahRows, searchQuery])

  // Selected region detail panel object
  const activeDetailRegion = useMemo(() => {
    if (mode === 'pie') {
      if (selectedKabCode) {
        return pieRegionRows.find((r) => r.code === selectedKabCode) || null
      }
      if (selectedProvCode) {
        const recs = filteredPieRecords
        const byDis: Record<string, 'Tinggi' | 'Sedang' | 'Rendah'> = {}
        for (const r of recs) {
          const k = r.penyakit_nama.toUpperCase()
          const cur = byDis[k]
          const curScore = cur === 'Tinggi' ? 3 : cur === 'Sedang' ? 2 : cur === 'Rendah' ? 1 : 0
          if (r.status_score > curScore) byDis[k] = r.status_label
        }
        return {
          code: selectedProvCode,
          name: selectedProvMeta?.name || `Provinsi ${selectedProvCode}`,
          highestLabel:
            pieKpis.tinggi > 0
              ? 'Tinggi'
              : pieKpis.sedang > 0
              ? 'Sedang'
              : pieKpis.rendah > 0
              ? 'Rendah'
              : 'Belum Ada Data',
          highestScore: pieKpis.tinggi > 0 ? 3 : pieKpis.sedang > 0 ? 2 : pieKpis.rendah > 0 ? 1 : 0,
          tinggiCount: pieKpis.tinggi,
          sedangCount: pieKpis.sedang,
          rendahCount: pieKpis.rendah,
          kabCount: pieKpis.totalKab,
          recordCount: pieKpis.totalRecords,
          byDisease: byDis,
        } as PieRegionRow
      }
      return null
    }
    return null
  }, [mode, selectedKabCode, selectedProvCode, pieRegionRows, filteredPieRecords, selectedProvMeta, pieKpis])

  const handleSelectProvince = (provCode: string) => {
    if (scope?.province_code) return
    setSelectedProvCode(provCode)
    setSelectedKabCode('')
  }

  const handleSelectKabkota = (kabCode: string) => {
    if (lockedKabCode) return
    setSelectedKabCode(kabCode)
  }

  const handleResetFilters = () => {
    if (!scope?.province_code) setSelectedProvCode('')
    if (!lockedKabCode) setSelectedKabCode('')
    setPieDisease('all')
    setPieRiskLevel('')
    setYear(2026)
    setSkdrSource('semua')
    setSkdrIndicator('kasus')
    setSearchQuery('')
  }

  const risikoMapAnalysis = useMemo<RisikoMapAnalysisProps>(() => {
    if (mode === 'pie') {
      const totalKab = pieKpis.totalKab || 0
      const pct = (n: number) => (totalKab > 0 ? ((n / totalKab) * 100).toFixed(1) : '0.0')
      const top3 = pieRegionRows
        .filter((r) => r.recordCount > 0)
        .slice(0, 3)
        .map((r) =>
          selectedProvCode
            ? `${r.name} (${r.highestLabel})`
            : `${r.name} (${r.tinggiCount} tinggi / ${r.kabCount} kab/kota)`,
        )
        .join(', ')

      const activeDiseaseLabel =
        pieDisease === 'all'
          ? 'Semua Penyakit PIE (5 Penyakit)'
          : PIE_DISEASES.find((d) => d.id === pieDisease)?.label || pieDisease

      const summaryBullets: string[] = [
        `Tahun ${year}: ${fmtId(pieKpis.totalRecords)} penilaian risiko PIE tercatat di ${fmtId(totalKab)} kab/kota pada ${pieKpis.provCount} provinsi.`,
        `Distribusi tingkat risiko: ${fmtId(pieKpis.tinggi)} Tinggi (${pct(pieKpis.tinggi)}%), ${fmtId(pieKpis.sedang)} Sedang (${pct(pieKpis.sedang)}%), dan ${fmtId(pieKpis.rendah)} Rendah (${pct(pieKpis.rendah)}%).`,
        ...(top3 ? [`Prioritas wilayah tertinggi: ${top3}.`] : []),
        `Cakupan indikator aktif: ${activeDiseaseLabel}.`,
      ]

      const curveData = PIE_DISEASE_COLUMNS.map((d) => {
        const tinggiN = filteredPieRecords.filter(
          (r) => r.penyakit_nama.toUpperCase() === d.key && r.status_label === 'Tinggi',
        ).length
        const totalN = filteredPieRecords.filter(
          (r) => r.penyakit_nama.toUpperCase() === d.key,
        ).length
        return {
          label: d.label,
          value: pieRiskLevel === 'Rendah' || pieRiskLevel === 'Sedang' ? totalN : tinggiN,
        }
      })

      const hotspots = pieRegionRows
        .filter((r) => r.recordCount > 0)
        .slice(0, 20)
        .map((r) => ({
          id: r.code,
          name: r.name,
          value: selectedProvCode ? r.highestScore * 100 + r.recordCount : r.tinggiCount * 10 + r.sedangCount,
          valueLabel: selectedProvCode ? r.highestLabel : `${r.tinggiCount} Tinggi`,
          subLabel: selectedProvCode
            ? `${r.recordCount} penilaian PIE terdata`
            : `${r.sedangCount} sedang · ${r.rendahCount} rendah · ${r.kabCount} kab/kota`,
          deltaText: selectedProvCode ? undefined : r.highestLabel,
          deltaTone: (r.highestLabel === 'Tinggi'
            ? 'danger'
            : r.highestLabel === 'Sedang'
            ? 'neutral'
            : 'success') as 'danger' | 'neutral' | 'success',
          barColor: RISK_HEX[r.highestLabel] || '#16b3ac',
        }))

      const selectedDetail: RisikoMapAnalysisProps['selectedDetail'] = activeDetailRegion
        ? {
            id: activeDetailRegion.code,
            name: activeDetailRegion.name,
            subtitle: `${selectedKabCode ? 'Profil Kab/Kota' : 'Profil Provinsi'} · PIE ${year}`,
            badgeText: activeDetailRegion.highestLabel,
            badgeVariant: RISK_BADGE_VARIANT[activeDetailRegion.highestLabel] || 'neutral',
            metrics: [
              { label: 'Risiko Tinggi', value: fmtId(activeDetailRegion.tinggiCount), tone: 'danger' },
              { label: 'Risiko Sedang', value: fmtId(activeDetailRegion.sedangCount), tone: 'warning' },
              { label: 'Risiko Rendah', value: fmtId(activeDetailRegion.rendahCount), tone: 'success' },
              { label: 'Kab/Kota', value: fmtId(activeDetailRegion.kabCount), tone: 'primary' },
              { label: 'Penilaian', value: fmtId(activeDetailRegion.recordCount), tone: 'default' },
              {
                label: 'Prioritas',
                value: activeDetailRegion.highestLabel,
                tone:
                  activeDetailRegion.highestLabel === 'Tinggi'
                    ? 'danger'
                    : activeDetailRegion.highestLabel === 'Sedang'
                    ? 'warning'
                    : 'success',
              },
            ],
            breakdownTitle: 'Status Risiko 5 Penyakit PIE',
            breakdownRows: PIE_DISEASE_COLUMNS.map((d) => {
              const st = activeDetailRegion.byDisease[d.key]
              return {
                label: d.label,
                value: st || 'Belum Ada Data',
                badgeVariant: st ? RISK_BADGE_VARIANT[st] : 'neutral',
              }
            }),
            actionButton:
              selectedProvCode && !scope?.province_code
                ? {
                    label: 'Kembali ke Cakupan Nasional',
                    onClick: () => handleSelectProvince(''),
                  }
                : {
                    label: 'Buka Matriks Analisa SKDR →',
                    href: '/dashboard/matriks-analisa',
                  },
          }
        : null

      return {
        title: selectedProvMeta?.name || 'Indonesia',
        subtitle: `Tahun ${year} · Pemetaan Risiko PIE`,
        summaryBullets,
        curveTitle: 'KAB/KOTA RISIKO TINGGI PER PENYAKIT PIE',
        curveTooltip: 'Jumlah kab/kota dengan penilaian risiko tinggi pada setiap penyakit Infeksi Emerging.',
        curveData,
        curveSeriesLabel: 'Kab/Kota',
        curveFooter: [
          { label: 'Tinggi', value: fmtId(pieKpis.tinggi), tone: 'danger' },
          { label: 'Sedang', value: fmtId(pieKpis.sedang), tone: 'default' },
          { label: 'Rendah', value: fmtId(pieKpis.rendah), tone: 'success' },
        ],
        hotspotTitle: selectedProvCode ? 'Hotspot Kab/Kota PIE' : 'Hotspot Provinsi PIE',
        hotspotSubtitle: selectedProvCode
          ? 'Klik kab/kota untuk melihat rincian penyakit PIE'
          : 'Klik provinsi untuk drilldown ke batas Kab/Kota',
        hotspots,
        selectedId: selectedProvCode ? selectedKabCode || selectedProvCode : null,
        selectedDetail,
        emptyDetailHint:
          'Klik provinsi pada peta atau baris Hotspot untuk melakukan drilldown dan melihat profil risiko 5 penyakit PIE.',
        onSelectHotspot: (code) => {
          if (selectedProvCode) {
            handleSelectKabkota(code === selectedKabCode ? '' : code)
          } else {
            handleSelectProvince(code)
          }
        },
        onClearSelection: () => {
          if (selectedKabCode && !lockedKabCode) {
            handleSelectKabkota('')
          } else if (selectedProvCode && !scope?.province_code) {
            handleSelectProvince('')
          }
        },
      }
    }

    // Mode SKDR Spasial (mirrors Dashboard-SKDR SpasialPanel Ringkasan | Hotspot | Detail wilayah)
    const r = spasialData?.ringkasan
    const interpretasi =
      spasialData?.interpretasi && spasialData.interpretasi.length > 0
        ? spasialData.interpretasi
        : [
            `Tahun ${year}: ${fmtId(r?.kasus ?? 0)} kasus dan ${fmtId(r?.kematian ?? 0)} kematian (CFR ${Number(r?.cfr ?? 0).toFixed(2)}%) dari ${fmtId(r?.laporan ?? 0)} laporan.`,
            `${fmtId(r?.alert ?? 0)} alert/sinyal peringatan dini, ${fmtId(r?.klb ?? 0)} KLB terdata di ${skdrWilayahRows.length} wilayah.`,
            `Unit pelapor aktif: ${fmtId(r?.unit ?? 0)} fasyankes (${skdrSource.toUpperCase()}).`,
          ]

    const kurvaRows = (r?.kurva || []).map((k: any) => ({
      label: String(k.label || ''),
      value: Number(k.kasus || 0),
    }))

    const chgVal = r?.chg_minggu ?? null
    const chgText =
      chgVal === null || chgVal === undefined
        ? '—'
        : `${chgVal > 0 ? '+' : ''}${Number(chgVal).toFixed(1)}%`

    const hotspots = skdrWilayahRows.slice(0, 20).map((w) => {
      const cleanCode = String(w.code || '').replace(/\D/g, '')
      const id = selectedProvCode ? cleanCode.padStart(4, '0') : cleanCode.padStart(2, '0')
      const val = Number((w as any)[skdrIndicator] || 0)
      const chg = w.chg_minggu
      return {
        id,
        name: w.nama,
        value: val,
        valueLabel: skdrIndicator === 'cfr' ? `${val.toFixed(1)}%` : fmtId(val),
        subLabel: `${fmtId(w.alert)} alert · ${fmtId(w.klb)} KLB · ${fmtId(w.unit)} unit`,
        deltaText:
          chg === null || chg === undefined
            ? undefined
            : `${chg > 0 ? '▲' : chg < 0 ? '▼' : '■'}${Math.abs(chg).toFixed(0)}%`,
        deltaTone: (chg && chg > 0 ? 'danger' : chg && chg < 0 ? 'success' : 'neutral') as
          | 'danger'
          | 'success'
          | 'neutral',
        barColor: SATUSEHAT_SEMANTIC.brandStrong,
      }
    })

    const activeSkdrArea: Area | null = selectedKabCode
      ? skdrWilayahRows.find(
          (w) => String(w.code || '').replace(/\D/g, '').padStart(4, '0') === selectedKabCode,
        ) || null
      : null

    let selectedDetail: RisikoMapAnalysisProps['selectedDetail'] = null
    if (activeSkdrArea) {
      selectedDetail = {
        id: selectedKabCode,
        name: activeSkdrArea.nama,
        subtitle: `Tahun ${year} · Surveilans ${skdrSource.toUpperCase()}`,
        badgeText: activeSkdrArea.klb > 0 ? `${activeSkdrArea.klb} KLB` : `${fmtId(activeSkdrArea.alert)} Alert`,
        badgeVariant: activeSkdrArea.klb > 0 ? 'danger' : 'primary',
        metrics: [
          { label: 'Kasus', value: fmtId(activeSkdrArea.kasus), tone: 'primary' },
          { label: 'Kematian', value: fmtId(activeSkdrArea.kematian), tone: activeSkdrArea.kematian > 0 ? 'danger' : 'default' },
          { label: 'CFR', value: `${Number(activeSkdrArea.cfr ?? 0).toFixed(2)}%`, tone: 'default' },
          { label: 'Alert', value: fmtId(activeSkdrArea.alert), tone: 'warning' },
          { label: 'KLB', value: fmtId(activeSkdrArea.klb), tone: activeSkdrArea.klb > 0 ? 'danger' : 'default' },
          { label: 'Unit Pelapor', value: fmtId(activeSkdrArea.unit), tone: 'success' },
        ],
        breakdownTitle: 'Ringkasan Laporan Wilayah',
        breakdownRows: [
          { label: 'Total Laporan Masuk', value: fmtId(activeSkdrArea.laporan) },
          {
            label: 'Perubahan Mingguan',
            value:
              activeSkdrArea.chg_minggu == null
                ? '—'
                : `${activeSkdrArea.chg_minggu > 0 ? '+' : ''}${Number(activeSkdrArea.chg_minggu).toFixed(1)}%`,
            badgeVariant:
              activeSkdrArea.chg_minggu && activeSkdrArea.chg_minggu > 0 ? 'danger' : 'success',
          },
        ],
        actionButton: {
          label: 'Buka wilayah ini di Matriks Analisa',
          href: '/dashboard/matriks-analisa',
        },
      }
    } else if (selectedProvCode && r) {
      selectedDetail = {
        id: selectedProvCode,
        name: selectedProvMeta?.name || `Provinsi ${selectedProvCode}`,
        subtitle: `Tahun ${year} · Surveilans ${skdrSource.toUpperCase()}`,
        badgeText: r.klb > 0 ? `${r.klb} KLB` : `${fmtId(r.alert)} Alert`,
        badgeVariant: r.klb > 0 ? 'danger' : 'primary',
        metrics: [
          { label: 'Kasus', value: fmtId(r.kasus), tone: 'primary' },
          { label: 'Kematian', value: fmtId(r.kematian), tone: r.kematian > 0 ? 'danger' : 'default' },
          { label: 'CFR', value: `${Number(r.cfr ?? 0).toFixed(2)}%`, tone: 'default' },
          { label: 'Alert', value: fmtId(r.alert), tone: 'warning' },
          { label: 'KLB', value: fmtId(r.klb), tone: r.klb > 0 ? 'danger' : 'default' },
          { label: 'Unit Pelapor', value: fmtId(r.unit), tone: 'success' },
        ],
        curveTitle: 'KURVA EPIDEMI PROVINSI',
        curveData: kurvaRows,
        actionButton: {
          label: 'Buka wilayah ini di Matriks Analisa',
          href: '/dashboard/matriks-analisa',
        },
      }
    }

    return {
      title: selectedProvMeta?.name || 'Indonesia',
      subtitle: `${spasialData?.meta?.periode_label || `Tahun ${year}`} · ${
        spasialData?.meta?.sumber_label || 'Laporan EBS + Laporan Agregat IBS'
      }`,
      summaryBullets: interpretasi,
      curveTitle: 'KURVA EPIDEMI (KASUS PER MINGGU EPID)',
      curveTooltip: 'Jumlah kasus per minggu epidemiologi pada wilayah & sumber data terpilih.',
      curveData: kurvaRows,
      curveSeriesLabel: 'Kasus',
      curveFooter: [
        {
          label: spasialData?.minggu_lalu || 'Minggu lalu',
          value: fmtId(r?.minggu_lalu ?? 0),
          tone: 'default',
        },
        {
          label: spasialData?.minggu_ini || 'Minggu ini',
          value: fmtId(r?.minggu_ini ?? 0),
          tone: 'default',
        },
        {
          label: 'Perubahan',
          value: chgText,
          tone: chgVal !== null && chgVal > 0 ? 'danger' : chgVal !== null && chgVal < 0 ? 'success' : 'default',
        },
      ],
      hotspotTitle: selectedProvCode ? 'Hotspot Kab/Kota SKDR' : 'Hotspot Provinsi SKDR',
      hotspotSubtitle: `Peringkat berdasarkan indikator ${skdrIndicator.toUpperCase()}`,
      hotspots,
      selectedId: selectedProvCode ? selectedKabCode || selectedProvCode : null,
      selectedDetail,
      emptyDetailHint:
        'Klik wilayah pada peta atau baris Hotspot untuk melihat rincian kasus, kematian, CFR, alert, KLB, dan kurva epidemi.',
      onSelectHotspot: (code) => {
        if (selectedProvCode) {
          handleSelectKabkota(code === selectedKabCode ? '' : code)
        } else {
          handleSelectProvince(code)
        }
      },
      onClearSelection: () => {
        if (selectedKabCode && !lockedKabCode) {
          handleSelectKabkota('')
        } else if (selectedProvCode && !scope?.province_code) {
          handleSelectProvince('')
        }
      },
    }
  }, [
    mode,
    year,
    pieKpis,
    pieRegionRows,
    pieDisease,
    pieRiskLevel,
    filteredPieRecords,
    activeDetailRegion,
    selectedProvCode,
    selectedKabCode,
    selectedProvMeta,
    scope?.province_code,
    lockedKabCode,
    spasialData,
    skdrWilayahRows,
    skdrSource,
    skdrIndicator,
  ])

  const handleExportCsv = () => {
    const scopeSlug = selectedProvMeta ? normName(selectedProvMeta.name) : 'nasional'
    if (mode === 'pie') {
      downloadCsvFile(`pemetaan-risiko-pie-${scopeSlug}-${year}.csv`, [
        ['Kode', selectedProvCode ? 'Kab/Kota' : 'Provinsi', 'Status Tertinggi', 'Polio', 'MERS', 'Meningitis', 'Flu Burung', 'COVID-19', 'Total Penilaian'],
        ...filteredPieTableRows.map((r) => [
          r.code,
          r.name,
          r.highestLabel,
          r.byDisease['POLIO'] || '-',
          r.byDisease['MERS'] || '-',
          r.byDisease['MENINGITIS MENINGOKOKUS'] || '-',
          r.byDisease['AVIAN INFLUENZA'] || '-',
          r.byDisease['COVID-19'] || '-',
          r.recordCount,
        ]),
      ])
    } else {
      downloadCsvFile(`pemetaan-risiko-skdr-${scopeSlug}-${year}.csv`, [
        ['Wilayah', 'Kasus', 'Kematian', 'CFR (%)', 'Laporan', 'Alert', 'KLB', 'Unit Pelapor'],
        ...filteredSkdrTableRows.map((w) => [
          w.nama,
          w.kasus,
          w.kematian,
          w.cfr ?? 0,
          w.laporan,
          w.alert,
          w.klb,
          w.unit,
        ]),
      ])
    }
  }

  const handleExportXls = () => {
    const scopeSlug = selectedProvMeta ? normName(selectedProvMeta.name) : 'nasional'
    const sheets: Sheet[] =
      mode === 'pie'
        ? [
            {
              name: 'Pemetaan Risiko PIE',
              rows: [
                ['Kode', selectedProvCode ? 'Kab/Kota' : 'Provinsi', 'Status Tertinggi', 'Polio', 'MERS', 'Meningitis', 'Flu Burung', 'COVID-19', 'Total Penilaian'],
                ...filteredPieTableRows.map((r) => [
                  r.code,
                  r.name,
                  r.highestLabel,
                  r.byDisease['POLIO'] || '-',
                  r.byDisease['MERS'] || '-',
                  r.byDisease['MENINGITIS MENINGOKOKUS'] || '-',
                  r.byDisease['AVIAN INFLUENZA'] || '-',
                  r.byDisease['COVID-19'] || '-',
                  r.recordCount,
                ]),
              ],
            },
          ]
        : [
            {
              name: 'Spasial SKDR',
              rows: [
                ['Wilayah', 'Kasus', 'Kematian', 'CFR (%)', 'Laporan', 'Alert', 'KLB', 'Unit Pelapor'],
                ...filteredSkdrTableRows.map((w) => [
                  w.nama,
                  w.kasus,
                  w.kematian,
                  w.cfr ?? 0,
                  w.laporan,
                  w.alert,
                  w.klb,
                  w.unit,
                ]),
              ],
            },
          ]
    downloadXlsx(`pemetaan-risiko-${scopeSlug}-${year}.xlsx`, sheets)
  }

  const isLoading = mode === 'pie' ? pieLoading : spasialLoading
  const activeErr = mode === 'pie' ? pieErr : spasialErr

  const activeScopeLabel = selectedKabCode
    ? `${kabOptionsForProv.find((k) => k.code === selectedKabCode)?.name || selectedKabCode} · ${selectedProvMeta?.name || ''}`
    : selectedProvMeta
    ? `Provinsi ${selectedProvMeta.name}`
    : 'Seluruh Indonesia (38 Provinsi)'

  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (!lockedKabCode && selectedKabCode) n += 1
    if (mode === 'pie' && pieRiskLevel) n += 1
    if (mode === 'skdr' && skdrIndicator !== 'kasus') n += 1
    return n
  }, [lockedKabCode, selectedKabCode, mode, pieRiskLevel, skdrIndicator])

  // SATUSEHAT Trend KPI Cards for BOTH PIE & SKDR modes
  const riskTrendKpiCards = useMemo<TrendKpiItem[]>(() => {
    if (mode === 'pie') {
      const currLbl = `Tahun ${year}`
      const prevLbl = prevPieKpis ? `Tahun ${year - 1}` : 'Periode lalu'
      const wilayahCurr = selectedProvCode ? pieKpis.totalKab : pieKpis.provCount
      const wilayahPrev = prevPieKpis
        ? selectedProvCode
          ? prevPieKpis.totalKab
          : prevPieKpis.provCount
        : null

      const pctOfKab = (n: number) =>
        pieKpis.totalKab > 0 ? `${((n / pieKpis.totalKab) * 100).toFixed(1)}% wilayah` : '0% wilayah'

      return [
        {
          id: 'pie-cakupan',
          label: 'Cakupan Wilayah',
          value: wilayahCurr,
          unit: selectedProvCode ? 'kab/kota' : 'provinsi',
          icon: MapPin,
          iconBg: '#e1fbfa',
          iconColor: '#0d6b67',
          extraNote: selectedProvCode
            ? selectedProvMeta?.name || 'Provinsi'
            : `${fmtId(pieKpis.totalKab)} kab/kota`,
          ...buildCompareTrend(wilayahCurr, wilayahPrev, currLbl, prevLbl),
        },
        {
          id: 'pie-tinggi',
          label: 'Risiko Tinggi',
          value: pieKpis.tinggi,
          unit: 'kab/kota',
          icon: AlertOctagon,
          iconBg: '#fdecec',
          iconColor: '#d93025',
          extraNote: pctOfKab(pieKpis.tinggi),
          ...buildCompareTrend(pieKpis.tinggi, prevPieKpis?.tinggi ?? null, currLbl, prevLbl),
        },
        {
          id: 'pie-sedang',
          label: 'Risiko Sedang',
          value: pieKpis.sedang,
          unit: 'kab/kota',
          icon: AlertTriangle,
          iconBg: '#fff3e0',
          iconColor: '#d97706',
          extraNote: pctOfKab(pieKpis.sedang),
          ...buildCompareTrend(pieKpis.sedang, prevPieKpis?.sedang ?? null, currLbl, prevLbl),
        },
        {
          id: 'pie-rendah',
          label: 'Risiko Rendah',
          value: pieKpis.rendah,
          unit: 'kab/kota',
          icon: ShieldCheck,
          iconBg: '#e6f7f0',
          iconColor: '#047b5d',
          extraNote: pctOfKab(pieKpis.rendah),
          ...buildCompareTrend(pieKpis.rendah, prevPieKpis?.rendah ?? null, currLbl, prevLbl),
        },
        {
          id: 'pie-penilaian',
          label: 'Total Penilaian PIE',
          value: pieKpis.totalRecords,
          unit: 'penilaian',
          icon: Layers,
          iconBg: '#ebf3ff',
          iconColor: '#1e81e8',
          extraNote: `5 penyakit · ${year}`,
          ...buildCompareTrend(
            pieKpis.totalRecords,
            prevPieKpis?.totalRecords ?? null,
            currLbl,
            prevLbl,
          ),
        },
      ]
    }

    // SKDR Spatial Mode KPI Cards with real weekly sparklines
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

    const activeWilayahSeries: SparkPoint[] = weeksMeta.map((wm, idx) => ({
      label: wm.label || `M${idx + 1}`,
      value: wilayahList.reduce(
        (acc, w) => acc + ((w.seri?.k?.[idx] || 0) > 0 || (w.seri?.l?.[idx] || 0) > 0 ? 1 : 0),
        0,
      ),
    }))
    const kasusSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.kasus || 0),
    }))
    const alertSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.alert || 0),
    }))
    const klbSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.klb || 0),
    }))
    const kematianSeries: SparkPoint[] = kurva.map((k, i) => ({
      label: k.label || `M${i + 1}`,
      value: Number(k.kematian || 0),
    }))

    return [
      {
        id: 'skdr-wilayah',
        label: 'Wilayah Terpantau',
        value: skdrWilayahRows.length,
        unit: selectedProvCode ? 'kab/kota' : 'provinsi',
        icon: Building2,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: `${fmtId(r.unit)} unit pelapor`,
        ...buildSeriesTrend(activeWilayahSeries.some((x) => x.value > 0) ? activeWilayahSeries : kasusSeries),
      },
      {
        id: 'skdr-kasus',
        label: 'Total Kasus',
        value: Number(r.kasus ?? 0),
        unit: 'kasus',
        icon: Activity,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtId(r.laporan)} laporan`,
        ...buildSeriesTrend(kasusSeries, r.chg?.kasus),
      },
      {
        id: 'skdr-alert',
        label: 'Alert / Sinyal',
        value: Number(r.alert ?? 0),
        unit: 'sinyal',
        icon: AlertTriangle,
        iconBg: '#fff3e0',
        iconColor: '#d97706',
        extraNote: skdrSource.toUpperCase(),
        ...buildSeriesTrend(alertSeries, r.chg?.alert),
      },
      {
        id: 'skdr-klb',
        label: 'KLB',
        value: Number(r.klb ?? 0),
        unit: 'kejadian',
        icon: ShieldAlert,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: 'Verifikasi KLB',
        ...buildSeriesTrend(klbSeries, r.chg?.klb),
      },
      {
        id: 'skdr-kematian',
        label: 'Kematian & CFR',
        value: Number(r.kematian ?? 0),
        unit: 'kasus',
        icon: CheckCircle2,
        iconBg: '#f1f2f3',
        iconColor: '#4a4f53',
        extraNote: `CFR ${Number(r.cfr ?? 0).toFixed(2)}%`,
        ...buildSeriesTrend(kematianSeries, r.chg?.kematian),
      },
    ]
  }, [
    mode,
    year,
    selectedProvCode,
    selectedProvMeta?.name,
    pieKpis,
    prevPieKpis,
    spasialData,
    skdrWilayahRows.length,
    skdrSource,
  ])

  return (
    <div className="space-y-5" data-testid="dashboard-pemetaan-risiko-view">
      {/* 1. Compact & Collapsible Filter Dinamis Pemetaan Risiko — SATUSEHAT Design System */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={filterOpen}
        data-testid="risiko-filter-card"
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Pemetaan Risiko
                </TtdkText>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {mode === 'pie' ? 'Risiko PIE (Kemenkes)' : 'Surveilans Spasial SKDR'} · {year}
                </TtdkBadge>
                {!filterOpen && (
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    {activeScopeLabel}
                  </TtdkBadge>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Pemetaan dinamis tingkat risiko Penyakit Infeksi Emerging (PIE) &amp; spasial SKDR per provinsi dan kab/kota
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
            data-testid="risiko-filter-toggle"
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
            {/* Compact Primary Filter Row (4 Core Inputs: Lapisan, Provinsi, Penyakit/Sumber, Tahun) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Lapisan Pemetaan */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Lapisan Pemetaan
                </label>
                <div
                  role="radiogroup"
                  aria-label="Mode Pemetaan Risiko"
                  className="flex min-h-[38px] flex-wrap items-center gap-3 rounded-lg border border-[#e4e5e7] bg-white px-3 py-1.5"
                >
                  <TtdkRadio
                    name="risiko-mode"
                    size="sm"
                    label="Risiko PIE"
                    checked={mode === 'pie'}
                    onChange={(c: boolean) => {
                      if (c) setMode('pie')
                    }}
                  />
                  <TtdkRadio
                    name="risiko-mode"
                    size="sm"
                    label="Spasial SKDR"
                    checked={mode === 'skdr'}
                    onChange={(c: boolean) => {
                      if (c) setMode('skdr')
                    }}
                  />
                </div>
              </div>

              {/* Provinsi (Dynamic!) */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Provinsi
                </label>
                <TtdkSelectbox
                  searchable
                  clearable={!scope?.province_code}
                  disabled={Boolean(scope?.province_code)}
                  size="sm"
                  rounded="md"
                  block
                  placeholder="Semua Provinsi (Nasional)"
                  searchPlaceholder="Cari provinsi..."
                  aria-label="Pilih Provinsi"
                  options={provinceSelectOptions}
                  value={selectedProvCode}
                  onChange={(v: any) => handleSelectProvince(String(v || ''))}
                />
              </div>

              {/* Penyakit PIE OR Sumber Data SKDR */}
              {mode === 'pie' ? (
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Penyakit Emerging (PIE)
                  </label>
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Penyakit PIE"
                    options={PIE_DISEASES.map((d) => ({ value: d.id, label: d.label }))}
                    value={pieDisease}
                    onChange={(v: any) => setPieDisease((v as PieDiseaseOption) || 'all')}
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Sumber Data SKDR
                  </label>
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Sumber Data SKDR"
                    options={[
                      { value: 'semua', label: 'Semua (IBS + EBS)' },
                      { value: 'ibs', label: 'IBS (Agregat)' },
                      { value: 'ebs', label: 'EBS (Kejadian)' },
                    ]}
                    value={skdrSource}
                    onChange={(v: any) => setSkdrSource((v as SkdrSourceFilter) || 'semua')}
                  />
                </div>
              )}

              {/* Tahun */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Tahun
                </label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Tahun Pemetaan"
                  options={PIE_YEARS.map((y) => ({ value: String(y), label: String(y) }))}
                  value={String(year)}
                  onChange={(v: any) => setYear(Number(v) || 2026)}
                />
              </div>
            </div>

            {/* Expandable Advanced Filter Section */}
            {showMoreFilters && (
              <div
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-3.5 sm:grid-cols-2"
                data-testid="risiko-advanced-filters"
              >
                {/* Kab/Kota (Cascading from Provinsi!) */}
                <div className="space-y-1">
                  <label className="block text-[12px] font-semibold text-[#141313]">
                    Kab/Kota
                  </label>
                  <TtdkSelectbox
                    searchable
                    clearable={!lockedKabCode}
                    disabled={Boolean(lockedKabCode) || !selectedProvCode}
                    size="sm"
                    rounded="md"
                    block
                    placeholder={selectedProvCode ? 'Semua Kab/Kota' : 'Pilih Provinsi dahulu'}
                    searchPlaceholder="Cari kab/kota..."
                    aria-label="Pilih Kab/Kota"
                    options={kabSelectOptions}
                    value={selectedKabCode}
                    onChange={(v: any) => handleSelectKabkota(String(v || ''))}
                  />
                </div>

                {mode === 'pie' ? (
                  <div className="space-y-1">
                    <label className="block text-[12px] font-semibold text-[#141313]">
                      Tingkat Risiko
                    </label>
                    <TtdkSelectbox
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Tingkat Risiko"
                      options={[
                        { value: '', label: 'Semua Tingkat Risiko' },
                        { value: 'Tinggi', label: 'Risiko Tinggi' },
                        { value: 'Sedang', label: 'Risiko Sedang' },
                        { value: 'Rendah', label: 'Risiko Rendah' },
                      ]}
                      value={pieRiskLevel}
                      onChange={(v: any) => setPieRiskLevel((v as PieRiskFilter) || '')}
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="block text-[12px] font-semibold text-[#141313]">
                      Indikator Peta
                    </label>
                    <TtdkSelectbox
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Indikator Peta SKDR"
                      options={[
                        { value: 'kasus', label: 'Jumlah Kasus' },
                        { value: 'alert', label: 'Alert / Sinyal' },
                        { value: 'klb', label: 'KLB' },
                        { value: 'kematian', label: 'Kematian' },
                        { value: 'cfr', label: 'CFR (%)' },
                      ]}
                      value={skdrIndicator}
                      onChange={(v: any) => setSkdrIndicator((v as SkdrIndicator) || 'kasus')}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Action Toolbar + Active Scope Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0f2] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  loading={isLoading}
                  onClick={() => (mode === 'pie' ? loadPieData(year) : loadSpasialData())}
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
                  data-testid="risiko-reset-btn"
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Reset
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  onClick={handleExportCsv}
                  iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  CSV
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  onClick={handleExportXls}
                  iconLeft={<FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  XLS
                </TtdkButton>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  data-testid="risiko-more-filters-toggle"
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

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
                  Cakupan Peta: {activeScopeLabel}
                </TtdkBadge>
                {selectedProvCode && !scope?.province_code && (
                  <button
                    type="button"
                    onClick={() => handleSelectProvince('')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#d6eeee] bg-[#f4fbfa] px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6b67] transition hover:bg-[#e1fbfa]"
                  >
                    Provinsi: {selectedProvMeta?.name}
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {selectedKabCode && !lockedKabCode && (
                  <button
                    type="button"
                    onClick={() => handleSelectKabkota('')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e4e5e7] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#141313] transition hover:bg-[#f7f8f9]"
                  >
                    Kab/Kota: {kabOptionsForProv.find((k) => k.code === selectedKabCode)?.name}
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62686f]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#141313]">Filter aktif:</span>
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                {mode === 'pie' ? 'Risiko PIE' : `SKDR (${skdrSource.toUpperCase()})`}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Tahun {year}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {activeScopeLabel}
              </TtdkBadge>
            </div>
          </div>
        )}
      </TtdkCard>

      {activeErr && (
        <TtdkAlert variant="danger" appearance="soft" title="Kendala memuat data Pemetaan Risiko">
          {activeErr}
        </TtdkAlert>
      )}

      {/* 2. KPI Cards Row (5 SATUSEHAT Trend KPI Cards with Sparklines & Period Comparison) */}
      <section aria-label="Ringkasan KPI Pemetaan Risiko" className="space-y-3" data-testid="risiko-kpi-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              {mode === 'pie'
                ? 'Ringkasan Indikator Risiko PIE'
                : 'Ringkasan Indikator Surveilans Spasial SKDR'}
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              Tahun {year}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Cakupan: <strong className="font-semibold text-[#141313]">{activeScopeLabel}</strong> ·
            Perbandingan tren terhadap periode sebelumnya
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {riskTrendKpiCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={mode === 'pie' ? pieLoading && !pieData : spasialLoading && !spasialData}
              idPrefix="risiko-kpi"
            />
          ))}
        </div>
      </section>

      {/* 3. Interactive Map (Full Width) + Dynamic Region Risk Detail Panel */}
      <section className="grid grid-cols-1 gap-5" data-testid="risiko-map-section">
        <div>
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="h-full bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#141313]">
                    {mode === 'pie'
                      ? `Peta Risiko Penyakit Infeksi Emerging (${year})`
                      : `Peta Surveilans Spasial SKDR (${year})`}
                  </h2>
                  <p className="text-xs font-normal text-[#62686f]">
                    {selectedProvCode
                      ? `Menampilkan batas Kab/Kota di ${selectedProvMeta?.name || 'Provinsi terpilih'}`
                      : 'Menampilkan 38 Provinsi Indonesia — pilih Provinsi di filter atau klik peta untuk drilldown Kab/Kota'}
                  </p>
                </div>
              </div>
            }
          >
            <PemetaanRisikoMap
              selectedProvCode={selectedProvCode}
              selectedKabCode={selectedKabCode}
              lockedProv={Boolean(scope?.province_code)}
              dataByCode={mapDataByCode}
              legend={mapLegend}
              height={560}
              onSelectProvince={handleSelectProvince}
              onSelectKabkota={handleSelectKabkota}
              onResetNational={() => handleSelectProvince('')}
              analysis={risikoMapAnalysis}
            />
          </TtdkCard>
        </div>

        {/* Bottom Panel: Selected Region Profile + Top Priority List */}
        <div>
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="h-full bg-white"
            headerBorder
            title={
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#141313]">
                  {selectedProvCode ? 'Profil Risiko Wilayah Terpilih' : 'Wilayah Prioritas Nasional'}
                </span>
              </div>
            }
          >
            <div className="space-y-4">
              {mode === 'pie' && activeDetailRegion && (
                <div className="space-y-3 rounded-xl border border-[#d6eeee] bg-[#f4fbfa] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0d6b67]">
                        {selectedKabCode ? 'Profil Kab/Kota' : 'Profil Provinsi'}
                      </p>
                      <h3 className="text-sm font-bold text-[#141313]">{activeDetailRegion.name}</h3>
                    </div>
                    <TtdkBadge
                      variant={RISK_BADGE_VARIANT[activeDetailRegion.highestLabel] || 'neutral'}
                      appearance="solid"
                      size="sm"
                      rounded="full"
                    >
                      {activeDetailRegion.highestLabel}
                    </TtdkBadge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-white p-2 ring-1 ring-[#e4e5e7]">
                      <div className="text-[10px] font-semibold text-[#62686f]">Tinggi</div>
                      <div className="font-bold tabular-nums text-[#d93025]">{activeDetailRegion.tinggiCount}</div>
                    </div>
                    <div className="rounded-lg bg-white p-2 ring-1 ring-[#e4e5e7]">
                      <div className="text-[10px] font-semibold text-[#62686f]">Sedang</div>
                      <div className="font-bold tabular-nums text-[#b45309]">{activeDetailRegion.sedangCount}</div>
                    </div>
                    <div className="rounded-lg bg-white p-2 ring-1 ring-[#e4e5e7]">
                      <div className="text-[10px] font-semibold text-[#62686f]">Rendah</div>
                      <div className="font-bold tabular-nums text-[#047b5d]">{activeDetailRegion.rendahCount}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-[#d6eeee] pt-2.5 text-xs">
                    <p className="text-[11px] font-semibold text-[#62686f]">Status per Penyakit PIE:</p>
                    {PIE_DISEASE_COLUMNS.map((d) => {
                      const st = activeDetailRegion.byDisease[d.key]
                      return (
                        <div key={d.key} className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#141313]">{d.label}</span>
                          <TtdkBadge
                            variant={st ? RISK_BADGE_VARIANT[st] : 'neutral'}
                            appearance="soft"
                            size="sm"
                            rounded="full"
                          >
                            {st || 'Belum Ada Data'}
                          </TtdkBadge>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Priority Ranked List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#141313]">
                    {selectedProvCode ? 'Daftar Kab/Kota Prioritas' : 'Top 10 Provinsi Prioritas'}
                  </span>
                  <span className="text-[11px] text-[#62686f]">Klik untuk fokus</span>
                </div>

                <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                  {mode === 'pie' ? (
                    pieRegionRows.slice(0, 12).map((row) => {
                      const isSel = selectedProvCode ? row.code === selectedKabCode : row.code === selectedProvCode
                      return (
                        <button
                          key={row.code}
                          type="button"
                          onClick={() =>
                            selectedProvCode
                              ? handleSelectKabkota(row.code === selectedKabCode ? '' : row.code)
                              : handleSelectProvince(row.code)
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                            isSel
                              ? 'border-[#16b3ac] bg-[#e1fbfa]/60'
                              : 'border-[#e4e5e7] bg-white hover:bg-[#f7f8f9]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold text-[#141313]">{row.name}</div>
                            <div className="text-[10.5px] text-[#62686f]">
                              {selectedProvCode
                                ? `${row.recordCount} penilaian PIE`
                                : `${row.tinggiCount} tinggi · ${row.sedangCount} sedang · ${row.rendahCount} rendah`}
                            </div>
                          </div>
                          <TtdkBadge
                            variant={RISK_BADGE_VARIANT[row.highestLabel] || 'neutral'}
                            appearance="soft"
                            size="sm"
                            rounded="full"
                          >
                            {row.highestLabel}
                          </TtdkBadge>
                        </button>
                      )
                    })
                  ) : (
                    skdrWilayahRows.slice(0, 12).map((w) => {
                      const cleanCode = String(w.code || '').replace(/\D/g, '')
                      const code = selectedProvCode
                        ? cleanCode.padStart(4, '0')
                        : cleanCode.padStart(2, '0')
                      return (
                        <button
                          key={`${w.id}-${code}`}
                          type="button"
                          onClick={() =>
                            selectedProvCode
                              ? handleSelectKabkota(code === selectedKabCode ? '' : code)
                              : handleSelectProvince(code)
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#e4e5e7] bg-white px-3 py-2 text-left text-xs transition hover:bg-[#f7f8f9]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold text-[#141313]">{w.nama}</div>
                            <div className="text-[10.5px] text-[#62686f]">
                              Alert: {fmtId(w.alert)} · KLB: {fmtId(w.klb)}
                            </div>
                          </div>
                          <span className="font-bold tabular-nums text-[#0d6b67]">
                            {skdrIndicator === 'cfr'
                              ? `${Number(w.cfr ?? 0).toFixed(1)}%`
                              : fmtId(Number((w as any)[skdrIndicator] || 0))}
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </TtdkCard>
        </div>
      </section>

      {/* 4. Analytics Charts Row (2-column Recharts) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2" data-testid="risiko-charts-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">
                  {mode === 'pie'
                    ? 'Distribusi Tingkat Risiko per Penyakit PIE'
                    : 'Top 12 Wilayah menurut Indikator Aktif'}
                </h2>
                <p className="text-xs font-normal text-[#62686f]">
                  Cakupan: {activeScopeLabel}
                </p>
              </div>
            </div>
          }
        >
          {isLoading ? (
            <SkeletonChart />
          ) : mode === 'pie' ? (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pieByDiseaseChart} layout="vertical" margin={{ top: 8, right: 20, left: 16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={RECHARTS_AXIS_TICK} tickLine={false} />
                  <YAxis type="category" dataKey="penyakit" width={92} tick={RECHARTS_AXIS_TICK} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e5e7', borderRadius: '8px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Bar dataKey="Tinggi" stackId="a" fill={RISK_HEX.Tinggi} barSize={20} />
                  <Bar dataKey="Sedang" stackId="a" fill={RISK_HEX.Sedang} barSize={20} />
                  <Bar dataKey="Rendah" stackId="a" fill={RISK_HEX.Rendah} radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={skdrWilayahRows.slice(0, 12).map((w) => ({
                    name: w.nama,
                    val: Number((w as any)[skdrIndicator] || 0),
                  }))}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} horizontal={false} />
                  <XAxis type="number" tick={RECHARTS_AXIS_TICK} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ ...RECHARTS_AXIS_TICK, fontSize: 10.5 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e5e7', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="val" name={skdrIndicator.toUpperCase()} fill={SATUSEHAT_SEMANTIC.brand} radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TtdkCard>

        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff3e0] text-[#b45309]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">
                  {selectedProvCode
                    ? `Profil Risiko Kab/Kota di ${selectedProvMeta?.name || 'Provinsi'}`
                    : 'Top 12 Provinsi dengan Beban Risiko Tertinggi'}
                </h2>
                <p className="text-xs font-normal text-[#62686f]">
                  Perbandingan jumlah kategori Tinggi, Sedang, dan Rendah secara dinamis.
                </p>
              </div>
            </div>
          }
        >
          {isLoading ? (
            <SkeletonChart />
          ) : mode === 'pie' ? (
            pieTopRegionsChart.length === 0 ? (
              <SatusehatEmpty icon={<BarChart3 className="h-5 w-5" />} title="Belum ada data pada filter ini" />
            ) : (
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pieTopRegionsChart} margin={{ top: 8, right: 12, left: 0, bottom: 42 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                    <XAxis
                      dataKey="name"
                      interval={0}
                      angle={-35}
                      textAnchor="end"
                      height={60}
                      tick={{ ...RECHARTS_AXIS_TICK, fontSize: 10 }}
                      tickLine={false}
                    />
                    <YAxis allowDecimals={false} tick={RECHARTS_AXIS_TICK} tickLine={false} axisLine={false} width={38} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e5e7', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                    <Bar dataKey="Tinggi" stackId="r" fill={RISK_HEX.Tinggi} maxBarSize={26} />
                    <Bar dataKey="Sedang" stackId="r" fill={RISK_HEX.Sedang} maxBarSize={26} />
                    <Bar dataKey="Rendah" stackId="r" fill={RISK_HEX.Rendah} radius={[3, 3, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={skdrWilayahRows.slice(0, 10).map((w) => ({
                    name: w.nama.replace(/^(KAB\.?|KOTA)\s+/i, ''),
                    Alert: w.alert,
                    KLB: w.klb,
                  }))}
                  margin={{ top: 8, right: 12, left: 0, bottom: 42 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="name" interval={0} angle={-35} textAnchor="end" height={60} tick={{ ...RECHARTS_AXIS_TICK, fontSize: 10 }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={RECHARTS_AXIS_TICK} tickLine={false} axisLine={false} width={38} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e5e7', borderRadius: '8px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Bar dataKey="Alert" fill="#f3a11e" radius={[3, 3, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="KLB" fill="#d93025" radius={[3, 3, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </TtdkCard>
      </section>

      {/* 5. Matriks Risiko Wilayah (Searchable Table) */}
      <section data-testid="risiko-table-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">
                  {selectedProvCode
                    ? `Matriks Pemetaan Risiko Kab/Kota — ${selectedProvMeta?.name || ''}`
                    : 'Matriks Pemetaan Risiko Provinsi Nasional'}
                </h2>
                <p className="text-xs font-normal text-[#62686f]">
                  Klik tombol <strong>Fokus Peta</strong> atau pilih baris untuk menyaring wilayah secara dinamis.
                </p>
              </div>
            </div>
          }
          extra={
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-56">
                <TtdkInput
                  size="sm"
                  rounded="md"
                  placeholder="Cari nama wilayah..."
                  value={searchQuery}
                  onChange={(e: any) => setSearchQuery(e?.target?.value ?? '')}
                  iconLeft={<Search className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                />
              </div>
              <div className="w-40">
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Urutkan Tabel"
                  options={[
                    { value: 'risiko', label: 'Urut: Risiko Tertinggi' },
                    { value: 'nama', label: 'Urut: Nama Wilayah' },
                  ]}
                  value={sortBy}
                  onChange={(v: any) => setSortBy((v as 'risiko' | 'nama') || 'risiko')}
                />
              </div>
            </div>
          }
        >
          {mode === 'pie' ? (
            filteredPieTableRows.length === 0 ? (
              <SatusehatEmpty
                icon={<MapPin className="h-5 w-5" />}
                title="Tidak ada wilayah yang cocok dengan filter"
                action={
                  <TtdkButton type="button" variant="primary" appearance="outline" size="sm" onClick={handleResetFilters}>
                    Reset Filter
                  </TtdkButton>
                }
              />
            ) : (
              <div className="max-h-[460px] overflow-auto">
                <TtdkTable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>{selectedProvCode ? 'Kab/Kota' : 'Provinsi'}</TtdkTableHead>
                      <TtdkTableHead>Status Tertinggi</TtdkTableHead>
                      {PIE_DISEASE_COLUMNS.map((d) => (
                        <TtdkTableHead key={d.key} className="text-center">
                          {d.label}
                        </TtdkTableHead>
                      ))}
                      <TtdkTableHead className="text-right">Penilaian</TtdkTableHead>
                      <TtdkTableHead className="text-right">Aksi</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {filteredPieTableRows.map((row) => (
                      <TtdkTableRow key={row.code}>
                        <TtdkTableCell>
                          <div className="font-semibold text-[#141313]">{row.name}</div>
                          <div className="font-mono text-[10.5px] text-[#62686f]">Kode {row.code}</div>
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge
                            variant={RISK_BADGE_VARIANT[row.highestLabel] || 'neutral'}
                            appearance="solid"
                            size="sm"
                            rounded="full"
                          >
                            {row.highestLabel}
                          </TtdkBadge>
                        </TtdkTableCell>
                        {PIE_DISEASE_COLUMNS.map((d) => {
                          const st = row.byDisease[d.key]
                          return (
                            <TtdkTableCell key={d.key} className="text-center">
                              {st ? (
                                <TtdkBadge
                                  variant={RISK_BADGE_VARIANT[st] || 'neutral'}
                                  appearance="soft"
                                  size="sm"
                                  rounded="full"
                                >
                                  {st}
                                </TtdkBadge>
                              ) : (
                                <span className="text-xs text-[#9698a2]">—</span>
                              )}
                            </TtdkTableCell>
                          )
                        })}
                        <TtdkTableCell className="text-right font-semibold tabular-nums text-[#141313]">
                          {fmtId(row.recordCount)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right">
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            onClick={() =>
                              selectedProvCode
                                ? handleSelectKabkota(row.code)
                                : handleSelectProvince(row.code)
                            }
                            iconLeft={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {selectedProvCode ? 'Fokus' : 'Drilldown'}
                          </TtdkButton>
                        </TtdkTableCell>
                      </TtdkTableRow>
                    ))}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )
          ) : (
            <div className="max-h-[460px] overflow-auto">
              <TtdkTable>
                <TtdkTableHeader>
                  <TtdkTableRow>
                    <TtdkTableHead>{selectedProvCode ? 'Kab/Kota' : 'Provinsi'}</TtdkTableHead>
                    <TtdkTableHead className="text-right">Kasus</TtdkTableHead>
                    <TtdkTableHead className="text-right">Kematian</TtdkTableHead>
                    <TtdkTableHead className="text-right">CFR (%)</TtdkTableHead>
                    <TtdkTableHead className="text-right">Laporan</TtdkTableHead>
                    <TtdkTableHead className="text-right">Alert</TtdkTableHead>
                    <TtdkTableHead className="text-right">KLB</TtdkTableHead>
                    <TtdkTableHead className="text-right">Unit</TtdkTableHead>
                  </TtdkTableRow>
                </TtdkTableHeader>
                <TtdkTableBody>
                  {filteredSkdrTableRows.map((w) => (
                    <TtdkTableRow key={`${w.id}-${w.code}`}>
                      <TtdkTableCell className="font-semibold text-[#141313]">{w.nama}</TtdkTableCell>
                      <TtdkTableCell className="text-right font-semibold tabular-nums text-[#141313]">{fmtId(w.kasus)}</TtdkTableCell>
                      <TtdkTableCell className="text-right tabular-nums text-[#d93025]">{fmtId(w.kematian)}</TtdkTableCell>
                      <TtdkTableCell className="text-right tabular-nums text-[#62686f]">{Number(w.cfr ?? 0).toFixed(2)}%</TtdkTableCell>
                      <TtdkTableCell className="text-right tabular-nums text-[#62686f]">{fmtId(w.laporan)}</TtdkTableCell>
                      <TtdkTableCell className="text-right font-semibold tabular-nums text-[#b45309]">{fmtId(w.alert)}</TtdkTableCell>
                      <TtdkTableCell className="text-right font-semibold tabular-nums text-[#d93025]">{fmtId(w.klb)}</TtdkTableCell>
                      <TtdkTableCell className="text-right tabular-nums text-[#62686f]">{fmtId(w.unit)}</TtdkTableCell>
                    </TtdkTableRow>
                  ))}
                </TtdkTableBody>
              </TtdkTable>
            </div>
          )}
        </TtdkCard>
      </section>
    </div>
  )
}
