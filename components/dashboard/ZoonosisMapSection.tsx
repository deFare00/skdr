'use client'

import React, { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Compass } from 'lucide-react'
import type {
  MapFeatureDatum,
  MapLegendItem,
  RisikoMapAnalysisProps,
} from '@/components/dashboard/PemetaanRisikoMap'
import { SkeletonMap } from '@/components/ui/Skeleton'
import { TtdkCard } from '@/components/ui/Satusehat'
import { SATUSEHAT_SEMANTIC } from '@/lib/satusehat-theme'
import {
  type ClusterItem,
  type MapCountDict,
  type MapCountListPoint,
  type SummaryDiseaseBlock,
  type TrendRow,
  type ZoonosisSummaryResp,
  toNum,
} from '@/lib/zoonosis-new-api'

const PemetaanRisikoMap = dynamic(
  () => import('@/components/dashboard/PemetaanRisikoMap'),
  {
    ssr: false,
    loading: () => <SkeletonMap height={540} />,
  },
)

type ZoonMapDiseaseKey = 'all' | '8' | '11' | '14' | '26'

const DISEASE_PILLS: Array<{ key: ZoonMapDiseaseKey; label: string; color: string }> = [
  { key: 'all', label: 'Semua Zoonosis', color: '#0d6b67' },
  { key: '8', label: 'GHPR / Rabies', color: '#16b3ac' },
  { key: '11', label: 'Flu Burung', color: '#1e81e8' },
  { key: '14', label: 'Antraks', color: '#4a4f53' },
  { key: '26', label: 'Leptospirosis', color: '#d97706' },
]

const ZOON_SCALE = ['#e4e5e7', '#b2eeec', '#4cc2bd', '#128f8a', '#094946'] as const

const fmtId = (v: number | null | undefined) =>
  v == null ? '0' : Math.round(v).toLocaleString('id-ID')

interface ZoonAreaAgg {
  code: string
  name: string
  total: number
  d8: number
  d11: number
  d14: number
  d26: number
}

export interface ZoonosisMapCardBucket {
  countsDict: MapCountDict
  pointsList: MapCountListPoint[]
  loading: boolean
}

