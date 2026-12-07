'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { CloudLightning, Flame, Layers, MapPin, Siren } from 'lucide-react'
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

export default function SituasiKhususSkdrPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [clusters, setClusters] = useState<any[]>([])
  const [bnpb, setBnpb] = useState<any>(null)
  const [firms, setFirms] = useState<any>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/klaster').catch(() => ({ data: [] })),
      peFetch('/api/v1/integrasi/bnpb/status').catch(() => ({ data: null })),
      peFetch('/api/v1/integrasi/firms/status').catch(() => ({ data: null })),
    ])
      .then(([clRes, bRes, fRes]) => {
        if (!active) return
        setClusters(Array.isArray(clRes.data) ? clRes.data : [])
        setBnpb(bRes.data)
        setFirms(fRes.data)
      })
      .catch((e) => active && setError(e?.message || 'Data situasi khusus belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Kewaspadaan KLB &amp; Kontingensi"
        title="Situasi Khusus SKDR"
        subtitle="Pemantauan kewaspadaan pada kondisi bencana, arus mobilitas khusus nasional, hotspot karhutla, dan klaster kejadian luar biasa prioritas."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/spasial">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
                <MapPin className="mr-1.5 h-3.5 w-3.5" />
                Peta Spasial
              </TtdkButton>
            </Link>
            <Link href="/dashboard/matriks-analisa">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                <Layers className="mr-1.5 h-3.5 w-3.5" />
                Matriks Analisa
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
          <SkeletonTable rows={5} cols={4} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Klaster Terpantau</span>
                <Siren className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{clusters.length}</p>
              <p className="mt-1 text-xs text-slate-500">Klaster epidemiologi tercatat aktif</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Kewaspadaan Bencana</span>
                <CloudLightning className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2">
                <TtdkBadge variant={bnpb ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                  {bnpb?.running ? 'Sinkronisasi Aktif' : bnpb ? 'Kanal BNPB Siaga' : 'Siaga'}
                </TtdkBadge>
              </div>
              <Link href="/integrasi/bnpb" className="mt-2 inline-block text-xs font-semibold text-[#00A896] hover:underline">
                Detail Kebencanaan →
              </Link>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Risiko Karhutla</span>
                <Flame className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2">
                <TtdkBadge variant={firms ? 'info' : 'neutral'} appearance="soft" size="sm" rounded="full">
                  {firms?.running ? 'Memindai Hotspot' : firms ? 'Kanal NASA FIRMS Siaga' : 'Siaga'}
                </TtdkBadge>
              </div>
              <Link href="/integrasi/firms" className="mt-2 inline-block text-xs font-semibold text-[#00A896] hover:underline">
                Detail Hotspot →
              </Link>
            </TtdkCard>
          </div>

          <div className="skdr-table-card">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-[#141313]">Daftar Klaster &amp; Kejadian Situasi Khusus</h2>
            </div>
            {clusters.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada klaster situasi khusus tercatat saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Nama Klaster / Kejadian</TtdkTableHead>
                      <TtdkTableHead>Wilayah</TtdkTableHead>
                      <TtdkTableHead>Kasus</TtdkTableHead>
                      <TtdkTableHead>Status</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {clusters.slice(0, 25).map((c: any, idx: number) => (
                      <TtdkTableRow key={c.id || idx}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {c.name || c.nama || c.title || `Klaster #${idx + 1}`}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-slate-500">
                          {c.province_name || c.kabkota_name || c.wilayah || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums font-semibold">
                          {c.cases ?? c.jumlah_kasus ?? 0}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                            {c.status || 'Terpantau'}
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
