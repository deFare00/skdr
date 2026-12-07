'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Activity, CheckCircle2, Globe2, Newspaper, Radio } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { ErrorState, SkeletonCards, SkeletonTable } from '@/components/ui/Skeleton'
import {
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
} from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'

export default function MediaMonitoringPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState<any>(null)
  const [history, setHistory] = useState<any>(null)
  const [ebsWilayah, setEbsWilayah] = useState<any[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/crawling-stats/live').catch(() => ({ data: null })),
      peFetch('/api/v1/crawl-history/summary').catch(() => ({ data: null })),
      peFetch('/api/v1/ebs-wilayah').catch(() => ({ data: [] })),
    ])
      .then(([lRes, hRes, wRes]) => {
        if (!active) return
        setLive(lRes.data)
        setHistory(hRes.data)
        const list = Array.isArray(wRes.data) ? wRes.data : wRes.data?.items || []
        setEbsWilayah(list)
      })
      .catch((e) => active && setError(e?.message || 'Data pemantauan media belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Pemantauan Rumor &amp; Berita"
        title="Media Monitoring &amp; Sinyal EBS"
        subtitle="Pemantauan aktivitas pengumpulan berita kesehatan masyarakat, sinyal media daring, serta kelengkapan geolokasi laporan EBS."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/ebs">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
                Sinkronisasi EBS
              </TtdkButton>
            </Link>
            <Link href="/ebs/laporan">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                Buka Formulir EBS
              </TtdkButton>
            </Link>
          </div>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={() => setTick((x) => x + 1)} />
      ) : loading ? (
        <div className="space-y-4">
          <SkeletonCards count={4} />
          <SkeletonTable rows={5} cols={4} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Sinyal / Berita</span>
                <Newspaper className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {live?.total ?? history?.raw_reports ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Rekaman sinyal &amp; laporan terhimpun</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Terpetakan Geospasial</span>
                <Globe2 className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {history?.with_geo ?? history?.mapped ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Memiliki koordinat wilayah tervalidasi</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Menunggu Tinjauan</span>
                <Radio className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#141313]">
                {history?.needs_review ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Sinyal perlu verifikasi petugas</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status Kanal</span>
                <Activity className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2">
                <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Aktif
                </TtdkBadge>
              </div>
              <p className="mt-2 text-xs text-slate-500">Terhubung ke pemantauan EBS nasional</p>
            </TtdkCard>
          </div>

          <div className="skdr-table-card">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-[#141313]">Sebaran Sinyal Media &amp; EBS per Wilayah</h2>
            </div>
            {ebsWilayah.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada rincian sebaran wilayah media monitoring saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Provinsi / Wilayah</TtdkTableHead>
                      <TtdkTableHead>Jumlah Sinyal / Alert</TtdkTableHead>
                      <TtdkTableHead>Kasus Dilaporkan</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {ebsWilayah.slice(0, 30).map((w: any, idx: number) => (
                      <TtdkTableRow key={w.id || w.province_name || idx}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {w.province_name || w.nama || w.provinsi || `Wilayah #${idx + 1}`}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">{w.alerts ?? w.total ?? w.count ?? 0}</TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">{w.cases ?? w.kasus ?? 0}</TtdkTableCell>
                      </TtdkTableRow>
                    ))}
                  </TtdkTableBody>
                </TtdkTable>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