export default function ZoonosisMapSection({
  mapCards,
  summaryData,
  trendRows,
  clusters,
  selectedProvCode,
  selectedKabCode,
  selectedProvName,
  lockedProv,
  periodLabel,
  onSelectProvinceCode,
  onSelectKabkotaCode,
  onResetNational,
}: {
  mapCards: Record<string, ZoonosisMapCardBucket>
  summaryData: ZoonosisSummaryResp | null
  trendRows: TrendRow[]
  clusters: ClusterItem[]
  selectedProvCode: string
  selectedKabCode: string
  selectedProvName: string
  lockedProv: boolean
  periodLabel: string
  onSelectProvinceCode: (provCode: string) => void
  onSelectKabkotaCode: (kabCode: string) => void
  onResetNational: () => void
}) {
  const [activeDisease, setActiveDisease] = useState<ZoonMapDiseaseKey>('all')

  const isLoading = Object.values(mapCards).some((c) => c.loading)

  const areas = useMemo<ZoonAreaAgg[]>(() => {
    const byCode = new Map<string, ZoonAreaAgg>()

    const addDict = (dKey: '8' | '11' | '14' | '26', dict?: MapCountDict) => {
      if (!dict) return
      for (const [rawCode, entry] of Object.entries(dict)) {
        const digits = String(rawCode || '').replace(/\D/g, '')
        if (!digits) continue
        const code = selectedProvCode
          ? digits.length >= 4
            ? digits.slice(0, 4)
            : digits.padStart(4, '0')
          : digits.padStart(2, '0')
        let row = byCode.get(code)
        if (!row) {
          row = {
            code,
            name: entry?.nama || `Wilayah ${code}`,
            total: 0,
            d8: 0,
            d11: 0,
            d14: 0,
            d26: 0,
          }
          byCode.set(code, row)
        }
        const n = toNum(entry?.n)
        if (dKey === '8') row.d8 += n
        if (dKey === '11') row.d11 += n
        if (dKey === '14') row.d14 += n
        if (dKey === '26') row.d26 += n
        row.total = row.d8 + row.d11 + row.d14 + row.d26
      }
    }

    addDict('8', mapCards['8']?.countsDict)
    addDict('11', mapCards['11']?.countsDict)
    addDict('14', mapCards['14']?.countsDict)
    addDict('26', mapCards['26']?.countsDict)

    const pickVal = (a: ZoonAreaAgg) =>
      activeDisease === '8'
        ? a.d8
        : activeDisease === '11'
        ? a.d11
        : activeDisease === '14'
        ? a.d14
        : activeDisease === '26'
        ? a.d26
        : a.total

    return Array.from(byCode.values()).sort(
      (a, b) => pickVal(b) - pickVal(a) || a.name.localeCompare(b.name, 'id'),
    )
  }, [mapCards, selectedProvCode, activeDisease])

  const pickAreaVal = (a: ZoonAreaAgg) =>
    activeDisease === '8'
      ? a.d8
      : activeDisease === '11'
      ? a.d11
      : activeDisease === '14'
      ? a.d14
      : activeDisease === '26'
      ? a.d26
      : a.total

  const activePill = DISEASE_PILLS.find((d) => d.key === activeDisease) || DISEASE_PILLS[0]

  const { dataByCode, legend } = useMemo<{
    dataByCode: Record<string, MapFeatureDatum>
    legend: MapLegendItem[]
  }>(() => {
    const out: Record<string, MapFeatureDatum> = {}
    const vals = areas.map((a) => pickAreaVal(a))
    const maxV = Math.max(1, ...vals)
    const tierCounts = [0, 0, 0, 0, 0]

    for (const a of areas) {
      const val = pickAreaVal(a)
      const ratio = val <= 0 ? 0 : val / maxV
      const tier = val <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4
      tierCounts[tier] += 1
      const color = ZOON_SCALE[tier]

      out[a.code] = {
        code: a.code,
        name: a.name,
        color,
        badgeText: fmtId(val),
        badgeColor: tier >= 3 ? color : '#0d6b67',
        primaryStat: `${activePill.label}: ${fmtId(val)} kasus PE`,
        details: [
          { label: 'Total Zoonosis', value: `${fmtId(a.total)} kasus` },
          { label: 'GHPR / Rabies', value: fmtId(a.d8) },
          { label: 'Flu Burung (AI)', value: fmtId(a.d11) },
          { label: 'Antraks', value: fmtId(a.d14) },
          { label: 'Leptospirosis', value: fmtId(a.d26) },
        ],
      }
    }

    const legendItems: MapLegendItem[] = [
      { label: '0', color: ZOON_SCALE[0], count: tierCounts[0] },
      { label: 'Rendah', color: ZOON_SCALE[1], count: tierCounts[1] },
      { label: 'Menengah', color: ZOON_SCALE[2], count: tierCounts[2] },
      { label: 'Tinggi', color: ZOON_SCALE[3], count: tierCounts[3] },
      { label: 'Sangat Tinggi', color: ZOON_SCALE[4], count: tierCounts[4] },
    ]
    return { dataByCode: out, legend: legendItems }
  }, [areas, activeDisease, activePill.label]) // eslint-disable-line react-hooks/exhaustive-deps

  const analysis = useMemo<RisikoMapAnalysisProps>(() => {
    const blocks = (['8_18', '8_31', '11', '14', '26'] as const).map(
      (k) => summaryData?.[k] as SummaryDiseaseBlock | undefined,
    )
    const sumTotal = blocks.reduce((acc, b) => acc + toNum(b?.total), 0)
    const sumKonf = blocks.reduce((acc, b) => acc + toNum(b?.konfirmasi), 0)
    const sumMgl = blocks.reduce((acc, b) => acc + toNum(b?.meninggal_semua), 0)
    const sumEbs = blocks.reduce((acc, b) => acc + toNum(b?.ebs?.alert || b?.ebs_linked), 0)

    const top3 = areas
      .filter((a) => pickAreaVal(a) > 0)
      .slice(0, 3)
      .map((a) => `${a.name} (${fmtId(pickAreaVal(a))})`)

    const summaryBullets: string[] = [
      `${periodLabel}: ${fmtId(sumTotal)} kasus PE Zoonosis (${fmtId(sumKonf)} terkonfirmasi, ${fmtId(sumMgl)} meninggal).`,
      `Tautan sinyal EBS Zoonosis tercatat sebanyak ${fmtId(sumEbs)} laporan dengan ${fmtId(clusters.length)} klaster aktif/terpantau.`,
      `Fokus peta: ${activePill.label} pada ${areas.filter((a) => pickAreaVal(a) > 0).length} wilayah berdata.`,
    ]
    if (top3.length > 0) {
      summaryBullets.push(`Wilayah kasus tertinggi: ${top3.join(', ')}.`)
    }

    const curveData = trendRows.map((r, i) => ({
      label: r.bulan_label || `M${String(toNum(r.minggu) || i + 1).padStart(2, '0')}`,
      value: toNum(r.total) || toNum(r.s0) + toNum(r.s1) + toNum(r.s2),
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
      const val = pickAreaVal(a)
      return {
        id: a.code,
        name: a.name,
        value: val,
        valueLabel: fmtId(val),
        subLabel: `GHPR/Rabies ${fmtId(a.d8)} · Lepto ${fmtId(a.d26)} · Antraks ${fmtId(a.d14)}`,
        barColor: SATUSEHAT_SEMANTIC.brandStrong,
      }
    })

    const activeArea = selectedKabCode
      ? areas.find((a) => a.code === selectedKabCode) || null
      : selectedProvCode
      ? areas.find((a) => a.code === selectedProvCode) || null
      : null

    let selectedDetail: RisikoMapAnalysisProps['selectedDetail'] = null
    if (activeArea) {
      selectedDetail = {
        id: activeArea.code,
        name: activeArea.name,
        subtitle: `${periodLabel} · Surveilans Zoonosis`,
        badgeText: `${fmtId(activeArea.total)} Kasus PE`,
        badgeVariant: activeArea.total > 0 ? 'primary' : 'neutral',
        metrics: [
          { label: 'Total Zoonosis', value: fmtId(activeArea.total), tone: 'primary' },
          { label: 'GHPR / Rabies', value: fmtId(activeArea.d8), tone: 'default' },
          { label: 'Flu Burung', value: fmtId(activeArea.d11), tone: 'default' },
          { label: 'Antraks', value: fmtId(activeArea.d14), tone: 'warning' },
          { label: 'Leptospirosis', value: fmtId(activeArea.d26), tone: 'warning' },
          { label: 'Klaster', value: fmtId(clusters.length), tone: 'danger' },
        ],
        actionButton:
          selectedProvCode && !lockedProv
            ? {
                label: 'Kembali ke Cakupan Nasional',
                onClick: onResetNational,
              }
            : {
                label: 'Lihat Daftar Laporan PE',
                href: '/pe',
              },
      }
    } else if (selectedProvCode) {
      selectedDetail = {
        id: selectedProvCode,
        name: selectedProvName || `Provinsi ${selectedProvCode}`,
        subtitle: `${periodLabel} · Surveilans Zoonosis`,
        badgeText: `${fmtId(sumTotal)} Kasus PE`,
        badgeVariant: 'primary',
        metrics: [
          { label: 'Total Kasus PE', value: fmtId(sumTotal), tone: 'primary' },
          { label: 'Konfirmasi', value: fmtId(sumKonf), tone: 'success' },
          { label: 'Meninggal', value: fmtId(sumMgl), tone: sumMgl > 0 ? 'danger' : 'default' },
          { label: 'Sinyal EBS', value: fmtId(sumEbs), tone: 'warning' },
        ],
        curveTitle: 'TREN KASUS ZOONOSIS WILAYAH',
        curveData,
        actionButton: !lockedProv
          ? {
              label: 'Kembali ke Cakupan Nasional',
              onClick: onResetNational,
            }
          : {
              label: 'Lihat Daftar Laporan PE',
              href: '/pe',
            },
      }
    }

    return {
      title: selectedProvName || 'Indonesia',
      subtitle: `${periodLabel} · ${activePill.label}`,
      summaryBullets,
      curveTitle: 'KURVA EPIDEMI ZOONOSIS',
      curveTooltip: 'Tren jumlah laporan PE zoonosis per periode aktif.',
      curveData,
      curveSeriesLabel: 'Kasus PE',
      curveFooter: [
        { label: prevPt?.label || 'Periode lalu', value: fmtId(prevPt?.value ?? 0), tone: 'default' },
        { label: lastPt?.label || 'Periode kini', value: fmtId(lastPt?.value ?? 0), tone: 'default' },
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
      hotspotTitle: selectedProvCode ? 'Hotspot Kab/Kota Zoonosis' : 'Hotspot Provinsi Zoonosis',
      hotspotSubtitle: `Peringkat kasus ${activePill.label}`,
      hotspots,
      selectedId: selectedProvCode ? selectedKabCode || selectedProvCode : null,
      selectedDetail,
      emptyDetailHint:
        'Klik provinsi pada peta atau baris Hotspot untuk melihat rincian kasus GHPR/Rabies, Flu Burung, Antraks, dan Leptospirosis.',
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
    summaryData,
    trendRows,
    clusters.length,
    areas,
    activeDisease,
    activePill.label,
    periodLabel,
    selectedProvCode,
    selectedKabCode,
    selectedProvName,
    lockedProv,
    onSelectProvinceCode,
    onSelectKabkotaCode,
    onResetNational,
  ]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section data-testid="zoonosis-unified-map-section">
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
                Peta Sebaran Surveilans Zoonosis Terpadu · {selectedProvName || 'Nasional'}
              </h2>
              <p className="truncate text-xs font-normal text-[#62686f]">
                {isLoading && areas.length === 0
                  ? 'Memuat sebaran spasial Zoonosis…'
                  : 'Menampilkan sebaran wilayah GHPR/Rabies, Flu Burung, Antraks & Leptospirosis · Lengkap dengan Pengaturan Peta & Analisa Wilayah'}
              </p>
            </div>
          </div>
        }
        extra={
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#e4e5e7] bg-[#f7f8f9] p-0.5"
            role="group"
            aria-label="Penyakit Peta Zoonosis"
          >
            {DISEASE_PILLS.map((p) => {
              const active = activeDisease === p.key
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setActiveDisease(p.key)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#0d6b67] text-white'
                      : 'text-[#4a4f53] hover:bg-white hover:text-[#141313]'
                  }`}
                >
                  {p.label}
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
