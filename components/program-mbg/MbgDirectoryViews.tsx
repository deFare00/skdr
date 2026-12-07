'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, FlaskConical, School, Warehouse } from 'lucide-react'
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

export type MbgDirectoryKind = 'lab-slhs' | 'sppg' | 'sekolah'

export default function MbgDirectoryViews({ kind }: { kind: MbgDirectoryKind }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<any[]>([])
  const [extra, setExtra] = useState<any>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    const load = async () => {
      if (kind === 'lab-slhs') {
        const [giziRes, labRes] = await Promise.all([
          peFetch('/api/v1/pengawasan-gizi').catch(() => ({ data: [] })),
          peFetch('/api/v1/laboratorium').catch(() => ({ data: [] })),
        ])
        return {
          items: Array.isArray(giziRes.data) ? giziRes.data : [],
          secondary: Array.isArray(labRes.data) ? labRes.data : [],
        }
      }
      if (kind === 'sppg') {
        const [sppgRes, giziRes] = await Promise.all([
          peFetch('/api/v1/keracunan-mbg-ref/sppg').catch(() => ({ data: [] })),
          peFetch('/api/v1/pengawasan-gizi').catch(() => ({ data: [] })),
        ])
        return {
          items: Array.isArray(sppgRes.data) ? sppgRes.data : [],
          secondary: Array.isArray(giziRes.data) ? giziRes.data : [],
        }
      }
      const [keracunanRes, giziRes] = await Promise.all([
        peFetch('/api/v1/keracunan-mbg').catch(() => ({ data: [] })),
        peFetch('/api/v1/pengawasan-gizi').catch(() => ({ data: [] })),
      ])
      return {
        items: Array.isArray(keracunanRes.data) ? keracunanRes.data : [],
        secondary: Array.isArray(giziRes.data) ? giziRes.data : [],
      }
    }

    load()
      .then((res) => {
        if (!active) return
        setRows(res.items)
        setExtra(res.secondary)
      })
      .catch((e) => active && setError(e?.message || 'Data belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [kind, tick])

  const meta: Record<MbgDirectoryKind, { title: string; subtitle: string; icon: any }> = {
    'lab-slhs': {
      title: 'Pemeriksaan Lab & Kesiapan SLHS MBG',
      subtitle:
        'Pemantauan inspeksi higiene sanitasi (SLHS), pengawasan Formulir 1–13 SPPG, dan kesiapan sampel laboratorium.',
      icon: FlaskConical,
    },
    sppg: {
      title: 'Direktori Satuan Pelayanan Pemenuhan Gizi (SPPG)',
      subtitle: 'Daftar unit SPPG terdaftar dan riwayat kunjungan pengawasan standar gizi Program MBG.',
      icon: Warehouse,
    },
    sekolah: {
      title: 'Pemantauan Sekolah & Penerima Manfaat MBG',
      subtitle: 'Rekap sekolah sasaran dari pencatatan keracunan pangan dan pengawasan Program Makan Bergizi Gratis.',
      icon: School,
    },
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Program MBG"
        title={meta[kind].title}
        subtitle={meta[kind].subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/mbg/ringkasan">
              <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="lg">
                Dashboard MBG
              </TtdkButton>
            </Link>
            <Link href="/pengawasan-gizi/baru">
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                Catat Pengawasan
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
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {kind === 'sppg' ? 'Unit SPPG Terdaftar' : kind === 'lab-slhs' ? 'Kunjungan Inspeksi Gizi' : 'Laporan Terkait MBG'}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{rows.length}</p>
              <p className="mt-1 text-xs text-slate-500">Tercatat pada basis data SKDR</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {kind === 'lab-slhs' ? 'Laboratorium Terpantau' : 'Kunjungan Pengawasan SPPG'}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {Array.isArray(extra) ? extra.length : 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Sinkron dengan modul Pengawasan Gizi</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Akses Formulir</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/pengawasan-gizi" className="text-xs font-semibold text-[#00A896] hover:underline">
                  Pengawasan Gizi →
                </Link>
                <span className="text-slate-300">·</span>
                <Link href="/keracunan-mbg" className="text-xs font-semibold text-[#00A896] hover:underline">
                  Keracunan MBG →
                </Link>
              </div>
            </TtdkCard>
          </div>

          <div className="skdr-table-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#141313]">
                <Building2 className="h-4 w-4 text-[#00A896]" />
                <span>Daftar Entri Program MBG</span>
              </h2>
              <span className="text-xs text-slate-500">{rows.length} rekaman</span>
            </div>

            {rows.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada data pada daftar ini. Gunakan tombol &quot;Catat Pengawasan&quot; untuk menambahkan entri baru.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <TtdkTable variant="default" size="md" hoverable>
                  <TtdkTableHeader>
                    <TtdkTableRow>
                      <TtdkTableHead>Nama / Unit / Kejadian</TtdkTableHead>
                      <TtdkTableHead>Wilayah</TtdkTableHead>
                      <TtdkTableHead>Status</TtdkTableHead>
                      <TtdkTableHead align="right">Tindakan</TtdkTableHead>
                    </TtdkTableRow>
                  </TtdkTableHeader>
                  <TtdkTableBody>
                    {rows.slice(0, 25).map((r: any, idx: number) => (
                      <TtdkTableRow key={r.id || r.nama || idx}>
                        <TtdkTableCell className="font-semibold text-[#141313]">
                          {r.nama_sppg || r.sppg_nama || r.nama || r.lokasi_kejadian || r.sekolah || r.kode || `Entri #${idx + 1}`}
                        </TtdkTableCell>
                        <TtdkTableCell className="text-xs text-slate-500">
                          {r.kabupaten_nama || r.provinsi_nama || r.alamat || r.kecamatan_nama || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                            {r.status || 'Tercatat'}
                          </TtdkBadge>
                        </TtdkTableCell>
                        <TtdkTableCell align="right">
                          {r.id ? (
                            <Link
                              href={kind === 'sekolah' ? `/keracunan-mbg/${r.id}` : `/pengawasan-gizi/${r.id}`}
                              className="text-xs font-semibold text-[#00A896] hover:underline"
                            >
                              Lihat Detail
                            </Link>
                          ) : (
                            <Link href="/pengawasan-gizi" className="text-xs font-semibold text-[#00A896] hover:underline">
                              Buka Modul
                            </Link>
                          )}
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
