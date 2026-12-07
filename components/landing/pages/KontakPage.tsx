'use client'

import React from 'react'
import Link from 'next/link'
import {
  Building2,
  Clock,
  Headphones,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { LandingShell, LandingSubpageHero } from '@/components/landing/LandingShell'
import { TtdkAccordion, TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

function SafeContactEmail({ local, domain }: { local: string; domain: string }) {
  return (
    <span className="ssds-mono inline-flex items-center text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
      <span>{local}</span>
      <span>@</span>
      <span>{domain}</span>
    </span>
  )
}

const HELP_FAQ = [
  {
    value: 'faq-1',
    title: 'Bagaimana petugas Puskesmas atau Rumah Sakit mendapatkan akun akses SKDR?',
    subtitle: 'Aktivasi Akun & Otorisasi Berjenjang',
    badge: 'Akses Akun',
    content: (
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        Pengajuan pembuatan akun, perubahan peran, atau pembaruan wilayah kerja petugas fasyankes dilakukan melalui
        Admin Surveilans Dinas Kesehatan Kabupaten/Kota setempat, yang kemudian diverifikasi sesuai kode fasyankes resmi.
      </p>
    ),
  },
  {
    value: 'faq-2',
    title: 'Kapan harus menghubungi HELLO TITAN 1500 915 vs Admin Dinkes Daerah?',
    subtitle: 'Eskalasi Sinyal KLB & Bantuan Teknis',
    badge: 'Eskalasi',
    content: (
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        Untuk kendala operasional pengisian formulir atau kelengkapan mingguan fasyankes, koordinasikan terlebih dahulu
        dengan Dinas Kesehatan Kab/Kota. Untuk laporan darurat kewaspadaan KLB lintas wilayah atau kegawatdaruratan
        kesehatan masyarakat nasional, hubungi layanan PHEOC / HELLO TITAN 1500 915.
      </p>
    ),
  },
  {
    value: 'faq-3',
    title: 'Bagaimana alur pelaporan bila terjadi gangguan teknis saat tenggat mingguan?',
    subtitle: 'Kontinuitas Pelaporan IBS & EBS',
    badge: 'Teknis',
    content: (
      <p className="text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        Sertakan tangkapan layar pesan sistem, kode fasyankes, minggu epidemiologi terkait, serta kirimkan laporan
        kendala ke surel resmi tim SKDR agar sinkronisasi antrean data dan verifikasi wilayah tetap tercatat tepat waktu.
      </p>
    ),
  },
]

export default function KontakPage() {
  const { user } = useAuth()
  const portalHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard'

  return (
    <LandingShell>
      <LandingSubpageHero
        eyebrow="Kanal Informasi & Dukungan Teknis"
        title="Kontak & Bantuan SKDR"
        description="Kanal resmi Kementerian Kesehatan Republik Indonesia untuk komunikasi surveilans kewaspadaan dini, koordinasi sinyal darurat kesehatan masyarakat, serta dukungan teknis petugas."
        breadcrumbLabel="Kontak / Bantuan"
        actions={
          <Link href={portalHref} className="inline-flex">
            <TtdkButton type="button" variant="primary" appearance="solid" size="md">
              Masuk Portal Petugas
            </TtdkButton>
          </Link>
        }
      />

      {/* Official Channels */}
      <section
        className="border-b py-16 sm:py-20"
        style={{
          backgroundColor: 'var(--ssds-bg-subtle)',
          borderColor: 'var(--ssds-border-default)',
        }}
      >
        <div className="ssds-wrap">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Hotline */}
            <div
              className="rounded-xl border bg-white p-6 sm:p-7"
              style={{ borderColor: 'var(--ssds-border-default)' }}
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: 'var(--ssds-bg-brand-subtle)',
                  color: 'var(--ssds-text-brand)',
                }}
              >
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="ssds-eyebrow mt-5">Layanan Hotline Resmi</p>
              <h2 className="mt-1 text-lg font-bold" style={{ color: 'var(--ssds-text-primary)' }}>
                Halo Kemenkes &amp; HELLO TITAN
              </h2>
              <div className="mt-4 space-y-2 text-sm" style={{ color: 'var(--ssds-text-secondary)' }}>
                <p>
                  Surveilans &amp; KLB:{' '}
                  <span className="ssds-mono font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                    HELLO TITAN 1500 915
                  </span>
                </p>
                <p>
                  Layanan Umum Kemenkes:{' '}
                  <span className="ssds-mono font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                    1500-567
                  </span>
                </p>
                <p>
                  Telepon Kantor:{' '}
                  <span className="ssds-mono font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                    (021) 5290-6111
                  </span>
                </p>
              </div>
            </div>

            {/* Official Email */}
            <div
              className="rounded-xl border bg-white p-6 sm:p-7"
              style={{ borderColor: 'var(--ssds-border-default)' }}
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: 'var(--ssds-bg-brand-subtle)',
                  color: 'var(--ssds-text-brand)',
                }}
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="ssds-eyebrow mt-5">Korespondensi Elektronik</p>
              <h2 className="mt-1 text-lg font-bold" style={{ color: 'var(--ssds-text-primary)' }}>
                Surel Resmi &amp; Meja Layanan
              </h2>
              <div className="mt-4 space-y-2.5 text-sm" style={{ color: 'var(--ssds-text-secondary)' }}>
                <div>
                  <p className="text-xs">Koordinasi Teknis SKDR:</p>
                  <SafeContactEmail local="skdr" domain="kemkes.go.id" />
                </div>
                <div>
                  <p className="text-xs">Informasi Umum Kementerian:</p>
                  <SafeContactEmail local="info" domain="kemkes.go.id" />
                </div>
              </div>
            </div>

            {/* Headquarters */}
            <div
              className="rounded-xl border bg-white p-6 sm:p-7"
              style={{ borderColor: 'var(--ssds-border-default)' }}
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: 'var(--ssds-bg-brand-subtle)',
                  color: 'var(--ssds-text-brand)',
                }}
              >
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="ssds-eyebrow mt-5">Kantor Pengelola Pusat</p>
              <h2 className="mt-1 text-lg font-bold" style={{ color: 'var(--ssds-text-primary)' }}>
                Kementerian Kesehatan RI
              </h2>
              <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                Direktorat Jenderal Penanggulangan Penyakit, Jl. H.R. Rasuna Said Blok X-5 Kav. 4–9, Kuningan,
                Jakarta Selatan 12950.
              </p>
            </div>
          </div>

          {/* Operational Hours Strip */}
          <div
            className="mt-6 grid grid-cols-1 gap-4 rounded-xl border bg-white p-6 sm:grid-cols-3"
            style={{ borderColor: 'var(--ssds-border-default)' }}
          >
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                  Pemantauan Sinyal PHEOC
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Aktif 24 Jam / 7 Hari untuk notifikasi darurat KLB.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Headphones className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                  Dukungan Teknis Berjenjang
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Didukung Admin Dinkes Kab/Kota, Provinsi &amp; Tim Pusat.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                  Standar SATUSEHAT Kemenkes
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Perlindungan akses akun &amp; integrasi API resmi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Support FAQ */}
      <section
        className="border-b bg-white py-16 sm:py-20"
        style={{ borderColor: 'var(--ssds-border-default)' }}
      >
        <div className="ssds-wrap">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="ssds-eyebrow mb-2">Pertanyaan Umum &amp; Bantuan</p>
              <h2 className="ssds-h2">Panduan Singkat Dukungan Petugas</h2>
            </div>

            <Link href="/panduan" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                iconLeft={<Building2 className="h-4 w-4" aria-hidden="true" />}
              >
                Lihat Alur Pelaporan Lengkap
              </TtdkButton>
            </Link>
          </div>

          <div className="max-w-4xl">
            <TtdkAccordion items={HELP_FAQ} defaultValue="faq-1" collapsible variant="bordered" />
          </div>
        </div>
      </section>
    </LandingShell>
  )
}
