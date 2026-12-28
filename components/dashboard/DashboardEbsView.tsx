'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Filter,
  HeartPulse,
  Info,
  Play,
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
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Modal from '@/components/Modal'
import EbsMapSection from '@/components/dashboard/EbsMapSection'
import TrendKpiCard, {
  buildSeriesTrend,
  fmtKpiNumber,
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
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkText,
} from '@/components/ui/Satusehat'
import { MONTHS_ID, getEpiWeekDateRange, getWeeksInYear } from '@/lib/epi-week'
import { peFetch } from '@/lib/pe-api'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'
import type { SpasialResp } from '@/lib/spasial-api'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_TOOLTIP_STYLE,
} from '@/lib/satusehat-theme'

type FilterMode = 'tanggal' | 'minggu' | 'rentang' | 'bulan' | 'tahun'
type T3Mode = 'pe' | 'respon_pertama' | 'lab'
type GeoLevel = 'nasional' | 'provinsi' | 'kabkota'
type SumberEvaluasi = 'semua_ebs' | 'form_ebs_zoonosis'
type SortCol = 'wilayah' | 'totalLaporan' | 'pctDeteksi' | 'pctNotifikasi' | 'pctRespon' | 'pctLengkap'

interface KpiBlock {
  ok: number
  gagal: number
  na: number
  belum?: number
  pct: number | null
  meanAll: number | null
  meanOk: number | null
  meanGagal: number | null
  medianDays?: number | null
}

interface RegionRow {
  key: string
  wilayah: string
  totalLaporan: number
  pctDeteksi: number | null
  pctNotifikasi: number | null
  pctRespon: number | null
  pctLengkap: number | null
  t1Mean: number | null
  t2Mean: number | null
  t3Mean: number | null
  responCepatCount: number
  responLambatCount: number
  belumResponCount: number
  discardedCount: number
}

interface Ebs717Response {
  success: boolean
  preview_mode?: boolean
  chartKind: 'duration' | 'respon_share'
  sourceLabel: string
  sourceNote?: string | null
  levelLabel: string
  totalLaporan: number
  kpis: {
    deteksi: KpiBlock
    notifikasi: KpiBlock
    respons: KpiBlock
    lengkap: KpiBlock
  }
  rows: RegionRow[]
  zoonosis717?: {
    total?: {
      total_laporan?: number
      t1?: { pct?: number; ok?: number; gagal?: number }
      c717?: { pct?: number; ok?: number; gagal?: number }
    }
  } | null
  period: {
    tahun: number
    sw: number
    ew: number
    tgl1: string
    tgl2: string
    resolvedMinggu: number
    availableWeeks?: number[]
  }
  appliedLevel: GeoLevel
  appliedProv: string
  appliedKab: string
}

interface DetailReportRow {
  no: string
  tanggal: string
  minggu: string
  unit: string
  provinsi: string
  kabkota: string
  penyakit: string
  kasus: number
  kematian: number
  status_rumor: string | null
  respon: string | null
  verif: string | null
}

interface FilterState {
  mode: FilterMode
  tgl1: string
  tgl2: string
  minggu: string
  mingguAkhir: string
  bulan: string
  tahun: number
  t3Mode: T3Mode
  penyakit: string
  level: GeoLevel
  provinsi: string
  kabkota: string
  sumber: SumberEvaluasi
}

interface SelectOpt {
  label: string
  value: string
  code?: string
}

const MODE_OPTIONS: SelectOpt[] = [
  { label: 'Rentang Tanggal', value: 'tanggal' },
  { label: 'Per Minggu', value: 'minggu' },
  { label: 'Rentang Minggu', value: 'rentang' },
  { label: 'Per Bulan', value: 'bulan' },
  { label: 'Tahunan', value: 'tahun' },
]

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

const T3_OPTIONS: { value: T3Mode; label: string; desc: string }[] = [
  {
    value: 'pe',
    label: 'Tanggal PE',
    desc: 'T3 — Penyelidikan Epidemiologi: Dihitung dari tanggal entry (notifikasi) ke tanggal PE / pembaruan PE. Target ≤7 hari.',
  },
  {
    value: 'respon_pertama',
    label: 'Respon Pertama',
    desc: 'T3 — Respon Pertama: Dihitung dari tanggal entry (notifikasi) ke pembaruan status atau tindakan pertama. Target ≤7 hari.',
  },
  {
    value: 'lab',
    label: 'Kirim Spesimen Lab',
    desc: 'T3 — Pengiriman Spesimen Lab: Dihitung dari tanggal entry (notifikasi) ke pengiriman atau pemeriksaan spesimen laboratorium. Target ≤7 hari.',
  },
]

const MONTH_OPTIONS: SelectOpt[] = MONTHS_ID.map((m, idx) => ({
  label: m,
  value: String(idx + 1),
}))

const fmtInt = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : v.toLocaleString('id-ID')

const fmtPct = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : `${Number(v).toFixed(1).replace(/\.0$/, '')}%`

function pctTextClass(v: number | null | undefined): string {
  if (v === null || v === undefined) return 'text-[#62686f]'
  if (v >= 80) return 'text-[#2d8a06] font-bold'
  if (v >= 50) return 'text-[#d97706] font-bold'
  return 'text-[#d93025] font-bold'
}

