'use client'

import React, { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Compass } from 'lucide-react'
import type {
  MapFeatureDatum,
  MapLegendItem,
  RisikoMapAnalysisProps,
} from '@/components/dashboard/PemetaanRisikoMap'
import { SkeletonMap } from '@/components/ui/Skeleton'
import { TtdkCard } from '@/components/ui/Satusehat'
import type { GiziDashData, KeracunanDashData } from '@/lib/dasbor-mbg-api'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { SATUSEHAT_SEMANTIC } from '@/lib/satusehat-theme'

const PemetaanRisikoMap = dynamic(
  () => import('@/components/dashboard/PemetaanRisikoMap'),
  {
    ssr: false,
    loading: () => <SkeletonMap height={540} />,
  },
)

type MbgMapMetric = 'kejadian' | 'kasus' | 'meninggal' | 'terpapar' | 'slhs'

const MBG_SCALE = ['#e4e5e7', '#b2eeec', '#4cc2bd', '#128f8a', '#094946'] as const
const MBG_ALERT_SCALE = ['#e4e5e7', '#fde68a', '#f59e0b', '#ea580c', '#b91c1c'] as const

const METRIC_META: Record<MbgMapMetric, { label: string; unit: string }> = {
  kejadian: { label: 'Kejadian', unit: 'kejadian' },
  kasus: { label: 'Kasus', unit: 'orang' },
  meninggal: { label: 'Kematian', unit: 'kasus' },
  terpapar: { label: 'Terpapar', unit: 'orang' },
  slhs: { label: 'Audit SLHS', unit: 'pemeriksaan' },
}

const fmtId = (v: number | null | undefined) =>
  v == null ? '0' : Math.round(v).toLocaleString('id-ID')

function normGeoName(s: string | null | undefined): string {
  return String(s || '')
    .toLowerCase()
    .replace(/^(provinsi|dki|daerah khusus ibukota|kota administrasi|kota|kabupaten|kab\.?|adm\.?)\s+/gi, '')
    .replace(/\b(kep\.?|kepulauan)\b/gi, 'kepulauan')
    .replace(/[^a-z0-9]/g, '')
}

interface GeoCatalogEntry {
  code: string
  name: string
  norm: string
  provCode?: string
}

interface UnifiedMbgArea {
  code: string
  name: string
  kejadian: number
  kasus: number
  meninggal: number
  terpapar: number
  sppg: number
  slhs: number
  slhsBaik: number
  slhsBelum: number
}

