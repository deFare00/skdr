'use client'

import React, { useMemo } from 'react'
import {
  Activity,
  AlertTriangle,
  FileCheck2,
  HeartPulse,
  ShieldAlert,
} from 'lucide-react'
import TrendKpiCard, {
  buildSeriesTrend,
  fmtKpiNumber,
  type SparkPoint,
  type TrendKpiItem,
} from '@/components/dashboard/TrendKpiCard'
import { TtdkBadge, TtdkText } from '@/components/ui/Satusehat'
import type { SpasialResp } from '@/lib/spasial-api'

export default function IbsKpiCards({
  spasialData,
  loading,
  periodLabel,
  regionLabel,
}: {
  spasialData: SpasialResp | null
  loading: boolean
  periodLabel: string
  regionLabel: string
}) {
  const cards = useMemo<TrendKpiItem[]>(() => {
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
      for (const w of wilayahList) {
        sumL += Number(w.seri?.l?.[idx] || 0)
      }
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

    const kasusTrend = buildSeriesTrend(kasusSeries, r.chg?.kasus)
    const alertTrend = buildSeriesTrend(alertSeries, r.chg?.alert)
    const lapTrend = buildSeriesTrend(
      weeklyLaporan.some((x) => x.value > 0) ? weeklyLaporan : kasusSeries,
      r.chg?.laporan,
    )
    const klbTrend = buildSeriesTrend(klbSeries, r.chg?.klb)
    const kematianTrend = buildSeriesTrend(kematianSeries, r.chg?.kematian)

    const activeWilayahCount = wilayahList.filter(
      (w) => (w.kasus || 0) > 0 || (w.laporan || 0) > 0,
    ).length
    const totalUnit = Number(r.unit || 0)
    const cfrPct = Number(r.cfr ?? 0)

    return [
      {
        id: 'kasus',
        label: 'Total Kasus IBS',
        value: Number(r.kasus || 0),
        unit: 'kasus',
        icon: Activity,
        iconBg: '#e1fbfa',
        iconColor: '#0d6b67',
        extraNote: `${fmtKpiNumber(activeWilayahCount)} wilayah`,
        ...kasusTrend,
      },
      {
        id: 'alert',
        label: 'Alert / Sinyal IBS',
        value: Number(r.alert || 0),
        unit: 'sinyal',
        icon: AlertTriangle,
        iconBg: '#fff3e0',
        iconColor: '#d97706',
        extraNote: 'Ambang mingguan',
        ...alertTrend,
      },
      {
        id: 'laporan',
        label: 'Laporan Agregat',
        value: Number(r.laporan || 0),
        unit: 'laporan',
        icon: FileCheck2,
        iconBg: '#ebf3ff',
        iconColor: '#1e81e8',
        extraNote: `${fmtKpiNumber(totalUnit)} unit`,
        ...lapTrend,
      },
      {
        id: 'klb',
        label: 'Sinyal Berstatus KLB',
        value: Number(r.klb || 0),
        unit: 'kejadian',
        icon: ShieldAlert,
        iconBg: '#fdecec',
        iconColor: '#d93025',
        extraNote: 'Verifikasi KLB',
        ...klbTrend,
      },
      {
        id: 'kematian',
        label: 'Kematian IBS',
        value: Number(r.kematian || 0),
        unit: 'kasus',
        icon: HeartPulse,
        iconBg: '#f1f2f3',
        iconColor: '#4a4f53',
        extraNote: `CFR ${cfrPct.toFixed(2)}%`,
        ...kematianTrend,
      },
    ]
  }, [spasialData])

  return (
    <section className="space-y-3" data-testid="ibs-kpi-cards">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
            Ringkasan Indikator Surveilans IBS
          </TtdkText>
          <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
            {periodLabel}
          </TtdkBadge>
        </div>
        <span className="text-xs text-[#62686f]">
          Cakupan: <strong className="font-semibold text-[#141313]">{regionLabel}</strong> ·
          Perbandingan tren terhadap periode sebelumnya
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((item) => (
          <TrendKpiCard
            key={item.id}
            item={item}
            loading={loading && !spasialData}
            idPrefix="ibs-kpi"
          />
        ))}
      </div>
    </section>
  )
}
