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
import type { Area, SpasialResp } from '@/lib/spasial-api'

const PemetaanRisikoMap = dynamic(
  () => import('@/components/dashboard/PemetaanRisikoMap'),
  {
    ssr: false,
    loading: () => <SkeletonMap height={540} />,
  },
)

type EbsMapMetric = 'laporan' | 'kasus' | 'alert' | 'klb' | 'kematian'

const EBS_SCALE = ['#e4e5e7', '#b2eeec', '#4cc2bd', '#128f8a', '#094946'] as const

const METRIC_META: Record<EbsMapMetric, { label: string; unit: string }> = {
  laporan: { label: 'Laporan', unit: 'laporan' },
  kasus: { label: 'Kasus', unit: 'kasus' },
  alert: { label: 'Alert', unit: 'sinyal' },
  klb: { label: 'KLB', unit: 'KLB' },
  kematian: { label: 'Kematian', unit: 'kasus' },
}

const fmtId = (v: number | null | undefined) =>
  v == null ? '0' : Math.round(v).toLocaleString('id-ID')

export default function EbsMapSection({
  spasialData,
  loading,
  selectedProvCode,
  selectedKabCode,
  selectedProvName,
  lockedProv,
  periodLabel,
  diseaseLabel,
  onSelectProvinceCode,
  onSelectKabkotaCode,
  onResetNational,
}: {
  spasialData: SpasialResp | null
  loading: boolean
  selectedProvCode: string
  selectedKabCode: string
  selectedProvName: string
  lockedProv: boolean
  periodLabel: string
  diseaseLabel: string
  onSelectProvinceCode: (provCode: string) => void
  onSelectKabkotaCode: (kabCode: string) => void
  onResetNational: () => void
}) {
  const [metric, setMetric] = useState<EbsMapMetric>('laporan')

  const wilayahRows = useMemo<Area[]>(() => {
    const list = Array.isArray(spasialData?.wilayah) ? spasialData!.wilayah : []
    return [...list].sort(
      (a, b) =>
        Number((b as any)[metric] || 0) - Number((a as any)[metric] || 0) ||
        a.nama.localeCompare(b.nama, 'id'),
    )
  }, [spasialData?.wilayah, metric])

  const { dataByCode, legend } = useMemo<{
    dataByCode: Record<string, MapFeatureDatum>
    legend: MapLegendItem[]
  }>(() => {
    const out: Record<string, MapFeatureDatum> = {}
    const vals = wilayahRows.map((w) => Number((w as any)[metric] || 0))
    const maxV = Math.max(1, ...vals)
    const meta = METRIC_META[metric]
    const tierCounts = [0, 0, 0, 0, 0]

    for (const w of wilayahRows) {
      const cleanCode = String(w.code || '').replace(/\D/g, '')
      const code = selectedProvCode ? cleanCode.padStart(4, '0') : cleanCode.padStart(2, '0')
      const val = Number((w as any)[metric] || 0)
      const ratio = val <= 0 ? 0 : val / maxV
      const tier = val <= 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4
      tierCounts[tier] += 1
      const color = EBS_SCALE[tier]

      out[code] = {
        code,
        name: w.nama,
        color,
        badgeText: fmtId(val),
        badgeColor: tier >= 3 ? color : '#0d6b67',
        primaryStat: `${meta.label} EBS: ${fmtId(val)} ${meta.unit}`,
        details: [
          { label: 'Total Laporan EBS', value: fmtId(w.laporan) },
          { label: 'Total Kasus', value: fmtId(w.kasus) },
          { label: 'Alert / Sinyal', value: fmtId(w.alert) },
          { label: 'KLB', value: fmtId(w.klb) },
          { label: 'Kematian', value: fmtId(w.kematian) },
        ],
      }
    }

    const legendItems: MapLegendItem[] = [
      { label: '0', color: EBS_SCALE[0], count: tierCounts[0] },
      { label: 'Rendah', color: EBS_SCALE[1], count: tierCounts[1] },
      { label: 'Menengah', color: EBS_SCALE[2], count: tierCounts[2] },
      { label: 'Tinggi', color: EBS_SCALE[3], count: tierCounts[3] },
      { label: 'Sangat Tinggi', color: EBS_SCALE[4], count: tierCounts[4] },
    ]
    return { dataByCode: out, legend: legendItems }
  }, [wilayahRows, metric, selectedProvCode])

  const analysis = useMemo<RisikoMapAnalysisProps>(() => {
    const r = spasialData?.ringkasan || {}
    const meta = METRIC_META[metric]
    const interpretasi =
      spasialData?.interpretasi && spasialData.interpretasi.length > 0
        ? spasialData.interpretasi
        : [
            `${periodLabel}: ${fmtId(r.laporan)} laporan EBS dengan ${fmtId(r.kasus)} kasus dan ${fmtId(r.kematian)} kematian.`,
            `${fmtId(r.alert)} sinyal/alert kejadian dan ${fmtId(r.klb)} kejadian berstatus KLB terpantau di ${wilayahRows.length} wilayah.`,
            `Filter penyakit aktif: ${diseaseLabel} · Cakupan unit pelapor: ${fmtId(r.unit)} fasyankes.`,
          ]

    const kurvaRows = (Array.isArray(r.kurva) ? r.kurva : []).map((k: any, idx: number) => {
      let val = Number(k[metric] ?? 0)
      if (metric === 'laporan' && !val && Array.isArray(spasialData?.wilayah)) {
        val = spasialData!.wilayah.reduce((acc, w) => acc + Number(w.seri?.l?.[idx] || 0), 0)
      }
      return {
        label: String(k.label || ''),
        value: val || Number(k.kasus ?? 0),
      }
    })

    const chgVal = typeof r.chg_minggu === 'number' ? r.chg_minggu : null
    const chgText =
      chgVal === null ? '—' : `${chgVal > 0 ? '+' : ''}${chgVal.toFixed(1)}%`

    const hotspots = wilayahRows.slice(0, 20).map((w) => {
      const cleanCode = String(w.code || '').replace(/\D/g, '')
      const id = selectedProvCode ? cleanCode.padStart(4, '0') : cleanCode.padStart(2, '0')
      const val = Number((w as any)[metric] || 0)
      const chg = w.chg_minggu
      return {
        id,
        name: w.nama,
        value: val,
        valueLabel: fmtId(val),
        subLabel: `${fmtId(w.laporan)} laporan · ${fmtId(w.kasus)} kasus · ${fmtId(w.klb)} KLB`,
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

    const activeArea: Area | null = selectedKabCode
      ? wilayahRows.find(
          (w) => String(w.code || '').replace(/\D/g, '').padStart(4, '0') === selectedKabCode,
        ) || null
      : null

    let selectedDetail: RisikoMapAnalysisProps['selectedDetail'] = null
    if (activeArea) {
      selectedDetail = {
        id: selectedKabCode,
        name: activeArea.nama,
        subtitle: `${periodLabel} · Surveilans Kejadian EBS`,
        badgeText: activeArea.klb > 0 ? `${activeArea.klb} KLB` : `${fmtId(activeArea.laporan)} Laporan`,
        badgeVariant: activeArea.klb > 0 ? 'danger' : 'primary',
        metrics: [
          { label: 'Laporan', value: fmtId(activeArea.laporan), tone: 'primary' },
          { label: 'Kasus', value: fmtId(activeArea.kasus), tone: 'default' },
          { label: 'Alert', value: fmtId(activeArea.alert), tone: 'warning' },
          { label: 'KLB', value: fmtId(activeArea.klb), tone: activeArea.klb > 0 ? 'danger' : 'default' },
          { label: 'Kematian', value: fmtId(activeArea.kematian), tone: activeArea.kematian > 0 ? 'danger' : 'default' },
          { label: 'Unit Pelapor', value: fmtId(activeArea.unit), tone: 'success' },
        ],
        breakdownTitle: 'Rincian Surveilans EBS Wilayah',
        breakdownRows: [
          { label: 'Case Fatality Rate (CFR)', value: `${Number(activeArea.cfr ?? 0).toFixed(2)}%` },
          {
            label: 'Porsi Kasus Wilayah',
            value: activeArea.porsi != null ? `${Number(activeArea.porsi).toFixed(1)}%` : '—',
          },
          {
            label: 'Perubahan Mingguan',
            value:
              activeArea.chg_minggu == null
                ? '—'
                : `${activeArea.chg_minggu > 0 ? '+' : ''}${Number(activeArea.chg_minggu).toFixed(1)}%`,
            badgeVariant:
              activeArea.chg_minggu && activeArea.chg_minggu > 0 ? 'danger' : 'success',
          },
        ],
        actionButton: {
          label: 'Buka Analisa EBS Lanjutan',
          href: '/ebs/analisa',
        },
      }
    } else if (selectedProvCode && spasialData?.ringkasan) {
      selectedDetail = {
        id: selectedProvCode,
        name: selectedProvName || `Provinsi ${selectedProvCode}`,
        subtitle: `${periodLabel} · Surveilans Kejadian EBS`,
        badgeText: Number(r.klb || 0) > 0 ? `${fmtId(r.klb)} KLB` : `${fmtId(r.laporan)} Laporan`,
        badgeVariant: Number(r.klb || 0) > 0 ? 'danger' : 'primary',
        metrics: [
          { label: 'Laporan', value: fmtId(r.laporan), tone: 'primary' },
          { label: 'Kasus', value: fmtId(r.kasus), tone: 'default' },
          { label: 'Alert', value: fmtId(r.alert), tone: 'warning' },
          { label: 'KLB', value: fmtId(r.klb), tone: Number(r.klb || 0) > 0 ? 'danger' : 'default' },
          { label: 'Kematian', value: fmtId(r.kematian), tone: Number(r.kematian || 0) > 0 ? 'danger' : 'default' },
          { label: 'Unit Pelapor', value: fmtId(r.unit), tone: 'success' },
        ],
        curveTitle: 'KURVA EPIDEMI EBS WILAYAH',
        curveData: kurvaRows,
        actionButton: !lockedProv
          ? {
              label: 'Kembali ke Cakupan Nasional',
              onClick: onResetNational,
            }
          : {
              label: 'Buka Analisa EBS Lanjutan',
              href: '/ebs/analisa',
            },
      }
    }

    return {
      title: selectedProvName || 'Indonesia',
      subtitle: `${periodLabel} · Laporan Kejadian EBS`,
      summaryBullets: interpretasi,
      curveTitle: `KURVA EPIDEMI EBS (${meta.label.toUpperCase()} PER MINGGU)`,
      curveTooltip: `Sebaran mingguan ${meta.label.toLowerCase()} EBS sesuai filter aktif.`,
      curveData: kurvaRows,
      curveSeriesLabel: meta.label,
      curveFooter: [
        {
          label: spasialData?.minggu_lalu || 'Minggu lalu',
          value: fmtId(r.minggu_lalu),
          tone: 'default',
        },
        {
          label: spasialData?.minggu_ini || 'Minggu ini',
          value: fmtId(r.minggu_ini),
          tone: 'default',
        },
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
      hotspotTitle: selectedProvCode ? 'Hotspot Kab/Kota EBS' : 'Hotspot Provinsi EBS',
      hotspotSubtitle: `Peringkat berdasarkan ${meta.label.toLowerCase()} EBS`,
      hotspots,
      selectedId: selectedProvCode ? selectedKabCode || selectedProvCode : null,
      selectedDetail,
      emptyDetailHint:
        'Klik provinsi/kabupaten pada peta atau baris Hotspot untuk melihat rincian laporan kejadian EBS, kasus, sinyal, KLB, dan kurva epidemi.',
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
    spasialData,
    metric,
    periodLabel,
    diseaseLabel,
    wilayahRows,
    selectedProvCode,
    selectedKabCode,
    selectedProvName,
    lockedProv,
    onSelectProvinceCode,
    onSelectKabkotaCode,
    onResetNational,
  ])

  return (
    <section data-testid="ebs-map-section">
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
                Peta Sebaran Surveilans EBS · {selectedProvName || 'Nasional'}
              </h2>
              <p className="truncate text-xs font-normal text-[#62686f]">
                {loading && !spasialData
                  ? 'Memuat data spasial EBS…'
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
            aria-label="Indikator Peta EBS"
          >
            {(Object.keys(METRIC_META) as EbsMapMetric[]).map((k) => {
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