export default function DashboardEbsView() {
  const { user } = useAuth()
  const scope = user?.scope || null
  const lockedProv = scope?.province_id ? String(scope.province_id) : ''
  const lockedKab = scope?.kabkota_id ? String(scope.kabkota_id) : ''

  const [draft, setDraft] = useState<FilterState>(() => ({
    mode: 'minggu',
    tgl1: '2026-01-01',
    tgl2: '2026-12-31',
    minggu: 'auto',
    mingguAkhir: 'auto',
    bulan: '4',
    tahun: 2026,
    t3Mode: 'pe',
    penyakit: '',
    level: lockedKab ? 'kabkota' : lockedProv ? 'provinsi' : 'nasional',
    provinsi: lockedProv,
    kabkota: lockedKab,
    sumber: 'semua_ebs',
  }))

  const [fromPopOpen, setFromPopOpen] = useState(false)
  const [toPopOpen, setToPopOpen] = useState(false)

  const [provinces, setProvinces] = useState<SelectOpt[]>([])
  const [kabkotaList, setKabkotaList] = useState<SelectOpt[]>([])
  const [diseaseOpts, setDiseaseOpts] = useState<SelectOpt[]>([{ label: 'Semua', value: '' }])

  const [data, setData] = useState<Ebs717Response | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Compact collapsible Filter UX (default open; advanced filters collapsed until requested)
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  // Live EBS Spasial data powering Trend KPI Cards & 3-pane Map Layer
  const [spasialData, setSpasialData] = useState<SpasialResp | null>(null)
  const [spasialLoading, setSpasialLoading] = useState(true)
  const [mapDrillProvCode, setMapDrillProvCode] = useState<string>(() =>
    scope?.province_code ? scope.province_code.padStart(2, '0') : ''
  )
  const [mapDrillKabCode, setMapDrillKabCode] = useState<string>(() =>
    scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : ''
  )

  const [tableSearch, setTableSearch] = useState('')
  const [sortCol, setSortCol] = useState<SortCol>('pctNotifikasi')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [detailTarget, setDetailTarget] = useState<RegionRow | null>(null)
  const [detailRows, setDetailRows] = useState<DetailReportRow[]>([])
  const [detailTotal, setDetailTotal] = useState(0)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  useEffect(() => {
    if (!lockedProv && !lockedKab) return
    setDraft((prev) => ({
      ...prev,
      level: lockedKab ? 'kabkota' : 'provinsi',
      provinsi: lockedProv || prev.provinsi,
      kabkota: lockedKab || prev.kabkota,
    }))
  }, [lockedProv, lockedKab])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      peFetch<{ data?: { id: number; name: string; code?: string }[] }>('/api/v1/master/provinces'),
      peFetch<{ penyakit?: { value: string; label: string }[] }>('/api/v1/analisa/opsi?sumber=ebs'),
    ]).then(([provRes, opsiRes]) => {
      if (!active) return
      if (provRes.status === 'fulfilled' && Array.isArray(provRes.value?.data)) {
        setProvinces(
          provRes.value.data.map((p) => ({
            value: String(p.id),
            label: p.name,
            code: p.code ? String(p.code).replace(/\D/g, '').padStart(2, '0') : undefined,
          }))
        )
      }
      if (opsiRes.status === 'fulfilled' && Array.isArray(opsiRes.value?.penyakit)) {
        const list: SelectOpt[] = [{ label: 'Semua', value: '' }]
        const seen = new Set<string>([''])
        for (const item of opsiRes.value.penyakit) {
          const val = String(item.value || '').trim()
          const lbl = String(item.label || val).trim()
          if (!val || seen.has(val)) continue
          seen.add(val)
          list.push({ value: val, label: lbl })
        }
        setDiseaseOpts(list)
      }
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!draft.provinsi) {
      setKabkotaList([])
      return () => {
        active = false
      }
    }
    peFetch<{ data?: { id: number; name: string; code?: string }[] }>(
      `/api/v1/master/kabkota?province_id=${encodeURIComponent(draft.provinsi)}`
    )
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.data) ? res.data : []
        setKabkotaList(
          list.map((k) => ({
            value: String(k.id),
            label: k.name,
            code: k.code ? String(k.code).replace(/\D/g, '').padStart(4, '0') : undefined,
          }))
        )
      })
      .catch(() => {
        if (active) setKabkotaList([])
      })
    return () => {
      active = false
    }
  }, [draft.provinsi])

  const loadData = useCallback(
    async (f: FilterState) => {
      setLoading(true)
      setError(null)
      try {
        const qs = new URLSearchParams({
          mode: f.mode,
          tahun: String(f.tahun),
          minggu: f.minggu,
          t3_mode: f.t3Mode,
          level: lockedKab ? 'kabkota' : lockedProv ? 'provinsi' : f.level,
          sumber: f.sumber,
        })
        if (f.mode === 'tanggal' && f.tgl1 && f.tgl2) {
          qs.set('tgl1', f.tgl1)
          qs.set('tgl2', f.tgl2)
        }
        if (f.mode === 'rentang' && f.mingguAkhir !== 'auto') qs.set('minggu_akhir', f.mingguAkhir)
        if (f.mode === 'bulan') qs.set('bulan', f.bulan)
        if (f.penyakit) qs.set('penyakit', f.penyakit)
        const p = lockedProv || (f.level !== 'nasional' ? f.provinsi : '')
        const k = lockedKab || (f.level === 'kabkota' ? f.kabkota : '')
        if (p) qs.set('prov', p)
        if (k) qs.set('kab', k)

        const res = await fetch(`${PUBLIC_BASE_PATH}/api/ebs-717?${qs.toString()}`, {
          cache: 'no-store',
          credentials: 'same-origin',
        })
        const json = (await res.json().catch(() => null)) as Ebs717Response | null
        if (!res.ok || !json?.success) {
          throw new Error((json as any)?.error || `Gagal memuat Analisa Kinerja EBS (HTTP ${res.status})`)
        }
        setData(json)
        setDraft((prev) => {
          const next = { ...prev }
          if (f.minggu === 'auto' && json.period?.resolvedMinggu) {
            const rm = String(json.period.resolvedMinggu)
            next.minggu = rm
            next.mingguAkhir = rm
          }
          if (json.period?.tgl1 && json.period?.tgl2 && f.mode !== 'tanggal') {
            next.tgl1 = json.period.tgl1
            next.tgl2 = json.period.tgl2
          }
          return next
        })
      } catch (err: any) {
        setError(err?.message || 'Data Analisa Kinerja EBS WHO 7-1-7 belum dapat dimuat.')
      } finally {
        setLoading(false)
      }
    },
    [lockedProv, lockedKab]
  )

  useEffect(() => {
    loadData(draft)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockedProv, lockedKab])

  // Sync map drilldown code with account scope or active province filter
  useEffect(() => {
    if (scope?.province_code) {
      setMapDrillProvCode(scope.province_code.padStart(2, '0'))
    } else if (draft.level !== 'nasional' && draft.provinsi) {
      const match = provinces.find((p) => p.value === draft.provinsi)
      if (match?.code) setMapDrillProvCode(match.code)
    }
    if (scope?.kemendagri_code) {
      setMapDrillKabCode(scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0'))
    }
  }, [scope?.province_code, scope?.kemendagri_code, draft.level, draft.provinsi, provinces])

  const activeMapProvCode = useMemo(() => {
    if (scope?.province_code) return scope.province_code.padStart(2, '0')
    if (mapDrillProvCode) return mapDrillProvCode
    if (draft.level !== 'nasional' && draft.provinsi) {
      const m = provinces.find((p) => p.value === draft.provinsi)
      if (m?.code) return m.code
    }
    return ''
  }, [scope?.province_code, mapDrillProvCode, draft.level, draft.provinsi, provinces])

  const activeMapProvId = useMemo(() => {
    if (lockedProv) return lockedProv
    if (activeMapProvCode) {
      const m = provinces.find((p) => p.code === activeMapProvCode)
      if (m?.value) return m.value
    }
    if (draft.level !== 'nasional' && draft.provinsi) return draft.provinsi
    return ''
  }, [lockedProv, activeMapProvCode, provinces, draft.level, draft.provinsi])

  const activeMapProvName = useMemo(() => {
    if (scope?.province_name) return scope.province_name
    if (activeMapProvCode) {
      const m = provinces.find((p) => p.code === activeMapProvCode)
      if (m?.label) return m.label
    }
    if (draft.level !== 'nasional' && draft.provinsi) {
      const m = provinces.find((p) => p.value === draft.provinsi)
      if (m?.label) return m.label
    }
    return ''
  }, [scope?.province_name, activeMapProvCode, provinces, draft.level, draft.provinsi])

  // Load live EBS spatial summary & epidemic curve for Trend KPI Cards + Map Layer
  useEffect(() => {
    let active = true
    setSpasialLoading(true)
    const yr = data?.period?.tahun || draft.tahun || 2026
    const endW =
      draft.mode === 'tahun'
        ? 48
        : Math.max(8, Math.min(52, data?.period?.ew || data?.period?.resolvedMinggu || 48))

    const qs = new URLSearchParams({
      sumber: 'ebs',
      sy: String(yr),
      ey: String(yr),
      sw: '1',
      ew: String(endW),
    })
    if (activeMapProvId) qs.set('prov', activeMapProvId)
    else if (activeMapProvCode) qs.set('prov', activeMapProvCode)

    peFetch<SpasialResp>(`/api/v1/analisa/spasial?${qs.toString()}`)
      .then((res) => {
        if (!active) return
        if (res && typeof res === 'object' && Array.isArray(res.wilayah)) {
          setSpasialData(res)
        } else {
          setSpasialData(null)
        }
      })
      .catch(() => {
        if (active) setSpasialData(null)
      })
      .finally(() => {
        if (active) setSpasialLoading(false)
      })

    return () => {
      active = false
    }
  }, [
    draft.tahun,
    draft.mode,
    data?.period?.tahun,
    data?.period?.ew,
    data?.period?.resolvedMinggu,
    activeMapProvId,
    activeMapProvCode,
  ])

  const ebsTrendKpiCards = useMemo<TrendKpiItem[]>(() => {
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

    const weeklyLaporan: SparkPoint[] = weeksMeta.map((wm, idx) => {
      let sumL = 0
      for (const w of wilayahList) sumL += Number(w.seri?.l?.[idx] || 0)
      return { label: wm.label || `M${idx + 1}`, value: sumL }
    })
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

    const lapTrend = buildSeriesTrend(
      weeklyLaporan.some((x) => x.value > 0) ? weeklyLaporan : kasusSeries,
      r.chg?.laporan,
    )
    const kasusTrend = buildSeriesTrend(kasusSeries, r.chg?.kasus)
    const alertTrend = buildSeriesTrend(alertSeries, r.chg?.alert)
    const klbTrend = buildSeriesTrend(klbSeries, r.chg?.klb)
    const kematianTrend = buildSeriesTrend(kematianSeries, r.chg?.kematian)

    const activeWilayahCount = wilayahList.filter(
      (w) => (w.laporan || 0) > 0 || (w.kasus || 0) > 0,
    ).length
    const cfrPct = Number(r.cfr ?? 0)

    return [
      {
        id: 'ebs-laporan',
        label: 'Total Laporan EBS',
        value: Number(r.laporan ?? data?.totalLaporan ?? 0),
        unit: 'laporan',
        icon: FileCheck2,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: `${fmtKpiNumber(activeWilayahCount)} wilayah`,
        ...lapTrend,
      },
      {
        id: 'ebs-kasus',
        label: 'Total Kasus EBS',
        value: Number(r.kasus ?? 0),
        unit: 'kasus',
        icon: Activity,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtKpiNumber(Number(r.unit || 0))} unit`,
        ...kasusTrend,
      },
      {
        id: 'ebs-alert',
        label: 'Sinyal / Alert EBS',
        value: Number(r.alert ?? 0),
        unit: 'sinyal',
        icon: AlertTriangle,
        iconBg: '#fff3e0',
        iconColor: '#d97706',
        extraNote: 'Sinyal kejadian',
        ...alertTrend,
      },
      {
        id: 'ebs-klb',
        label: 'Kejadian Berstatus KLB',
        value: Number(r.klb ?? 0),
        unit: 'KLB',
        icon: ShieldAlert,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: 'Kriteria KLB',
        ...klbTrend,
      },
      {
        id: 'ebs-kematian',
        label: 'Kematian EBS',
        value: Number(r.kematian ?? 0),
        unit: 'kasus',
        icon: HeartPulse,
        iconBg: '#f1f2f3',
        iconColor: '#4a4f53',
        extraNote: `CFR ${cfrPct.toFixed(2)}%`,
        ...kematianTrend,
      },
    ]
  }, [spasialData, data?.totalLaporan])

  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (draft.t3Mode !== 'pe') n += 1
    if (!lockedProv && !lockedKab && draft.level !== 'nasional') n += 1
    if (!lockedProv && draft.provinsi) n += 1
    if (!lockedKab && draft.kabkota) n += 1
    return n
  }, [draft.t3Mode, draft.level, draft.provinsi, draft.kabkota, lockedProv, lockedKab])

  const ebsPeriodSummaryLabel = useMemo(() => {
    if (data?.period?.tgl1 && data?.period?.tgl2) {
      return `M${data.period.sw}${data.period.ew !== data.period.sw ? `–M${data.period.ew}` : ''} ${data.period.tahun}`
    }
    return `Tahun ${draft.tahun}`
  }, [data?.period, draft.tahun])

  const activeDiseaseLabel = useMemo(() => {
    if (!draft.penyakit) return 'Semua Penyakit'
    return diseaseOpts.find((d) => d.value === draft.penyakit)?.label || draft.penyakit
  }, [draft.penyakit, diseaseOpts])

  const handleMapSelectProvince = useCallback(
    (provCode: string) => {
      if (lockedProv) return
      const clean = provCode.padStart(2, '0')
      setMapDrillProvCode(clean)
      setMapDrillKabCode('')
      const m = provinces.find((p) => p.code === clean)
      if (m) {
        const next: FilterState = {
          ...draft,
          level: 'provinsi',
          provinsi: m.value,
          kabkota: '',
        }
        setDraft(next)
        void loadData(next)
      }
    },
    [lockedProv, provinces, draft, loadData],
  )

  const handleMapResetNational = useCallback(() => {
    if (lockedProv) return
    setMapDrillProvCode('')
    setMapDrillKabCode('')
    const next: FilterState = {
      ...draft,
      level: 'nasional',
      provinsi: '',
      kabkota: '',
    }
    setDraft(next)
    void loadData(next)
  }, [lockedProv, draft, loadData])

  const handleApply = () => {
    loadData(draft)
  }

  const handleReset = () => {
    const next: FilterState = {
      mode: 'minggu',
      tgl1: '2026-01-01',
      tgl2: '2026-12-31',
      minggu: 'auto',
      mingguAkhir: 'auto',
      bulan: '4',
      tahun: 2026,
      t3Mode: 'pe',
      penyakit: '',
      level: lockedKab ? 'kabkota' : lockedProv ? 'provinsi' : 'nasional',
      provinsi: lockedProv,
      kabkota: lockedKab,
      sumber: 'semua_ebs',
    }
    setDraft(next)
    setTableSearch('')
    loadData(next)
  }

  const handleRowClick = async (row: RegionRow) => {
    setDetailTarget(row)
    setDetailRows([])
    setDetailTotal(0)
    setDetailLoading(true)
    setDetailError(null)
    try {
      const p = data?.period
      const qs = new URLSearchParams({
        mode: p ? 'rentang' : draft.mode,
        tahun: String(p?.tahun || draft.tahun),
        minggu: String(p?.sw || (draft.minggu === 'auto' ? 12 : draft.minggu)),
        minggu_akhir: String(p?.ew || (draft.minggu === 'auto' ? 12 : draft.minggu)),
        level: data?.appliedLevel || draft.level,
        detail_key: row.key,
        detail_label: row.wilayah,
      })
      if (data?.appliedProv) qs.set('prov', data.appliedProv)
      if (data?.appliedKab) qs.set('kab', data.appliedKab)
      if (draft.penyakit) qs.set('penyakit', draft.penyakit)

      const res = await fetch(`${PUBLIC_BASE_PATH}/api/ebs-717?${qs.toString()}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'Detail laporan wilayah gagal dimuat.')
      }
      setDetailRows(Array.isArray(json.detail?.rows) ? json.detail.rows : [])
      setDetailTotal(Number(json.detail?.total || 0))
    } catch (err: any) {
      setDetailError(err?.message || 'Detail laporan belum tersedia.')
    } finally {
      setDetailLoading(false)
    }
  }

  const handleExportCsv = () => {
    if (!data?.rows?.length) return
    const headers = [
      'Wilayah',
      'Total Laporan',
      '% Deteksi',
      '% Notifikasi',
      '% Respon',
      '% 7-1-7 Lengkap',
    ]
    const esc = (v: string | number) => {
      const s = String(v ?? '')
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const lines = [
      headers.join(','),
      ...sortedRows.map((r) =>
        [
          esc(r.wilayah),
          r.totalLaporan,
          esc(fmtPct(r.pctDeteksi)),
          esc(fmtPct(r.pctNotifikasi)),
          esc(fmtPct(r.pctRespon)),
          esc(fmtPct(r.pctLengkap)),
        ].join(',')
      ),
    ]
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `analisa-kinerja-ebs-717-${data.period?.tgl1 || draft.tahun}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const yearOptions = useMemo<SelectOpt[]>(() => {
    const maxY = Math.max(2026, new Date().getFullYear())
    const arr: SelectOpt[] = []
    for (let y = 2024; y <= maxY; y += 1) arr.push({ label: String(y), value: String(y) })
    return arr
  }, [])

  const weekOptions = useMemo<SelectOpt[]>(() => {
    const maxW = getWeeksInYear(draft.tahun)
    const availSet = new Set(data?.period?.availableWeeks || [])
    return Array.from({ length: maxW }, (_, i) => {
      const w = i + 1
      const hasData = availSet.has(w)
      return {
        value: String(w),
        label: hasData && !data?.preview_mode ? `Minggu ${w} (ada data)` : `Minggu ${w}`,
      }
    })
  }, [draft.tahun, data?.period?.availableWeeks, data?.preview_mode])

  const levelOptions = useMemo<SelectOpt[]>(() => {
    if (lockedKab) return [{ label: `Kab/Kota (${scope?.kabkota_name || 'Terbatas'})`, value: 'kabkota' }]
    if (lockedProv) return [{ label: `Provinsi (${scope?.province_name || 'Terbatas'})`, value: 'provinsi' }]
    return [
      { label: 'Nasional', value: 'nasional' },
      { label: 'Provinsi', value: 'provinsi' },
      { label: 'Kab/Kota', value: 'kabkota' },
    ]
  }, [lockedProv, lockedKab, scope?.province_name, scope?.kabkota_name])

  const activeT3Meta = T3_OPTIONS.find((o) => o.value === draft.t3Mode) || T3_OPTIONS[0]

  const toggleSort = (col: SortCol) => {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(col)
      setSortDir(col === 'wilayah' ? 'asc' : 'desc')
    }
  }

  const sortedRows = useMemo(() => {
    const list = data?.rows || []
    const q = tableSearch.trim().toLowerCase()
    const filtered = q
      ? list.filter((r) => r.wilayah.toLowerCase().includes(q))
      : [...list]

    const mult = sortDir === 'asc' ? 1 : -1
    filtered.sort((a, b) => {
      if (sortCol === 'wilayah') return a.wilayah.localeCompare(b.wilayah, 'id') * mult
      const va = a[sortCol] ?? -1
      const vb = b[sortCol] ?? -1
      if (va !== vb) return (va - vb) * mult
      return b.totalLaporan - a.totalLaporan
    })
    return filtered
  }, [data?.rows, tableSearch, sortCol, sortDir])

  const chartRows = useMemo(() => {
    const list = data?.rows || []
    if (data?.chartKind === 'duration') {
      return [...list]
        .filter((r) => r.totalLaporan > 0)
        .map((r) => {
          const t1 = r.t1Mean ?? 0
          const t2 = r.t2Mean ?? 0
          const t3 = r.t3Mean ?? 0
          return {
            name: `${r.wilayah} (n=${r.totalLaporan})`,
            wilayah: r.wilayah,
            totalLaporan: r.totalLaporan,
            pctLengkap: r.pctLengkap,
            t1,
            t2,
            t3,
            totalDays: Number((t1 + t2 + t3).toFixed(1)),
          }
        })
        .sort((a, b) => a.totalDays - b.totalDays || a.totalLaporan - b.totalLaporan)
    }

    return [...list]
      .filter((r) => r.totalLaporan > 0)
      .map((r) => {
        const total = Math.max(1, r.totalLaporan)
        const pctCepat = Number(((r.responCepatCount / total) * 100).toFixed(1))
        const pctLambat = Number(((r.responLambatCount / total) * 100).toFixed(1))
        const pctBelum = Number(Math.max(0, 100 - pctCepat - pctLambat).toFixed(1))
        return {
          name: `${r.wilayah} (n=${r.totalLaporan})`,
          wilayah: r.wilayah,
          totalLaporan: r.totalLaporan,
          responCepatCount: r.responCepatCount,
          responLambatCount: r.responLambatCount,
          belumResponCount: r.belumResponCount,
          pctCepat,
          pctLambat,
          pctBelum,
        }
      })
      .sort((a, b) => b.pctCepat - a.pctCepat || b.totalLaporan - a.totalLaporan)
  }, [data?.rows, data?.chartKind])

  const renderSortIcon = (col: SortCol) => {
    if (sortCol !== col) return <ArrowUpDown className="ml-1 inline h-3 w-3 opacity-45" />
    return sortDir === 'asc' ? (
      <ArrowUp className="ml-1 inline h-3 w-3 text-[#0d6b67]" />
    ) : (
      <ArrowDown className="ml-1 inline h-3 w-3 text-[#0d6b67]" />
    )
  }

  return (
    <div className="space-y-6" data-testid="dashboard-ebs-view">
      {/* Compact & Collapsible Filter Card — SATUSEHAT Design System */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder={filterOpen}
        data-testid="ebs-filter-card"
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Analisa Kinerja EBS — WHO 7-1-7
                </TtdkText>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {ebsPeriodSummaryLabel}
                </TtdkBadge>
                {!filterOpen && (
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    {activeDiseaseLabel} · {activeMapProvName || 'Nasional'}
                  </TtdkBadge>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Mengukur kecepatan Deteksi (≤7 hari), Notifikasi (≤1 hari), dan Respon (≤7 hari) laporan EBS (form_ebs_new).
              </p>
            </div>
          </div>
        }
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, sumber: 'semua_ebs' as SumberEvaluasi }
                  setDraft(next)
                  loadData(next)
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  draft.sumber === 'semua_ebs'
                    ? 'bg-[#16b3ac] text-white'
                    : 'text-[#62686f] hover:text-[#141313]'
                }`}
              >
                Semua EBS SKDR
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = { ...draft, sumber: 'form_ebs_zoonosis' as SumberEvaluasi }
                  setDraft(next)
                  loadData(next)
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  draft.sumber === 'form_ebs_zoonosis'
                    ? 'bg-[#16b3ac] text-white'
                    : 'text-[#62686f] hover:text-[#141313]'
                }`}
              >
                WHO 7-1-7 Form EBS
              </button>
            </div>

            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={() => setFilterOpen((v) => !v)}
              data-testid="ebs-filter-toggle"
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
          </div>
        }
      >
        {filterOpen ? (
          <div className="space-y-3.5">
            {/* Compact Primary Filter Row (Mode, Periode/Rentang Tanggal, Tahun, Penyakit) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <TtdkSelectbox
                label="Mode Periode"
                size="sm"
                rounded="md"
                block
                options={MODE_OPTIONS}
                value={draft.mode}
                onChange={(v: any) => {
                  const nextMode = (v as FilterMode) || 'minggu'
                  setDraft((prev) => {
                    if (nextMode === 'tahun') {
                      return {
                        ...prev,
                        mode: nextMode,
                        tgl1: `${prev.tahun}-01-01`,
                        tgl2: `${prev.tahun}-12-31`,
                      }
                    }
                    if (nextMode === 'bulan') {
                      const m = Math.max(1, Math.min(12, Number(prev.bulan) || 4))
                      const lastDay = new Date(prev.tahun, m, 0).getDate()
                      return {
                        ...prev,
                        mode: nextMode,
                        tgl1: `${prev.tahun}-${String(m).padStart(2, '0')}-01`,
                        tgl2: `${prev.tahun}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
                      }
                    }
                    if (nextMode === 'minggu' && prev.minggu !== 'auto') {
                      const rng = getEpiWeekDateRange(prev.tahun, Number(prev.minggu) || 12)
                      return {
                        ...prev,
                        mode: nextMode,
                        tgl1: rng.startIso,
                        tgl2: rng.endIso,
                      }
                    }
                    return { ...prev, mode: nextMode }
                  })
                }}
              />

              {/* Rentang Tanggal (Range Date — always accessible in primary filter bar) */}
              <div className="ttdk-form-item sm:col-span-2 lg:col-span-2" data-testid="ebs-date-range">
                <label className="ttdk-form-label">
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
                            value={draft.tgl1}
                            max={draft.tgl2}
                            onValueChange={(val: unknown) => {
                              const nextFrom = normalizeCalendarDate(val, draft.tgl1)
                              setDraft((prev) => ({
                                ...prev,
                                mode: 'tanggal',
                                tgl1: nextFrom,
                                tgl2: nextFrom > prev.tgl2 ? nextFrom : prev.tgl2,
                                tahun: Number(nextFrom.slice(0, 4)) || prev.tahun,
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
                          aria-label="Tanggal Mulai EBS"
                          placeholder="DD-MM-YYYY"
                          value={formatDisplayDate(draft.tgl1)}
                          iconRight={<Calendar className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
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
                            value={draft.tgl2}
                            min={draft.tgl1}
                            onValueChange={(val: unknown) => {
                              const nextTo = normalizeCalendarDate(val, draft.tgl2)
                              setDraft((prev) => ({
                                ...prev,
                                mode: 'tanggal',
                                tgl2: nextTo,
                                tgl1: nextTo < prev.tgl1 ? nextTo : prev.tgl1,
                                tahun: Number(nextTo.slice(0, 4)) || prev.tahun,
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
                          aria-label="Tanggal Akhir EBS"
                          placeholder="DD-MM-YYYY"
                          value={formatDisplayDate(draft.tgl2)}
                          iconRight={<Calendar className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />}
                        />
                      </div>
                    </TtdkPopover>
                  </div>
                </div>
              </div>

              {draft.mode === 'minggu' && (
                <TtdkSelectbox
                  label="Minggu Epidemiologi"
                  size="sm"
                  rounded="md"
                  searchable
                  block
                  options={weekOptions}
                  value={draft.minggu === 'auto' ? String(data?.period?.resolvedMinggu || 12) : draft.minggu}
                  onChange={(v: any) => {
                    const wk = Number(v) || 12
                    const rng = getEpiWeekDateRange(draft.tahun, wk)
                    setDraft((prev) => ({
                      ...prev,
                      minggu: String(wk),
                      tgl1: rng.startIso,
                      tgl2: rng.endIso,
                    }))
                  }}
                />
              )}

              {draft.mode === 'rentang' && (
                <div className="grid grid-cols-2 gap-2">
                  <TtdkSelectbox
                    label="Minggu Awal"
                    size="sm"
                    rounded="md"
                    searchable
                    block
                    options={weekOptions}
                    value={draft.minggu === 'auto' ? String(data?.period?.sw || 1) : draft.minggu}
                    onChange={(v: any) => {
                      const wk = Number(v) || 1
                      const rng = getEpiWeekDateRange(draft.tahun, wk)
                      setDraft((prev) => ({
                        ...prev,
                        minggu: String(wk),
                        tgl1: rng.startIso,
                      }))
                    }}
                  />
                  <TtdkSelectbox
                    label="Minggu Akhir"
                    size="sm"
                    rounded="md"
                    searchable
                    block
                    options={weekOptions}
                    value={
                      draft.mingguAkhir === 'auto'
                        ? String(data?.period?.ew || 12)
                        : draft.mingguAkhir
                    }
                    onChange={(v: any) => {
                      const wk = Number(v) || 12
                      const rng = getEpiWeekDateRange(draft.tahun, wk)
                      setDraft((prev) => ({
                        ...prev,
                        mingguAkhir: String(wk),
                        tgl2: rng.endIso,
                      }))
                    }}
                  />
                </div>
              )}

              {draft.mode === 'bulan' && (
                <TtdkSelectbox
                  label="Bulan"
                  size="sm"
                  rounded="md"
                  block
                  options={MONTH_OPTIONS}
                  value={draft.bulan}
                  onChange={(v: any) => {
                    const m = Math.max(1, Math.min(12, Number(v) || 4))
                    const lastDay = new Date(draft.tahun, m, 0).getDate()
                    setDraft((prev) => ({
                      ...prev,
                      bulan: String(m),
                      tgl1: `${prev.tahun}-${String(m).padStart(2, '0')}-01`,
                      tgl2: `${prev.tahun}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
                    }))
                  }}
                />
              )}

              {(draft.mode === 'tanggal' || draft.mode === 'tahun') && (
                <TtdkSelectbox
                  label="Tahun"
                  size="sm"
                  rounded="md"
                  block
                  options={yearOptions}
                  value={String(draft.tahun)}
                  onChange={(v: any) => {
                    const yr = Number(v) || 2026
                    setDraft((prev) => ({
                      ...prev,
                      tahun: yr,
                      minggu: 'auto',
                      mingguAkhir: 'auto',
                      tgl1: `${yr}-${prev.tgl1.slice(5) || '01-01'}`,
                      tgl2: `${yr}-${prev.tgl2.slice(5) || '12-31'}`,
                    }))
                  }}
                />
              )}

              <TtdkSelectbox
                label="Penyakit / Rumor"
                size="sm"
                rounded="md"
                searchable
                block
                options={diseaseOpts}
                value={draft.penyakit}
                onChange={(v: any) => setDraft((prev) => ({ ...prev, penyakit: String(v || '') }))}
              />
            </div>

            {/* Expandable Advanced Filter Section */}
            {showMoreFilters && (
              <div
                className="space-y-3 rounded-xl border border-[#e4e5e7] bg-[#f9fafb] p-3.5"
                data-testid="ebs-advanced-filters"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {draft.mode !== 'tanggal' && draft.mode !== 'tahun' && (
                    <TtdkSelectbox
                      label="Tahun"
                      size="sm"
                      rounded="md"
                      block
                      options={yearOptions}
                      value={String(draft.tahun)}
                      onChange={(v: any) => {
                        const yr = Number(v) || 2026
                        setDraft((prev) => ({
                          ...prev,
                          tahun: yr,
                          minggu: 'auto',
                          mingguAkhir: 'auto',
                        }))
                      }}
                    />
                  )}
                  <TtdkSelectbox
                    label="T3 Respon"
                    size="sm"
                    rounded="md"
                    block
                    options={T3_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
                    value={draft.t3Mode}
                    onChange={(v: any) =>
                      setDraft((prev) => ({ ...prev, t3Mode: (v as T3Mode) || 'pe' }))
                    }
                  />

                  <TtdkSelectbox
                    label="Level Wilayah"
                    size="sm"
                    rounded="md"
                    block
                    disabled={Boolean(lockedProv || lockedKab)}
                    options={levelOptions}
                    value={draft.level}
                    onChange={(v: any) => {
                      const lv = (v as GeoLevel) || 'nasional'
                      setDraft((prev) => ({
                        ...prev,
                        level: lv,
                        provinsi: lv === 'nasional' ? '' : prev.provinsi,
                        kabkota: lv !== 'kabkota' ? '' : prev.kabkota,
                      }))
                      if (lv === 'nasional' && !lockedProv) {
                        setMapDrillProvCode('')
                        setMapDrillKabCode('')
                      }
                    }}
                  />

                  {!lockedProv && draft.level !== 'nasional' && (
                    <TtdkSelectbox
                      label="Provinsi"
                      size="sm"
                      rounded="md"
                      searchable
                      block
                      placeholder="Pilih Provinsi..."
                      options={provinces}
                      value={draft.provinsi}
                      onChange={(v: any) =>
                        setDraft((prev) => ({ ...prev, provinsi: String(v || ''), kabkota: '' }))
                      }
                    />
                  )}

                  {!lockedKab && draft.level === 'kabkota' && (
                    <TtdkSelectbox
                      label="Kab/Kota"
                      size="sm"
                      rounded="md"
                      searchable
                      block
                      placeholder="Pilih Kab/Kota..."
                      options={kabkotaList}
                      value={draft.kabkota}
                      onChange={(v: any) =>
                        setDraft((prev) => ({ ...prev, kabkota: String(v || '') }))
                      }
                    />
                  )}
                </div>

                <TtdkAlert variant="info" appearance="soft" title="Definisi Perhitungan T3">
                  <div className="text-xs">
                    <span>{activeT3Meta.desc}</span>
                  </div>
                </TtdkAlert>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0f2] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  loading={loading}
                  onClick={handleApply}
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  data-testid="ebs-apply-btn"
                >
                  Tampilkan
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={handleReset}
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Reset
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  disabled={!data?.rows?.length}
                  onClick={handleExportCsv}
                  iconLeft={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                  data-testid="ebs-export-btn"
                >
                  Export CSV
                </TtdkButton>

                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  data-testid="ebs-more-filters-toggle"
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

              {data?.period && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#62686f]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#141313]">
                    <Calendar className="h-3.5 w-3.5 text-[#0d6b67]" aria-hidden="true" />
                    Periode: <strong className="tabular-nums">{data.period.tgl1}</strong> s/d{' '}
                    <strong className="tabular-nums">{data.period.tgl2}</strong>
                  </span>
                  <span className="text-[#c9cbc8]">|</span>
                  <span>
                    Total Laporan EBS:{' '}
                    <strong className="font-bold tabular-nums text-[#141313]">
                      {fmtInt(data.totalLaporan)}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {data?.sourceNote && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] px-3.5 py-2 text-xs text-[#4a4f53]">
                <span className="flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#0d6b67]" aria-hidden="true" />
                  {data.sourceNote}
                </span>
                {data?.zoonosis717?.total && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...draft, sumber: 'form_ebs_zoonosis' as SumberEvaluasi }
                      setDraft(next)
                      loadData(next)
                    }}
                    className="font-semibold text-[#0d6b67] hover:underline"
                  >
                    Lihat WHO 7-1-7 Form EBS Zoonosis ({fmtPct(data.zoonosis717.total.t1?.pct)} Deteksi ·{' '}
                    {fmtPct(data.zoonosis717.total.c717?.pct)} 7-1-7 Lengkap) →
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#62686f]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#141313]">Filter aktif:</span>
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                {ebsPeriodSummaryLabel}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {activeDiseaseLabel}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                T3: {activeT3Meta.label}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                Wilayah: {activeMapProvName || 'Nasional'}
              </TtdkBadge>
            </div>
            {data?.period && (
              <span>
                Total Laporan EBS:{' '}
                <strong className="font-bold tabular-nums text-[#141313]">
                  {fmtInt(data.totalLaporan)}
                </strong>
              </span>
            )}
          </div>
        )}
      </TtdkCard>

      {error && <ErrorState message={error} onRetry={handleApply} />}

      {/* KPI Cards Section 1: Ringkasan Indikator Surveilans EBS dengan Tren Periode Sebelumnya */}
      <section className="space-y-3" data-testid="ebs-trend-kpi-cards">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              Ringkasan Indikator Surveilans EBS
            </TtdkText>
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
              {ebsPeriodSummaryLabel}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Cakupan: <strong className="font-semibold text-[#141313]">{activeMapProvName || 'Seluruh Indonesia'}</strong> ·
            Perbandingan tren terhadap periode sebelumnya
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {ebsTrendKpiCards.map((item) => (
            <TrendKpiCard
              key={item.id}
              item={item}
              loading={spasialLoading && !spasialData}
              idPrefix="ebs-kpi"
            />
          ))}
        </div>
      </section>

      {/* KPI Cards Section 2 (Preserved 100%): 4 KPI Cards WHO 7-1-7 Framework */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              Capaian Kinerja WHO 7-1-7
            </TtdkText>
            <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
              {draft.sumber === 'form_ebs_zoonosis' ? 'WHO 7-1-7 Form EBS' : 'Semua EBS SKDR'}
            </TtdkBadge>
          </div>
          <span className="text-xs text-[#62686f]">
            Target standar: Deteksi ≤7 hari · Notifikasi ≤1 hari · Respon ≤7 hari
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="ebs-717-kpis">
        {/* Card 1: 1. DETEKSI (<= 7 hari) */}
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="sm"
          loading={loading}
          className="border-t-4 border-t-[#3899fe] bg-white"
          data-testid="ebs-kpi-t1"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-[#1e81e8] uppercase">
                1. Deteksi (≤7 hari)
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#eaf4ff] text-[#1e81e8]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight tabular-nums text-[#141313]">
              {fmtPct(data?.kpis?.deteksi?.pct)}
            </div>
            <div className="text-xs font-medium text-[#4a4f53] tabular-nums">
              OK: <strong>{fmtInt(data?.kpis?.deteksi?.ok)}</strong> / Gagal:{' '}
              <strong>{fmtInt(data?.kpis?.deteksi?.gagal)}</strong> / N/A:{' '}
              <strong>{fmtInt(data?.kpis?.deteksi?.na)}</strong>
            </div>
            <div className="border-t border-[#eef0f2] pt-1.5 text-[11px] text-[#62686f] tabular-nums">
              {data?.kpis?.deteksi?.meanAll !== null && data?.kpis?.deteksi?.meanAll !== undefined
                ? `Rata-rata: All=${data.kpis.deteksi.meanAll} hari · OK=${data.kpis.deteksi.meanOk ?? '-'} hari · Gagal=${data.kpis.deteksi.meanGagal ?? '-'} hari`
                : 'Tanggal mulai gejala belum tersedia pada feed impor'}
            </div>
          </div>
        </TtdkCard>

        {/* Card 2: 2. NOTIFIKASI (<= 1 hari) */}
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="sm"
          loading={loading}
          className="border-t-4 border-t-[#f3a11e] bg-white"
          data-testid="ebs-kpi-t2"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-[#b45309] uppercase">
                2. Notifikasi (≤1 hari)
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#fff6e5] text-[#d97706]">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight tabular-nums text-[#141313]">
              {fmtPct(data?.kpis?.notifikasi?.pct)}
            </div>
            <div className="text-xs font-medium text-[#4a4f53] tabular-nums">
              OK: <strong>{fmtInt(data?.kpis?.notifikasi?.ok)}</strong> / Gagal:{' '}
              <strong>{fmtInt(data?.kpis?.notifikasi?.gagal)}</strong> / N/A:{' '}
              <strong>{fmtInt(data?.kpis?.notifikasi?.na)}</strong>
            </div>
            <div className="border-t border-[#eef0f2] pt-1.5 text-[11px] text-[#62686f] tabular-nums">
              {data?.kpis?.notifikasi?.meanOk !== null && data?.kpis?.notifikasi?.meanOk !== undefined
                ? `Rata-rata: All=${data.kpis.notifikasi.meanAll ?? '-'} hari · OK=${data.kpis.notifikasi.meanOk} hari · Gagal=${data.kpis.notifikasi.meanGagal ?? '-'} hari`
                : data?.kpis?.notifikasi?.medianDays !== null &&
                  data?.kpis?.notifikasi?.medianDays !== undefined
                ? `Median waktu notifikasi: ${data.kpis.notifikasi.medianDays} hari`
                : 'Laporan Discarded tidak masuk penyebut'}
            </div>
          </div>
        </TtdkCard>

        {/* Card 3: 3. RESPON (<= 7 hari) */}
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="sm"
          loading={loading}
          className="border-t-4 border-t-[#3fa70b] bg-white"
          data-testid="ebs-kpi-t3"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-[#2d8a06] uppercase">
                3. Respon (≤7 hari)
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf9e6] text-[#3fa70b]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight tabular-nums text-[#141313]">
              {fmtPct(data?.kpis?.respons?.pct)}
            </div>
            <div className="text-xs font-medium text-[#4a4f53] tabular-nums">
              OK: <strong>{fmtInt(data?.kpis?.respons?.ok)}</strong> / Gagal:{' '}
              <strong>{fmtInt(data?.kpis?.respons?.gagal)}</strong> / Belum:{' '}
              <strong>{fmtInt(data?.kpis?.respons?.belum ?? 0)}</strong>
            </div>
            <div className="border-t border-[#eef0f2] pt-1.5 text-[11px] text-[#62686f] tabular-nums">
              {data?.kpis?.respons?.meanOk !== null && data?.kpis?.respons?.meanOk !== undefined
                ? `Rata-rata: All=${data.kpis.respons.meanAll ?? '-'} hari · OK=${data.kpis.respons.meanOk} hari · Gagal=${data.kpis.respons.meanGagal ?? '-'} hari`
                : data?.kpis?.respons?.medianDays !== null &&
                  data?.kpis?.respons?.medianDays !== undefined
                ? `Median respon awal: ${data.kpis.respons.medianDays} hari`
                : 'Menunggu pencatatan respon/PE'}
            </div>
          </div>
        </TtdkCard>

        {/* Card 4: 7-1-7 LENGKAP (semua OK) */}
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="sm"
          loading={loading}
          className="border-t-4 border-t-[#16b3ac] bg-white"
          data-testid="ebs-kpi-complete"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-[#0d6b67] uppercase">
                7-1-7 Lengkap (Semua OK)
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight tabular-nums text-[#141313]">
              {fmtPct(data?.kpis?.lengkap?.pct)}
            </div>
            <div className="text-xs font-medium text-[#4a4f53] tabular-nums">
              OK: <strong>{fmtInt(data?.kpis?.lengkap?.ok)}</strong> / Gagal:{' '}
              <strong>{fmtInt(data?.kpis?.lengkap?.gagal)}</strong>
            </div>
            <div className="border-t border-[#eef0f2] pt-1.5 text-[11px] text-[#62686f]">
              Semua 3 target Deteksi + Notifikasi + Respon terpenuhi
            </div>
          </div>
        </TtdkCard>
        </div>
      </section>

      {/* Interactive 3-Pane Map Layer EBS (Ringkasan | Hotspot | Detail wilayah + Pengaturan Peta) */}
      <EbsMapSection
        spasialData={spasialData}
        loading={spasialLoading}
        selectedProvCode={activeMapProvCode}
        selectedKabCode={mapDrillKabCode}
        selectedProvName={activeMapProvName}
        lockedProv={Boolean(lockedProv)}
        periodLabel={ebsPeriodSummaryLabel}
        diseaseLabel={activeDiseaseLabel}
        onSelectProvinceCode={handleMapSelectProvince}
        onSelectKabkotaCode={setMapDrillKabCode}
        onResetNational={handleMapResetNational}
      />

      {/* Table: Rekap Per Wilayah */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder
        data-testid="ebs-rekap-card"
        title={
          <div className="flex flex-wrap items-center gap-2">
            <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
              Rekap Per {data?.levelLabel || 'Wilayah'}
            </TtdkText>
            <span className="text-xs font-normal text-[#62686f]">
              (klik baris untuk lihat detail laporan)
            </span>
          </div>
        }
        extra={
          <div className="w-60">
            <TtdkInput
              size="sm"
              rounded="md"
              placeholder={`Cari ${data?.levelLabel?.toLowerCase() || 'wilayah'}...`}
              value={tableSearch}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTableSearch(e.target.value)}
              iconLeft={<Search className="h-3.5 w-3.5 text-[#62686f]" />}
              iconRight={
                tableSearch ? (
                  <button
                    type="button"
                    aria-label="Hapus pencarian wilayah"
                    onClick={() => setTableSearch('')}
                    className="inline-flex text-[#62686f] hover:text-[#141313]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>
        }
      >
        {loading ? (
          <SkeletonChart />
        ) : sortedRows.length === 0 ? (
          <SatusehatEmpty
            icon={<FileText className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
            title="Belum ada laporan EBS pada periode/filter ini"
            description="Pilih minggu/tahun yang memiliki laporan atau ubah cakupan filter di atas."
          />
        ) : (
          <div className="max-h-[460px] overflow-auto rounded-lg border border-[#e4e5e7]">
            <TtdkTable>
              <TtdkTableHeader>
                <TtdkTableRow>
                  <TtdkTableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort('wilayah')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                    >
                      {data?.levelLabel || 'Wilayah'}
                      {renderSortIcon('wilayah')}
                    </button>
                  </TtdkTableHead>
                  <TtdkTableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('totalLaporan')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                    >
                      Total Laporan
                      {renderSortIcon('totalLaporan')}
                    </button>
                  </TtdkTableHead>
                  <TtdkTableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('pctDeteksi')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                    >
                      % Deteksi
                      {renderSortIcon('pctDeteksi')}
                    </button>
                  </TtdkTableHead>
                  <TtdkTableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('pctNotifikasi')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                    >
                      % Notifikasi
                      {renderSortIcon('pctNotifikasi')}
                    </button>
                  </TtdkTableHead>
                  <TtdkTableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('pctRespon')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                      title={
                        data?.chartKind === 'respon_share'
                          ? 'Persentase respon ≤24 jam dari laporan yang telah diperbarui'
                          : 'Persentase respon ≤7 hari'
                      }
                    >
                      {data?.chartKind === 'respon_share' ? '% Respon (≤24j)' : '% Respon'}
                      {renderSortIcon('pctRespon')}
                    </button>
                  </TtdkTableHead>
                  <TtdkTableHead className="text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('pctLengkap')}
                      className="inline-flex items-center font-semibold text-[#141313]"
                    >
                      % 7-1-7 Lengkap
                      {renderSortIcon('pctLengkap')}
                    </button>
                  </TtdkTableHead>
                </TtdkTableRow>
              </TtdkTableHeader>
              <TtdkTableBody>
                {sortedRows.map((row) => (
                  <TtdkTableRow
                    key={row.key}
                    onClick={() => handleRowClick(row)}
                    className="cursor-pointer transition hover:bg-[#f0fcfb]"
                    data-testid={`ebs-wilayah-row-${row.key}`}
                  >
                    <TtdkTableCell className="font-semibold text-[#141313]">
                      {row.wilayah}
                    </TtdkTableCell>
                    <TtdkTableCell className="text-right tabular-nums text-[#141313]">
                      {fmtInt(row.totalLaporan)}
                    </TtdkTableCell>
                    <TtdkTableCell className={`text-right tabular-nums ${pctTextClass(row.pctDeteksi)}`}>
                      {fmtPct(row.pctDeteksi)}
                    </TtdkTableCell>
                    <TtdkTableCell
                      className={`text-right tabular-nums ${pctTextClass(row.pctNotifikasi)}`}
                    >
                      {fmtPct(row.pctNotifikasi)}
                    </TtdkTableCell>
                    <TtdkTableCell className={`text-right tabular-nums ${pctTextClass(row.pctRespon)}`}>
                      {fmtPct(row.pctRespon)}
                    </TtdkTableCell>
                    <TtdkTableCell className={`text-right tabular-nums ${pctTextClass(row.pctLengkap)}`}>
                      {fmtPct(row.pctLengkap)}
                    </TtdkTableCell>
                  </TtdkTableRow>
                ))}
              </TtdkTableBody>
            </TtdkTable>
          </div>
        )}
      </TtdkCard>

      {/* Chart: Timeliness 7-1-7 per Wilayah */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder
        data-testid="ebs-timeliness-chart-card"
        title={
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
                Chart Timeliness 7-1-7 per {data?.levelLabel || 'Wilayah'}
              </TtdkText>
              <p className="text-xs font-normal text-[#62686f]">
                {data?.chartKind === 'duration'
                  ? `Rata-rata durasi kumulatif (biru=Deteksi T1, amber=Notifikasi T2, teal=Respon T3 · ${activeT3Meta.label})`
                  : 'Komposisi kecepatan respon awal per wilayah berdasarkan laporan EBS terverifikasi & investigasi (≤24 jam, >24 jam, dan belum direspons)'}
              </p>
            </div>
          </div>
        }
      >
        {loading ? (
          <SkeletonChart />
        ) : chartRows.length === 0 ? (
          <SatusehatEmpty
            icon={<BarChart3 className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
            title="Belum ada data grafik timeliness pada filter ini"
            description="Sesuaikan filter minggu, tahun, atau wilayah di atas lalu tekan Tampilkan."
          />
        ) : (
          <div style={{ height: Math.max(320, chartRows.length * 28 + 64), width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              {data?.chartKind === 'duration' ? (
                <BarChart
                  data={chartRows}
                  layout="vertical"
                  margin={{ top: 10, right: 32, left: 16, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                  <XAxis
                    type="number"
                    tick={RECHARTS_AXIS_TICK}
                    label={{
                      value: 'Rata-rata Hari',
                      position: 'insideBottom',
                      offset: -14,
                      fontSize: 11,
                      fill: '#62686f',
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={215}
                    interval={0}
                    tick={{ fontSize: 10, fill: '#4a4f53' }}
                  />
                  <Tooltip
                    contentStyle={RECHARTS_TOOLTIP_STYLE}
                    formatter={(val: unknown, name: unknown) => [`${Number(val ?? 0).toFixed(1)} hari`, String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Bar
                    dataKey="t1"
                    name="Deteksi (T1)"
                    stackId="timeliness"
                    fill="#3899fe"
                    barSize={18}
                  >
                    <LabelList
                      dataKey="t1"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 0.6 ? Number(v).toFixed(1) : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#ffffff' }}
                    />
                  </Bar>
                  <Bar
                    dataKey="t2"
                    name="Notifikasi (T2)"
                    stackId="timeliness"
                    fill="#f3a11e"
                    barSize={18}
                  >
                    <LabelList
                      dataKey="t2"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 0.6 ? Number(v).toFixed(1) : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#ffffff' }}
                    />
                  </Bar>
                  <Bar
                    dataKey="t3"
                    name={`Respon (T3: ${activeT3Meta.label})`}
                    stackId="timeliness"
                    fill="#16b3ac"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  >
                    <LabelList
                      dataKey="t3"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 0.6 ? Number(v).toFixed(1) : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#ffffff' }}
                    />
                  </Bar>
                </BarChart>
              ) : (
                <BarChart
                  data={chartRows}
                  layout="vertical"
                  margin={{ top: 10, right: 32, left: 16, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={RECHARTS_AXIS_TICK}
                    tickFormatter={(v) => `${v}%`}
                    label={{
                      value: 'Proporsi Laporan (%)',
                      position: 'insideBottom',
                      offset: -14,
                      fontSize: 11,
                      fill: '#62686f',
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={215}
                    interval={0}
                    tick={{ fontSize: 10, fill: '#4a4f53' }}
                  />
                  <Tooltip
                    contentStyle={RECHARTS_TOOLTIP_STYLE}
                    formatter={(val: unknown, name: unknown) => [`${Number(val ?? 0).toFixed(1)}%`, String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Bar
                    dataKey="pctCepat"
                    name="Respon Cepat (≤ 24 jam)"
                    stackId="resp"
                    fill="#16b3ac"
                    barSize={18}
                  >
                    <LabelList
                      dataKey="pctCepat"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 8 ? `${Number(v).toFixed(0)}%` : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#ffffff' }}
                    />
                  </Bar>
                  <Bar
                    dataKey="pctLambat"
                    name="Respon > 24 jam"
                    stackId="resp"
                    fill="#f3a11e"
                    barSize={18}
                  >
                    <LabelList
                      dataKey="pctLambat"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 8 ? `${Number(v).toFixed(0)}%` : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#ffffff' }}
                    />
                  </Bar>
                  <Bar
                    dataKey="pctBelum"
                    name="Belum Direspons"
                    stackId="resp"
                    fill="#cbd5e1"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                  >
                    <LabelList
                      dataKey="pctBelum"
                      position="center"
                      formatter={(v: unknown) => (Number(v ?? 0) >= 8 ? `${Number(v).toFixed(0)}%` : '')}
                      style={{ fontSize: 9.5, fontWeight: 700, fill: '#334155' }}
                    />
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </TtdkCard>

      {/* Detail Laporan per Wilayah Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={`Detail Laporan EBS — ${detailTarget?.wilayah || ''}`}
        subtitle={
          detailTarget
            ? `Periode ${data?.period?.tgl1 || ''} s/d ${data?.period?.tgl2 || ''} · Total ${fmtInt(detailTotal || detailTarget.totalLaporan)} laporan`
            : undefined
        }
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4">
          {detailLoading ? (
            <SkeletonChart />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : detailRows.length === 0 ? (
            <SatusehatEmpty
              icon={<FileText className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
              title="Tidak ada rincian laporan untuk wilayah ini"
              description="Data tidak memiliki baris laporan individual pada periode filter."
            />
          ) : (
            <div className="max-h-[420px] overflow-auto rounded-lg border border-[#e4e5e7]">
              <TtdkTable>
                <TtdkTableHeader>
                  <TtdkTableRow>
                    <TtdkTableHead>No. Laporan</TtdkTableHead>
                    <TtdkTableHead>Tanggal</TtdkTableHead>
                    <TtdkTableHead>Unit Pelapor</TtdkTableHead>
                    <TtdkTableHead>Penyakit / Rumor</TtdkTableHead>
                    <TtdkTableHead className="text-right">Kasus</TtdkTableHead>
                    <TtdkTableHead>Status Rumor</TtdkTableHead>
                    <TtdkTableHead>Kecepatan Respon</TtdkTableHead>
                  </TtdkTableRow>
                </TtdkTableHeader>
                <TtdkTableBody>
                  {detailRows.map((item, idx) => (
                    <TtdkTableRow key={`${item.no}-${idx}`}>
                      <TtdkTableCell className="ssds-mono text-xs font-semibold text-[#0d6b67]">
                        {item.no}
                      </TtdkTableCell>
                      <TtdkTableCell className="whitespace-nowrap text-xs text-[#4a4f53]">
                        {item.tanggal}
                      </TtdkTableCell>
                      <TtdkTableCell className="text-xs font-medium text-[#141313]">
                        {item.unit || item.kabkota || item.provinsi || '—'}
                      </TtdkTableCell>
                      <TtdkTableCell className="text-xs text-[#141313]">
                        {item.penyakit || '—'}
                      </TtdkTableCell>
                      <TtdkTableCell className="text-right text-xs font-bold tabular-nums">
                        {fmtInt(item.kasus)}
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge
                          variant={
                            String(item.status_rumor || '').toLowerCase().includes('terverifikasi')
                              ? 'success'
                              : String(item.status_rumor || '').toLowerCase() === 'discarded'
                              ? 'neutral'
                              : 'warning'
                          }
                          appearance="soft"
                          size="sm"
                          rounded="full"
                        >
                          {item.status_rumor || 'Dalam investigasi'}
                        </TtdkBadge>
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge
                          variant={
                            item.respon === '≤ 24 jam'
                              ? 'primary'
                              : item.respon === '> 24 jam'
                              ? 'warning'
                              : 'neutral'
                          }
                          appearance="soft"
                          size="sm"
                          rounded="full"
                        >
                          {item.respon || 'Belum direspons'}
                        </TtdkBadge>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  ))}
                </TtdkTableBody>
              </TtdkTable>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