export default function MbgMapSection({
  kerData,
  giziData,
  loading,
  selectedProvCode,
  selectedKabCode,
  selectedProvName,
  lockedProv,
  periodLabel,
  onSelectProvinceCode,
  onSelectKabkotaCode,
  onResetNational,
}: {
  kerData: KeracunanDashData | null
  giziData: GiziDashData | null
  loading: boolean
  selectedProvCode: string
  selectedKabCode: string
  selectedProvName: string
  lockedProv: boolean
  periodLabel: string
  onSelectProvinceCode: (provCode: string) => void
  onSelectKabkotaCode: (kabCode: string) => void
  onResetNational: () => void
}) {
  const [metric, setMetric] = useState<MbgMapMetric>('kejadian')
  const [provGeo, setProvGeo] = useState<GeoCatalogEntry[]>([])
  const [kabGeo, setKabGeo] = useState<GeoCatalogEntry[]>([])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      fetch(`${PUBLIC_BASE_PATH}/data/indonesia-38-provinces.geojson`, { cache: 'force-cache' }).then((r) =>
        r.json(),
      ),
      fetch(`${PUBLIC_BASE_PATH}/data/indonesia-kabupaten.geojson`, { cache: 'force-cache' }).then((r) =>
        r.json(),
      ),
    ]).then(([pRes, kRes]) => {
      if (!active) return
      if (pRes.status === 'fulfilled' && Array.isArray(pRes.value?.features)) {
        const list: GeoCatalogEntry[] = []
        for (const f of pRes.value.features) {
          const props = f?.properties || {}
          const code = String(props.id_provinsi ?? props.KODE_PROV ?? props.PROVNO ?? '')
            .replace(/\D/g, '')
            .padStart(2, '0')
          const name = String(props.provinsi ?? props.PROVINSI ?? props.name ?? '').trim()
          if (code && name) list.push({ code, name, norm: normGeoName(name) })
        }
        setProvGeo(list)
      }
      if (kRes.status === 'fulfilled' && Array.isArray(kRes.value?.features)) {
        const list: GeoCatalogEntry[] = []
        for (const f of kRes.value.features) {
          const props = f?.properties || {}
          const rawCode = String(
            props.kode_kab ?? props.kode_kabkota ?? props.KODE_KAB ?? props.code ?? '',
          ).replace(/\D/g, '')
          const code = rawCode.length >= 4 ? rawCode.slice(0, 4) : rawCode.padStart(4, '0')
          const provCode = String(props.kode_prov ?? code.slice(0, 2)).replace(/\D/g, '').padStart(2, '0')
          const name = String(props.nama_kab ?? props.kabkota ?? props.KABKOTA ?? props.name ?? '').trim()
          if (code.length === 4 && name) {
            list.push({ code, name, norm: normGeoName(name), provCode })
          }
        }
        setKabGeo(list)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const resolveCode = useMemo(() => {
    const provByNorm = new Map<string, GeoCatalogEntry>()
    const provByCode = new Map<string, GeoCatalogEntry>()
    for (const p of provGeo) {
      provByNorm.set(p.norm, p)
      provByCode.set(p.code, p)
    }

    const kabSubset = selectedProvCode
      ? kabGeo.filter((k) => k.provCode === selectedProvCode)
      : kabGeo
    const kabByNorm = new Map<string, GeoCatalogEntry>()
    const kabByCode = new Map<string, GeoCatalogEntry>()
    for (const k of kabSubset) {
      kabByNorm.set(k.norm, k)
      kabByCode.set(k.code, k)
    }

    return (rawGeo: string | null | undefined, name: string | null | undefined): { code: string; canonicalName: string } | null => {
      const digits = String(rawGeo || '').replace(/\D/g, '')
      const n = normGeoName(name)

      if (selectedProvCode) {
        if (digits.length >= 4) {
          const c4 = digits.slice(0, 4)
          const hit = kabByCode.get(c4)
          if (hit) return { code: hit.code, canonicalName: hit.name }
        }
        if (n) {
          const exact = kabByNorm.get(n)
          if (exact) return { code: exact.code, canonicalName: exact.name }
          const fuzzy = kabSubset.find((k) => k.norm.includes(n) || n.includes(k.norm))
          if (fuzzy) return { code: fuzzy.code, canonicalName: fuzzy.name }
        }
        return null
      }

      if (digits.length === 2 && provByCode.has(digits)) {
        const hit = provByCode.get(digits)!
        return { code: hit.code, canonicalName: hit.name }
      }
      if (n) {
        const exact = provByNorm.get(n)
        if (exact) return { code: exact.code, canonicalName: exact.name }
        const fuzzy = provGeo.find((p) => p.norm.includes(n) || n.includes(p.norm))
        if (fuzzy) return { code: fuzzy.code, canonicalName: fuzzy.name }
      }
      return null
    }
  }, [provGeo, kabGeo, selectedProvCode])

  const areas = useMemo<UnifiedMbgArea[]>(() => {
    const byCode = new Map<string, UnifiedMbgArea>()

    const ensure = (code: string, name: string) => {
      let row = byCode.get(code)
      if (!row) {
        row = {
          code,
          name,
          kejadian: 0,
          kasus: 0,
          meninggal: 0,
          terpapar: 0,
          sppg: 0,
          slhs: 0,
          slhsBaik: 0,
          slhsBelum: 0,
        }
        byCode.set(code, row)
      }
      return row
    }

    // 1. Seed Keracunan MBG regions (prefer map.regions, fallback to ranking)
    const kerRegions = Array.isArray(kerData?.map?.regions) ? kerData!.map.regions : []
    if (kerRegions.length > 0 && ((selectedProvCode && kerData?.map?.level === 'kab') || (!selectedProvCode && kerData?.map?.level === 'prov'))) {
      for (const r of kerRegions) {
        const resolved = resolveCode(r.geo || r.key, r.name)
        if (!resolved) continue
        const row = ensure(resolved.code, r.name || resolved.canonicalName)
        row.kejadian += Number(r.kejadian || 0)
        row.kasus += Number(r.kasus || 0)
        row.meninggal += Number(r.meninggal || 0)
        row.terpapar += Number(r.terpapar || 0)
        row.sppg += Number(r.sppg_unik || 0)
      }
    } else {
      const rankList = selectedProvCode
        ? kerData?.ranking?.kabkota || []
        : kerData?.ranking?.provinsi || []
      for (const r of rankList) {
        const resolved = resolveCode(null, r.name)
        if (!resolved) continue
        const row = ensure(resolved.code, r.name || resolved.canonicalName)
        row.kejadian += Number(r.kejadian || 0)
        row.kasus += Number(r.kasus || 0)
        row.meninggal += Number(r.meninggal || 0)
        row.terpapar += Number(r.terpapar || 0)
      }
    }

    // 2. Merge Pengawasan SLHS regions
    const giziRegions = Array.isArray(giziData?.map?.regions) ? giziData!.map.regions : []
    for (const r of giziRegions) {
      const resolved = resolveCode(r.geo || r.key, r.name)
      if (!resolved) continue
      const row = ensure(resolved.code, r.name || resolved.canonicalName)
      row.slhs += Number(r.kunjungan || 0)
      row.slhsBaik += Number(r.rekap12_baik || 0)
      row.slhsBelum += Number(r.rekap12_belum_baik || 0)
      if (!row.sppg && r.sppg_unik) row.sppg = Number(r.sppg_unik || 0)
    }

    return Array.from(byCode.values()).sort(
      (a, b) => Number(b[metric] || 0) - Number(a[metric] || 0) || a.name.localeCompare(b.name, 'id'),
    )
  }, [kerData, giziData, selectedProvCode, resolveCode, metric])

  const { dataByCode, legend } = useMemo<{
    dataByCode: Record<string, MapFeatureDatum>
    legend: MapLegendItem[]
  }>(() => {
    const out: Record<string, MapFeatureDatum> = {}
    const scale = metric === 'meninggal' || metric === 'kasus' ? MBG_ALERT_SCALE : MBG_SCALE
    const vals = areas.map((a) => Number(a[metric] || 0))
    const maxV = Math.max(1, ...vals)
    const meta = METRIC_META[metric]
    const tierCounts = [0, 0, 0, 0, 0]

    for (const a of areas) {
      const val = Number(a[metric] || 0)
      const ratio = val <= 0 ? 0 : val / maxV
      const tier = val <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4
      tierCounts[tier] += 1
      const color = scale[tier]

      out[a.code] = {
        code: a.code,
        name: a.name,
        color,
        badgeText: fmtId(val),
        badgeColor: tier >= 3 ? color : '#0d6b67',
        primaryStat: `${meta.label} MBG: ${fmtId(val)} ${meta.unit}`,
        details: [
          { label: 'Kejadian Keracunan Pangan', value: fmtId(a.kejadian) },
          { label: 'Jumlah Kasus', value: `${fmtId(a.kasus)} orang` },
          { label: 'Kematian', value: fmtId(a.meninggal) },
          { label: 'Audit SLHS', value: `${fmtId(a.slhs)} pemeriksaan` },
          { label: 'SPPG Terkait', value: fmtId(a.sppg) },
        ],
      }
    }

    const legendItems: MapLegendItem[] = [
      { label: '0', color: scale[0], count: tierCounts[0] },
      { label: 'Rendah', color: scale[1], count: tierCounts[1] },
      { label: 'Menengah', color: scale[2], count: tierCounts[2] },
      { label: 'Tinggi', color: scale[3], count: tierCounts[3] },
      { label: 'Sangat Tinggi', color: scale[4], count: tierCounts[4] },
    ]
    return { dataByCode: out, legend: legendItems }
  }, [areas, metric])

  const analysis = useMemo<RisikoMapAnalysisProps>(() => {
    const k = kerData?.kpis
    const g = giziData?.kpis
    const meta = METRIC_META[metric]

    const top3 = areas
      .filter((a) => Number(a[metric] || 0) > 0)
      .slice(0, 3)
      .map((a) => `${a.name} (${fmtId(a[metric])})`)

    const summaryBullets: string[] = [
      `${periodLabel}: ${fmtId(k?.total_kejadian)} kejadian keracunan pangan MBG dengan ${fmtId(k?.total_kasus)} kasus dan ${fmtId(k?.total_meninggal)} kematian (CFR ${(k?.cfr_pct ?? 0).toFixed(2)}%).`,
      `Cakupan terdampak: ${fmtId(k?.provinsi_unik)} provinsi, ${fmtId(k?.kabkota_unik)} kab/kota, ${fmtId(k?.sppg_unik)} SPPG, dan ${fmtId(k?.total_sekolah_terdampak)} sekolah.`,
      `Pengawasan SLHS: ${fmtId(g?.total_kunjungan)} pemeriksaan (${fmtId(g?.rekap12_baik)} laik · ${fmtId(g?.rekap12_belum_baik)} pembinaan).`,
    ]
    if (top3.length > 0) {
      summaryBullets.push(`${meta.label} tertinggi: ${top3.join(', ')}.`)
    }

    const curveData =
      metric === 'slhs'
        ? (giziData?.weekly_trend || []).map((w) => ({
            label: w.label || `M${w.week}/${String(w.year).slice(-2)}`,
            value: Number(w.kunjungan || 0),
          }))
        : (kerData?.weekly_trend || []).map((w) => ({
            label: w.label || `M${w.week}/${String(w.year).slice(-2)}`,
            value: Number((w as any)[metric] ?? w.kejadian ?? 0),
          }))

    const lastPt = curveData[curveData.length - 1]
    const prevPt = curveData[curveData.length - 2]
    const chgVal =
      lastPt && prevPt && prevPt.value > 0
        ? ((lastPt.value - prevPt.value) / prevPt.value) * 100
        : null
    const chgText =
      chgVal === null ? '—' : `${chgVal > 0 ? '+' : ''}${chgVal.toFixed(1)}%`

    const hotspots = areas.slice(0, 20).map((a) => {
      const val = Number(a[metric] || 0)
      return {
        id: a.code,
        name: a.name,
        value: val,
        valueLabel: fmtId(val),
        subLabel: `${fmtId(a.kejadian)} kejadian · ${fmtId(a.kasus)} kasus · ${fmtId(a.slhs)} SLHS`,
        barColor: metric === 'meninggal' || metric === 'kasus' ? '#d93025' : SATUSEHAT_SEMANTIC.brandStrong,
      }
    })

    const activeArea = selectedKabCode
      ? areas.find((a) => a.code === selectedKabCode) || null
      : null

    let selectedDetail: RisikoMapAnalysisProps['selectedDetail'] = null
    if (activeArea) {
      selectedDetail = {
        id: activeArea.code,
        name: activeArea.name,
        subtitle: `${periodLabel} · Program MBG`,
        badgeText:
          activeArea.kejadian > 0
            ? `${fmtId(activeArea.kejadian)} Kejadian`
            : `${fmtId(activeArea.slhs)} SLHS`,
        badgeVariant: activeArea.kejadian > 0 ? 'warning' : 'primary',
        metrics: [
          { label: 'Kejadian', value: fmtId(activeArea.kejadian), tone: 'warning' },
          { label: 'Kasus', value: fmtId(activeArea.kasus), tone: activeArea.kasus > 0 ? 'danger' : 'default' },
          { label: 'Kematian', value: fmtId(activeArea.meninggal), tone: activeArea.meninggal > 0 ? 'danger' : 'default' },
          { label: 'Terpapar', value: fmtId(activeArea.terpapar), tone: 'default' },
          { label: 'Audit SLHS', value: fmtId(activeArea.slhs), tone: 'primary' },
          { label: 'SLHS Laik', value: fmtId(activeArea.slhsBaik), tone: 'success' },
        ],
        actionButton: {
          label: 'Lihat Detail Keracunan Pangan MBG',
          href: '/dashboard/mbg/keracunan',
        },
      }
    } else if (selectedProvCode) {
      selectedDetail = {
        id: selectedProvCode,
        name: selectedProvName || `Provinsi ${selectedProvCode}`,
        subtitle: `${periodLabel} · Program MBG`,
        badgeText: `${fmtId(k?.total_kejadian)} Kejadian`,
        badgeVariant: (k?.total_kejadian || 0) > 0 ? 'warning' : 'primary',
        metrics: [
          { label: 'Kejadian', value: fmtId(k?.total_kejadian), tone: 'warning' },
          { label: 'Kasus', value: fmtId(k?.total_kasus), tone: (k?.total_kasus || 0) > 0 ? 'danger' : 'default' },
          { label: 'Kematian', value: fmtId(k?.total_meninggal), tone: (k?.total_meninggal || 0) > 0 ? 'danger' : 'default' },
          { label: 'SPPG', value: fmtId(k?.sppg_unik), tone: 'default' },
          { label: 'Audit SLHS', value: fmtId(g?.total_kunjungan), tone: 'primary' },
          { label: 'SLHS Laik', value: fmtId(g?.rekap12_baik), tone: 'success' },
        ],
        curveTitle: 'TREN MINGGUAN MBG WILAYAH',
        curveData,
        actionButton: !lockedProv
          ? {
              label: 'Kembali ke Cakupan Nasional',
              onClick: onResetNational,
            }
          : {
              label: 'Lihat Detail Keracunan Pangan MBG',
              href: '/dashboard/mbg/keracunan',
            },
      }
    }

    return {
      title: selectedProvName || 'Indonesia',
      subtitle: `${periodLabel} · Keracunan Pangan MBG & Pengawasan SLHS`,
      summaryBullets,
      curveTitle: `KURVA MINGGUAN MBG (${meta.label.toUpperCase()})`,
      curveTooltip: `Sebaran mingguan ${meta.label.toLowerCase()} Program MBG sesuai filter aktif.`,
      curveData,
      curveSeriesLabel: meta.label,
      curveFooter: [
        { label: prevPt?.label || 'Minggu lalu', value: fmtId(prevPt?.value ?? 0), tone: 'default' },
        { label: lastPt?.label || 'Minggu ini', value: fmtId(lastPt?.value ?? 0), tone: 'default' },
        {
          label: 'Perubahan',
          value: chgText,
          tone:
            chgVal !== null && chgVal > 0
              ? 'danger'
              : chgVal !== null && chgVal < 0
              ? 'success'
              : 'default',
        },
      ],
      hotspotTitle: selectedProvCode ? 'Hotspot Kab/Kota MBG' : 'Hotspot Provinsi MBG',
      hotspotSubtitle: `Peringkat berdasarkan ${meta.label.toLowerCase()}`,
      hotspots,
      selectedId: selectedProvCode ? selectedKabCode || selectedProvCode : null,
      selectedDetail,
      emptyDetailHint:
        'Klik provinsi/kabupaten pada peta atau baris Hotspot untuk melihat rincian kejadian keracunan pangan, kasus terdampak, dan pengawasan SLHS.',
      onSelectHotspot: (code) => {
        if (selectedProvCode) {
          onSelectKabkotaCode(code === selectedKabCode ? '' : code)
        } else {
          onSelectProvinceCode(code)
        }
      },
      onClearSelection: () => {
        if (selectedKabCode) {
          onSelectKabkotaCode('')
        } else if (selectedProvCode && !lockedProv) {
          onResetNational()
        }
      },
    }
  }, [
    kerData,
    giziData,
    areas,
    metric,
    periodLabel,
    selectedProvCode,
    selectedKabCode,
    selectedProvName,
    lockedProv,
    onSelectProvinceCode,
    onSelectKabkotaCode,
    onResetNational,
  ])

  return (
    <section data-testid="mbg-map-section">
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="md"
        className="bg-white"
        headerBorder
        title={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-[#141313]">
                Peta Sebaran Keracunan Pangan &amp; SLHS MBG · {selectedProvName || 'Nasional'}
              </h2>
              <p className="truncate text-xs font-normal text-[#62686f]">
                {loading && !kerData
                  ? 'Memuat data spasial Program MBG…'
                  : selectedProvCode
                  ? `Menampilkan sebaran Kab/Kota di ${selectedProvName} · Lengkap dengan Pengaturan Peta & Analisa Wilayah`
                  : 'Menampilkan 38 Provinsi Indonesia · Klik wilayah untuk drilldown atau aktifkan layer Open-Meteo, BNPB InaRISK, BMKG, NASA FIRMS & Aliran Angin'}
              </p>
            </div>
          </div>
        }
        extra={
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] p-0.5"
            role="group"
            aria-label="Indikator Peta MBG"
          >
            {(Object.keys(METRIC_META) as MbgMapMetric[]).map((k) => {
              const active = metric === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMetric(k)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#0d6b67] text-white'
                      : 'text-[#4a4f53] hover:bg-white hover:text-[#141313]'
                  }`}
                >
                  {METRIC_META[k].label}
                </button>
              )
            })}
          </div>
        }
      >
        <PemetaanRisikoMap
          selectedProvCode={selectedProvCode}
          selectedKabCode={selectedKabCode}
          lockedProv={lockedProv}
          dataByCode={dataByCode}
          legend={legend}
          height={540}
          onSelectProvince={onSelectProvinceCode}
          onSelectKabkota={onSelectKabkotaCode}
          onResetNational={onResetNational}
          analysis={analysis}
        />
      </TtdkCard>
    </section>
  )
}
