'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Building2, Hospital, MapPin, Navigation } from 'lucide-react'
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

type Tab = 'provinsi' | 'kabkota' | 'fasyankes'

export default function KonfigurasiWilayahPage() {
  const [tab, setTab] = useState<Tab>('provinsi')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [provList, setProvList] = useState<any[]>([])
  const [kabList, setKabList] = useState<any[]>([])
  const [faskesList, setFaskesList] = useState<any[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      peFetch('/api/v1/admin/master/provinces?limit=100').catch(() => ({ data: [] })),
      peFetch('/api/v1/admin/master/kabkota?limit=100').catch(() => ({ data: [] })),
      peFetch('/api/v1/master/fasyankes?limit=100').catch(() => ({ data: [] })),
    ])
      .then(([p, k, f]) => {
        if (!active) return
        setProvList(Array.isArray(p.data) ? p.data : [])
        setKabList(Array.isArray(k.data) ? k.data : [])
        setFaskesList(Array.isArray(f.data) ? f.data : [])
      })
      .catch((e) => active && setError(e?.message || 'Data wilayah belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  const activeRows = tab === 'provinsi' ? provList : tab === 'kabkota' ? kabList : faskesList

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Konfigurasi · Wilayah"
        title="Konfigurasi Wilayah Administratif &amp; Fasyankes"
        subtitle="Pengelolaan kode provinsi, kabupaten/kota, puskesmas, serta rumah sakit pelapor dalam jaringan SKDR Indonesia."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/master/provinsi">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
                Kelola Provinsi
              </TtdkButton>
            </Link>
            <Link href="/master/kabupaten">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                Kelola Kab/Kota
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
          <SkeletonTable rows={6} cols={4} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Master Provinsi', count: provList.length, href: '/master/provinsi', icon: MapPin },
              { label: 'Master Kab/Kota', count: kabList.length, href: '/master/kabupaten', icon: Navigation },
              { label: 'Data Puskesmas', count: faskesList.filter((x: any) => /puskesmas/i.test(x.jenis || x.type || '')).length, href: '/master/puskesmas', icon: Building2 },
              { label: 'Data Rumah Sakit', count: faskesList.filter((x: any) => /rumah sakit|rs/i.test(x.jenis || x.type || '')).length, href: '/master/rumah-sakit', icon: Hospital },
            ].map((item) => {
              const Icon = item.icon
              return (
                <Link key={item.href} href={item.href} className="block">
                  <TtdkCard variant="bordered" rounded="md" hoverable className="p-4">
                    <div className="flex items-center justify-between">
                      <Icon className="h-4 w-4 text-[#00A896]" />
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <p className="mt-3 text-2xl font-bold tabular-nums text-[#141313]">{item.count}</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">{item.label}</p>
                  </TtdkCard>
                </Link>
              )
            })}
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-[#F4F5F7] p-1.5">
            {([
              { key: 'provinsi', label: 'Daftar Provinsi' },
              { key: 'kabkota', label: 'Kabupaten / Kota' },
              { key: 'fasyankes', label: 'Fasyankes Terdaftar' },
            ] as const).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.key
                    ? 'bg-white text-[#00A896] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="skdr-table-card">
            <div className="overflow-x-auto">
              <TtdkTable variant="default" size="md" hoverable>
                <TtdkTableHeader>
                  <TtdkTableRow>
                    <TtdkTableHead>Kode</TtdkTableHead>
                    <TtdkTableHead>Nama</TtdkTableHead>
                    <TtdkTableHead>Keterangan / Wilayah</TtdkTableHead>
                    <TtdkTableHead>Status</TtdkTableHead>
                  </TtdkTableRow>
                </TtdkTableHeader>
                <TtdkTableBody>
                  {activeRows.slice(0, 40).map((r: any, idx: number) => (
                    <TtdkTableRow key={r.id || r.code || idx}>
                      <TtdkTableCell className="ssds-mono text-xs font-semibold">
                        {r.code || r.kode || r.kode_fasyankes || '—'}
                      </TtdkTableCell>
                      <TtdkTableCell className="font-semibold text-[#141313]">
                        {r.name || r.nama}
                      </TtdkTableCell>
                      <TtdkTableCell className="text-xs text-slate-500">
                        {r.province_name || r.kabkota_name || r.jenis || (r.kabkota_count != null ? `${r.kabkota_count} kab/kota` : '—')}
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge variant={r.is_active === false ? 'neutral' : 'success'} appearance="soft" size="sm" rounded="full">
                          {r.is_active === false ? 'Nonaktif' : 'Aktif'}
                        </TtdkBadge>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  ))}
                </TtdkTableBody>
              </TtdkTable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
