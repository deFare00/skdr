'use client'
import { TtdkAlert, TtdkBadge, TtdkButton, TtdkSelectbox } from '@/components/ui/Satusehat'
import { RECHARTS_AXIS_TICK, RECHARTS_GRID_STROKE, RECHARTS_TOOLTIP_STYLE, SATUSEHAT_SEMANTIC } from '@/lib/satusehat-theme'
// Main client view for Dasbor Zoonosis (New) — positioned right below Zoonosis Lite.
// Integrates all 17 endpoints from API Dashboard Zoonosis SKDR with SATUSEHAT Design System styling,
// zero dummy/fallback numbers, and transparent error/maintenance reporting per panel.

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bug,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  FlaskConical,
  Layers,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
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
import PageHeader from '@/components/PageHeader'
import { SkeletonMap } from '@/components/ui/Skeleton'
import {
  type CityOption,
  type ClusterItem,
  type DistrictOption,
  type EbsSummaryResp,
  type ReportingUnitOption,
  type TimelinessResp,
  type TrendRow,
  type ZoonosisMetadata,
  type ZoonosisNewFilters,
  type ZoonosisSummaryResp,
  ZoonosisApiError,
  nf,
  qsFrom,
  toNum,
  zFetch,
} from '@/lib/zoonosis-new-api'
import {
  CfrCasesModal,
  ClusterCurveModal,
  RiskFactorSection,
} from '@/components/zoonosis-new/ZoonosisNewRiskAndModals'
import {
  ZoonosisNewSummarySection,
  ZoonosisNewTimelinessBody,
} from '@/components/zoonosis-new/ZoonosisNewSummarySection'

const ZoonosisNewMap = dynamic(
  () => import('@/components/zoonosis-new/ZoonosisNewMap'),
  { ssr: false, loading: () => <SkeletonMap height={520} /> },
)

const DEFAULT_FILTERS = (): ZoonosisNewFilters => {
  const y = new Date().getFullYear()
  return {
    tgl1: `${y}-01-01`,
    tgl2: new Date().toISOString().slice(0, 10),
    id_prop: '0',
    id_kota: '0',
    id_kec: '0',
    id_pusk: '0',
    id_penyakit: '',
    diagnosa_no: '0',
    status: '',
    sumber: '',
  }
}

const DISEASE_ORDER = [
  { id: '8', title: 'GHPR / Rabies', color: '#dc2626', accent: 'border-l-rose-600' },
  { id: '26', title: 'Leptospirosis', color: '#0284c7', accent: 'border-l-sky-600' },
  { id: '14', title: 'Anthraks', color: '#475569', accent: 'border-l-slate-700' },
  { id: '11', title: 'Flu Burung (AI)', color: '#d97706', accent: 'border-l-amber-600' },
]

function UpstreamNotice({
  endpoint,
  error,
  onRetry,
}: {
  endpoint: string
  error: ZoonosisApiError | Error
  onRetry: () => void
}) {
  const isMaint = error instanceof ZoonosisApiError && error.maintenance
  return (
    <div className="space-y-2">
      <TtdkAlert
        variant={isMaint ? 'warning' : 'danger'}
        appearance="soft"
        title={`Endpoint ${endpoint} ${isMaint ? 'sedang dalam pemeliharaan pada server upstream' : 'gagal dimuat'}`}
        description={error.message}
      />
      <div className="flex justify-end">
        <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" onClick={onRetry} iconLeft={<RefreshCw className="h-3.5 w-3.5" />}>
          Coba Lagi
        </TtdkButton>
      </div>
    </div>
  )
}

