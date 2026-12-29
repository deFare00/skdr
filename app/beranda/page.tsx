'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  BookOpen,
  LayoutDashboard,
  List,
  Search,
} from 'lucide-react'
import { ErrorState, Skeleton } from '@/components/ui/Skeleton'
import { TtdkBadge, TtdkButton, TtdkCard, TtdkInput, TtdkText } from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'
import { useAuth } from '@/lib/skdr-auth'
import type { UserRegionScope } from '@/lib/region-scope'

interface BerandaLatestReport {
  key: string
  label: string
  source: 'ebs' | 'ibs' | 'pe'
  sourceLabel: string
  meta: string
  href: string
}

interface BerandaTopProvince {
  id: number
  code: string
  name: string
  ebsCases: number
  ibsCases: number
  ebsAlerts: number
  ibsAlerts: number
  ebsDeaths: number
  ibsDeaths: number
  unitCount: number
}

interface BerandaTopDisease {
  code: string
  name: string
  category: string
  cases: number
  alerts: number
  reports: number
  href: string
}

interface BerandaOverviewPayload {
  success: boolean
  preview_mode?: boolean
  meta: {
    tahun: number
    latestWeek: number
    sw: number
    periodStartIso: string
    periodEndIso: string
    rangeLabel: string
    dataPer: string
    scope?: UserRegionScope | null
  }
  release: {
    ebsAlerts: number
    ebsLaporan: number
    ebsCurve: number[]
    ibsCases: number
    ibsAlerts: number
    ibsLaporan: number
    ibsCurve: number[]
    zoonosisCases: number
    ebsProvinces: number
    ibsProvinces: number
    totalProvinces: number
    provCurve: number[]
    diseasesMonitored: number
    diseasesWithReports: number
    latestReports: BerandaLatestReport[]
  }
  situation: {
    ebsWeekReports: number
    ibsWeekAlerts: number
    ibsWeekCases: number
    provincesReviewed: number
    ebsDeteksiPct: number | null
    mbgEvents: number
    mbgCases: number
    ghprCases: number
    zoonosisCases: number
  }
  topProvinces: BerandaTopProvince[]
  topDiseases: BerandaTopDisease[]
  searchCatalog: {
    provinces: { id: number; code: string; name: string }[]
    diseases: { code: string; name: string; category: string }[]
  }
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function formatDateId(iso?: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-')
  const mIdx = Math.max(0, Math.min(11, parseInt(m, 10) - 1))
  return `${parseInt(d, 10)} ${MONTHS_ID[mIdx]} ${y}`
}

function fmtNum(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—'
  return Math.round(v).toLocaleString('id-ID')
}

function MiniSparkline({
  values,
  color,
}: {
  values: number[]
  color: string
}) {
  const clean = values.filter((n) => Number.isFinite(n))
  if (clean.length < 2) {
    return <div className="mt-2.5 h-7 w-full border-b border-dashed border-[#e4e5e7]" aria-hidden="true" />
  }
  const W = 160
  const H = 30
  const min = Math.min(...clean)
  const max = Math.max(...clean)
  const span = max - min || 1
  const pts = clean
    .map((v, i) => {
      const x = (i / (clean.length - 1)) * W
      const y = H - 3 - ((v - min) / span) * (H - 6)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const areaPts = `0,${H} ${pts} ${W},${H}`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 h-7 w-full" aria-hidden="true">
      <polygon points={areaPts} fill={color} fillOpacity={0.14} />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function SourceDot({ source, label }: { source: 'ebs' | 'ibs' | 'pe'; label?: string }) {
  const color =
    source === 'ebs' ? '#f59e0b' : source === 'ibs' ? '#0d6b67' : '#16b3ac'
  const text = label || (source === 'ebs' ? 'EBS' : source === 'ibs' ? 'IBS' : 'Kasus PE')
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4a4f53]">
      <span
        className="inline-block h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span>{text}</span>
    </span>
  )
}

export default function BerandaPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const scope = user?.scope || null

  const [data, setData] = useState<BerandaOverviewPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await peFetch<BerandaOverviewPayload>('/api/v1/beranda/overview')
      setData(res)
    } catch (e: any) {
      setError(e?.message || 'Gagal memuat ringkasan data Beranda SKDR.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    void loadOverview()
  }, [authLoading, loadOverview])

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2 || !data?.searchCatalog) return []
    const disHits = data.searchCatalog.diseases
      .filter((d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q))
      .slice(0, 5)
      .map((d) => ({
        key: `dis-${d.code}`,
        label: d.name,
        kind: 'Penyakit IBS',
        href: '/dashboard-skdr/ibs',
      }))
    const provHits = data.searchCatalog.provinces
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((p) => ({
        key: `prov-${p.id}`,
        label: p.name,
        kind: 'Wilayah',
        href: '/dashboard-skdr/pemetaan-risiko',
      }))
    return [...disHits, ...provHits]
  }, [query, data?.searchCatalog])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (suggestions[0]) {
      router.push(suggestions[0].href)
      return
    }
    if (query.trim()) {
      router.push('/dashboard-skdr/ibs')
    }
  }

  const meta = data?.meta
  const rel = data?.release
  const sit = data?.situation
  const scopeLabel = scope?.label || 'Indonesia'

  const exploreCards = useMemo(
    () => [
      {
        num: '01',
        title: 'Jelajahi per Provinsi',
        desc: 'Lihat sebaran sinyal EBS, kasus IBS, dan profil risiko per provinsi serta kabupaten/kota pada peta dan tabel wilayah.',
        foot: rel
          ? `${fmtNum(Math.max(rel.ebsProvinces, rel.ibsProvinces))} dari ${fmtNum(rel.totalProvinces)} wilayah memiliki data`
          : 'Memuat cakupan wilayah…',
        href: '/dashboard-skdr/pemetaan-risiko',
      },
      {
        num: '02',
        title: 'Jelajahi per Penyakit',
        desc: 'Profil tren mingguan setiap penyakit potensial KLB, distribusi wilayah, dan perbandingan periode indikator IBS.',
        foot: rel
          ? `${fmtNum(rel.diseasesMonitored)} penyakit terdaftar · ${fmtNum(rel.diseasesWithReports)} memiliki laporan`
          : 'Memuat daftar penyakit…',
        href: '/dashboard-skdr/ibs',
      },
      {
        num: '03',
        title: 'Analisa Kinerja EBS (7-1-7)',
        desc: 'Pemantauan kecepatan deteksi (≤7 hari), notifikasi (≤1 hari), dan respons (≤7 hari) laporan kejadian EBS SKDR.',
        foot: sit
          ? `${fmtNum(sit.ebsWeekReports)} laporan M${meta?.latestWeek || 41}${
              sit.ebsDeteksiPct != null ? ` · Deteksi ${sit.ebsDeteksiPct.toFixed(1)}%` : ''
            }`
          : 'Memuat kinerja EBS…',
        href: '/dashboard-skdr/ebs',
      },
      {
        num: '04',
        title: 'Program MBG & Zoonosis',
        desc: 'Pantau kejadian keracunan pangan Program MBG, audit SLHS, serta surveilans Zoonosis (GHPR, Rabies, Leptospirosis).',
        foot: sit
          ? `${fmtNum(sit.mbgEvents)} kejadian MBG · ${fmtNum(sit.ghprCases)} kasus GHPR`
          : 'Memuat data MBG & Zoonosis…',
        href: '/dashboard-skdr/mbg',
      },
    ],
    [rel, sit, meta?.latestWeek],
  )

  return (
    <div className="flex flex-col bg-white text-[#141313]" data-testid="beranda-page">
      {/* HERO SECTION — Airy SATUSEHAT Mint-White Canvas + RILIS DATA TERKINI Card */}
      <section
        className="relative overflow-hidden border-b border-[#e4e5e7]"
        style={{
          background:
            'linear-gradient(135deg, #f3fbfa 0%, #ffffff 48%, #edf7f7 100%)',
        }}
        data-testid="beranda-hero"
      >
        {/* Subtle SATUSEHAT dot pattern & soft surveillance wash */}
        <div className="ssds-dots-corner pointer-events-none absolute inset-0 opacity-75" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, #b2eeec 0%, transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-7 px-4 py-7 sm:px-6 lg:px-8 xl:grid-cols-12 xl:gap-8 xl:py-9">
          {/* Left Column: Headline, Copy, Search & Quick Actions */}
          <div className="min-w-0 space-y-4 xl:col-span-6 xl:pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="ssds-eyebrow">
                SKDR · SISTEM KEWASPADAAN DINI DAN RESPONS
              </span>
              {scope && (
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
                  {scope.label}
                </TtdkBadge>
              )}
            </div>

            <TtdkText
              as="h1"
              weight="bold"
              className="block text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#141313] sm:text-[34px] xl:text-[38px]"
              style={{ fontStyle: 'normal' }}
            >
              Kenali sinyal lebih awal.
              <br />
              Respons lebih cepat.
            </TtdkText>

              <p className="text-base font-semibold leading-snug text-[#0d6b67] sm:text-[18px]">
                Surveilans penyakit zoonosis dan penyakit potensial KLB di {scopeLabel}
              </p>

              <p className="max-w-xl text-sm leading-relaxed text-[#62686f]">
                SKDR menghimpun sinyal kejadian dari <em>Event-Based Surveillance</em> (EBS),
                laporan mingguan agregat <em>Indicator-Based Surveillance</em> (IBS), dan laporan
                individual Penyelidikan Epidemiologi (Kasus PE) agar tim program, Dinas Kesehatan
                provinsi, dan Dinas Kesehatan kabupaten/kota dapat memantau situasi, menilai
                ketepatan respons, dan menindaklanjuti kasus. Angka dari setiap sumber selalu diberi
                label dan tidak dijumlahkan.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="relative max-w-xl pt-1"
                data-testid="beranda-search"
              >
                <div className="flex items-stretch gap-2">
                  <div className="flex-1">
                    <TtdkInput
                      value={query}
                      onChange={(e: any) => setQuery(e?.target?.value ?? '')}
                      placeholder="Cari penyakit, provinsi, atau laporan…"
                      aria-label="Cari penyakit, provinsi, atau laporan"
                      size="sm"
                      rounded="md"
                      block
                      iconLeft={<Search className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                    />
                  </div>
                  <TtdkButton
                    type="submit"
                    variant="primary"
                    appearance="solid"
                    size="sm"
                    rounded="md"
                    className="shrink-0 px-5 font-semibold tracking-wide"
                  >
                    CARI
                  </TtdkButton>
                </div>

                {suggestions.length > 0 && (
                  <ul className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-[#e4e5e7] bg-white shadow-lg">
                    {suggestions.map((item) => (
                      <li key={item.key} className="border-b border-[#f1f2f3] last:border-b-0">
                        <Link
                          href={item.href}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition hover:bg-[#f2fefe]"
                        >
                          <span className="truncate font-semibold text-[#141313]">
                            {item.label}
                          </span>
                          <span className="shrink-0 text-[11px] font-medium text-[#62686f]">
                            {item.kind}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </form>

              {/* 3 Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link href="/dashboard-skdr" data-testid="beranda-cta-dasbor">
                  <TtdkButton
                    type="button"
                    variant="primary"
                    appearance="solid"
                    size="sm"
                    rounded="md"
                    iconLeft={<LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Lihat Dasbor
                  </TtdkButton>
                </Link>
                <Link href="/konfigurasi/parameter/umum/penyakit" data-testid="beranda-cta-penyakit">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    iconLeft={<List className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Daftar Penyakit
                  </TtdkButton>
                </Link>
                <Link href="/dokumentasi" data-testid="beranda-cta-docs">
                  <TtdkButton
                    type="button"
                    variant="neutral"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    iconLeft={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Dokumentasi
                  </TtdkButton>
                </Link>
              </div>
            </div>

            {/* Right Column: RILIS DATA TERKINI Floating SATUSEHAT Card */}
            <div className="min-w-0 xl:col-span-6">
              <TtdkCard
                variant="bordered"
                rounded="md"
                size="md"
                className="bg-white/95 shadow-[0_8px_30px_rgba(9,73,70,0.06)] backdrop-blur-xs"
                data-testid="beranda-release-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0d6b67]">
                      RILIS DATA TERKINI
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#62686f]">
                      {meta
                        ? `Periode ${meta.rangeLabel} (${formatDateId(meta.periodStartIso)} – ${formatDateId(meta.periodEndIso)})`
                        : 'Memuat periode pelaporan aktif…'}
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-md bg-[#141313] px-2.5 py-1 text-[10.5px] font-semibold text-white tabular-nums">
                    {meta ? `s.d. ${formatDateId(meta.periodEndIso)}` : 'Memuat…'}
                  </span>
                </div>

                {error ? (
                  <ErrorState className="mt-4" message={error} onRetry={loadOverview} />
                ) : loading && !rel ? (
                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="rounded-xl border border-[#e4e5e7] p-3">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="mt-2 h-7 w-24" />
                          <Skeleton className="mt-2 h-6 w-full" />
                        </div>
                      ))}
                    </div>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-5 w-full" />
                    ))}
                  </div>
                ) : rel ? (
                  <>
                    {/* 2x2 KPI Mini Tiles with Real Live Sparklines */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#e4e5e7] bg-[#fcfdfd] p-3.5">
                        <SourceDot source="ebs" label="SINYAL EBS" />
                        <div className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight text-[#141313] tabular-nums">
                          {fmtNum(rel.ebsAlerts)}
                        </div>
                        <MiniSparkline values={rel.ebsCurve} color="#f59e0b" />
                      </div>

                      <div className="rounded-xl border border-[#e4e5e7] bg-[#fcfdfd] p-3.5">
                        <SourceDot source="ibs" label="KASUS IBS" />
                        <div className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight text-[#141313] tabular-nums">
                          {fmtNum(rel.ibsCases)}
                        </div>
                        <MiniSparkline values={rel.ibsCurve} color="#16b3ac" />
                      </div>

                      <div className="rounded-xl border border-[#e4e5e7] bg-[#fcfdfd] p-3.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#62686f]">
                          {scope ? 'WILAYAH TERDAMPAK' : 'PROVINSI TERDAMPAK'}
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight text-[#141313] tabular-nums">
                          {fmtNum(rel.ebsProvinces)} · {fmtNum(rel.ibsProvinces)}
                        </div>
                        <p className="mt-1 text-[10.5px] text-[#62686f]">
                          EBS · IBS (tidak dijumlahkan)
                        </p>
                        <MiniSparkline values={rel.provCurve} color="#f59e0b" />
                      </div>

                      <div className="rounded-xl border border-[#e4e5e7] bg-[#fcfdfd] p-3.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#62686f]">
                          PENYAKIT DIPANTAU
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight text-[#141313] tabular-nums">
                          {fmtNum(rel.diseasesMonitored)}
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-[#62686f]">
                          {fmtNum(rel.diseasesWithReports)} penyakit IBS memiliki laporan aktif ·{' '}
                          {fmtNum(rel.zoonosisCases)} kasus PE Zoonosis
                        </p>
                      </div>
                    </div>

                    {/* LAPORAN TERBARU Live Feed */}
                    <div className="mt-5">
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#141313]">
                        LAPORAN TERBARU
                      </h3>
                      <ul
                        className="mt-2 divide-y divide-[#eef0f2] text-[12.5px]"
                        data-testid="beranda-latest-list"
                      >
                        {rel.latestReports.map((item) => (
                          <li key={item.key}>
                            <Link
                              href={item.href}
                              className="flex items-center justify-between gap-3 py-2 transition hover:bg-[#f7fafa]"
                            >
                              <span className="min-w-0 truncate font-semibold text-[#141313]">
                                {item.label}
                              </span>
                              <span className="flex shrink-0 items-center gap-3">
                                <SourceDot source={item.source} label={item.sourceLabel} />
                                <span className="text-[11px] text-[#62686f] tabular-nums">
                                  {item.meta}
                                </span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-4 border-t border-[#eef0f2] pt-3 text-[10.5px] leading-relaxed text-[#62686f]">
                      Sinyal EBS adalah hasil penyaringan laporan kejadian, bukan penetapan KLB.
                      Laporan IBS dan Kasus PE berasal dari laporan surveilans resmi fasyankes dan
                      Dinas Kesehatan yang disajikan terpisah menurut sumbernya.
                    </p>
                    <Link
                      href="/dokumentasi"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0d6b67] hover:underline"
                    >
                      Sumber & metode <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </>
                ) : null}
              </TtdkCard>
            </div>
          </div>
        </section>

        {/* SECTION 2: TINJAUAN SITUASI — Perhatian Saat Ini */}
        <section
          className="border-b border-[#e4e5e7] bg-white"
          data-testid="beranda-situation"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-7 px-4 py-8 sm:px-6 lg:px-8 xl:grid-cols-12 xl:py-10">
            <div className="xl:col-span-5">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#62686f]">
                TINJAUAN SITUASI · {meta ? formatDateId(meta.periodEndIso) : 'Minggu Aktif'}
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-[-0.02em] text-[#141313] sm:text-[26px]">
                Perhatian Saat Ini
              </h2>
              <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#62686f] sm:text-[13px]">
                Sinyal EBS adalah hasil penyaringan laporan kejadian dan bukan penetapan KLB.
                Setiap sinyal perlu diverifikasi oleh petugas sebelum ditindaklanjuti.
              </p>
              <Link
                href="/dashboard-skdr"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0d6b67] hover:underline"
              >
                Buka dasbor lengkap <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 xl:col-span-7">
              <div>
                <div className="text-3xl font-extrabold leading-none tracking-[-0.03em] text-[#141313] tabular-nums sm:text-4xl">
                  {loading && !sit ? '—' : fmtNum(sit?.ebsWeekReports)}
                </div>
                <div className="mt-2 text-xs font-semibold text-[#141313]">
                  Sinyal EBS minggu terakhir
                </div>
                <div className="mt-0.5 text-[11px] text-[#62686f]">
                  {meta
                    ? `M${meta.latestWeek} (${formatDateId(meta.periodStartIso)} – ${formatDateId(meta.periodEndIso)})`
                    : 'Periode minggu aktif'}
                </div>
              </div>

              <div>
                <div className="text-3xl font-extrabold leading-none tracking-[-0.03em] text-[#141313] tabular-nums sm:text-4xl">
                  {loading && !sit ? '—' : fmtNum(sit?.ibsWeekAlerts)}
                </div>
                <div className="mt-2 text-xs font-semibold text-[#141313]">
                  Alert IBS minggu terakhir
                </div>
                <div className="mt-0.5 text-[11px] text-[#62686f]">
                  {sit
                    ? `dari ${fmtNum(sit.ibsWeekCases)} kasus IBS M${meta?.latestWeek || 41}`
                    : 'Laporan agregat mingguan'}
                </div>
              </div>

              <div>
                <div className="text-3xl font-extrabold leading-none tracking-[-0.03em] text-[#141313] tabular-nums sm:text-4xl">
                  {loading && !sit ? '—' : fmtNum(sit?.provincesReviewed)}
                </div>
                <div className="mt-2 text-xs font-semibold text-[#141313]">
                  {scope ? 'Wilayah ditinjau' : 'Provinsi ditinjau'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#62686f]">
                  memiliki laporan aktif pada minggu terakhir
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Mulai Menjelajah (4 Numbered SATUSEHAT Cards) */}
        <section
          className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 xl:py-9"
          data-testid="beranda-explore"
        >
          <h2 className="text-lg font-extrabold tracking-[-0.02em] text-[#141313] sm:text-xl">
            Mulai Menjelajah
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {exploreCards.map((card) => (
              <Link key={card.num} href={card.href} className="block h-full">
                <TtdkCard
                  variant="bordered"
                  rounded="md"
                  size="md"
                  hoverable
                  className="flex h-full flex-col bg-white"
                >
                  <div className="flex h-full flex-col">
                    <span className="ssds-mono text-[11px] font-bold text-[#0d6b67]">
                      {card.num}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-[#141313]">{card.title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#62686f]">
                      {card.desc}
                    </p>
                    <div className="mt-4 border-t border-[#eef0f2] pt-2.5 text-[11px] font-semibold text-[#4a4f53]">
                      {card.foot}
                    </div>
                  </div>
                </TtdkCard>
              </Link>
            ))}
          </div>
        </section>

        {/* SECTION 4: Provinsi dengan Cakupan Tertinggi (2x3) + Penyakit Utama (Right List) */}
        <section className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-4 pb-10 sm:px-6 lg:px-8 xl:grid-cols-12">
          {/* Left: Top 6 Provinces */}
          <div className="xl:col-span-8" data-testid="beranda-top-provinces">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#e4e5e7] pb-3">
              <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#141313] sm:text-lg">
                {scope ? `Wilayah dengan Cakupan Tertinggi (${scope.label})` : 'Provinsi dengan Cakupan Tertinggi'}
              </h2>
              <Link
                href="/dashboard-skdr"
                className="shrink-0 text-xs font-bold text-[#0d6b67] hover:underline"
              >
                Lihat semua {rel ? fmtNum(rel.totalProvinces) : '38'} →
              </Link>
            </div>

            {loading && !data ? (
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : data?.topProvinces?.length ? (
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {data.topProvinces.map((prov) => (
                  <Link
                    key={`${prov.id}-${prov.code}`}
                    href="/dashboard-skdr"
                    className="block h-full"
                  >
                    <TtdkCard
                      variant="bordered"
                      rounded="md"
                      size="sm"
                      hoverable
                      className="h-full bg-white"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-bold text-[#141313]">
                          {prov.name}
                        </span>
                        <span className="ssds-mono shrink-0 text-[11px] font-semibold text-[#62686f]">
                          {prov.code || '—'}
                        </span>
                      </div>

                      <dl className="mt-3 grid grid-cols-3 gap-2">
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#62686f]">
                            KASUS
                          </dt>
                          <dd className="mt-0.5 text-[11.5px] font-bold tabular-nums">
                            <span className="text-[#d97706]">{fmtNum(prov.ebsCases)}</span>
                            <span className="mx-1 text-[#cacccf]">·</span>
                            <span className="text-[#0d6b67]">{fmtNum(prov.ibsCases)}</span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#62686f]">
                            ALERT
                          </dt>
                          <dd className="mt-0.5 text-[11.5px] font-bold tabular-nums">
                            <span className="text-[#d97706]">{fmtNum(prov.ebsAlerts)}</span>
                            <span className="mx-1 text-[#cacccf]">·</span>
                            <span className="text-[#0d6b67]">{fmtNum(prov.ibsAlerts)}</span>
                          </dd>
                        </div>
                        <div className="text-right">
                          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#62686f]">
                            UNIT
                          </dt>
                          <dd className="mt-0.5 text-[11.5px] font-bold text-[#141313] tabular-nums">
                            {fmtNum(prov.unitCount)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 border-t border-[#f1f2f3] pt-2 text-[10.5px] text-[#62686f]">
                        Data {meta?.rangeLabel || 'M30–M41 2026'}
                      </div>
                    </TtdkCard>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#62686f]">Belum ada data cakupan wilayah.</p>
            )}

            <p className="mt-3 text-[11px] text-[#62686f]">
              Kasus dan alert ditampilkan terpisah:{' '}
              <span className="font-semibold text-[#d97706]">EBS (jingga)</span> ·{' '}
              <span className="font-semibold text-[#0d6b67]">IBS (hijau toska)</span>. Peringkat
              berdasarkan total volume kasus aktif.
            </p>
          </div>

          {/* Right: Penyakit Utama */}
          <div className="xl:col-span-4" data-testid="beranda-top-diseases">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#e4e5e7] pb-3">
              <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#141313] sm:text-lg">
                Penyakit Utama
              </h2>
              <Link
                href="/dashboard-skdr/ibs"
                className="shrink-0 text-xs font-bold text-[#0d6b67] hover:underline"
              >
                Lihat semua →
              </Link>
            </div>

            {loading && !data ? (
              <div className="mt-4 space-y-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : data?.topDiseases?.length ? (
              <ul className="mt-3 divide-y divide-[#e4e5e7] border-b border-[#e4e5e7]">
                {data.topDiseases.map((dis) => (
                  <li key={dis.code}>
                    <Link
                      href={dis.href}
                      className="group flex items-center justify-between gap-3 px-2 py-3 transition hover:bg-[#f2fefe]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#141313] group-hover:text-[#0d6b67]">
                          {dis.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#62686f]">
                          {dis.category}
                          {dis.cases > 0 ? ` · ${fmtNum(dis.cases)} kasus` : ''}
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#0d6b67] transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[#62686f]">Belum ada data penyakit utama.</p>
            )}
          </div>
        </section>
    </div>
  )
}
