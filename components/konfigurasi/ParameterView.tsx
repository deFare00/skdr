'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  Bug,
  CheckCircle2,
  FileSpreadsheet,
  Radio,
  Settings,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react'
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
import { PUBLIC_BASE_PATH } from '@/lib/public-path'

export type ParameterDomain = 'umum' | 'ibs' | 'ebs' | 'mbg' | 'zoonosis'

const PARAM_TABS: { key: ParameterDomain; label: string; href: string; icon: any }[] = [
  { key: 'umum', label: 'Umum', href: '/konfigurasi/parameter/umum', icon: Settings },
  { key: 'ibs', label: 'IBS', href: '/konfigurasi/parameter/ibs', icon: FileSpreadsheet },
  { key: 'ebs', label: 'EBS', href: '/konfigurasi/parameter/ebs', icon: Radio },
  { key: 'mbg', label: 'MBG', href: '/konfigurasi/parameter/mbg', icon: Utensils },
  { key: 'zoonosis', label: 'Zoonosis', href: '/konfigurasi/parameter/zoonosis', icon: Bug },
]

export default function ParameterView({ domain }: { domain: ParameterDomain }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<any>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    const load = async () => {
      if (domain === 'umum') {
        const res = await fetch(`${PUBLIC_BASE_PATH}/api/v1/console/settings`, { cache: 'no-store' })
        const json = await res.json()
        const diseasesRes = await peFetch('/api/v1/master/diseases').catch(() => ({ data: [] }))
        return { settings: json?.data?.config_data || {}, diseasesCount: (diseasesRes.data || []).length }
      }
      if (domain === 'ibs') {
        const [disRes, opsiRes] = await Promise.all([
          peFetch('/api/v1/master/diseases'),
          peFetch('/api/v1/laporan-ref/opsi').catch(() => ({ data: {} })),
        ])
        return { diseases: disRes.data || [], opsi: opsiRes.data || {} }
      }
      if (domain === 'ebs') {
        const [statusRes, diagnosaRes, peFormsRes] = await Promise.all([
          peFetch('/api/v1/admin/ebs/status').catch(() => ({ data: {} })),
          peFetch('/api/v1/admin/ebs/diagnosa?limit=50').catch(() => ({ data: [] })),
          peFetch('/api/v1/pe/forms').catch(() => ({ data: [] })),
        ])
        return {
          status: statusRes.data || {},
          diagnosa: diagnosaRes.data || [],
          peForms: peFormsRes.data || [],
        }
      }
      if (domain === 'mbg') {
        const [keracunanPre, giziPre, sppgRes] = await Promise.all([
          peFetch('/api/v1/keracunan-mbg-ref/prefill').catch(() => ({ data: {} })),
          peFetch('/api/v1/pengawasan-gizi-ref/prefill').catch(() => ({ data: {} })),
          peFetch('/api/v1/keracunan-mbg-ref/sppg').catch(() => ({ data: [] })),
        ])
        return {
          keracunan: keracunanPre.data || {},
          gizi: giziPre.data || {},
          sppg: Array.isArray(sppgRes.data) ? sppgRes.data : [],
        }
      }
      const [catRes, metaRes] = await Promise.all([
        peFetch('/api/v1/master/disease-categories').catch(() => ({ data: [] })),
        peFetch('/api/v1/zoonosis-new/metadata').catch(() => ({ data: {} })),
      ])
      return { categories: catRes.data || [], meta: metaRes.data || {} }
    }

    load()
      .then((res) => active && setData(res))
      .catch((e) => active && setError(e?.message || 'Data belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [domain, tick])

  const metaByDomain: Record<ParameterDomain, { title: string; subtitle: string }> = {
    umum: {
      title: 'Parameter Umum Sistem',
      subtitle: 'Konfigurasi identitas portal, palet SATUSEHAT, menu navigasi, dan akses peran SKDR.',
    },
    ibs: {
      title: 'Parameter Surveilans IBS',
      subtitle: 'Kamus sindrom penyakit prioritas, ambang peringatan mingguan, dan opsi laporan agregat.',
    },
    ebs: {
      title: 'Parameter Surveilans EBS & One Health',
      subtitle: 'Pemetaan diagnosa EBS, konfigurasi penjadwalan sinyal, serta skema Formulir PE.',
    },
    mbg: {
      title: 'Parameter Program MBG',
      subtitle: 'Referensi prefill Formulir Pengawasan Gizi SPPG (1–13) dan Keracunan Pangan MBG.',
    },
    zoonosis: {
      title: 'Parameter Zoonosis & Kategori Penyakit',
      subtitle: 'Klasifikasi kategori penyakit PD3I, Tular Vektor, Menular Langsung, PIE, dan Zoonosis.',
    },
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Konfigurasi · Parameter"
        title={metaByDomain[domain].title}
        subtitle={metaByDomain[domain].subtitle}
        actions={
          <Link href="/tatakelola/navigasi">
            <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="lg">
              <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
              Kelola Navigasi
            </TtdkButton>
          </Link>
        }
      />

      {/* Sub-navigation Switcher across 5 Parameter tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-[#F4F5F7] p-1.5">
        {PARAM_TABS.map((t) => {
          const Icon = t.icon
          const active = t.key === domain
          return (
            <Link
              key={t.key}
              href={t.href}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-white text-[#00A896] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </Link>
          )
        })}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setTick((x) => x + 1)} />
      ) : loading ? (
        <SkeletonCards count={4} />
      ) : domain === 'umum' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Nama Aplikasi</p>
              <p className="mt-2 text-lg font-bold text-[#141313]">{data?.settings?.app_name || 'SKDR INDONESIA'}</p>
              <p className="mt-1 text-xs text-slate-500">{data?.settings?.app_tagline || '—'}</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Penyakit Terdaftar</p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{data?.diseasesCount ?? 0}</p>
              <p className="mt-1 text-xs text-slate-500">Kamus penyakit master aktif</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Footer Sistem</p>
              <p className="mt-2 text-base font-semibold text-[#141313]">{data?.settings?.footer_text || 'SKDR Indonesia'}</p>
              <p className="mt-1 text-xs text-slate-500">Tema: SATUSEHAT Design System</p>
            </TtdkCard>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Parameter Penyakit',
                href: '/konfigurasi/parameter/umum/penyakit',
                desc: 'Matriks Code, Kode SMS, Title, Denominator & Urutan Penyakit',
              },
              { title: 'Master Penyakit', href: '/master/penyakit', desc: 'Kode ICD & definisi sindrom SKDR' },
              { title: 'Manajemen Pengguna', href: '/tatakelola/pengguna', desc: 'Akun petugas provinsi, kab/kota & faskes' },
              { title: 'Peran & Hak Akses', href: '/tatakelola/peran', desc: 'Kebijakan RBAC & kewenangan modul' },
              { title: 'Log Akses Sistem', href: '/tatakelola/log-akses', desc: 'Audit riwayat masuk dan perubahan' },
            ].map((card) => (
              <Link key={card.href} href={card.href} className="block">
                <TtdkCard variant="bordered" rounded="md" hoverable className="h-full p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#141313]">{card.title}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#00A896]" />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{card.desc}</p>
                </TtdkCard>
              </Link>
            ))}
          </div>
        </div>
      ) : domain === 'ibs' ? (
        <div className="skdr-table-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-bold text-[#141313]">Daftar Penyakit Indikator (IBS)</h2>
              <p className="text-xs text-slate-500">Total {data?.diseases?.length || 0} penyakit terpantau dalam laporan mingguan.</p>
            </div>
            <Link href="/master/penyakit">
              <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="lg">
                Kelola Master Penyakit
              </TtdkButton>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <TtdkTable variant="default" size="md" hoverable>
              <TtdkTableHeader>
                <TtdkTableRow>
                  <TtdkTableHead>Kode</TtdkTableHead>
                  <TtdkTableHead>Nama Penyakit / Sindrom</TtdkTableHead>
                  <TtdkTableHead>Kategori</TtdkTableHead>
                  <TtdkTableHead>Status</TtdkTableHead>
                </TtdkTableRow>
              </TtdkTableHeader>
              <TtdkTableBody>
                {(data?.diseases || []).slice(0, 30).map((d: any) => (
                  <TtdkTableRow key={d.code || d.id}>
                    <TtdkTableCell className="ssds-mono text-xs font-semibold">{d.code || '—'}</TtdkTableCell>
                    <TtdkTableCell className="font-medium text-[#141313]">{d.name}</TtdkTableCell>
                    <TtdkTableCell className="text-xs text-slate-500">{d.category || 'Sindrom SKDR'}</TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                        Aktif
                      </TtdkBadge>
                    </TtdkTableCell>
                  </TtdkTableRow>
                ))}
              </TtdkTableBody>
            </TtdkTable>
          </div>
        </div>
      ) : domain === 'ebs' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formulir PE Aktif</p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {Array.isArray(data?.peForms) ? data.peForms.length : 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Skema investigasi penyakit prioritas</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pemetaan Diagnosa EBS</p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
                {Array.isArray(data?.diagnosa) ? data.diagnosa.length : 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Entri pemetaan diagnosa terpantau</p>
            </TtdkCard>
            <TtdkCard variant="bordered" rounded="md" className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Sinkronisasi EBS</p>
              <div className="mt-2">
                <TtdkBadge variant={data?.status?.running ? 'info' : 'success'} appearance="soft" size="sm" rounded="full">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {data?.status?.running ? 'Berjalan' : 'Siaga'}
                </TtdkBadge>
              </div>
              <Link href="/ebs" className="mt-2 inline-block text-xs font-semibold text-[#00A896] hover:underline">
                Buka Panel Sinkronisasi →
              </Link>
            </TtdkCard>
          </div>
        </div>
      ) : domain === 'mbg' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TtdkCard variant="bordered" rounded="md" className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Unit SPPG Terdaftar</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">{data?.sppg?.length || 0}</p>
            <p className="mt-1 text-xs text-slate-500">Basis referensi SPPG Program MBG</p>
            <Link href="/program-mbg/sppg" className="mt-3 inline-block text-xs font-semibold text-[#00A896] hover:underline">
              Lihat Direktori SPPG →
            </Link>
          </TtdkCard>
          <TtdkCard variant="bordered" rounded="md" className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formulir Pengawasan Gizi</p>
            <p className="mt-2 text-lg font-bold text-[#141313]">Formulir 1 – 13 SPPG</p>
            <p className="mt-1 text-xs text-slate-500">Standar ketenagaan, higiene, SOP &amp; inspeksi gizi</p>
            <Link href="/pengawasan-gizi" className="mt-3 inline-block text-xs font-semibold text-[#00A896] hover:underline">
              Buka Kunjungan MBG →
            </Link>
          </TtdkCard>
          <TtdkCard variant="bordered" rounded="md" className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Keracunan Pangan MBG</p>
            <p className="mt-2 text-lg font-bold text-[#141313]">Respons KLB Pangan &lt; 24 Jam</p>
            <p className="mt-1 text-xs text-slate-500">Laporan cepat kasus harian, spesimen &amp; sekolah terdampak</p>
            <Link href="/keracunan-mbg" className="mt-3 inline-block text-xs font-semibold text-[#00A896] hover:underline">
              Buka Laporan Keracunan →
            </Link>
          </TtdkCard>
        </div>
      ) : (
        <div className="skdr-table-card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-[#141313]">Kategori Penyakit &amp; Zoonosis One Health</h2>
            <p className="text-xs text-slate-500">Pengelompokan penyakit menular dan potensi zoonosis pada analitik SKDR.</p>
          </div>
          {!data?.categories?.length ? (
            <SkeletonTable rows={4} cols={3} />
          ) : (
            <div className="overflow-x-auto">
              <TtdkTable variant="default" size="md" hoverable>
                <TtdkTableHeader>
                  <TtdkTableRow>
                    <TtdkTableHead>Kode</TtdkTableHead>
                    <TtdkTableHead>Nama Kategori</TtdkTableHead>
                    <TtdkTableHead>Akses Dasbor</TtdkTableHead>
                  </TtdkTableRow>
                </TtdkTableHeader>
                <TtdkTableBody>
                  {data.categories.map((cat: any) => (
                    <TtdkTableRow key={cat.kode || cat.slug || cat.name}>
                      <TtdkTableCell className="ssds-mono text-xs font-semibold">{cat.kode || cat.slug || '—'}</TtdkTableCell>
                      <TtdkTableCell className="font-semibold text-[#141313]">{cat.name || cat.nama}</TtdkTableCell>
                      <TtdkTableCell>
                        <Link
                          href={cat.slug ? `/dasbor/kategori/${cat.slug}` : '/dasbor/zoonosis-new'}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#00A896] hover:underline"
                        >
                          <Activity className="h-3.5 w-3.5" />
                          Buka Dasbor
                        </Link>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  ))}
                </TtdkTableBody>
              </TtdkTable>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