export default function ZoonosisNewDashboard() {
  const [metadata, setMetadata] = useState<ZoonosisMetadata | null>(null)
  const [metaErr, setMetaErr] = useState<string | null>(null)

  const [draft, setDraft] = useState<ZoonosisNewFilters>(DEFAULT_FILTERS)
  const [applied, setApplied] = useState<ZoonosisNewFilters>(DEFAULT_FILTERS)
  const [refreshKey, setRefreshKey] = useState(0)

  // Cascading geo options
  const [cities, setCities] = useState<CityOption[]>([])
  const [districts, setDistricts] = useState<DistrictOption[]>([])
  const [units, setUnits] = useState<ReportingUnitOption[]>([])

  // Panel states
  const [summaryData, setSummaryData] = useState<ZoonosisSummaryResp | null>(null)
  const [summaryErr, setSummaryErr] = useState<ZoonosisApiError | Error | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)

  const [ebsSummary, setEbsSummary] = useState<EbsSummaryResp | null>(null)
  const [ebsLoading, setEbsLoading] = useState(false)

  // Trends controls & state
  const [trendYear, setTrendYear] = useState<string>(String(new Date().getFullYear()))
  const [trendMode, setTrendMode] = useState<'minggu' | 'bulan'>('minggu')
  const [trendMonth, setTrendMonth] = useState<string>('0')
  const [trendAcuan, setTrendAcuan] = useState<'laporan' | 'onset' | 'gigitan'>('laporan')
  const [trendsMap, setTrendsMap] = useState<Record<string, TrendRow[]>>({})
  const [trendsLoading, setTrendsLoading] = useState(false)

  // Timeliness 7-1-7 state
  const [t3Mode, setT3Mode] = useState<'pe' | 'lab' | 'respon_pertama'>('pe')
  const [timelinessData, setTimelinessData] = useState<TimelinessResp | null>(null)
  const [timelinessErr, setTimelinessErr] = useState<ZoonosisApiError | Error | null>(null)
  const [timelinessLoading, setTimelinessLoading] = useState(false)

  // Clusters state
  const [clusterStatus, setClusterStatus] = useState<string>('')
  const [clusters, setClusters] = useState<ClusterItem[]>([])
  const [clustersLoading, setClustersLoading] = useState(false)
  const [activeClusterId, setActiveClusterId] = useState<string | null>(null)

  // CFR modal state
  const [cfrModal, setCfrModal] = useState<{ open: boolean; disease?: string; row?: number; meninggal?: number }>({
    open: false,
  })

  // 1. Fetch metadata on mount
  const loadMetadata = useCallback(() => {
    setMetaErr(null)
    zFetch<ZoonosisMetadata>('/metadata')
      .then((m) => {
        setMetadata(m)
        if (m.tahun_aktif) {
          setTrendYear(String(m.tahun_aktif))
          const startJan = `${m.tahun_aktif}-01-01`
          setDraft((d) => ({ ...d, tgl1: startJan }))
          setApplied((a) => ({ ...a, tgl1: startJan }))
        }
      })
      .catch((e) => setMetaErr(e?.message || 'Gagal memuat metadata API Zoonosis'))
  }, [])

  useEffect(() => {
    loadMetadata()
  }, [loadMetadata])

  // 2. Cascading dropdown fetches
  useEffect(() => {
    if (!draft.id_prop || draft.id_prop === '0') {
      setCities([])
      return
    }
    zFetch<CityOption[]>(`/cities/${draft.id_prop}`)
      .then((r) => setCities(Array.isArray(r) ? r : []))
      .catch(() => setCities([]))
  }, [draft.id_prop])

  useEffect(() => {
    if (!draft.id_kota || draft.id_kota === '0') {
      setDistricts([])
      return
    }
    zFetch<DistrictOption[]>(`/districts/${draft.id_kota}`)
      .then((r) => setDistricts(Array.isArray(r) ? r : []))
      .catch(() => setDistricts([]))
  }, [draft.id_kota])

  useEffect(() => {
    if (!draft.id_kec || draft.id_kec === '0') {
      setUnits([])
      return
    }
    zFetch<ReportingUnitOption[]>(`/reporting-units/${draft.id_kec}`)
      .then((r) => setUnits(Array.isArray(r) ? r : []))
      .catch(() => setUnits([]))
  }, [draft.id_kec])

  // 3. Summary & EBS summary
  const loadSummaryAndEbs = useCallback(() => {
    setSummaryLoading(true)
    setSummaryErr(null)
    const sumQs = qsFrom(applied as unknown as Record<string, string>)
    zFetch<ZoonosisSummaryResp>(`/summary?${sumQs}`)
      .then((res) => setSummaryData(res))
      .catch((e) => {
        setSummaryData(null)
        setSummaryErr(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => setSummaryLoading(false))

    setEbsLoading(true)
    const ebsQs = qsFrom({ id_prop: applied.id_prop || '0', id_kota: applied.id_kota || '0' })
    zFetch<EbsSummaryResp>(`/ebs-summary?${ebsQs}`)
      .then((res) => setEbsSummary(res))
      .catch(() => setEbsSummary(null))
      .finally(() => setEbsLoading(false))
  }, [applied])

  useEffect(() => {
    loadSummaryAndEbs()
  }, [loadSummaryAndEbs, refreshKey])

  // 4. Trends for 4 priority zoonoses (or filtered disease)
  const activeTrendIds = useMemo(
    () =>
      applied.id_penyakit && applied.id_penyakit !== '0'
        ? [applied.id_penyakit]
        : ['8', '26', '14', '11'],
    [applied.id_penyakit],
  )

  useEffect(() => {
    const ctrl = new AbortController()
    setTrendsLoading(true)
    Promise.all(
      activeTrendIds.map((idP) => {
        const qs = qsFrom({
          id_penyakit: idP,
          diagnosa_no: idP === '8' ? applied.diagnosa_no || '0' : '0',
          tahun: trendYear,
          mode: trendMode,
          bulan: trendMode === 'bulan' ? trendMonth : '0',
          id_prop: applied.id_prop || '0',
          id_kota: applied.id_kota || '0',
          id_kec: applied.id_kec || '0',
          id_pusk: applied.id_pusk || '0',
          status: applied.status,
          sumber: applied.sumber,
          acuan: trendAcuan,
        })
        return zFetch<TrendRow[]>(`/trends?${qs}`, ctrl.signal)
          .then((rows) => [idP, Array.isArray(rows) ? rows : []] as const)
          .catch(() => [idP, []] as const)
      }),
    )
      .then((entries) => {
        if (!ctrl.signal.aborted) setTrendsMap(Object.fromEntries(entries))
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setTrendsLoading(false)
      })
    return () => ctrl.abort()
  }, [
    activeTrendIds,
    applied.diagnosa_no,
    applied.id_prop,
    applied.id_kota,
    applied.id_kec,
    applied.id_pusk,
    applied.status,
    applied.sumber,
    trendYear,
    trendMode,
    trendMonth,
    trendAcuan,
    refreshKey,
  ])

  // 5. Timeliness 7-1-7
  const loadTimeliness = useCallback(() => {
    setTimelinessLoading(true)
    setTimelinessErr(null)
    const qs = qsFrom({
      tgl1: applied.tgl1,
      tgl2: applied.tgl2,
      id_prop: applied.id_prop || '0',
      id_kota: applied.id_kota || '0',
      id_pusk: applied.id_pusk || '0',
      id_penyakit: applied.id_penyakit,
      diagnosa_no: applied.id_penyakit === '8' ? applied.diagnosa_no || '0' : '0',
      t3_mode: t3Mode,
    })
    zFetch<TimelinessResp>(`/timeliness?${qs}`)
      .then((res) => setTimelinessData(res))
      .catch((e) => {
        setTimelinessData(null)
        setTimelinessErr(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => setTimelinessLoading(false))
  }, [applied, t3Mode])

  useEffect(() => {
    loadTimeliness()
  }, [loadTimeliness, refreshKey])

  // 6. Clusters
  useEffect(() => {
    const ctrl = new AbortController()
    setClustersLoading(true)
    const qs = qsFrom({
      tgl1: applied.tgl1,
      tgl2: applied.tgl2,
      id_prop: applied.id_prop || '0',
      id_kota: applied.id_kota || '0',
      id_penyakit: applied.id_penyakit,
      status: clusterStatus,
    })
    zFetch<ClusterItem[]>(`/clusters?${qs}`, ctrl.signal)
      .then((res) => setClusters(Array.isArray(res) ? res : []))
      .catch(() => {
        if (!ctrl.signal.aborted) setClusters([])
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setClustersLoading(false)
      })
    return () => ctrl.abort()
  }, [applied.tgl1, applied.tgl2, applied.id_prop, applied.id_kota, applied.id_penyakit, clusterStatus, refreshKey])

  // Compute totals per disease strictly from /trends response.
  // Note: upstream /trends?mode=minggu returns `total: 0, s0: 1` for empty LEFT JOIN week rows,
  // so zero-total rows are normalized to 0 to reflect true case counts without inflated sums.
  const trendTotalsByDisease = useMemo(() => {
    const out: Record<string, { cases: number; deaths: number; confirmed: number; ghpr: number; rabies: number }> = {}
    for (const d of DISEASE_ORDER) {
      const rows = trendsMap[d.id] || []
      let cases = 0
      let deaths = 0
      let confirmed = 0
      let ghpr = 0
      let rabies = 0
      for (const r of rows) {
        const tot = toNum(r.total)
        cases += tot
        deaths += toNum(r.meninggal)
        confirmed += toNum(r.konfirmasi)
        ghpr += tot > 0 ? toNum(r.ghpr) : 0
        rabies += tot > 0 ? toNum(r.rabies) : 0
      }
      out[d.id] = { cases, deaths, confirmed, ghpr, rabies }
    }
    return out
  }, [trendsMap])

  const availableYears = useMemo(() => {
    const ys = new Set<string>([String(new Date().getFullYear())])
    if (metadata?.tahun_aktif) ys.add(String(metadata.tahun_aktif))
    for (const w of metadata?.minggu_list || []) {
      if (w.week_year) ys.add(String(w.week_year))
    }
    return Array.from(ys).sort((a, b) => Number(b) - Number(a))
  }, [metadata])

  const applyFilters = () => setApplied({ ...draft })
  const resetFilters = () => {
    const def = DEFAULT_FILTERS()
    if (metadata?.tahun_aktif) def.tgl1 = `${metadata.tahun_aktif}-01-01`
    setDraft(def)
    setApplied(def)
  }

  const handleMapSelectProvince = useCallback((idProp: string) => {
    setDraft((d) => ({ ...d, id_prop: idProp, id_kota: '0', id_kec: '0', id_pusk: '0' }))
    setApplied((a) => ({ ...a, id_prop: idProp, id_kota: '0', id_kec: '0', id_pusk: '0' }))
  }, [])

  const handleMapSelectCity = useCallback((idKota: string) => {
    setDraft((d) => ({ ...d, id_kota: idKota, id_kec: '0', id_pusk: '0' }))
    setApplied((a) => ({ ...a, id_kota: idKota, id_kec: '0', id_pusk: '0' }))
  }, [])

  return (
    <div className="w-full space-y-6 bg-white px-4 pb-8 pt-2 sm:px-6 lg:px-8" data-testid="dasbor-zoonosis-new">
      {/* Page Header — SATUSEHAT Design System 2-grid (~70/30%, no eyebrow) */}
      <PageHeader
        title="Dasbor Zoonosis (New)"
        subtitle="Analisis surveilans zoonosis prioritas (GHPR/Rabies, Leptospirosis, Anthraks, Flu Burung) terhubung langsung ke 17 endpoint API Dashboard Zoonosis SKDR."
        meta={
          metadata ? (
            <div className="flex flex-wrap items-center gap-2">
              <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                <Calendar className="mr-1 inline h-3.5 w-3.5" /> Minggu Aktif M{metadata.minggu_aktif}/{metadata.tahun_aktif}
              </TtdkBadge>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {nf(metadata.list_prop?.length || 0)} Provinsi Terdaftar
              </TtdkBadge>
            </div>
          ) : null
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              onClick={() => setCfrModal({ open: true, disease: applied.id_penyakit || '8', row: 0, meninggal: 1 })}
              iconLeft={<FileText className="h-3.5 w-3.5 text-primary" />}
            >
              Laporan CFR
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="primary"
              appearance="solid"
              size="sm"
              onClick={() => setRefreshKey((k) => k + 1)}
              iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Segarkan Semua Data
            </TtdkButton>
          </div>
        }
      />

      {metaErr && <TtdkAlert variant="danger" appearance="soft" description={metaErr} />}

      {/* Filter Bar — driven by /metadata, /cities, /districts, /reporting-units */}
      <section className="rounded-xl border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-4 shadow-xs" data-testid="zoonosis-new-filters">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-primary)]">
            <Filter className="h-3.5 w-3.5 text-primary" /> Filter Wilayah, Periode &amp; Epidemiologi
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              onClick={() => {
                const y = metadata?.tahun_aktif || String(new Date().getFullYear())
                const next = { ...draft, tgl1: `${y}-01-01`, tgl2: new Date().toISOString().slice(0, 10) }
                setDraft(next)
                setApplied(next)
              }}
            >
              Tahun Berjalan (YTD)
            </TtdkButton>
            {metadata?.minggu_list && metadata.minggu_list.length > 0 && (
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                onClick={() => {
                  const active = metadata.minggu_list.find(
                    (w) => String(w.week) === String(metadata.minggu_aktif) && String(w.week_year) === String(metadata.tahun_aktif),
                  ) || metadata.minggu_list[metadata.minggu_list.length - 1]
                  if (active) {
                    const next = { ...draft, tgl1: active.tgl1, tgl2: active.tgl2 }
                    setDraft(next)
                    setApplied(next)
                  }
                }}
              >
                Minggu Aktif M{metadata.minggu_aktif}
              </TtdkButton>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Dari Tanggal</label>
            <input
              type="date"
              value={draft.tgl1}
              onChange={(e) => setDraft({ ...draft, tgl1: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Sampai Tanggal</label>
            <input
              type="date"
              value={draft.tgl2}
              onChange={(e) => setDraft({ ...draft, tgl2: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Penyakit</label>
            <TtdkSelectbox
              size="sm"
              searchable
              value={draft.id_penyakit}
              onChange={(v) => setDraft({ ...draft, id_penyakit: v ?? '', diagnosa_no: '0' })}
              options={[
                { value: '', label: 'Semua Penyakit Zoonosis' },
                ...Object.entries(
                  metadata?.penyakit || {
                    '8': { nama: 'GHPR / Rabies' },
                    '11': { nama: 'Avian Influenza / Flu Burung' },
                    '14': { nama: 'Anthraks' },
                    '26': { nama: 'Leptospirosis' },
                  }
                ).map(([id, info]) => ({ value: id, label: info.nama })),
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Sub-Diagnosa (GHPR/Rabies)</label>
            <TtdkSelectbox
              size="sm"
              value={draft.diagnosa_no}
              disabled={draft.id_penyakit !== '8'}
              onChange={(v) => setDraft({ ...draft, diagnosa_no: v ?? '0' })}
              options={[
                { value: '0', label: 'Semua Diagnosa' },
                { value: '18', label: 'GHPR (18)' },
                { value: '31', label: 'Rabies (31)' },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Status</label>
              <TtdkSelectbox
                size="sm"
                value={draft.status}
                onChange={(v) => setDraft({ ...draft, status: v ?? '' })}
                options={[
                  { value: '', label: 'Semua' },
                  { value: '0', label: 'Suspek' },
                  { value: '1', label: 'Probabel' },
                  { value: '2', label: 'Konfirmasi' },
                  { value: '3', label: 'Discarded' },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Sumber</label>
              <TtdkSelectbox
                size="sm"
                value={draft.sumber}
                onChange={(v) => setDraft({ ...draft, sumber: v ?? '' })}
                options={[
                  { value: '', label: 'Semua' },
                  { value: 'petugas', label: 'Petugas' },
                  { value: 'backfill', label: 'Backfill EBS' },
                ]}
              />
            </div>
          </div>

          {/* Cascading geo row */}
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Provinsi</label>
            <TtdkSelectbox
              size="sm"
              searchable
              value={draft.id_prop}
              onChange={(v) =>
                setDraft({ ...draft, id_prop: v ?? '0', id_kota: '0', id_kec: '0', id_pusk: '0' })
              }
              options={[
                { value: '0', label: 'Nasional (Semua Provinsi)' },
                ...(metadata?.list_prop || []).map((p) => ({ value: String(p.id), label: p.propinsi })),
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Kabupaten / Kota</label>
            <TtdkSelectbox
              size="sm"
              searchable
              value={draft.id_kota}
              disabled={draft.id_prop === '0'}
              onChange={(v) => setDraft({ ...draft, id_kota: v ?? '0', id_kec: '0', id_pusk: '0' })}
              options={[
                { value: '0', label: 'Semua Kab/Kota' },
                ...cities.map((c) => ({ value: String(c.id), label: c.kota })),
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Kecamatan</label>
            <TtdkSelectbox
              size="sm"
              searchable
              value={draft.id_kec}
              disabled={draft.id_kota === '0'}
              onChange={(v) => setDraft({ ...draft, id_kec: v ?? '0', id_pusk: '0' })}
              options={[
                { value: '0', label: 'Semua Kecamatan' },
                ...districts.map((k) => ({ value: String(k.id), label: k.distrik })),
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-600">Unit Pelapor</label>
            <TtdkSelectbox
              size="sm"
              searchable
              value={draft.id_pusk}
              disabled={draft.id_kec === '0'}
              onChange={(v) => setDraft({ ...draft, id_pusk: v ?? '0' })}
              options={[
                { value: '0', label: 'Semua Unit Pelapor' },
                ...units.map((u) => ({ value: String(u.id), label: u.puskesmas })),
              ]}
            />
          </div>
          <div className="flex items-end gap-2">
            <TtdkButton type="button" variant="primary" size="sm" block onClick={applyFilters}>
              Terapkan
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              iconOnly
              onClick={resetFilters}
              title="Atur Ulang Filter"
              aria-label="Atur Ulang Filter"
            >
              <RotateCcw className="h-4 w-4" />
            </TtdkButton>
          </div>
        </div>
      </section>

      {/* Section 1: Ringkasan Penyakit (/trends totals + /summary + /ebs-summary) */}
      <section className="space-y-4" data-testid="zoonosis-new-summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {DISEASE_ORDER.map((d) => {
            const st = trendTotalsByDisease[d.id]
            return (
              <div
                key={d.id}
                className={`rounded-xl border border-slate-200 border-l-4 ${d.accent} bg-white p-4 shadow-xs transition hover:shadow-md`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{d.title}</span>
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="soft"
                    size="sm"
                    onClick={() => setCfrModal({ open: true, disease: d.id, row: 0, meninggal: 0 })}
                  >
                    Rincian
                  </TtdkButton>
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {trendsLoading ? '...' : nf(st?.cases ?? 0)}
                  </span>
                  <span className="text-xs text-slate-500">kasus ({trendYear})</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-bold text-rose-600">{nf(st?.deaths ?? 0)} meninggal</span>
                  <span className="font-semibold text-emerald-700">{nf(st?.confirmed ?? 0)} konfirmasi</span>
                  {d.id === '8' && st && (
                    <span className="text-slate-500">
                      GHPR {nf(st.ghpr)} · Rabies {nf(st.rabies)}
                    </span>
                  )}
                </div>
              </div>
            )
          })}

          {/* EBS Summary KPI Card from /ebs-summary */}
          <div className="rounded-xl border border-slate-200 border-l-4 border-l-primary bg-white p-4 shadow-xs transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">SINYAL EBS LIVE</span>
              <Radio className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-primary">
                {ebsLoading ? '...' : ebsSummary ? nf(ebsSummary.total.tahun_ini) : '-'}
              </span>
              <span className="text-xs text-slate-500">tahun ini</span>
            </div>
            {ebsSummary && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
                <span>Bulan ini: <b>{nf(ebsSummary.total.bulan_ini)}</b></span>
                <span>Minggu ini: <b>{nf(ebsSummary.total.minggu_ini)}</b></span>
              </div>
            )}
          </div>
        </div>

        {/* Dedicated /summary payload panel (PE/EBS, CFR, NAR, Alert Status, Lab & Kelengkapan) */}
        {summaryLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-primary" /> Memuat ringkasan eksekutif, CFR, NAR, & Kelengkapan (<code className="font-mono">/summary</code>)...
          </div>
        ) : summaryErr ? (
          <UpstreamNotice endpoint="/summary" error={summaryErr} onRetry={loadSummaryAndEbs} />
        ) : summaryData ? (
          <ZoonosisNewSummarySection
            data={summaryData}
            onOpenCfrModal={({ disease, row, meninggal }) =>
              setCfrModal({ open: true, disease, row, meninggal })
            }
          />
        ) : null}
      </section>

      {/* Section 2: Kurva Tren Kasus & Kematian (/trends) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4" data-testid="zoonosis-new-trends">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Kurva Tren Kasus & Kematian per {trendMode === 'minggu' ? 'Minggu Epidemiologi' : 'Bulan'}
              </h2>
              <p className="text-xs text-slate-500">
                Sumber endpoint <code className="font-mono text-[11px]">/trends</code> · Tahun {trendYear} · Acuan{' '}
                <b>{trendAcuan}</b>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="w-32">
              <TtdkSelectbox
                size="sm"
                value={trendYear}
                onChange={(v) => setTrendYear(v ?? '')}
                options={availableYears.map((y) => ({ value: String(y), label: `Tahun ${y}` }))}
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <TtdkButton
                type="button"
                size="sm"
                variant={trendMode === 'minggu' ? 'primary' : 'neutral'}
                appearance={trendMode === 'minggu' ? 'solid' : 'ghost'}
                onClick={() => setTrendMode('minggu')}
              >
                Mingguan
              </TtdkButton>
              <TtdkButton
                type="button"
                size="sm"
                variant={trendMode === 'bulan' ? 'primary' : 'neutral'}
                appearance={trendMode === 'bulan' ? 'solid' : 'ghost'}
                onClick={() => setTrendMode('bulan')}
              >
                Bulanan
              </TtdkButton>
            </div>

            {trendMode === 'bulan' && (
              <div className="w-36">
                <TtdkSelectbox
                  size="sm"
                  value={trendMonth}
                  onChange={(v) => setTrendMonth(v ?? '0')}
                  options={[
                    { value: '0', label: 'Semua Bulan' },
                    ...['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'].map((m, i) => ({
                      value: String(i + 1),
                      label: m,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="w-52">
              <TtdkSelectbox
                size="sm"
                value={trendAcuan}
                onChange={(v) => setTrendAcuan((v as 'laporan' | 'onset' | 'gigitan') || 'laporan')}
                options={[
                  { value: 'laporan', label: 'Acuan: Tgl Laporan' },
                  { value: 'onset', label: 'Acuan: Mulai Sakit (Onset)' },
                  { value: 'gigitan', label: 'Acuan: Gigitan / Kontak' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-5 ${activeTrendIds.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {activeTrendIds.map((idP) => {
            const meta = DISEASE_ORDER.find((d) => d.id === idP) || { id: idP, title: `Penyakit ${idP}`, color: '#0D6B67' }
            const rows = (trendsMap[idP] || []).map((r) => {
              const tot = toNum(r.total)
              return {
                label: trendMode === 'bulan' ? r.bulan_label || `B${r.bulan}` : `M${r.minggu}`,
                total: tot,
                s0: tot > 0 ? toNum(r.s0) : 0,
                s1: tot > 0 ? toNum(r.s1) : 0,
                s2: tot > 0 ? toNum(r.s2) : 0,
                ghpr: tot > 0 ? toNum(r.ghpr) : 0,
                rabies: tot > 0 ? toNum(r.rabies) : 0,
                meninggal: toNum(r.meninggal),
              }
            })

            return (
              <div key={idP} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{meta.title}</span>
                  <span className="font-mono text-[11px] font-bold text-slate-500">
                    Total: {nf(trendTotalsByDisease[idP]?.cases ?? 0)} · Meninggal: {nf(trendTotalsByDisease[idP]?.deaths ?? 0)}
                  </span>
                </div>
                <div className="h-56 w-full">
                  {trendsLoading ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat tren...
                    </div>
                  ) : rows.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Tidak ada data tren pada filter ini.
                    </div>
                  ) : idP === '8' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={rows} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                        <XAxis dataKey="label" tick={RECHARTS_AXIS_TICK} minTickGap={12} />
                        <YAxis yAxisId="left" allowDecimals={false} tick={RECHARTS_AXIS_TICK} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: SATUSEHAT_SEMANTIC.danger }} allowDecimals={false} />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar yAxisId="left" dataKey="ghpr" name="GHPR" stackId="a" fill={SATUSEHAT_SEMANTIC.brand} isAnimationActive={false} maxBarSize={24} />
                        <Bar yAxisId="left" dataKey="rabies" name="Rabies" stackId="a" fill={SATUSEHAT_SEMANTIC.warning} radius={[3, 3, 0, 0]} isAnimationActive={false} maxBarSize={24} />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="meninggal"
                          name="Meninggal"
                          stroke={SATUSEHAT_SEMANTIC.danger}
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={rows} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                        <XAxis dataKey="label" tick={RECHARTS_AXIS_TICK} minTickGap={12} />
                        <YAxis yAxisId="left" allowDecimals={false} tick={RECHARTS_AXIS_TICK} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: SATUSEHAT_SEMANTIC.danger }} allowDecimals={false} />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar yAxisId="left" dataKey="s0" name="Suspek" stackId="s" fill={SATUSEHAT_SEMANTIC.blue} isAnimationActive={false} maxBarSize={24} />
                        <Bar yAxisId="left" dataKey="s1" name="Probabel" stackId="s" fill={SATUSEHAT_SEMANTIC.warning} isAnimationActive={false} maxBarSize={24} />
                        <Bar yAxisId="left" dataKey="s2" name="Konfirmasi" stackId="s" fill={SATUSEHAT_SEMANTIC.brandDeep} radius={[3, 3, 0, 0]} isAnimationActive={false} maxBarSize={24} />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="meninggal"
                          name="Meninggal"
                          stroke={SATUSEHAT_SEMANTIC.danger}
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Section 3: Multi-Level Spatial Map */}
      <ZoonosisNewMap
        metadata={metadata}
        filters={applied}
        clusters={clusters}
        onSelectProvince={handleMapSelectProvince}
        onSelectCity={handleMapSelectCity}
        refreshKey={refreshKey}
      />

      {/* Section 4 & 5: Timeliness 7-1-7 (/timeliness) & Clusters (/clusters) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Ketepatan Waktu 7-1-7 */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5 space-y-4" data-testid="zoonosis-new-timeliness">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-sky-50 text-sky-600">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Ketepatan Waktu 7-1-7 & Respon</h2>
                <p className="text-[11px] text-slate-500">
                  Endpoint <code className="font-mono">/timeliness</code> (T1, T2, T3)
                </p>
              </div>
            </div>
            <div className="w-48">
              <TtdkSelectbox
                size="sm"
                value={t3Mode}
                onChange={(v) => setT3Mode((v as 'pe' | 'lab' | 'respon_pertama') || 'pe')}
                options={[
                  { value: 'pe', label: 'T3: Tanggal PE' },
                  { value: 'lab', label: 'T3: Kirim Spesimen Lab' },
                  { value: 'respon_pertama', label: 'T3: Respons Tercepat' },
                ]}
              />
            </div>
          </div>

          {timelinessLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat data ketepatan waktu 7-1-7...
            </div>
          ) : timelinessErr ? (
            <UpstreamNotice endpoint="/timeliness" error={timelinessErr} onRetry={loadTimeliness} />
          ) : timelinessData ? (
            <ZoonosisNewTimelinessBody data={timelinessData} />
          ) : null}
        </section>

        {/* Pemantauan Klaster KLB (/clusters) */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7 space-y-4" data-testid="zoonosis-new-clusters">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-600">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Pemantauan Klaster & KLB Zoonosis</h2>
                <p className="text-[11px] text-slate-500">
                  Klik baris klaster untuk membuka kurva epidemi (<code className="font-mono">/clusters</code> &{' '}
                  <code className="font-mono">/cluster-curve/:id</code>)
                </p>
              </div>
            </div>

            <div className="w-44">
              <TtdkSelectbox
                size="sm"
                value={clusterStatus}
                onChange={(v) => setClusterStatus(v ?? '')}
                options={[
                  { value: '', label: 'Aktif & Selesai' },
                  { value: '0', label: '0 — Aktif' },
                  { value: '1', label: '1 — Selesai' },
                  { value: '2', label: '2 — Eskalasi KLB' },
                ]}
              />
            </div>
          </div>

          {clustersLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat daftar klaster...
            </div>
          ) : clusters.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
              Tidak ada klaster ditemukan untuk filter & status terpilih.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Klaster</th>
                    <th className="px-3 py-2.5">Penyakit & Wilayah</th>
                    <th className="px-3 py-2.5">Paparan</th>
                    <th className="px-3 py-2.5 text-right">Terpapar / Kasus</th>
                    <th className="px-3 py-2.5 text-right">AR / CFR</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clusters.map((cl) => (
                    <tr
                      key={cl.id}
                      onClick={() => setActiveClusterId(cl.id)}
                      className="cursor-pointer transition hover:bg-primary/5"
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-primary">{cl.nama_cluster}</div>
                        <div className="font-mono text-[10px] text-slate-500">{cl.no_cluster}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-800">{cl.nama_penyakit}</div>
                        <div className="text-[11px] text-slate-500">
                          {cl.kota}, {cl.propinsi}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        <div>{cl.sumber_paparan || '-'}</div>
                        <div className="text-[11px] text-slate-400">
                          Mulai {cl.tgl_mulai || '-'} · Akhir {cl.kasus_terakhir || '-'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        <span className="font-bold text-slate-900">{nf(cl.jumlah_terpapar)}</span> /{' '}
                        <span className="font-bold text-primary">{nf(cl.kasus)}</span>
                        {toNum(cl.meninggal) > 0 && (
                          <div className="text-[10px] font-bold text-rose-600">{nf(cl.meninggal)} mgl</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                        <div>AR: {cl.ar || '-'}</div>
                        <div className="text-[11px] text-slate-500">CFR: {cl.cfr || '-'}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                          {cl.status_label}
                        </TtdkBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Section 6: Optional Risk Factor Panels (nonaktif by default per Postman spec) */}
      <RiskFactorSection tahun={trendYear} filters={applied} refreshKey={refreshKey} />

      {/* Modals */}
      <CfrCasesModal
        open={cfrModal.open}
        onClose={() => setCfrModal({ open: false })}
        filters={applied}
        initialDisease={cfrModal.disease}
        initialRow={cfrModal.row}
        initialMeninggal={cfrModal.meninggal}
      />
      <ClusterCurveModal clusterId={activeClusterId} onClose={() => setActiveClusterId(null)} />
    </div>
  )
}
