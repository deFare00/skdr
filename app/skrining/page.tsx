'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, FlaskConical, ScanSearch, Search } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { ErrorState, SkeletonCards, SkeletonTable } from '@/components/ui/Skeleton'
import {
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
} from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'

export default function SkriningSkdrPage() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [alerts, setAlerts] = useState<any[]>([])
  const [clusters, setClusters] = useState<any[]>([])
  const [labs, setLabs] = useState<any[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/alert-skdr').catch(() => ({ data: [] })),
      peFetch('/api/v1/klaster').catch(() => ({ data: [] })),
      peFetch('/api/v1/laboratorium').catch(() => ({ data: [] })),
    ])
      .then(([aRes, kRes, lRes]) => {
        if (!active) return
        setAlerts(Array.isArray(aRes.data) ? aRes.data : [])
        setClusters(Array.isArray(kRes.data) ? kRes.data : [])
        setLabs(Array.isArray(lRes.data) ? lRes.data : [])
      })
      .catch((e) => active && setError(e?.message || 'Data skrining belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  const filteredAlerts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return alerts
    return alerts.filter((a: any) =>
      JSON.stringify(a).toLowerCase().includes(q),
    )
  }, [alerts, query])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Deteksi &amp; Triase Dini"
        title="Skrining Sinyal SKDR"
        subtitle="Penyaringan awal alert penyakit menular, klaster kasus, serta kesiapan konfirmasi laboratorium sebelum penetapan verifikasi lapangan."
        actions={
          <Link href="/dashboard/skdr/deteksi">
            <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
              Analisa Deteksi EARS
            </TtdkButton>
          </Link>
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
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Alert SKDR</span>
                <AlertCircle className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{alerts.length}</p>
              <p className="mt-1 text-xs text-slate-500">Rekaman sinyal kewaspadaan terpantau</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Klaster Teridentifikasi</span>
                <ScanSearch className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{clusters.length}</p>
              <Link href="/klaster" className="mt-1 inline-block text-xs font-semibold text-[#00A896] hover:underline">
                Kelola Klaster →
              </Link>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Jejaring Laboratorium</span>
                <FlaskConical className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{labs.length}</p>
              <Link href="/laboratorium" className="mt-1 inline-block text-xs font-semibold text-[#00A896] hover:underline">
                Lihat Laboratorium →
              </Link>
            </TtdkCard>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full max-w-sm">
              <TtdkInput
                value={query}
                onChange={(e: any) => setQuery(e?.target?.value ?? '')}
                placeholder="Saring nama penyakit atau wilayah…"
                aria-label="Saring sinyal skrining"
                size="sm"
                rounded="lg"
                block
                iconLeft={<Search className="h-4 w-4 text-slate-400" />}
              />
            </div>
            <span className="text-xs font-medium text-slate-500">
              Menampilkan {Math.min(filteredAlerts.length, 40)} dari {filteredAlerts.length} sinyal
            </span>
          </div>

          <div className="skdr-table-card">
            {filteredAlerts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada data sinyal skrining yang sesuai dengan kata kunci Anda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Indikator</TtdkTableHead>
                      <TtdkTableHead>Wilayah</TtdkTableHead>
                      <TtdkTableHead>Periode</TtdkTableHead>
                      <TtdkTableHead>Status Skrining</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {filteredAlerts.slice(0, 40).map((item: any, idx: number) => (
                      <TtdkTableRow key={item.id || idx}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {item.disease_name || item.penyakit || item.nama_penyakit || item.kode || 'Alert SKDR'}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-slate-500">
                          {item.province_name || item.kabkota_name || item.wilayah || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell className="ssds-mono text-xs text-slate-500">
                          {item.tahun ? `M${item.minggu || '?'} ${item.tahun}` : item.created_at || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                            {item.status || 'Perlu Verifikasi'}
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
