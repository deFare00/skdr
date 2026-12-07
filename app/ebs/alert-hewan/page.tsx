'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Bird, Bug, PawPrint, ShieldAlert } from 'lucide-react'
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

export default function AlertHewanSizePage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [wildlifeStatus, setWildlifeStatus] = useState<any>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/zoonosis-new/ebs-summary').catch(() => ({ data: null })),
      peFetch('/api/v1/zoonosis-new/map-ebs-alerts').catch(() => ({ data: [] })),
      peFetch('/api/v1/integrasi/satwa-liar/status').catch(() => ({ data: null })),
    ])
      .then(([sumRes, alertRes, wildRes]) => {
        if (!active) return
        setSummary(sumRes.data)
        const list = Array.isArray(alertRes.data) ? alertRes.data : alertRes.data?.items || []
        setAlerts(list)
        setWildlifeStatus(wildRes.data)
      })
      .catch((e) => active && setError(e?.message || 'Data SIZE belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="SKDR EBS · One Health (SIZE)"
        title="Alert Hewan &amp; Sistem Informasi Zoonosis Emerging (SIZE)"
        subtitle="Pemantauan sinyal kesehatan hewan penular zoonosis, sinkronisasi satwa liar, dan keterkaitan investigasi kasus manusia."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/integrasi/satwa-liar">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
                <Bird className="mr-1.5 h-3.5 w-3.5" />
                Integrasi Satwa Liar
              </TtdkButton>
            </Link>
            <Link href="/dasbor/zoonosis-new">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                Dasbor Zoonosis
              </TtdkButton>
            </Link>
          </div>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={() => setTick((x) => x + 1)} />
      ) : loading ? (
        <div className="space-y-4">
          <SkeletonCards count={3} />
          <SkeletonTable rows={6} cols={4} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Sinyal EBS Zoonosis</span>
                <PawPrint className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {summary?.total_signals ?? summary?.total ?? alerts.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Tercatat pada integrasi alert hewan &amp; EBS</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status Sinkronisasi SIZE</span>
                <ShieldAlert className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2">
                <TtdkBadge variant={wildlifeStatus?.status === 'ok' || wildlifeStatus?.enabled !== false ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full">
                  {wildlifeStatus?.running ? 'Sedang Sinkronisasi' : 'Siaga & Terhubung'}
                </TtdkBadge>
              </div>
              <p className="mt-2 text-xs text-slate-500">Kanal satwa liar &amp; prioritas Antraks, Rabies, AI</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formulir PE Zoonosis</span>
                <Bug className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[
                  { label: 'Antraks', href: '/pe/antraks' },
                  { label: 'Rabies', href: '/pe/rabies' },
                  { label: 'Lepto', href: '/pe/lepto' },
                  { label: 'Flu Burung', href: '/pe/ai' },
                ].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-[#0d6b67] hover:bg-[#e1fbfa]"
                  >
                    {l.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </TtdkCard>
          </div>

          <div className="skdr-table-card">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-[#141313]">Daftar Sinyal Zoonosis &amp; Alert Hewan</h2>
            </div>
            {alerts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada alert hewan aktif pada jendela filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Kejadian</TtdkTableHead>
                      <TtdkTableHead>Wilayah</TtdkTableHead>
                      <TtdkTableHead>Jumlah</TtdkTableHead>
                      <TtdkTableHead>Status</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {alerts.slice(0, 30).map((a: any, idx: number) => (
                      <TtdkTableRow key={a.id || idx}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {a.disease_name || a.penyakit || a.judul || 'Sinyal Zoonosis'}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-slate-500">
                          {a.province_name || a.provinsi || a.kabkota || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums font-semibold">
                          {a.count ?? a.cases ?? a.alerts ?? 1}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                            {a.status || 'Terpantau'}
                          </TtdkBadge>
                        </TtdkTableCell>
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
