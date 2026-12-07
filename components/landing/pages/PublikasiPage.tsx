'use client'

import React from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Database,
  FileText,
  MapPinned,
} from 'lucide-react'
import { LandingShell, LandingSubpageHero } from '@/components/landing/LandingShell'
import LandingDiseases from '@/components/landing/LandingDiseases'
import { TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function PublikasiPage() {
  const { user } = useAuth()
  const makePortalUrl = (target: string) =>
    user ? target : `/login?redirect=${encodeURIComponent(target)}`

  const publicationResources = [
    {
      index: '01',
      kind: 'Buletin Mingguan',
      title: 'Buletin Epidemiologi Mingguan SKDR (M1–M52/53)',
      summary:
        'Ringkasan situasi penyakit potensial KLB mingguan, tingkat kelengkapan dan ketepatan laporan fasyankes, serta rekap alert terverifikasi nasional.',
      href: makePortalUrl('/dashboard'),
      linkText: 'Lihat Ringkasan di Dasbor',
      icon: FileText,
    },
    {
      index: '02',
      kind: 'Infografis & Indikator',
      title: 'Infografis Ketahanan 7-1-7 & Tren Nasional',
      summary:
        'Visualisasi capaian target deteksi dini 7 hari, verifikasi 1 hari (<24 jam), dan respons tuntas 7 hari di tingkat provinsi hingga kabupaten/kota.',
      href: makePortalUrl('/dasbor/ebs-ibs'),
      linkText: 'Buka Analitik IBS & EBS',
      icon: BarChart3,
    },
    {
      index: '03',
      kind: 'Data Terbuka & Spasial',
      title: 'Portal Data Agregat & Peta Kewaspadaan',
      summary:
        'Akses perbandingan indikator per provinsi, kurva ambang EARS C1–C3, dan pemetaan sebaran sinyal lintas wilayah administratif.',
      href: makePortalUrl('/dashboard/matriks-analisa'),
      linkText: 'Buka Matriks Analisa',
      icon: Database,
    },
    {
      index: '04',
      kind: 'Dokumentasi Teknis',
      title: 'Referensi Operasional & Dokumentasi Modul',
      summary:
        'Panduan teknis penggunaan aplikasi SKDR, kamus variabel surveilans, serta spesifikasi integrasi SATUSEHAT bagi pengelola program.',
      href: makePortalUrl('/dokumentasi'),
      linkText: 'Buka Dokumentasi SKDR',
      icon: BookOpen,
    },
  ]

  return (
    <LandingShell>
      <LandingSubpageHero
        eyebrow="Publikasi & Data Surveilans"
        title="Publikasi, Infografis & Data"
        description="Ringkasan buletin kewaspadaan epidemiologi mingguan, rujukan penyakit potensial KLB nasional, serta tautan akses menuju portal analitik dan data surveilans SKDR."
        breadcrumbLabel="Publikasi / Data"
        actions={
          <>
            <Link href={makePortalUrl('/dashboard/matriks-analisa')} className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="md"
                iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Buka Matriks Analisa Data
              </TtdkButton>
            </Link>
            <Link href={makePortalUrl('/dashboard/spasial')} className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="md"
                iconLeft={<MapPinned className="h-4 w-4" aria-hidden="true" />}
              >
                Peta Spasial Nasional
              </TtdkButton>
            </Link>
          </>
        }
      />

      {/* Publication & Open Data Directory */}
      <section
        className="border-b bg-white py-16 sm:py-20"
        style={{ borderColor: 'var(--ssds-border-default)' }}
      >
        <div className="ssds-wrap">
          <div className="mb-10 max-w-2xl">
            <p className="ssds-eyebrow mb-2">Katalog Publikasi &amp; Portal Data</p>
            <h2 className="ssds-h2">Sumber Informasi Surveilans Nasional</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
              Telusuri buletin mingguan, ringkasan indikator ketahanan, dan tautan analitik data resmi Kementerian
              Kesehatan RI.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {publicationResources.map((res) => {
              const Icon = res.icon
              return (
                <div
                  key={res.index}
                  className="flex flex-col justify-between rounded-xl border bg-white p-6 sm:p-7"
                  style={{ borderColor: 'var(--ssds-border-default)' }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="ssds-mono inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--ssds-bg-brand-subtle)',
                          color: 'var(--ssds-text-brand)',
                        }}
                      >
                        {res.kind}
                      </span>
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: 'var(--ssds-bg-subtle)',
                          color: 'var(--ssds-text-brand)',
                        }}
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                    </div>

                    <h3
                      className="mt-4 text-lg font-bold tracking-[-0.015em]"
                      style={{ color: 'var(--ssds-text-primary)' }}
                    >
                      {res.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                      {res.summary}
                    </p>
                  </div>

                  <div
                    className="mt-6 border-t pt-4"
                    style={{ borderColor: 'var(--ssds-border-default)' }}
                  >
                    <Link
                      href={res.href}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-80"
                      style={{ color: 'var(--ssds-text-brand)' }}
                    >
                      <span>{res.linkText}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Priority Disease Operational Reference Tabs */}
      <LandingDiseases />
    </LandingShell>
  )
}
