'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bird,
  Bug,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  Droplets,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  FlaskConical,
  HeartPulse,
  List,
  Map as MapIcon,
  MapPin,
  Minimize2,
  Maximize2,
  Play,
  PlusCircle,
  Radio,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Waypoints,
} from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import TrendKpiCard, {
  buildSeriesTrend,
  type SparkPoint,
  type TrendKpiItem,
} from '@/components/dashboard/TrendKpiCard'
import ZoonosisMapSection from '@/components/dashboard/ZoonosisMapSection'
import {
  CfrCasesModal,
  ClusterCurveModal,
} from '@/components/zoonosis-new/ZoonosisNewRiskAndModals'
import { SkeletonChart, SkeletonMap } from '@/components/ui/Skeleton'
import {
  SatusehatEmpty,
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCalendar,
  TtdkCard,
  TtdkInput,
  TtdkPopover,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkText,
} from '@/components/ui/Satusehat'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  SATUSEHAT_SEMANTIC,
} from '@/lib/satusehat-theme'
import { useAuth } from '@/lib/skdr-auth'
import { downloadXlsx, type Sheet } from '@/lib/xlsx-lite'
import {
  type CityOption,
  type ClusterItem,
  type MapCountDict,
  type MapCountListPoint,
  type SummaryDiseaseBlock,
  type TimelinessResp,
  type TrendRow,
  type ZoonosisMetadata,
  type ZoonosisNewFilters,
  type ZoonosisSummaryResp,
  nf,
  qsFrom,
  toNum,
  zFetch,
} from '@/lib/zoonosis-new-api'

const ZoonosisMiniMap = dynamic(
  () => import('@/components/dashboard/ZoonosisMiniMap'),
  {
    ssr: false,
    loading: () => <SkeletonMap height={240} />,
  },
)

type FilterMode = 'tanggal' | 'bulan' | 'tahun'
type GeoLevel = 'nasional' | 'provinsi' | 'kabkota'
type T3Mode = 'pe' | 'respon_pertama' | 'lab'
type TrendMetric = 'total' | 'konfirmasi' | 'status'

interface ZoonosisFilterState {
  mode: FilterMode
  tgl1: string
  tgl2: string
  level: GeoLevel
  id_prop: string
  id_kota: string
  penyakit: string // '' | '8_18' | '8_31' | '11' | '14' | '26'
  status: string // '' | '0' | '1' | '2' | '3'
  sumber: string // '' | 'pe' | 'ebs'
}

interface MapCardState {
  status: string
  countsDict: MapCountDict
  pointsList: MapCountListPoint[]
  loading: boolean
  expandedTop: boolean
}

const DEFAULT_TGL1 = '2026-01-01'
const DEFAULT_TGL2 = '2026-12-31'

const MODE_OPTIONS = [
  { label: 'Tanggal (PE)', value: 'tanggal' },
  { label: 'Bulan Berjalan', value: 'bulan' },
  { label: 'Tahun Penuh', value: 'tahun' },
]

const PENYAKIT_OPTIONS = [
  { label: 'Semua Penyakit', value: '' },
  { label: 'GHPR (Gigitan HPR)', value: '8_18' },
  { label: 'Rabies (Lyssa / Konfirmasi)', value: '8_31' },
  { label: 'Flu Burung (Avian Influenza)', value: '11' },
  { label: 'Antraks', value: '14' },
  { label: 'Leptospirosis', value: '26' },
]

const STATUS_OPTIONS = [
  { label: 'Semua Status', value: '' },
  { label: 'Suspek', value: '0' },
  { label: 'Probabel / Klinis', value: '1' },
  { label: 'Konfirmasi', value: '2' },
  { label: 'Discarded', value: '3' },
]

const SUMBER_OPTIONS = [
  { label: 'Semua Sumber', value: '' },
  { label: 'Form PE (Individu)', value: 'pe' },
  { label: 'Laporan EBS', value: 'ebs' },
]

const T3_OPTIONS = [
  { label: 'Tanggal PE (Penyelidikan Epidemiologi)', value: 'pe' },
  { label: 'Respon Pertama', value: 'respon_pertama' },
  { label: 'Hasil Laboratorium', value: 'lab' },
]

const TREND_DISEASE_OPTIONS = [
  { label: 'GHPR / Rabies', value: '8' },
  { label: 'Flu Burung (AI)', value: '11' },
  { label: 'Antraks', value: '14' },
  { label: 'Leptospirosis', value: '26' },
]

const TREND_METRIC_OPTIONS = [
  { label: 'Total Kasus & Meninggal', value: 'total' },
  { label: 'Konfirmasi & Meninggal', value: 'konfirmasi' },
  { label: 'Suspek / Probabel / Konfirmasi', value: 'status' },
]

const TREND_MODE_OPTIONS = [
  { label: 'Mingguan', value: 'minggu' },
  { label: 'Bulanan', value: 'bulan' },
]

const TREND_YEAR_OPTIONS = [
  { label: '2026', value: '2026' },
  { label: '2025', value: '2025' },
  { label: '2024', value: '2024' },
]

const JUMP_SECTIONS = [
  { id: 'zoon-ringkasan', label: 'Ringkasan' },
  { id: 'zoon-cfr', label: 'CFR' },
  { id: 'zoon-kelengkapan', label: 'Kelengkapan' },
  { id: 'zoon-lab', label: 'Laboratorium' },
  { id: 'zoon-ebs-717', label: 'Laporan EBS & 7-1-7' },
  { id: 'zoon-tren', label: 'Tren' },
  { id: 'zoon-peta', label: 'Sebaran Wilayah' },
  { id: 'zoon-klaster', label: 'Klaster' },
] as const

const SUMMARY_DISEASE_CARDS: Array<{
  key: '8_18' | '8_31' | '11' | '14' | '26'
  title: string
  badge: string
  badgeVariant: 'primary' | 'danger' | 'info' | 'neutral' | 'warning'
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
  iconColor: string
  accentBar: string
}> = [
  {
    key: '8_18',
    title: 'GHPR (Gigitan HPR)',
    badge: 'GHPR',
    badgeVariant: 'primary',
    icon: ShieldAlert,
    iconBg: '#e1fbfa',
    iconColor: '#0d6b67',
    accentBar: '#16b3ac',
  },
  {
    key: '8_31',
    title: 'Rabies (Lyssa / Konfirmasi)',
    badge: 'Rabies',
    badgeVariant: 'danger',
    icon: AlertTriangle,
    iconBg: '#fdecec',
    iconColor: '#d93025',
    accentBar: '#d93025',
  },
  {
    key: '11',
    title: 'Flu Burung (AI)',
    badge: 'Avian Flu',
    badgeVariant: 'info',
    icon: Bird,
    iconBg: '#ebf3ff',
    iconColor: '#1e81e8',
    accentBar: '#3899fe',
  },
  {
    key: '14',
    title: 'Antraks',
    badge: 'Antraks',
    badgeVariant: 'neutral',
    icon: Bug,
    iconBg: '#f1f2f3',
    iconColor: '#4a4f53',
    accentBar: '#62686f',
  },
  {
    key: '26',
    title: 'Leptospirosis',
    badge: 'Leptospirosis',
    badgeVariant: 'warning',
    icon: Droplets,
    iconBg: '#fff3e0',
    iconColor: '#d97706',
    accentBar: '#f3a11e',
  },
]

const MAP_DISEASES = [
  { id: '8', title: 'GHPR / Rabies', accent: '#16b3ac', desc: 'Sebaran laporan kasus GHPR & Rabies per wilayah' },
  { id: '11', title: 'Avian Influenza', accent: '#3899fe', desc: 'Sebaran laporan kasus Suspek & Konfirmasi Flu Burung' },
  { id: '14', title: 'Antraks', accent: '#62686f', desc: 'Sebaran laporan kasus Antraks kulit, pencernaan & pernapasan' },
  { id: '26', title: 'Leptospirosis', accent: '#f3a11e', desc: 'Sebaran laporan kasus Leptospirosis per wilayah' },
] as const

function formatDisplayDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

function normalizeCalendarDate(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10)
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear()
    const m = String(val.getMonth() + 1).padStart(2, '0')
    const d = String(val.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return fallback
}

function pctText(part: number, whole: number): string {
  if (!whole || whole <= 0) return '0,0%'
  return `${((part / whole) * 100).toFixed(1).replace('.', ',')}%`
}

function pctNum(part: number, whole: number): number {
  if (!whole || whole <= 0) return 0
  return Math.max(0, Math.min(100, (part / whole) * 100))
}

function parseDiseaseFilter(sel: string): { id_penyakit: string; diagnosa_no: string } {
  if (sel === '8_18') return { id_penyakit: '8', diagnosa_no: '18' }
  if (sel === '8_31') return { id_penyakit: '8', diagnosa_no: '31' }
  if (sel === '11' || sel === '14' || sel === '26') return { id_penyakit: sel, diagnosa_no: '0' }
  return { id_penyakit: '', diagnosa_no: '0' }
}

