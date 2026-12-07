'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  AlertOctagon,
  Bug,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  MapPin,
  Minus,
  Plus,
  Radio,
  RefreshCw,
  TrendingUp,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageHeader from '@/components/PageHeader'
import { ErrorState, SkeletonCards, SkeletonChart } from '@/components/ui/Skeleton'
import { TtdkButton, TtdkCard, TtdkSelectbox } from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'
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
  { label: 'IBS', href: '/dashboard/skdr/tren', icon: FileSpreadsheet, primary: false },
  { label: 'EBS', href: '/dasbor/ebs-ibs', icon: Radio, primary: false },
  { label: 'MBG', href: '/dashboard/mbg/ringkasan', icon: Utensils, primary: false },
  { label: 'Zoonosis', href: '/dasbor/zoonosis-new', icon: Bug, primary: false },
  { label: 'Pemetaan Risiko', href: '/dashboard/spasial', icon: MapPin, primary: true },
] as const

function AlertTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload as PeringatanDiniItem
  return (
    <div className="min-w-[205px] space-y-1.5 rounded-lg border border-[#e4e5e7] bg-white p-3 text-xs shadow-md">
      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 font-bold text-[#141313]">
        <span>{label}</span>
        <span className="ssds-mono text-[10px] font-medium text-[#62686f]">{item?.kode}</span>
      </div>
      <div className="flex items-center justify-between text-[#f02d2d]">
        <span>Belum Terverifikasi</span>
        <strong className="tabular-nums">{(item?.belum_verifikasi ?? 0).toLocaleString('id-ID')}</strong>
      </div>
      <div className="flex items-center justify-between text-[#1e81e8]">
        <span>Sudah Terverifikasi</span>
        <strong className="tabular-nums">{(item?.sudah_verifikasi ?? 0).toLocaleString('id-ID')}</strong>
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

export default function DashboardExecutiveView() {
  const [data, setData] = useState<KinerjaApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedYear, setSelectedYear] = useState<number>(2026)
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null)
  const [selectedProv, setSelectedProv] = useState<string | null>(null)
  const [collapsedPanels, setCollapsedPanels] = useState<Record<string, boolean>>({})

  const fetchKinerja = useCallback(
    async (minggu: number | null, tahun: number) => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams()
        if (tahun) params.set('tahun', String(tahun))
        if (minggu != null) params.set('minggu', String(minggu))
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
    [],
  )

  useEffect(() => {
    fetchKinerja(selectedWeek, selectedYear)
  }, [fetchKinerja, selectedWeek, selectedYear])

  const togglePanel = (key: string) =>
    setCollapsedPanels((prev) => ({ ...prev, [key]: !prev[key] }))

  const charts = data?.charts
  const meta = data?.meta
  const activeWeek = selectedWeek ?? meta?.minggu ?? 48
  const activeYear = meta?.tahun ?? selectedYear

  const totals = useMemo(() => {
    const list = charts?.peringatan_dini || []
    return {
      belum: list.reduce((a, c) => a + (c.belum_verifikasi || 0), 0),
      sudah: list.reduce((a, c) => a + (c.sudah_verifikasi || 0), 0),
    }
  }, [charts?.peringatan_dini])

  const weekOptions = useMemo(() => {
    const list = meta?.daftar_minggu?.length ? meta.daftar_minggu : [activeWeek]
    return list.map((w) => ({ label: `Minggu ${w}`, value: String(w) }))
  }, [meta?.daftar_minggu, activeWeek])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="dashboard-executive">
      <PageHeader
        eyebrow={`Ringkasan Kewaspadaan Nasional · Minggu ke-${activeWeek} Tahun ${activeYear}`}
        title="Dashboard SKDR"
        subtitle="Pemantauan peringatan dini, verifikasi spasial provinsi, kelengkapan, dan ketepatan laporan unit pelapor mingguan."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {QUICK_MODULE_NAV.map((nav) => {
              const Icon = nav.icon
              return (
                <Link key={nav.href} href={nav.href} className="inline-flex">
                  <TtdkButton
                    type="button"
                    variant={nav.primary ? 'primary' : 'neutral'}
                    appearance={nav.primary ? 'solid' : 'outline'}
                    size="sm"
                    rounded="lg"
                    iconLeft={<Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {nav.label}
                  </TtdkButton>
                </Link>
              )
            })}
          </div>
        }
      />

      {/* Filter Periode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4e5e7] bg-[#f7f8f9] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#62686f]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#141313]">
            <TrendingUp className="h-4 w-4 text-[#00A896]" />
            Periode Pemantauan:
          </span>
          <div className="w-36">
            <TtdkSelectbox
              size="sm"
              rounded="lg"
              value={String(activeWeek)}
              onChange={(v: any) => setSelectedWeek(Number(v))}
              options={weekOptions}
              aria-label="Pilih Minggu Epidemiologi"
            />
          </div>
          <div className="w-28">
            <TtdkSelectbox
              size="sm"
              rounded="lg"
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
        </div>

        <div className="flex items-center gap-4 text-xs text-[#62686f]">
          <span>
            Alert Minggu Ini:{' '}
            <strong className="tabular-nums text-[#141313]">
              {(totals.belum + totals.sudah).toLocaleString('id-ID')}
            </strong>
          </span>
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={() => fetchKinerja(selectedWeek, selectedYear)}
            iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Muat Ulang
          </TtdkButton>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => fetchKinerja(selectedWeek, selectedYear)} />
      ) : loading && !data ? (
        <div className="space-y-6">
          <SkeletonCards count={2} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SkeletonChart height={340} />
            <SkeletonChart height={340} />
            <SkeletonChart height={340} />
            <SkeletonChart height={340} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Top-Left: Peringatan Dini */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#1e81e8] p-5"
            data-testid="panel-peringatan-dini"
          >
            <PanelHeader
              title="Peringatan Dini"
              subtitle={`Peringatan Dini Nasional Minggu ${activeWeek}`}
              icon={AlertOctagon}
              accentColor="#1e81e8"
              badgeBg="#ebf3ff"
              collapsed={Boolean(collapsedPanels.dini)}
              onToggleCollapse={() => togglePanel('dini')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
            />

            {!collapsedPanels.dini && (
              <div className="mt-4 space-y-3">
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.peringatan_dini || []}
                      margin={{ top: 8, right: 8, left: -12, bottom: 64 }}
                      onClick={(state) => {
                        if (state?.activeLabel) {
                          const clicked = String(state.activeLabel)
                          setSelectedProv((prev) => (prev === clicked ? null : clicked))
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                      <XAxis
                        dataKey="provinsi"
                        tick={{ fontSize: 9, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                        angle={-65}
                        textAnchor="end"
                        interval={0}
                        height={72}
                      />
                      <YAxis tick={RECHARTS_AXIS_TICK} allowDecimals={false} />
                      <Tooltip content={<AlertTooltip />} />
                      <Bar
                        dataKey="belum_verifikasi"
                        name="Belum Terverifikasi"
                        stackId="alert"
                        fill="#f02d2d"
                        radius={[0, 0, 0, 0]}
                      />
                      <Bar
                        dataKey="sudah_verifikasi"
                        name="Sudah Terverifikasi"
                        stackId="alert"
                        fill="#1e81e8"
                        radius={[3, 3, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-5 border-t border-slate-100 pt-2.5 text-xs font-medium text-[#62686f]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-5 rounded-[3px] bg-[#f02d2d]" />
                    Belum Terverifikasi ({totals.belum.toLocaleString('id-ID')})
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-5 rounded-[3px] bg-[#1e81e8]" />
                    Sudah Terverifikasi ({totals.sudah.toLocaleString('id-ID')})
                  </span>
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 2. Top-Right: Update Hasil Verifikasi Peringatan Dini */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#16b3ac] p-5"
            data-testid="panel-peta-verifikasi"
          >
            <PanelHeader
              title={`Update Hasil Verifikasi Peringatan Dini pada Minggu ke ${activeWeek} - ${activeYear}`}
              subtitle="Sebaran klaster alert peringatan dini di seluruh provinsi Indonesia"
              icon={MapPin}
              accentColor="#0d6b67"
              badgeBg="#e1fbfa"
              collapsed={Boolean(collapsedPanels.peta)}
              onToggleCollapse={() => togglePanel('peta')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
            />

            {!collapsedPanels.peta && (
              <div className="mt-4 space-y-3">
                <AlertVerificationMap
                  points={charts?.peta_verifikasi || []}
                  selectedProv={selectedProv}
                  onSelectProv={setSelectedProv}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-[#62686f]">
                  <span>Klik titik klaster untuk memperbesar sebaran wilayah.</span>
                  <Link href="/dashboard/spasial" className="font-semibold text-[#0d6b67] hover:underline">
                    Buka Pemetaan Risiko →
                  </Link>
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 3. Bottom-Left: Kelengkapan */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#ff8806] p-5"
            data-testid="panel-kelengkapan"
          >
            <PanelHeader
              title="Kelengkapan"
              subtitle={`Kelengkapan Unit Pelapor Menurut Provinsi Minggu ${activeWeek} Tahun ${activeYear}`}
              icon={CheckCircle2}
              accentColor="#ec7303"
              badgeBg="#fff5eb"
              collapsed={Boolean(collapsedPanels.kelengkapan)}
              onToggleCollapse={() => togglePanel('kelengkapan')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
            />

            {!collapsedPanels.kelengkapan && (
              <div className="mt-4 space-y-3">
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.kelengkapan || []}
                      margin={{ top: 8, right: 8, left: -12, bottom: 64 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                      <XAxis
                        dataKey="provinsi"
                        tick={{ fontSize: 9, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                        angle={-65}
                        textAnchor="end"
                        interval={0}
                        height={72}
                      />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                        tick={RECHARTS_AXIS_TICK}
                      />
                      <Tooltip content={<ComplianceTooltip mode="kelengkapan" />} />
                      <ReferenceLine
                        y={80}
                        stroke="#128f8a"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                      <Bar dataKey="kelengkapan_pct" name="Kelengkapan (%)" radius={[3, 3, 0, 0]}>
                        {(charts?.kelengkapan || []).map((entry, idx) => {
                          const pct = entry.kelengkapan_pct ?? 0
                          const fill = pct >= 80 ? '#128f8a' : pct >= 60 ? '#ff8806' : '#f02d2d'
                          return <Cell key={`kel-${idx}`} fill={fill} />
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-[#62686f]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#128f8a]" /> ≥80% Tercapai
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff8806]" /> 60–79% Perhatian
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f02d2d]" /> &lt;60% Rendah
                    </span>
                  </div>
                  <span className="ssds-mono text-[11px] font-semibold text-[#0d6b67]">Target ≥ 80%</span>
                </div>
              </div>
            )}
          </TtdkCard>

          {/* 4. Bottom-Right: Ketepatan */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            className="border-t-2 border-t-[#128f8a] p-5"
            data-testid="panel-ketepatan"
          >
            <PanelHeader
              title="Ketepatan"
              subtitle={`Ketepatan Unit Pelapor Menurut Provinsi Minggu ${activeWeek} Tahun ${activeYear}`}
              icon={Clock}
              accentColor="#128f8a"
              badgeBg="#e1fbfa"
              collapsed={Boolean(collapsedPanels.ketepatan)}
              onToggleCollapse={() => togglePanel('ketepatan')}
              onRefresh={() => fetchKinerja(selectedWeek, selectedYear)}
            />

            {!collapsedPanels.ketepatan && (
              <div className="mt-4 space-y-3">
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={charts?.ketepatan || []}
                      margin={{ top: 8, right: 8, left: -12, bottom: 64 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                      <XAxis
                        dataKey="provinsi"
                        tick={{ fontSize: 9, fill: SATUSEHAT_SEMANTIC.textSecondary }}
                        angle={-65}
                        textAnchor="end"
                        interval={0}
                        height={72}
                      />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                        tick={RECHARTS_AXIS_TICK}
                      />
                      <Tooltip content={<ComplianceTooltip mode="ketepatan" />} />
                      <ReferenceLine
                        y={80}
                        stroke="#1e81e8"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                      <Bar dataKey="ketepatan_pct" name="Ketepatan (%)" radius={[3, 3, 0, 0]}>
                        {(charts?.ketepatan || []).map((entry, idx) => {
                          const pct = entry.ketepatan_pct ?? 0
                          const fill = pct >= 80 ? '#1e81e8' : '#f02d2d'
                          return <Cell key={`ket-${idx}`} fill={fill} />
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-[#62686f]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1e81e8]" /> ≥80% Tepat Waktu
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f02d2d]" /> &lt;80% Belum Tercapai
                    </span>
                  </div>
                  <span className="ssds-mono text-[11px] font-semibold text-[#0d6b67]">Target ≥ 80%</span>
                </div>
              </div>
            )}
          </TtdkCard>
        </div>
      )}
    </div>
  )
}
