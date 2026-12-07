'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Clock, FileText, ShieldCheck, Users } from 'lucide-react'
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
import { CLASS_STYLE, PE_FORMS, peFetch, STATUS_STYLE } from '@/lib/pe-api'

export default function TgcPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cases, setCases] = useState<any[]>([])
  const [clusters, setClusters] = useState<any[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/pe/cases?limit=40').catch(() => ({ data: [] })),
      peFetch('/api/v1/pe/clusters').catch(() => ({ data: [] })),
    ])
      .then(([cRes, clRes]) => {
        if (!active) return
        setCases(Array.isArray(cRes.data) ? cRes.data : cRes.data?.items || [])
        setClusters(Array.isArray(clRes.data) ? clRes.data : [])
      })
      .catch((e) => active && setError(e?.message || 'Data TGC belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Tim Gerak Cepat (TGC)"
        title="Koordinasi TGC &amp; Penyelidikan Epidemiologi"
        subtitle="Mobilisasi Tim Gerak Cepat untuk verifikasi sinyal < 24 jam, investigasi Form PE, serta pelacakan klaster KLB sesuai kerangka WHO 7-1-7."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/skdr/717">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
                <Clock className="mr-1.5 h-3.5 w-3.5" />
                Kinerja 7-1-7
              </TtdkButton>
            </Link>
            <Link href="/pe">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                Buka Daftar PE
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
          <SkeletonTable rows={6} cols={5} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Kasus Investigasi PE</span>
                <FileText className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{cases.length}</p>
              <p className="mt-1 text-xs text-slate-500">Berkas Penyelidikan Epidemiologi aktif</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Klaster TGC Terpantau</span>
                <Users className="h-4 w-4 text-[#00A896]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{clusters.length}</p>
              <p className="mt-1 text-xs text-slate-500">Klaster epidemiologi lintas wilayah</p>
            </TtdkCard>

            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Akses Form PE Cepat</span>
                <ShieldCheck className="h-4 w-4 text-[#00A896]" />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {Object.entries(PE_FORMS).map(([key, meta]) => (
                  <Link
                    key={key}
                    href={`/pe/${key}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-[#0d6b67] hover:bg-[#e1fbfa]"
                  >
                    {meta.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            </TtdkCard>
          </div>

          <div className="skdr-table-card">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-[#141313]">Antrean Kasus TGC &amp; Penyelidikan Epidemiologi</h2>
            </div>
            {cases.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada kasus PE yang tercatat untuk ditindaklanjuti TGC.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Penyakit / Formulir</TtdkTableHead>
                      <TtdkTableHead>Lokasi / Wilayah</TtdkTableHead>
                      <TtdkTableHead>Klasifikasi</TtdkTableHead>
                      <TtdkTableHead>Status Berkas</TtdkTableHead>
                      <TtdkTableHead align="right">Aksi</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {cases.slice(0, 25).map((c: any) => (
                      <TtdkTableRow key={c.id}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {PE_FORMS[c.form_key]?.label || c.disease_name || c.form_key}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-slate-500">
                          {c.kabkota_name || c.province_name || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              CLASS_STYLE[c.classification] || CLASS_STYLE.suspek
                            }`}
                          >
                            {c.classification || 'Suspek'}
                          </span>
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                            {c.status || 'Draf'}
                          </TtdkBadge>
                        </TtdkTableCell>
                        <TtdkTableCell align="right">
                          <Link
                            href={`/pe/${c.form_key || 'lepto'}/${c.id}`}
                            className="text-xs font-semibold text-[#00A896] hover:underline"
                          >
                            Buka Kasus
                          </Link>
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