function normalizeGeoName(s: string): string {
  return s
    .toLowerCase()
    .replace(/^(provinsi|dki|kota administrasi|kota|kabupaten|kab\.?)\s+/gi, '')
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

function buildDefaultFilter(scope?: { level: 'provinsi' | 'kabkota' } | null): ZoonosisFilterState {
  return {
    mode: 'tanggal',
    tgl1: DEFAULT_TGL1,
    tgl2: DEFAULT_TGL2,
    level: scope?.level === 'kabkota' ? 'kabkota' : scope?.level === 'provinsi' ? 'provinsi' : 'nasional',
    id_prop: '0',
    id_kota: '0',
    penyakit: '',
    status: '',
    sumber: '',
  }
}

export default function DashboardZoonosisView() {
  const { user, loading: authLoading } = useAuth()
  const scope = user?.scope || null
  const scopeKey = scope
    ? `${scope.level}:${scope.province_id}:${scope.kabkota_id || ''}`
    : 'nasional'

  const [metadata, setMetadata] = useState<ZoonosisMetadata | null>(null)
  const [cities, setCities] = useState<CityOption[]>([])
  const [scopeResolved, setScopeResolved] = useState(false)

  const [draft, setDraft] = useState<ZoonosisFilterState>(() => buildDefaultFilter(scope))
  const [applied, setApplied] = useState<ZoonosisFilterState>(() => buildDefaultFilter(scope))
  const [compactMode, setCompactMode] = useState(false)
  const [activeJump, setActiveJump] = useState<string>('zoon-ringkasan')
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [mapDrillProvCode, setMapDrillProvCode] = useState<string>(() =>
    scope?.province_code ? scope.province_code.padStart(2, '0') : ''
  )
  const [mapDrillKabCode, setMapDrillKabCode] = useState<string>(() =>
    scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : ''
  )

  const [fromPopOpen, setFromPopOpen] = useState(false)
  const [toPopOpen, setToPopOpen] = useState(false)

  // Main data states
  const [summaryData, setSummaryData] = useState<ZoonosisSummaryResp | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [summaryErr, setSummaryErr] = useState('')

  // EBS 7-1-7 Timeliness state
  const [t3Mode, setT3Mode] = useState<T3Mode>('pe')
  const [timelinessData, setTimelinessData] = useState<TimelinessResp | null>(null)
  const [timelinessLoading, setTimelinessLoading] = useState(true)

  // Tren state
  const [trendDisease, setTrendDisease] = useState<string>('8')
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('total')
  const [trendMode, setTrendMode] = useState<'minggu' | 'bulan'>('minggu')
  const [trendYear, setTrendYear] = useState<string>('2026')
  const [trendRows, setTrendRows] = useState<TrendRow[]>([])
  const [trendLoading, setTrendLoading] = useState(true)

  // Peta Sebaran 4 Penyakit state
  const [mapLevel, setMapLevel] = useState<'1' | '2'>('1')
  const [mapCards, setMapCards] = useState<Record<string, MapCardState>>(() => ({
    '8': { status: '', countsDict: {}, pointsList: [], loading: true, expandedTop: false },
    '11': { status: '', countsDict: {}, pointsList: [], loading: true, expandedTop: false },
    '14': { status: '', countsDict: {}, pointsList: [], loading: true, expandedTop: false },
    '26': { status: '', countsDict: {}, pointsList: [], loading: true, expandedTop: false },
  }))

  // Klaster state
  const [clusterDisease, setClusterDisease] = useState<string>('')
  const [clusterStatus, setClusterStatus] = useState<string>('')
  const [clusters, setClusters] = useState<ClusterItem[]>([])
  const [clustersLoading, setClustersLoading] = useState(true)

  // Modals
  const [cfrModal, setCfrModal] = useState<{
    open: boolean
    disease?: string
    row?: number
    meninggal?: number
  }>({ open: false })
  const [activeClusterId, setActiveClusterId] = useState<string | null>(null)

  // 1. Load metadata and resolve scoped province/city IDs against Zoonosis metadata
  useEffect(() => {
    if (authLoading) return
    let active = true
    setScopeResolved(false)

    zFetch<ZoonosisMetadata>('/metadata')
      .then(async (meta) => {
        if (!active) return
        setMetadata(meta)

        const next = buildDefaultFilter(scope)
        if (meta?.tahun_aktif && /^\d{4}$/.test(String(meta.tahun_aktif))) {
          next.tgl1 = `${meta.tahun_aktif}-01-01`
          next.tgl2 = `${meta.tahun_aktif}-12-31`
          setTrendYear(String(meta.tahun_aktif))
        }

        if (scope?.province_name && Array.isArray(meta?.list_prop)) {
          const pNeedle = normalizeGeoName(scope.province_name)
          const matchedProp = meta.list_prop.find(
            (p) => normalizeGeoName(p.propinsi) === pNeedle || normalizeGeoName(p.propinsi).includes(pNeedle),
          )
          if (matchedProp) {
            next.id_prop = String(matchedProp.id)
            next.level = scope.level === 'kabkota' ? 'kabkota' : 'provinsi'

            try {
              const cityList = await zFetch<CityOption[]>(`/cities/${matchedProp.id}`)
              if (active && Array.isArray(cityList)) {
                setCities(cityList)
                if (scope.kabkota_name) {
                  const kNeedle = normalizeGeoName(scope.kabkota_name)
                  const matchedCity = cityList.find(
                    (c) => normalizeGeoName(c.kota) === kNeedle || normalizeGeoName(c.kota).includes(kNeedle),
                  )
                  if (matchedCity) next.id_kota = String(matchedCity.id)
                }
              }
            } catch {
              // ignore city lookup failure
            }
          }
        }

        if (active) {
          setDraft(next)
          setApplied(next)
          setScopeResolved(true)
        }
      })
      .catch(() => {
        if (active) {
          setMetadata(null)
          setScopeResolved(true)
        }
      })

    return () => {
      active = false
    }
  }, [authLoading, scopeKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load cascading cities when draft.id_prop changes
  useEffect(() => {
    if (!draft.id_prop || draft.id_prop === '0') {
      setCities([])
      return
    }
    let active = true
    zFetch<CityOption[]>(`/cities/${draft.id_prop}`)
      .then((res) => {
        if (active) setCities(Array.isArray(res) ? res : [])
      })
      .catch(() => {
        if (active) setCities([])
      })
    return () => {
      active = false
    }
  }, [draft.id_prop])

  // Convert filter to API query params
  const apiFilterBase = useMemo<ZoonosisNewFilters>(() => {
    const dis = parseDiseaseFilter(applied.penyakit)
    return {
      tgl1: applied.tgl1,
      tgl2: applied.tgl2,
      id_prop: applied.level === 'nasional' ? '0' : applied.id_prop || '0',
      id_kota: applied.level === 'kabkota' ? applied.id_kota || '0' : '0',
      id_kec: '0',
      id_pusk: '0',
      id_penyakit: dis.id_penyakit,
      diagnosa_no: dis.diagnosa_no,
      status: applied.status,
      sumber: applied.sumber,
    }
  }, [applied])

  // 2. Load Summary
  const loadSummary = useCallback(async () => {
    setSummaryLoading(true)
    setSummaryErr('')
    try {
      const qs = qsFrom(apiFilterBase as unknown as Record<string, string>)
      const res = await zFetch<ZoonosisSummaryResp>(`/summary?${qs}`)
      if (res && typeof res === 'object' && !Array.isArray(res)) {
        setSummaryData(res)
      } else {
        setSummaryData(null)
      }
    } catch (e: any) {
      setSummaryData(null)
      setSummaryErr(e?.message || 'Gagal memuat ringkasan Dashboard Zoonosis.')
    } finally {
      setSummaryLoading(false)
    }
  }, [apiFilterBase])

  // 3. Load Timeliness 7-1-7
  const loadTimeliness = useCallback(async () => {
    setTimelinessLoading(true)
    try {
      const qs = qsFrom({
        tgl1: apiFilterBase.tgl1,
        tgl2: apiFilterBase.tgl2,
        id_prop: apiFilterBase.id_prop,
        id_kota: apiFilterBase.id_kota,
        t3_mode: t3Mode,
      })
      const res = await zFetch<TimelinessResp>(`/timeliness?${qs}`)
      if (res && typeof res === 'object' && !Array.isArray(res)) {
        setTimelinessData(res)
      } else {
        setTimelinessData(null)
      }
    } catch {
      setTimelinessData(null)
    } finally {
      setTimelinessLoading(false)
    }
  }, [apiFilterBase.tgl1, apiFilterBase.tgl2, apiFilterBase.id_prop, apiFilterBase.id_kota, t3Mode])

  // 4. Load Trend
  const loadTrend = useCallback(async () => {
    setTrendLoading(true)
    try {
      const qs = qsFrom({
        id_penyakit: trendDisease,
        diagnosa_no: '0',
        tahun: trendYear,
        mode: trendMode,
        id_prop: apiFilterBase.id_prop,
        id_kota: apiFilterBase.id_kota,
        status: apiFilterBase.status,
        sumber: apiFilterBase.sumber,
      })
      const rows = await zFetch<TrendRow[]>(`/trends?${qs}`)
      setTrendRows(Array.isArray(rows) ? rows : [])
    } catch {
      setTrendRows([])
    } finally {
      setTrendLoading(false)
    }
  }, [trendDisease, trendYear, trendMode, apiFilterBase.id_prop, apiFilterBase.id_kota, apiFilterBase.status, apiFilterBase.sumber])

  // 5. Load 4 Disease Maps
  const loadSingleMap = useCallback(
    async (diseaseId: string, statusVal: string, lvl: '1' | '2') => {
      setMapCards((prev) => ({
        ...prev,
        [diseaseId]: { ...prev[diseaseId], loading: true },
      }))
      try {
        const qs = qsFrom({
          tgl1: apiFilterBase.tgl1,
          tgl2: apiFilterBase.tgl2,
          id_prop: apiFilterBase.id_prop,
          id_kota: apiFilterBase.id_kota,
          id_penyakit: diseaseId,
          diagnosa_no: '0',
          status: statusVal || apiFilterBase.status,
          level: lvl,
        })
        const res = await zFetch<MapCountDict | MapCountListPoint[]>(`/map-counts?${qs}`)
        setMapCards((prev) => ({
          ...prev,
          [diseaseId]: {
            ...prev[diseaseId],
            loading: false,
            countsDict: res && !Array.isArray(res) && typeof res === 'object' ? (res as MapCountDict) : {},
            pointsList: Array.isArray(res) ? res : [],
          },
        }))
      } catch {
        setMapCards((prev) => ({
          ...prev,
          [diseaseId]: { ...prev[diseaseId], loading: false, countsDict: {}, pointsList: [] },
        }))
      }
    },
    [apiFilterBase.tgl1, apiFilterBase.tgl2, apiFilterBase.id_prop, apiFilterBase.id_kota, apiFilterBase.status],
  )

  const loadAllMaps = useCallback(
    (lvl: '1' | '2') => {
      MAP_DISEASES.forEach((d) => {
        void loadSingleMap(d.id, mapCards[d.id]?.status || '', lvl)
      })
    },
    [loadSingleMap], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // 6. Load Clusters
  const loadClusters = useCallback(async () => {
    setClustersLoading(true)
    try {
      const qs = qsFrom({
        tgl1: apiFilterBase.tgl1,
        tgl2: apiFilterBase.tgl2,
        id_prop: apiFilterBase.id_prop,
        id_kota: apiFilterBase.id_kota,
        id_penyakit: clusterDisease || apiFilterBase.id_penyakit,
        status: clusterStatus,
      })
      const res = await zFetch<ClusterItem[]>(`/clusters?${qs}`)
      setClusters(Array.isArray(res) ? res : [])
    } catch {
      setClusters([])
    } finally {
      setClustersLoading(false)
    }
  }, [apiFilterBase.tgl1, apiFilterBase.tgl2, apiFilterBase.id_prop, apiFilterBase.id_kota, apiFilterBase.id_penyakit, clusterDisease, clusterStatus])

  // Trigger fetches once scope is resolved
  useEffect(() => {
    if (!scopeResolved) return
    void loadSummary()
  }, [scopeResolved, loadSummary])

  useEffect(() => {
    if (!scopeResolved) return
    void loadTimeliness()
  }, [scopeResolved, loadTimeliness])

  useEffect(() => {
    if (!scopeResolved) return
    void loadTrend()
  }, [scopeResolved, loadTrend])

  useEffect(() => {
    if (!scopeResolved) return
    loadAllMaps(mapLevel)
  }, [scopeResolved, apiFilterBase.tgl1, apiFilterBase.tgl2, apiFilterBase.id_prop, apiFilterBase.id_kota, apiFilterBase.status, mapLevel]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!scopeResolved) return
    void loadClusters()
  }, [scopeResolved, loadClusters])

  // Dropdown options
  const levelOptions = useMemo(() => {
    if (scope?.level === 'kabkota') return [{ label: 'Kab/Kota', value: 'kabkota' }]
    if (scope?.level === 'provinsi') {
      return [
        { label: 'Provinsi', value: 'provinsi' },
        { label: 'Kab/Kota', value: 'kabkota' },
      ]
    }
    return [
      { label: 'Nasional', value: 'nasional' },
      { label: 'Provinsi', value: 'provinsi' },
      { label: 'Kab/Kota', value: 'kabkota' },
    ]
  }, [scope?.level])

  const propOptions = useMemo(() => {
    const raw = Array.isArray(metadata?.list_prop) ? metadata.list_prop : []
    return raw
      .map((p) => ({ label: p.propinsi, value: String(p.id) }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
  }, [metadata?.list_prop])

  const cityOptions = useMemo(
    () =>
      cities
        .map((c) => ({ label: c.kota, value: String(c.id) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'id')),
    [cities],
  )

  const handleModeChange = (nextMode: FilterMode) => {
    const y = draft.tgl2.slice(0, 4) || '2026'
    if (nextMode === 'tahun') {
      setDraft((p) => ({ ...p, mode: nextMode, tgl1: `${y}-01-01`, tgl2: `${y}-12-31` }))
    } else if (nextMode === 'bulan') {
      const m = draft.tgl2.slice(5, 7) || '12'
      const lastDay = new Date(Number(y), Number(m), 0).getDate()
      setDraft((p) => ({
        ...p,
        mode: nextMode,
        tgl1: `${y}-${m}-01`,
        tgl2: `${y}-${m}-${String(lastDay).padStart(2, '0')}`,
      }))
    } else {
      setDraft((p) => ({ ...p, mode: nextMode }))
    }
  }

  const handleApplyFilter = () => {
    setApplied({ ...draft })
  }

  const handleResetFilter = () => {
    const next = buildDefaultFilter(scope)
    if (scope?.province_name && Array.isArray(metadata?.list_prop)) {
      const pNeedle = normalizeGeoName(scope.province_name)
      const mp = metadata.list_prop.find(
        (p) => normalizeGeoName(p.propinsi) === pNeedle || normalizeGeoName(p.propinsi).includes(pNeedle),
      )
      if (mp) next.id_prop = String(mp.id)
      if (scope.kabkota_name) {
        const kNeedle = normalizeGeoName(scope.kabkota_name)
        const mc = cities.find(
          (c) => normalizeGeoName(c.kota) === kNeedle || normalizeGeoName(c.kota).includes(kNeedle),
        )
        if (mc) next.id_kota = String(mc.id)
      }
    }
    setDraft(next)
    setApplied(next)
  }

  const jumpTo = (id: string) => {
    setActiveJump(id)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Export CSV / XLSX
  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['Penyakit', 'Total Kasus PE', 'Tautan EBS', 'Konfirmasi', 'Meninggal', 'Diperiksa Lab', 'CFR'],
    ]
    for (const c of SUMMARY_DISEASE_CARDS) {
      const b = summaryData?.[c.key] as SummaryDiseaseBlock | undefined
      rows.push([
        c.title,
        toNum(b?.total),
        toNum(b?.ebs_linked),
        toNum(b?.konfirmasi),
        toNum(b?.meninggal_semua),
        toNum(b?.diperiksa_lab),
        b?.cfr || '-',
      ])
    }
    downloadCsvFile(`dashboard-zoonosis-${applied.tgl1}_${applied.tgl2}.csv`, rows)
  }

  const handleExportXls = () => {
    const sheets: Sheet[] = [
      {
        name: 'Ringkasan',
        rows: [
          ['Penyakit', 'Total Kasus PE', 'Tautan EBS', 'Konfirmasi', 'Meninggal', 'Diperiksa Lab', 'CFR'],
          ...SUMMARY_DISEASE_CARDS.map((c) => {
            const b = summaryData?.[c.key] as SummaryDiseaseBlock | undefined
            return [
              c.title,
              toNum(b?.total),
              toNum(b?.ebs_linked),
              toNum(b?.konfirmasi),
              toNum(b?.meninggal_semua),
              toNum(b?.diperiksa_lab),
              b?.cfr || '-',
            ]
          }),
        ],
      },
      {
        name: 'Laboratorium',
        rows: [
          ['Penyakit', 'Laporan', 'Diperiksakan', '% Diperiksa', 'Positif', 'Positivity Rate', 'Negatif', 'Menunggu'],
          ...(summaryData?._lab || []).map((r) => [
            r.nama,
            toNum(r.n),
            toNum(r.diperiksa),
            r.pct_diperiksa || '-',
            toNum(r.positif),
            r.pct_positif || '-',
            toNum(r.negatif),
            toNum(r.menunggu),
          ]),
        ],
      },
      {
        name: 'Klaster',
        rows: [
          ['No Klaster', 'Nama Klaster', 'Penyakit', 'Kab/Kota', 'Provinsi', 'Status', 'Kasus', 'Terpapar', 'AR', 'Meninggal', 'CFR'],
          ...clusters.map((c) => [
            c.no_cluster,
            c.nama_cluster,
            c.nama_penyakit,
            c.kota,
            c.propinsi,
            c.status_label,
            toNum(c.kasus),
            toNum(c.jumlah_terpapar),
            c.ar || '-',
            toNum(c.meninggal),
            c.cfr || '-',
          ]),
        ],
      },
    ]
    downloadXlsx(`dashboard-zoonosis-${applied.tgl1}_${applied.tgl2}.xlsx`, sheets)
  }

  const handleExportClusters = () => {
    downloadCsvFile(`klaster-zoonosis-${applied.tgl1}_${applied.tgl2}.csv`, [
      ['No Klaster', 'Nama Klaster', 'Penyakit', 'Kab/Kota', 'Provinsi', 'Status', 'Kasus', 'Populasi Berisiko', 'AR', 'Meninggal', 'CFR'],
      ...clusters.map((c) => [
        c.no_cluster,
        c.nama_cluster,
        c.nama_penyakit,
        c.kota,
        c.propinsi,
        c.status_label,
        toNum(c.kasus),
        toNum(c.jumlah_terpapar),
        c.ar || '-',
        toNum(c.meninggal),
        c.cfr || '-',
      ]),
    ])
  }

  // Derived datasets
  const cfrGroups = useMemo(
    () => (Array.isArray(summaryData?._cfr?.groups) ? summaryData!._cfr!.groups : []),
    [summaryData],
  )
  const lengkapRows = useMemo(
    () => (Array.isArray(summaryData?._lengkap) ? summaryData!._lengkap! : []),
    [summaryData],
  )
  const labPeRows = useMemo(
    () => (Array.isArray(summaryData?._lab) ? summaryData!._lab! : []),
    [summaryData],
  )
  const alertStatusRows = useMemo(() => {
    if (Array.isArray(timelinessData?.alert_status) && timelinessData.alert_status.length > 0) {
      return timelinessData.alert_status
    }
    return Array.isArray(summaryData?._alert_status) ? summaryData!._alert_status! : []
  }, [timelinessData?.alert_status, summaryData?._alert_status])

  const trendChartData = useMemo(() => {
    const MONTH_SHORT = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    return trendRows.map((r, i) => {
      const label =
        trendMode === 'bulan'
          ? r.bulan_label || MONTH_SHORT[toNum(r.bulan)] || `B${i + 1}`
          : `M${String(toNum(r.minggu) || i + 1).padStart(2, '0')}`
      const s0 = toNum(r.s0)
      const s1 = toNum(r.s1)
      const s2 = toNum(r.s2)
      const total = toNum(r.total) || s0 + s1 + s2
      return {
        label,
        total,
        s0,
        s1,
        s2,
        konfirmasi: toNum(r.konfirmasi) || s2,
        meninggal: toNum(r.meninggal),
      }
    })
  }, [trendRows, trendMode])

  const mapFocus = useMemo<{ center?: [number, number]; zoom?: number }>(() => {
    if (scope?.level === 'kabkota') return { center: [106.75, -6.16], zoom: 11 }
    if (scope?.level === 'provinsi') return { center: [106.84, -6.2], zoom: 9.8 }
    return {}
  }, [scope?.level])

  const timTotal = timelinessData?.total
  const timPerP = Array.isArray(timelinessData?.per_p) ? timelinessData!.per_p! : []

  const cfrModalFilters = useMemo<ZoonosisNewFilters>(
    () => ({ ...apiFilterBase }),
    [apiFilterBase],
  )

  // Compact Filter active advanced count
  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (!scope?.province_id && draft.level !== 'nasional') n += 1
    if (!scope?.province_id && draft.id_prop && draft.id_prop !== '0') n += 1
    if (!scope?.kabkota_id && draft.id_kota && draft.id_kota !== '0') n += 1
    if (draft.status) n += 1
    if (draft.sumber) n += 1
    return n
  }, [draft.level, draft.id_prop, draft.id_kota, draft.status, draft.sumber, scope?.province_id, scope?.kabkota_id])

  // Unified SATUSEHAT Trend KPI Cards for Dashboard Zoonosis
  const zoonTrendKpiCards = useMemo<TrendKpiItem[]>(() => {
    const blocks = SUMMARY_DISEASE_CARDS.map(
      (c) => summaryData?.[c.key] as SummaryDiseaseBlock | undefined,
    )
    const sumTotal = blocks.reduce((acc, b) => acc + toNum(b?.total), 0)
    const sumKonf = blocks.reduce((acc, b) => acc + toNum(b?.konfirmasi), 0)
    const sumEbs = blocks.reduce((acc, b) => acc + toNum(b?.ebs?.alert || b?.ebs_linked), 0)
    const sumLab = blocks.reduce((acc, b) => acc + toNum(b?.diperiksa_lab), 0)
    const sumMgl = blocks.reduce((acc, b) => acc + toNum(b?.meninggal_semua), 0)

    const totalSeries: SparkPoint[] = trendChartData.map((d) => ({ label: d.label, value: d.total }))
    const konfSeries: SparkPoint[] = trendChartData.map((d) => ({ label: d.label, value: d.konfirmasi }))
    const probKonfSeries: SparkPoint[] = trendChartData.map((d) => ({
      label: d.label,
      value: d.s1 + d.s2,
    }))
    const suspekSeries: SparkPoint[] = trendChartData.map((d) => ({ label: d.label, value: d.s0 }))
    const mglSeries: SparkPoint[] = trendChartData.map((d) => ({ label: d.label, value: d.meninggal }))

    const cfrAll = sumTotal > 0 ? ((sumMgl / sumTotal) * 100).toFixed(2) : '0.00'

    return [
      {
        id: 'zoon-total-pe',
        label: 'Total Kasus PE Zoonosis',
        value: sumTotal,
        unit: 'kasus PE',
        icon: Activity,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: '5 penyakit zoonosis',
        ...buildSeriesTrend(totalSeries),
      },
      {
        id: 'zoon-konfirmasi',
        label: 'Kasus Terkonfirmasi',
        value: sumKonf,
        unit: 'kasus',
        icon: CheckCircle2,
        iconBg: '#e6f7f0',
        iconColor: '#047b5d',
        extraNote: `${pctText(sumKonf, sumTotal)} dari total`,
        ...buildSeriesTrend(konfSeries),
      },
      {
        id: 'zoon-ebs',
        label: 'Sinyal / Tautan EBS',
        value: sumEbs,
        unit: 'laporan',
        icon: Radio,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${nf(clusters.length)} klaster`,
        ...buildSeriesTrend(probKonfSeries.some((x) => x.value > 0) ? probKonfSeries : totalSeries),
      },
      {
        id: 'zoon-lab',
        label: 'Diperiksa Laboratorium',
        value: sumLab,
        unit: 'spesimen',
        icon: FlaskConical,
        iconBg: '#fff3e0',
        iconColor: '#d97706',
        extraNote: `${pctText(sumLab, sumTotal)} cakupan lab`,
        ...buildSeriesTrend(suspekSeries.some((x) => x.value > 0) ? suspekSeries : totalSeries),
      },
      {
        id: 'zoon-meninggal',
        label: 'Kematian Zoonosis',
        value: sumMgl,
        unit: 'kasus',
        icon: HeartPulse,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: `CFR ${cfrAll}%`,
        ...buildSeriesTrend(mglSeries),
      },
    ]
  }, [summaryData, trendChartData, clusters.length])

  const activeMapProvCode = scope?.province_code
    ? scope.province_code.padStart(2, '0')
    : mapDrillProvCode

  const activeMapProvName = useMemo(() => {
    if (scope?.province_name) return scope.province_name
    if (applied.id_prop && applied.id_prop !== '0') {
      return propOptions.find((p) => p.value === applied.id_prop)?.label || ''
    }
    if (activeMapProvCode) {
      const hit =
        mapCards['8']?.countsDict?.[activeMapProvCode]?.nama ||
        mapCards['26']?.countsDict?.[activeMapProvCode]?.nama ||
        mapCards['14']?.countsDict?.[activeMapProvCode]?.nama ||
        mapCards['11']?.countsDict?.[activeMapProvCode]?.nama
      if (hit) return hit
    }
    return ''
  }, [scope?.province_name, applied.id_prop, propOptions, activeMapProvCode, mapCards])

  const handleUnifiedMapSelectProv = useCallback(
    (provCode: string) => {
      if (scope?.province_id) return
      const clean = provCode.padStart(2, '0')
      setMapDrillProvCode(clean)
      setMapDrillKabCode('')
      const areaName =
        mapCards['8']?.countsDict?.[clean]?.nama ||
        mapCards['26']?.countsDict?.[clean]?.nama ||
        mapCards['14']?.countsDict?.[clean]?.nama ||
        mapCards['11']?.countsDict?.[clean]?.nama
      if (areaName && Array.isArray(metadata?.list_prop)) {
        const needle = normalizeGeoName(areaName)
        const mp = metadata.list_prop.find(
          (p) => normalizeGeoName(p.propinsi) === needle || normalizeGeoName(p.propinsi).includes(needle),
        )
        if (mp) {
          const next: ZoonosisFilterState = {
            ...draft,
            level: 'provinsi',
            id_prop: String(mp.id),
            id_kota: '0',
          }
          setDraft(next)
          setApplied(next)
        }
      }
    },
    [scope?.province_id, mapCards, metadata?.list_prop, draft],
  )

  const handleUnifiedMapResetNational = useCallback(() => {
    if (scope?.province_id) return
    setMapDrillProvCode('')
    setMapDrillKabCode('')
    const next: ZoonosisFilterState = {
      ...draft,
      level: 'nasional',
      id_prop: '0',
      id_kota: '0',
    }
    setDraft(next)
    setApplied(next)
  }, [scope?.province_id, draft])

  const activeDiseaseLabel = useMemo(
    () => PENYAKIT_OPTIONS.find((o) => o.value === applied.penyakit)?.label || 'Semua Penyakit',
    [applied.penyakit],
  )

  return (
    <div className="space-y-5" data-testid="dashboard-zoonosis-view">
      {/* 1. Compact & Collapsible Filter Card (Default Open) — SATUSEHAT Design System */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={filterOpen}
        data-testid="zoonosis-filter-card"
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Dashboard Zoonosis
                </TtdkText>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {formatDisplayDate(applied.tgl1)} s.d. {formatDisplayDate(applied.tgl2)}
                </TtdkBadge>
                {!filterOpen && (
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    {activeDiseaseLabel} · {activeMapProvName || 'Nasional'}
                  </TtdkBadge>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Pemantauan GHPR/Rabies, Flu Burung (AI), Antraks, Leptospirosis, CFR, Laboratorium, EBS 7-1-7, dan Klaster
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
            data-testid="zoonosis-filter-toggle"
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
              {/* Mode */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">Mode Periode</label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Mode Periode"
                  options={MODE_OPTIONS}
                  value={draft.mode}
                  onChange={(v: any) => handleModeChange((v as FilterMode) || 'tanggal')}
                />
              </div>

              {/* Dari Tanggal */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">Dari Tanggal</label>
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
                        value={draft.tgl1}
                        max={draft.tgl2}
                        onValueChange={(val: unknown) => {
                          const d = normalizeCalendarDate(val, draft.tgl1)
                          setDraft((p) => ({ ...p, tgl1: d, tgl2: d > p.tgl2 ? d : p.tgl2 }))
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
                      aria-label="Dari Tanggal"
                      value={formatDisplayDate(draft.tgl1)}
                      iconRight={<CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                    />
                  </div>
                </TtdkPopover>
              </div>

              {/* Sampai */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">Sampai Tanggal</label>
                <TtdkPopover
                  open={toPopOpen}
                  onOpenChange={setToPopOpen}
                  arrow
                  content={{ side: 'bottom', align: 'start', sideOffset: 6 }}
                  panel={
                    <div className="p-2">
                      <TtdkCalendar
                        locale="id-ID"
                        size="sm"
                        rounded="md"
                        variant="flat"
                        value={draft.tgl2}
                        min={draft.tgl1}
                        onValueChange={(val: unknown) => {
                          const d = normalizeCalendarDate(val, draft.tgl2)
                          setDraft((p) => ({ ...p, tgl2: d, tgl1: d < p.tgl1 ? d : p.tgl1 }))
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
                      aria-label="Sampai Tanggal"
                      value={formatDisplayDate(draft.tgl2)}
                      iconRight={<CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                    />
                  </div>
                </TtdkPopover>
              </div>

              {/* Penyakit Zoonosis */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">Penyakit Zoonosis</label>
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Penyakit Zoonosis"
                  options={PENYAKIT_OPTIONS}
                  value={draft.penyakit}
                  onChange={(v: any) => setDraft((p) => ({ ...p, penyakit: String(v || '') }))}
                />
              </div>
            </div>

            {/* Expandable Advanced Filter Section */}
            {showMoreFilters && (
              <div
                className="space-y-3 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-3.5"
                data-testid="zoonosis-advanced-filters"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Level */}
                  <div className="space-y-1">
                    <label className="block text-[12px] font-semibold text-[#141313]">Level Wilayah</label>
                    <TtdkSelectbox
                      size="sm"
                      rounded="md"
                      block
                      disabled={scope?.level === 'kabkota'}
                      aria-label="Level Wilayah"
                      options={levelOptions}
                      value={draft.level}
                      onChange={(v: any) => {
                        const lv = (v as GeoLevel) || 'nasional'
                        setDraft((p) => ({
                          ...p,
                          level: lv,
                          id_prop: lv === 'nasional' ? '0' : p.id_prop,
                          id_kota: lv !== 'kabkota' ? '0' : p.id_kota,
                        }))
                        if (lv === 'nasional' && !scope?.province_id) {
                          setMapDrillProvCode('')
                          setMapDrillKabCode('')
                        }
                      }}
                    />
                  </div>

                  {/* Status Kasus */}
                  <div className="space-y-1">
                    <label className="block text-[12px] font-semibold text-[#141313]">Status Kasus</label>
                    <TtdkSelectbox
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Status Kasus"
                      options={STATUS_OPTIONS}
                      value={draft.status}
                      onChange={(v: any) => setDraft((p) => ({ ...p, status: String(v || '') }))}
                    />
                  </div>

                  {/* Sumber Data */}
                  <div className="space-y-1">
                    <label className="block text-[12px] font-semibold text-[#141313]">Sumber Data</label>
                    <TtdkSelectbox
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Sumber Data"
                      options={SUMBER_OPTIONS}
                      value={draft.sumber}
                      onChange={(v: any) => setDraft((p) => ({ ...p, sumber: String(v || '') }))}
                    />
                  </div>
                </div>

                {/* Conditional Province / KabKota pickers when Level != Nasional */}
                {draft.level !== 'nasional' && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[#e4e5e7] pt-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-[12px] font-semibold text-[#141313]">Provinsi</label>
                      <TtdkSelectbox
                        searchable
                        clearable={!scope?.province_id}
                        disabled={Boolean(scope?.province_id)}
                        size="sm"
                        rounded="md"
                        block
                        placeholder="- Pilih Provinsi -"
                        searchPlaceholder="Cari provinsi..."
                        options={propOptions}
                        value={draft.id_prop === '0' ? '' : draft.id_prop}
                        onChange={(v: any) =>
                          setDraft((p) => ({ ...p, id_prop: String(v || '0'), id_kota: '0' }))
                        }
                      />
                    </div>

                    {draft.level === 'kabkota' && (
                      <div className="space-y-1">
                        <label className="block text-[12px] font-semibold text-[#141313]">Kab/Kota</label>
                        <TtdkSelectbox
                          searchable
                          clearable={!scope?.kabkota_id}
                          disabled={Boolean(scope?.kabkota_id) || !draft.id_prop || draft.id_prop === '0'}
                          size="sm"
                          rounded="md"
                          block
                          placeholder="- Pilih Kab/Kota -"
                          searchPlaceholder="Cari kab/kota..."
                          options={cityOptions}
                          value={draft.id_kota === '0' ? '' : draft.id_kota}
                          onChange={(v: any) => setDraft((p) => ({ ...p, id_kota: String(v || '0') }))}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action Toolbar — compact SATUSEHAT size="sm" buttons (all preserved + Filter Lanjutan) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0f2] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  loading={summaryLoading}
                  onClick={handleApplyFilter}
                  data-testid="zoonosis-apply-btn"
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Muat Data
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={handleResetFilter}
                  data-testid="zoonosis-reset-btn"
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Reset
                </TtdkButton>
                <Link href="/pe" className="inline-flex">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    iconLeft={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Daftar PE
                  </TtdkButton>
                </Link>
                <Link href="/klaster" className="inline-flex">
                  <TtdkButton
                    type="button"
                    variant="warning"
                    appearance="soft"
                    size="sm"
                    rounded="md"
                    iconLeft={<Waypoints className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Klaster
                  </TtdkButton>
                </Link>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  onClick={handleExportCsv}
                  disabled={!summaryData}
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
                  disabled={!summaryData}
                  iconLeft={<FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  XLS
                </TtdkButton>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  data-testid="zoonosis-more-filters-toggle"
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

              <TtdkButton
                type="button"
                variant={compactMode ? 'primary' : 'neutral'}
                appearance={compactMode ? 'soft' : 'outline'}
                size="sm"
                rounded="md"
                onClick={() => setCompactMode((v) => !v)}
                iconLeft={
                  compactMode ? (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {compactMode ? 'Tampilan Lengkap' : 'Ringkas'}
              </TtdkButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62686f]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#141313]">Filter aktif:</span>
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                {formatDisplayDate(applied.tgl1)} s.d. {formatDisplayDate(applied.tgl2)}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {activeDiseaseLabel}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Wilayah: {activeMapProvName || 'Nasional'}
              </TtdkBadge>
            </div>
          </div>
        )}
      </TtdkCard>

      {/* 2. Quick Anchor Navigation Strip ("Melompat ke:") */}
      <nav
        aria-label="Navigasi bagian Dashboard Zoonosis"
        className="flex flex-wrap items-center gap-2 rounded-xl border border-[#d6eeee] bg-[#f4fbfa] px-3.5 py-2.5"
        data-testid="zoonosis-jump-nav"
      >
        <span className="mr-1 text-[11.5px] font-semibold text-[#0d6b67]">Melompat ke:</span>
        {JUMP_SECTIONS.map((s) => {
          const isAct = activeJump === s.id
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => jumpTo(s.id)}
              className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                isAct
                  ? 'bg-[#0d6b67] text-white shadow-2xs'
                  : 'bg-white text-[#141313] ring-1 ring-[#e4e5e7] hover:bg-[#e1fbfa] hover:text-[#0d6b67]'
              }`}
            >
              {s.label}
            </button>
          )
        })}
      </nav>

      {summaryErr && (
        <TtdkAlert variant="danger" appearance="soft" title="Kendala memuat data Dashboard Zoonosis">
          {summaryErr}
        </TtdkAlert>
      )}

      {/* 3A. SATUSEHAT KPI Cards dengan Tren Periode Sebelumnya (Ringkasan Indikator Zoonosis) */}
      <section className="space-y-3" data-testid="zoonosis-trend-kpi-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              Ringkasan Indikator Surveilans Zoonosis
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              Periode {formatDisplayDate(applied.tgl1)} s.d. {formatDisplayDate(applied.tgl2)}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Cakupan: <strong className="font-semibold text-[#141313]">{activeMapProvName || 'Seluruh Indonesia'}</strong> ·
            Perbandingan tren terhadap periode sebelumnya
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {zoonTrendKpiCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={summaryLoading && !summaryData}
              idPrefix="zoon-kpi"
            />
          ))}
        </div>
      </section>

      {/* 3B. Unified Interactive 3-Pane Map Layer Zoonosis (Ringkasan | Hotspot | Detail wilayah + Pengaturan Peta) */}
      <ZoonosisMapSection
        mapCards={mapCards}
        summaryData={summaryData}
        trendRows={trendRows}
        clusters={clusters}
        selectedProvCode={activeMapProvCode}
        selectedKabCode={mapDrillKabCode}
        selectedProvName={activeMapProvName}
        lockedProv={Boolean(scope?.province_id)}
        periodLabel={`${formatDisplayDate(applied.tgl1)} s.d. ${formatDisplayDate(applied.tgl2)}`}
        onSelectProvinceCode={handleUnifiedMapSelectProv}
        onSelectKabkotaCode={setMapDrillKabCode}
        onResetNational={handleUnifiedMapResetNational}
      />

      {/* 3C (Preserved 100%): Ringkasan Kasus per Penyakit (5 Disease Cards) */}
      <section id="zoon-ringkasan" className="scroll-mt-24 space-y-3" data-testid="zoonosis-ringkasan-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              Ringkasan Kasus per Penyakit
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              Periode {formatDisplayDate(applied.tgl1)} s.d. {formatDisplayDate(applied.tgl2)}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Rabies · Flu Burung · Antraks · Leptospirosis
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
          {SUMMARY_DISEASE_CARDS.map((meta) => {
            const Icon = meta.icon
            const block = summaryData?.[meta.key] as SummaryDiseaseBlock | undefined
            const total = toNum(block?.total)
            const mgl = toNum(block?.meninggal_semua)
            const konf = toNum(block?.konfirmasi)
            const ebsLink = toNum(block?.ebs_linked)
            const ebsAlert = toNum(block?.ebs?.alert)

            return (
              <TtdkCard
                key={meta.key}
                variant="bordered"
                rounded="md"
                size="sm"
                loading={summaryLoading}
                headerBorder={false}
                headerStyle={{ paddingBottom: '2px' }}
                bodyStyle={{ paddingTop: '4px' }}
                className="h-full bg-white"
                style={{ borderTop: `3px solid ${meta.accentBar}` }}
                title={
                  <TtdkBadge variant={meta.badgeVariant} appearance="soft" size="sm" rounded="full">
                    {meta.title}
                  </TtdkBadge>
                }
                extra={
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: meta.iconBg, color: meta.iconColor }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                }
              >
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold tracking-tight tabular-nums text-[#141313]">
                      {summaryData ? nf(total) : '—'}
                    </span>
                    <span className="text-[11.5px] font-medium text-[#62686f]">kasus PE</span>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      mgl > 0 ? 'text-[#d93025]' : 'text-[#62686f]'
                    }`}
                  >
                    {nf(mgl)} mgl
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#f1f2f3] pt-2 text-[11px] text-[#62686f]">
                  <span>
                    Konf: <strong className="tabular-nums text-[#141313]">{nf(konf)}</strong>
                  </span>
                  <span>
                    EBS: <strong className="tabular-nums text-[#0d6b67]">{nf(ebsAlert || ebsLink)}</strong>
                  </span>
                  {block?.minggu_no && (
                    <span className="rounded bg-[#f7f8f9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#62686f]">
                      M{block.minggu_no}: {nf(block.minggu_ini ?? 0)}
                    </span>
                  )}
                </div>
              </TtdkCard>
            )
          })}
        </div>
      </section>

      {/* 4. Section 2: Case Fatality Rate (CFR) per Penyakit */}
      <section id="zoon-cfr" className="scroll-mt-24" data-testid="zoonosis-cfr-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#fdecec] text-[#d93025]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">Case Fatality Rate (CFR) per Penyakit</h2>
                <p className="text-xs font-normal text-[#62686f]">
                  CFR resmi dihitung dari kasus terkonfirmasi dengan status akhir diketahui; klik <strong>Lihat</strong> untuk rincian laporan.
                </p>
              </div>
            </div>
          }
        >
          <div className="space-y-3">
            {toNum(summaryData?._cfr?.cek_total) > 0 && (
              <TtdkAlert variant="warning" appearance="soft" title="Verifikasi status akhir diperlukan">
                Terdapat <strong>{nf(summaryData?._cfr?.cek_total)}</strong> kematian pada klasifikasi non-konfirmasi (
                {(summaryData?._cfr?.cek_items || []).join(', ')}).
              </TtdkAlert>
            )}

            {summaryLoading ? (
              <SkeletonChart />
            ) : cfrGroups.length === 0 ? (
              <SatusehatEmpty
                icon={<ShieldAlert className="h-5 w-5" />}
                title="Belum ada data CFR pada periode terpilih"
                description="Sesuaikan filter tanggal atau wilayah untuk menampilkan matriks Case Fatality Rate."
              />
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Jenis Kejadian</TtdkTableHead>
                      <TtdkTableHead className="text-right">Laporan</TtdkTableHead>
                      <TtdkTableHead className="text-right">Akhir Diketahui</TtdkTableHead>
                      <TtdkTableHead className="text-right">Meninggal</TtdkTableHead>
                      <TtdkTableHead className="text-right">Status Unknown</TtdkTableHead>
                      <TtdkTableHead className="text-right">CFR (95% CI)</TtdkTableHead>
                      <TtdkTableHead className="text-right">Aksi</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {cfrGroups.map((grp) =>
                      (grp.rows || []).map((row, rIdx) => {
                        const isConf = toNum(row.konf) === 1
                        const hasData = toNum(row.total) > 0 || toNum(row.meninggal) > 0
                        return (
                          <TtdkTableRow key={`${grp.id}-${rIdx}`}>
                            <TtdkTableCell>
                              <div className="flex flex-wrap items-center gap-2">
                                {rIdx === 0 && (
                                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                                    {grp.nama}
                                  </TtdkBadge>
                                )}
                                <span className={isConf ? 'font-semibold text-[#141313]' : 'text-[#62686f]'}>
                                  {row.label}
                                </span>
                              </div>
                            </TtdkTableCell>
                            <TtdkTableCell className="text-right font-semibold tabular-nums text-[#141313]">
                              {nf(row.total)}
                            </TtdkTableCell>
                            <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                              {nf(row.known)}
                            </TtdkTableCell>
                            <TtdkTableCell
                              className={`text-right font-semibold tabular-nums ${
                                toNum(row.meninggal) > 0 ? 'text-[#d93025]' : 'text-[#9698a2]'
                              }`}
                            >
                              {nf(row.meninggal)}
                            </TtdkTableCell>
                            <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                              {nf(row.unknown)}
                            </TtdkTableCell>
                            <TtdkTableCell className="text-right tabular-nums">
                              <TtdkBadge
                                variant={
                                  row.cfr === 'tidak dihitung*' || !row.cfr || row.cfr === '-'
                                    ? 'neutral'
                                    : 'danger'
                                }
                                appearance="soft"
                                size="sm"
                                rounded="full"
                              >
                                {row.cfr || '-'}
                                {row.ci ? ` (${row.ci})` : ''}
                              </TtdkBadge>
                            </TtdkTableCell>
                            <TtdkTableCell className="text-right">
                              <TtdkButton
                                type="button"
                                variant="neutral"
                                appearance="outline"
                                size="sm"
                                rounded="md"
                                disabled={!hasData}
                                onClick={() =>
                                  setCfrModal({
                                    open: true,
                                    disease: String(grp.id),
                                    row: rIdx,
                                    meninggal: toNum(row.meninggal) > 0 ? 1 : 0,
                                  })
                                }
                                iconLeft={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                              >
                                Lihat
                              </TtdkButton>
                            </TtdkTableCell>
                          </TtdkTableRow>
                        )
                      }),
                    )}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )}
          </div>
        </TtdkCard>
      </section>

      {/* 5. Section 3: Kelengkapan Data Laporan Individu (Form PE) */}
      {!compactMode && (
        <section id="zoon-kelengkapan" className="scroll-mt-24" data-testid="zoonosis-kelengkapan-section">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#141313]">
                    Kelengkapan Data Laporan Individu (Form PE)
                  </h2>
                  <p className="text-xs font-normal text-[#62686f]">
                    Proporsi pengisian variabel kunci epidemiologi pada laporan penyelidikan epidemiologi zoonosis.
                  </p>
                </div>
              </div>
            }
          >
            {summaryLoading ? (
              <SkeletonChart />
            ) : lengkapRows.length === 0 ? (
              <SatusehatEmpty
                icon={<ClipboardCheck className="h-5 w-5" />}
                title="Belum ada data kelengkapan Form PE"
              />
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Jenis Kejadian</TtdkTableHead>
                      <TtdkTableHead className="text-right">Laporan</TtdkTableHead>
                      <TtdkTableHead className="text-right">Tautan EBS</TtdkTableHead>
                      <TtdkTableHead className="text-right">Tanggal Onset</TtdkTableHead>
                      <TtdkTableHead className="text-right">Tanggal PE</TtdkTableHead>
                      <TtdkTableHead className="text-right">Status Akhir</TtdkTableHead>
                      <TtdkTableHead className="text-right">Diperiksa Lab</TtdkTableHead>
                      <TtdkTableHead className="text-right">Kelengkapan NIK</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {lengkapRows.map((r) => (
                      <TtdkTableRow key={r.key}>
                        <TtdkTableCell className="font-semibold text-[#141313]">{r.nama}</TtdkTableCell>
                        <TtdkTableCell className="text-right font-bold tabular-nums text-[#141313]">
                          {nf(r.n)}
                        </TtdkTableCell>
                        {(
                          [
                            r.ebs,
                            r.onset,
                            r.tgl_pe,
                            r.akhir,
                            r.lab,
                            r.nik,
                          ] as number[]
                        ).map((val, idx) => {
                          const pct = pctNum(val, r.n)
                          return (
                            <TtdkTableCell key={idx} className="text-right tabular-nums">
                              <div className="inline-flex flex-col items-end">
                                <span className="font-semibold text-[#141313]">{nf(val)}</span>
                                <span
                                  className={`text-[10.5px] font-medium ${
                                    pct >= 80
                                      ? 'text-[#047b5d]'
                                      : pct >= 50
                                      ? 'text-[#b45309]'
                                      : 'text-[#62686f]'
                                  }`}
                                >
                                  {pctText(val, r.n)}
                                </span>
                              </div>
                            </TtdkTableCell>
                          )
                        })}
                      </TtdkTableRow>
                    ))}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )}
          </TtdkCard>
        </section>
      )}

      {/* 6. Section 4: Pemeriksaan Laboratorium (Form PE) */}
      {!compactMode && (
        <section id="zoon-lab" className="scroll-mt-24" data-testid="zoonosis-lab-section">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ebf3ff] text-[#1e81e8]">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#141313]">Pemeriksaan Laboratorium</h2>
                  <p className="text-xs font-normal text-[#62686f]">
                    Laporan Individu (Form PE) — proporsi spesimen diperiksa, hasil positif, negatif, dan menunggu hasil.
                  </p>
                </div>
              </div>
            }
          >
            {summaryLoading ? (
              <SkeletonChart />
            ) : labPeRows.length === 0 ? (
              <SatusehatEmpty
                icon={<FlaskConical className="h-5 w-5" />}
                title="Belum ada data pemeriksaan laboratorium"
              />
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Jenis Kejadian</TtdkTableHead>
                      <TtdkTableHead className="text-right">Laporan</TtdkTableHead>
                      <TtdkTableHead className="text-right">Diperiksakan</TtdkTableHead>
                      <TtdkTableHead className="text-right">Persentase Diperiksa</TtdkTableHead>
                      <TtdkTableHead className="text-right">Positif</TtdkTableHead>
                      <TtdkTableHead className="text-right">Positivity Rate</TtdkTableHead>
                      <TtdkTableHead className="text-right">Negatif</TtdkTableHead>
                      <TtdkTableHead className="text-right">Menunggu Hasil</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {labPeRows.map((r) => (
                      <TtdkTableRow key={r.key}>
                        <TtdkTableCell className="font-semibold text-[#141313]">{r.nama}</TtdkTableCell>
                        <TtdkTableCell className="text-right font-semibold tabular-nums text-[#141313]">
                          {nf(r.n)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right font-semibold tabular-nums text-[#1e81e8]">
                          {nf(r.diperiksa)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                          {r.pct_diperiksa || pctText(r.diperiksa, r.n)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right font-bold tabular-nums text-[#047b5d]">
                          {nf(r.positif)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums">
                          <TtdkBadge
                            variant={toNum(r.positif) > 0 ? 'success' : 'neutral'}
                            appearance="soft"
                            size="sm"
                            rounded="full"
                          >
                            {r.pct_positif || '-'}
                          </TtdkBadge>
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                          {nf(r.negatif)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right font-semibold tabular-nums text-[#b45309]">
                          {nf(r.menunggu)}
                        </TtdkTableCell>
                      </TtdkTableRow>
                    ))}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )}
          </TtdkCard>
        </section>
      )}

      {/* 7. Section 5: Ringkasan Laporan EBS Zoonosis — Ketepatan Respons 7-1-7 */}
      <section id="zoon-ebs-717" className="scroll-mt-24" data-testid="zoonosis-ebs-717-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                <Radio className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#141313]">
                    Ringkasan Laporan EBS Zoonosis — Ketepatan Respons 7-1-7
                  </h2>
                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                    WHO 7-1-7 Framework
                  </TtdkBadge>
                </div>
                <p className="text-xs font-normal text-[#62686f]">
                  Evaluasi kecepatan Deteksi (≤7 hari), Notifikasi (≤1 hari), dan Penyelidikan Epidemiologi / Respon (≤7 hari).
                </p>
              </div>
            </div>
          }
          extra={
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#62686f]">Evaluasi T3 Respon:</span>
              <div className="w-56">
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Evaluasi T3 Respon"
                  options={T3_OPTIONS}
                  value={t3Mode}
                  onChange={(v: any) => setT3Mode((v as T3Mode) || 'pe')}
                />
              </div>
            </div>
          }
        >
          <div className="space-y-5">
            {/* Stacked Verification Status Bars per Disease */}
            {alertStatusRows.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#141313]">
                    Status Verifikasi Laporan EBS per Penyakit
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#62686f]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#0d6b67]" /> Direspons
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#16b3ac]" /> Terverifikasi (Belum Respons)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#f3a11e]" /> Belum Verifikasi
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#9698a2]" /> Discarded
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {alertStatusRows.map((row) => {
                    const tot = Math.max(1, toNum(row.n))
                    const pResp = pctNum(toNum(row.direspons), tot)
                    const pVerifOnly = pctNum(toNum(row.verif_belum_respons), tot)
                    const pBelum = pctNum(toNum(row.belum_verifikasi), tot)
                    const pDisc = Math.max(0, 100 - pResp - pVerifOnly - pBelum)
                    return (
                      <div key={row.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <div className="col-span-4 truncate font-semibold text-[#141313] sm:col-span-2">
                          {row.nama}
                        </div>
                        <div className="col-span-6 flex h-5 overflow-hidden rounded-md bg-[#e4e5e7] sm:col-span-8">
                          {pResp > 0 && (
                            <div
                              style={{ width: `${pResp}%`, backgroundColor: '#0d6b67' }}
                              className="flex items-center justify-center overflow-hidden text-[10px] font-bold text-white"
                              title={`Direspons: ${nf(row.direspons)} (${pResp.toFixed(1)}%)`}
                            >
                              {pResp >= 12 ? `${pResp.toFixed(0)}%` : ''}
                            </div>
                          )}
                          {pVerifOnly > 0 && (
                            <div
                              style={{ width: `${pVerifOnly}%`, backgroundColor: '#16b3ac' }}
                              className="flex items-center justify-center overflow-hidden text-[10px] font-bold text-white"
                              title={`Terverifikasi belum respons: ${nf(row.verif_belum_respons)} (${pVerifOnly.toFixed(1)}%)`}
                            >
                              {pVerifOnly >= 12 ? `${pVerifOnly.toFixed(0)}%` : ''}
                            </div>
                          )}
                          {pBelum > 0 && (
                            <div
                              style={{ width: `${pBelum}%`, backgroundColor: '#f3a11e' }}
                              className="flex items-center justify-center overflow-hidden text-[10px] font-bold text-white"
                              title={`Belum verifikasi: ${nf(row.belum_verifikasi)} (${pBelum.toFixed(1)}%)`}
                            >
                              {pBelum >= 10 ? `${pBelum.toFixed(0)}%` : ''}
                            </div>
                          )}
                          {pDisc > 0.5 && (
                            <div
                              style={{ width: `${pDisc}%`, backgroundColor: '#9698a2' }}
                              title={`Discarded: ${nf(row.discarded)}`}
                            />
                          )}
                        </div>
                        <div className="col-span-2 text-right font-semibold tabular-nums text-[#141313]">
                          {nf(row.n)} <span className="hidden text-[10.5px] font-normal text-[#62686f] sm:inline">lap</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* 4 WHO 7-1-7 KPI Cards */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: '1. DETEKSI (≤7 hari)',
                  pct: timTotal?.t1?.pct,
                  sub: timTotal?.t1
                    ? `OK: ${nf(timTotal.t1.ok)} · Gagal: ${nf(timTotal.t1.gagal)} · N/A: ${nf(timTotal.t1.na)}`
                    : 'Memuat data deteksi…',
                  mean: timTotal?.t1?.mean,
                  accent: '#0d6b67',
                  bg: '#e1fbfa',
                  badge: 'T1',
                  badgeVariant: 'primary' as const,
                },
                {
                  title: '2. NOTIFIKASI (≤1 hari)',
                  pct: timTotal?.t2?.pct,
                  sub: timTotal?.t2
                    ? `OK: ${nf(timTotal.t2.ok)} · Gagal: ${nf(timTotal.t2.gagal)}`
                    : 'Memuat data notifikasi…',
                  mean: timTotal?.t2?.mean,
                  accent: '#1e81e8',
                  bg: '#ebf3ff',
                  badge: 'T2',
                  badgeVariant: 'info' as const,
                },
                {
                  title: '3. RESPON / PE (≤7 hari)',
                  pct: timTotal?.t3?.pct,
                  sub: timTotal?.t3
                    ? `OK: ${nf(timTotal.t3.ok)} · Gagal: ${nf(timTotal.t3.gagal)}${timTotal.t3.belum ? ` · Belum: ${nf(timTotal.t3.belum)}` : ''}`
                    : 'Memuat data respon…',
                  mean: timTotal?.t3?.mean,
                  accent: '#128f8a',
                  bg: '#e6f7f0',
                  badge: 'T3',
                  badgeVariant: 'success' as const,
                },
                {
                  title: '7-1-7 LENGKAP (semua OK)',
                  pct: timTotal?.c717?.pct,
                  sub: timTotal?.c717
                    ? `OK: ${nf(timTotal.c717.ok)} · Gagal: ${nf(timTotal.c717.gagal)}`
                    : 'Memuat capaian 7-1-7…',
                  mean: null,
                  accent: '#b45309',
                  bg: '#fff3e0',
                  badge: '7-1-7',
                  badgeVariant: 'warning' as const,
                },
              ].map((card) => (
                <TtdkCard
                  key={card.title}
                  variant="bordered"
                  rounded="md"
                  size="sm"
                  loading={timelinessLoading}
                  headerBorder={false}
                  headerStyle={{ paddingBottom: '2px' }}
                  bodyStyle={{ paddingTop: '4px' }}
                  className="bg-white"
                  style={{ borderLeft: `4px solid ${card.accent}` }}
                  title={
                    <span className="text-[12px] font-bold tracking-wide text-[#141313]">
                      {card.title}
                    </span>
                  }
                  extra={
                    <TtdkBadge variant={card.badgeVariant} appearance="soft" size="sm" rounded="full">
                      {card.badge}
                    </TtdkBadge>
                  }
                >
                  <div className="text-2xl font-bold tracking-tight tabular-nums" style={{ color: card.accent }}>
                    {card.pct != null ? `${toNum(card.pct).toFixed(1)}%` : '—'}
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium text-[#62686f]">{card.sub}</p>
                  {card.mean != null && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#62686f]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Rerata durasi: <strong className="tabular-nums text-[#141313]">{card.mean} hari</strong>
                    </p>
                  )}
                </TtdkCard>
              ))}
            </div>

            {/* 7-1-7 Per-Disease Table */}
            {timPerP.length > 0 && (
              <div className="overflow-x-auto">
                <TtdkTable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit</TtdkTableHead>
                      <TtdkTableHead className="text-right">Laporan EBS</TtdkTableHead>
                      <TtdkTableHead className="text-right">Deteksi ≤7 hari</TtdkTableHead>
                      <TtdkTableHead className="text-right">Notifikasi ≤1 hari</TtdkTableHead>
                      <TtdkTableHead className="text-right">Respon ≤7 hari</TtdkTableHead>
                      <TtdkTableHead className="text-right">T3 Belum</TtdkTableHead>
                      <TtdkTableHead className="text-right">7-1-7 Lengkap</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {timPerP.map((p) => (
                      <TtdkTableRow key={p.key}>
                        <TtdkTableCell className="font-semibold text-[#141313]">{p.nama}</TtdkTableCell>
                        <TtdkTableCell className="text-right font-semibold tabular-nums text-[#141313]">
                          {nf(p.total_laporan)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#047b5d]">
                          <strong>{toNum(p.t1?.pct).toFixed(1)}%</strong>{' '}
                          <span className="text-[10.5px] text-[#62686f]">({nf(p.t1?.ok)}/{nf(toNum(p.t1?.ok) + toNum(p.t1?.gagal))})</span>
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#1e81e8]">
                          <strong>{toNum(p.t2?.pct).toFixed(1)}%</strong>{' '}
                          <span className="text-[10.5px] text-[#62686f]">({nf(p.t2?.ok)}/{nf(toNum(p.t2?.ok) + toNum(p.t2?.gagal))})</span>
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#0d6b67]">
                          <strong>{toNum(p.t3?.pct).toFixed(1)}%</strong>{' '}
                          <span className="text-[10.5px] text-[#62686f]">({nf(p.t3?.ok)}/{nf(toNum(p.t3?.ok) + toNum(p.t3?.gagal))})</span>
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                          {nf(p.t3?.belum ?? 0)}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-right tabular-nums">
                          <TtdkBadge
                            variant={toNum(p.c717?.pct) >= 60 ? 'success' : toNum(p.c717?.pct) >= 30 ? 'warning' : 'danger'}
                            appearance="soft"
                            size="sm"
                            rounded="full"
                          >
                            {toNum(p.c717?.pct).toFixed(1)}% ({nf(p.c717?.ok)})
                          </TtdkBadge>
                        </TtdkTableCell>
                      </TtdkTableRow>
                    ))}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )}
          </div>
        </TtdkCard>
      </section>

      {/* 8. Section 6: Tren (left) + Form PE Quick Panel (right) */}
      <section id="zoon-tren" className="scroll-mt-24 grid grid-cols-1 gap-5 lg:grid-cols-12" data-testid="zoonosis-tren-section">
        <div className="lg:col-span-8">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="h-full bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#141313]">Tren Kasus Zoonosis</h2>
                  <p className="text-xs font-normal text-[#62686f]">
                    Kurva epidemiologi mingguan / bulanan berdasarkan penyakit dan tahun aktif.
                  </p>
                </div>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[155px] flex-1">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Penyakit Tren"
                    options={TREND_DISEASE_OPTIONS}
                    value={trendDisease}
                    onChange={(v: any) => setTrendDisease(String(v || '8'))}
                  />
                </div>
                <div className="min-w-[165px] flex-1">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Metrik Tren"
                    options={TREND_METRIC_OPTIONS}
                    value={trendMetric}
                    onChange={(v: any) => setTrendMetric((v as TrendMetric) || 'total')}
                  />
                </div>
                <div className="w-32">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Periode Tren"
                    options={TREND_MODE_OPTIONS}
                    value={trendMode}
                    onChange={(v: any) => setTrendMode((v as 'minggu' | 'bulan') || 'minggu')}
                  />
                </div>
                <div className="w-24">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Tahun Tren"
                    options={TREND_YEAR_OPTIONS}
                    value={trendYear}
                    onChange={(v: any) => setTrendYear(String(v || '2026'))}
                  />
                </div>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  loading={trendLoading}
                  onClick={loadTrend}
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Tampilkan
                </TtdkButton>
              </div>

              {trendLoading ? (
                <SkeletonChart />
              ) : trendChartData.length === 0 ? (
                <SatusehatEmpty
                  icon={<BarChart3 className="h-5 w-5" />}
                  title="Belum ada data tren pada periode ini"
                />
              ) : (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={trendChartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ ...RECHARTS_AXIS_TICK, fontSize: 10.5 }}
                        tickLine={false}
                        axisLine={{ stroke: RECHARTS_GRID_STROKE }}
                        interval={trendChartData.length > 24 ? 2 : 0}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={RECHARTS_AXIS_TICK}
                        tickLine={false}
                        axisLine={false}
                        width={46}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e4e5e7',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11.5px', paddingTop: '6px' }} />

                      {trendMetric === 'status' ? (
                        <>
                          <Bar dataKey="s0" stackId="st" name="Suspek" fill="#f3a11e" radius={[0, 0, 0, 0]} />
                          <Bar dataKey="s1" stackId="st" name="Probabel" fill="#3899fe" radius={[0, 0, 0, 0]} />
                          <Bar dataKey="s2" stackId="st" name="Konfirmasi" fill="#16b3ac" radius={[3, 3, 0, 0]} />
                        </>
                      ) : trendMetric === 'konfirmasi' ? (
                        <>
                          <Bar dataKey="konfirmasi" name="Konfirmasi" fill={SATUSEHAT_SEMANTIC.brand} radius={[4, 4, 0, 0]} maxBarSize={26} />
                          <Line
                            type="monotone"
                            dataKey="meninggal"
                            name="Meninggal"
                            stroke={SATUSEHAT_SEMANTIC.danger}
                            strokeWidth={2}
                            dot={{ r: 3 }}
                          />
                        </>
                      ) : (
                        <>
                          <Bar dataKey="total" name="Total Kasus" fill={SATUSEHAT_SEMANTIC.brand} radius={[4, 4, 0, 0]} maxBarSize={26} />
                          <Line
                            type="monotone"
                            dataKey="meninggal"
                            name="Meninggal"
                            stroke={SATUSEHAT_SEMANTIC.danger}
                            strokeWidth={2}
                            dot={{ r: 3 }}
                          />
                        </>
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </TtdkCard>
        </div>

        {/* Form PE Quick Access Card */}
        <div className="lg:col-span-4">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="h-full bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff3e0] text-[#b45309]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#141313]">Form PE</h2>
                  <p className="text-xs font-normal text-[#62686f]">
                    Akses cepat pelaporan individu, klaster, dan analisa zoonosis.
                  </p>
                </div>
              </div>
            }
          >
            <div className="flex flex-col gap-2.5">
              <p className="text-xs leading-relaxed text-[#62686f]">
                Kelola formulir Penyelidikan Epidemiologi (PE) untuk GHPR/Rabies, Flu Burung (AI), Antraks, dan Leptospirosis secara terpadu.
              </p>

              <Link href="/pe" className="block">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  block
                  iconLeft={<List className="h-3.5 w-3.5" aria-hidden="true" />}
                  iconRight={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Lihat Semua Daftar PE
                </TtdkButton>
              </Link>

              <Link href="/pe/rabies/baru" className="block">
                <TtdkButton
                  type="button"
                  variant="warning"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  block
                  iconLeft={<PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Input Laporan Baru
                </TtdkButton>
              </Link>

              <Link href="/klaster" className="block">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  block
                  iconLeft={<Waypoints className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Lihat Semua Daftar Klaster
                </TtdkButton>
              </Link>

              <Link href="/dashboard/matriks-analisa" className="block">
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  block
                  iconLeft={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Analisa &amp; Grafik
                </TtdkButton>
              </Link>

              <div className="mt-2 rounded-lg border border-[#e4e5e7] bg-[#f9fafb] p-3 text-[11.5px] text-[#62686f]">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#141313]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0d6b67]" aria-hidden="true" />
                  Formulir PE Tersedia
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { label: 'Rabies / GHPR', href: '/pe/rabies' },
                    { label: 'Leptospirosis', href: '/pe/lepto' },
                    { label: 'Antraks', href: '/pe/antraks' },
                    { label: 'Flu Burung (AI)', href: '/pe/ai' },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-full border border-[#d6eeee] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6b67] transition hover:bg-[#e1fbfa]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </TtdkCard>
        </div>
      </section>

      {/* 9. Section 7: Peta Sebaran Kasus (4 Disease Map Cards 2x2) */}
      <section id="zoon-peta" className="scroll-mt-24" data-testid="zoonosis-peta-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                <MapIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">Peta Sebaran Kasus</h2>
                <p className="text-xs font-normal text-[#62686f]">
                  Distribusi geospasial kasus 4 penyakit zoonosis prioritas per Provinsi atau Kab/Kota.
                </p>
              </div>
            </div>
          }
          extra={
            <div className="flex items-center gap-2">
              <div className="w-36">
                <TtdkSelectbox
                  size="sm"
                  rounded="md"
                  block
                  aria-label="Tingkat Peta"
                  options={[
                    { label: 'Provinsi', value: '1' },
                    { label: 'Kab/Kota', value: '2' },
                  ]}
                  value={mapLevel}
                  onChange={(v: any) => setMapLevel((v as '1' | '2') || '1')}
                />
              </div>
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="sm"
                rounded="md"
                onClick={() => loadAllMaps(mapLevel)}
                iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Tampilkan
              </TtdkButton>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {MAP_DISEASES.map((d) => {
              const cardState = mapCards[d.id]
              const topList =
                mapLevel === '2'
                  ? [...(cardState?.pointsList || [])]
                      .map((p) => ({ name: p.nama, n: toNum(p.n) }))
                      .sort((a, b) => b.n - a.n)
                  : Object.values(cardState?.countsDict || {})
                      .map((e) => ({ name: e.nama, n: toNum(e.n) }))
                      .sort((a, b) => b.n - a.n)
              const totalCases = topList.reduce((acc, x) => acc + x.n, 0)
              const top10 = topList.slice(0, 10)
              const maxTop = Math.max(1, top10[0]?.n || 1)

              return (
                <div
                  key={d.id}
                  className="flex flex-col rounded-xl border border-[#e4e5e7] bg-[#fcfdfd] p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: d.accent }}
                        />
                        <h3 className="text-[13.5px] font-bold text-[#141313]">{d.title}</h3>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#62686f]">
                        <strong className="tabular-nums text-[#141313]">{nf(totalCases)}</strong> kasus ·{' '}
                        <strong className="tabular-nums text-[#141313]">{nf(topList.length)}</strong>{' '}
                        {mapLevel === '2' ? 'kab/kota' : 'provinsi'} terdampak
                      </p>
                    </div>

                    <div className="w-36">
                      <TtdkSelectbox
                        size="sm"
                        rounded="md"
                        block
                        aria-label={`Filter status peta ${d.title}`}
                        options={STATUS_OPTIONS}
                        value={cardState?.status || ''}
                        onChange={(v: any) => {
                          const nextSt = String(v || '')
                          setMapCards((prev) => ({
                            ...prev,
                            [d.id]: { ...prev[d.id], status: nextSt },
                          }))
                          void loadSingleMap(d.id, nextSt, mapLevel)
                        }}
                      />
                    </div>
                  </div>

                  <ZoonosisMiniMap
                    mode={mapLevel === '2' ? 'points' : 'choropleth'}
                    accentHex={d.accent}
                    countsDict={cardState?.countsDict}
                    pointsList={cardState?.pointsList}
                    height={235}
                    focusCenter={mapFocus.center}
                    focusZoom={mapFocus.zoom}
                  />

                  <div className="border-t border-[#e4e5e7] pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMapCards((prev) => ({
                          ...prev,
                          [d.id]: { ...prev[d.id], expandedTop: !prev[d.id].expandedTop },
                        }))
                      }
                      className="flex w-full items-center justify-between text-xs font-semibold text-[#0d6b67] hover:underline"
                    >
                      <span>Lihat Top 10 Wilayah</span>
                      {cardState?.expandedTop ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {cardState?.expandedTop && (
                      <div className="mt-2.5 space-y-1.5">
                        {top10.length === 0 ? (
                          <p className="text-[11.5px] text-[#62686f]">Belum ada wilayah dengan kasus pada filter aktif.</p>
                        ) : (
                          top10.map((row, idx) => (
                            <div key={`${d.id}-${row.name}-${idx}`} className="flex items-center gap-2 text-[11.5px]">
                              <span className="w-5 text-right font-mono text-[10.5px] text-[#62686f]">
                                {idx + 1}.
                              </span>
                              <span className="min-w-0 flex-1 truncate font-medium text-[#141313]">
                                {row.name}
                              </span>
                              <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#e4e5e7] sm:block">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.max(4, (row.n / maxTop) * 100)}%`,
                                    backgroundColor: d.accent,
                                  }}
                                />
                              </div>
                              <span className="w-12 text-right font-semibold tabular-nums text-[#141313]">
                                {nf(row.n)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </TtdkCard>
      </section>

      {/* 10. Section 8: Klaster dan Epi Curve */}
      <section id="zoon-klaster" className="scroll-mt-24" data-testid="zoonosis-klaster-section">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          title={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff3e0] text-[#b45309]">
                <Waypoints className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#141313]">Klaster dan Epi Curve</h2>
                <p className="text-xs font-normal text-[#62686f]">
                  Identifikasi klaster KLB zoonosis, attack rate (AR), CFR, serta kurva epidemi per klaster.
                </p>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Cluster filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-44">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Penyakit Klaster"
                    options={[
                      { label: 'Semua Penyakit', value: '' },
                      { label: 'GHPR / Rabies', value: '8' },
                      { label: 'Flu Burung (AI)', value: '11' },
                      { label: 'Antraks', value: '14' },
                      { label: 'Leptospirosis', value: '26' },
                    ]}
                    value={clusterDisease}
                    onChange={(v: any) => setClusterDisease(String(v || ''))}
                  />
                </div>
                <div className="w-40">
                  <TtdkSelectbox
                    size="sm"
                    rounded="md"
                    block
                    aria-label="Status Klaster"
                    options={[
                      { label: 'Semua Status', value: '' },
                      { label: 'Aktif / Pemantauan', value: '1' },
                      { label: 'Selesai', value: '2' },
                    ]}
                    value={clusterStatus}
                    onChange={(v: any) => setClusterStatus(String(v || ''))}
                  />
                </div>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  loading={clustersLoading}
                  onClick={loadClusters}
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Tampilkan
                </TtdkButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link href="/klaster" className="inline-flex">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    iconLeft={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Kelola Klaster
                  </TtdkButton>
                </Link>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="soft"
                  size="sm"
                  rounded="md"
                  disabled={clusters.length === 0}
                  onClick={handleExportClusters}
                  iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Export Klaster
                </TtdkButton>
              </div>
            </div>

            {/* Split Map + Table */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <ZoonosisMiniMap
                  mode="clusters"
                  accentHex="#d93025"
                  clusters={clusters}
                  height={340}
                  focusCenter={mapFocus.center}
                  focusZoom={mapFocus.zoom}
                  onSelectCluster={(cl) => setActiveClusterId(cl.id)}
                />
              </div>

              <div className="xl:col-span-7">
                {clustersLoading ? (
                  <SkeletonChart />
                ) : clusters.length === 0 ? (
                  <SatusehatEmpty
                    icon={<Waypoints className="h-5 w-5" />}
                    title="Belum ada klaster pada filter terpilih"
                    description="Ubah filter penyakit atau rentang tanggal untuk meninjau daftar klaster zoonosis."
                  />
                ) : (
                  <div className="max-h-[340px] overflow-auto rounded-lg border border-[#e4e5e7]">
                    <TtdkTable>
                      <TtdkTableHeader>
                        <TtdkTableRow>
                          <TtdkTableHead>Klaster</TtdkTableHead>
                          <TtdkTableHead>Penyakit</TtdkTableHead>
                          <TtdkTableHead>Kab/Kota</TtdkTableHead>
                          <TtdkTableHead>Status</TtdkTableHead>
                          <TtdkTableHead className="text-right">Kasus</TtdkTableHead>
                          <TtdkTableHead className="text-right">Berisiko</TtdkTableHead>
                          <TtdkTableHead className="text-right">AR</TtdkTableHead>
                          <TtdkTableHead className="text-right">Meninggal</TtdkTableHead>
                          <TtdkTableHead className="text-right">CFR</TtdkTableHead>
                          <TtdkTableHead className="text-right">Aksi</TtdkTableHead>
                        </TtdkTableRow>
                      </TtdkTableHeader>
                      <TtdkTableBody>
                        {clusters.map((cl) => {
                          const isAct = String(cl.status_label || '').toLowerCase().includes('aktif')
                          return (
                            <TtdkTableRow key={cl.id}>
                              <TtdkTableCell>
                                <div className="font-semibold text-[#141313]">{cl.nama_cluster}</div>
                                <div className="font-mono text-[10.5px] text-[#62686f]">{cl.no_cluster}</div>
                              </TtdkTableCell>
                              <TtdkTableCell className="text-xs font-medium text-[#141313]">
                                {cl.nama_penyakit}
                              </TtdkTableCell>
                              <TtdkTableCell className="text-xs text-[#62686f]">
                                <div>{cl.kota}</div>
                                <div className="text-[10.5px]">{cl.propinsi}</div>
                              </TtdkTableCell>
                              <TtdkTableCell>
                                <TtdkBadge
                                  variant={isAct ? 'danger' : 'success'}
                                  appearance="soft"
                                  size="sm"
                                  rounded="full"
                                >
                                  {cl.status_label || 'Aktif'}
                                </TtdkBadge>
                              </TtdkTableCell>
                              <TtdkTableCell className="text-right font-bold tabular-nums text-[#141313]">
                                {nf(cl.kasus)}
                              </TtdkTableCell>
                              <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                                {nf(cl.jumlah_terpapar)}
                              </TtdkTableCell>
                              <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                                {cl.ar || '-'}
                              </TtdkTableCell>
                              <TtdkTableCell
                                className={`text-right font-semibold tabular-nums ${
                                  toNum(cl.meninggal) > 0 ? 'text-[#d93025]' : 'text-[#62686f]'
                                }`}
                              >
                                {nf(cl.meninggal)}
                              </TtdkTableCell>
                              <TtdkTableCell className="text-right tabular-nums text-[#62686f]">
                                {cl.cfr || '-'}
                              </TtdkTableCell>
                              <TtdkTableCell className="text-right">
                                <TtdkButton
                                  type="button"
                                  variant="primary"
                                  appearance="soft"
                                  size="sm"
                                  rounded="md"
                                  onClick={() => setActiveClusterId(cl.id)}
                                  iconLeft={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
                                >
                                  Epi Curve
                                </TtdkButton>
                              </TtdkTableCell>
                            </TtdkTableRow>
                          )
                        })}
                      </TtdkTableBody>
                    </TtdkTable>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TtdkCard>
      </section>

      {/* Modals: CFR Cases Detail & Cluster Epi Curve */}
      <CfrCasesModal
        open={cfrModal.open}
        onClose={() => setCfrModal({ open: false })}
        filters={cfrModalFilters}
        initialDisease={cfrModal.disease}
        initialRow={cfrModal.row}
        initialMeninggal={cfrModal.meninggal}
      />

      <ClusterCurveModal
        clusterId={activeClusterId}
        onClose={() => setActiveClusterId(null)}
      />
    </div>
  )
}
