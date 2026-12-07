'use client'

import React from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Landmark,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react'
import { LandingShell, LandingSubpageHero } from '@/components/landing/LandingShell'
import LandingRapidResponse from '@/components/landing/LandingRapidResponse'
import { TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function PanduanPage() {
  const { user } = useAuth()
  const portalHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard'

  const reportingTiers = [
    {
      level: 'Tingkat 01',
      unit: 'Puskesmas, Klinik & Rumah Sakit',
      role: 'Deteksi Klinis & Entri Data Primer',
      responsibilities: [
        'Mengumpulkan data kunjungan kasus sindrom prioritas sepanjang minggu berjalan.',
        'Melakukan entri laporan mingguan IBS maupun pencatatan awal sinyal EBS dan Form PE.',
        'Melaksanakan tatalaksana klinis awal dan merespons konfirmasi lapangan.',
      ],
      icon: Stethoscope,
    },
    {
      level: 'Tingkat 02',
      unit: 'Dinas Kesehatan Kabupaten / Kota',
      role: 'Verifikasi Lokal & Tim Gerak Cepat',
      responsibilities: [
        'Memantau kelengkapan dan ketepatan laporan rutin dari seluruh fasyankes wilayah.',
        'Memvalidasi setiap alert atau rumor EBS dalam waktu maksimal 24 jam.',
        'Mengerahkan Tim Gerak Cepat (TGC) bersama sektor terkait bila sinyal mengarah ke KLB.',
      ],
      icon: Building2,
    },
    {
      level: 'Tingkat 03',
      unit: 'Dinas Kesehatan Provinsi',
      role: 'Supervisi Lintas Wilayah & Laboratorium',
      responsibilities: [
        'Mengoordinasikan eskalasi kejadian lintas kabupaten/kota dan dukungan logistik respons.',
        'Memfasilitasi rujukan spesimen laboratorium regional serta pembinaan teknis fasyankes.',
        'Meninjau indikator ketepatan pelaporan mingguan serta pencapaian matriks 7-1-7.',
      ],
      icon: Landmark,
    },
    {
      level: 'Tingkat 04',
      unit: 'Kementerian Kesehatan RI (PHEOC Pusat)',
      role: 'Komando Nasional & Interoperabilitas',
      responsibilities: [
        'Memantau peta risiko epidemiologi nasional secara real-time untuk seluruh provinsi.',
        'Memberikan dukungan kebijakan darurat kesehatan masyarakat serta koordinasi lintas kementerian.',
        'Menghubungkan notifikasi IHR Focal Point bila ditemukan ancaman berpotensi lintas batas.',
      ],
      icon: ShieldAlert,
    },
  ]

  const weeklyCadence = [
    {
      badge: 'IBS Mingguan',
      title: 'Siklus Minggu Epidemiologi (M1–M52/53)',
      detail: 'Pelaporan kasus agregat mingguan ditutup setiap akhir minggu epidemiologi dengan jadwal rekap nasional teratur.',
    },
    {
      badge: 'EBS Segera',
      title: 'Pelaporan Berbasis Kejadian (< 24 Jam)',
      detail: 'Sinyal rumor, kasus zoonosis prioritas, dan KLB pangan tidak menunggu akhir minggu melainkan diinput seketika.',
    },
  ]

  return (
    <LandingShell>
      <LandingSubpageHero
        eyebrow="Panduan & Alur Pelaporan"
        title="Alur Pelaporan Berjenjang SKDR"
        description="Mekanisme pelaporan resmi dari unit pelayanan kesehatan dasar di tingkat Puskesmas hingga koordinasi nasional di Kementerian Kesehatan Republik Indonesia."
        breadcrumbLabel="Panduan / Alur"
        actions={
          <>
            <Link href={portalHref} className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="md"
                iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Masuk untuk Melapor
              </TtdkButton>
            </Link>
            <Link href="/publikasi" className="inline-flex">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="md">
                Lihat Referensi Penyakit
              </TtdkButton>
            </Link>
          </>
        }
      />

      {/* 4-Tier Reporting Chain */}
      <section
        className="border-b py-16 sm:py-20"
        style={{
          backgroundColor: 'var(--ssds-bg-subtle)',
          borderColor: 'var(--ssds-border-default)',
        }}
      >
        <div className="ssds-wrap">
          <div className="mb-10 max-w-2xl">
            <p className="ssds-eyebrow mb-2">Hierarki Pelaporan Resmi</p>
            <h2 className="ssds-h2">Dari Puskesmas Hingga Tingkat Pusat</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
              Setiap jenjang memiliki tanggung jawab verifikasi dan respons yang saling melengkapi agar deteksi sinyal
              berjalan cepat dan akurat.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {reportingTiers.map((tier) => {
              const Icon = tier.icon
              return (
                <div
                  key={tier.level}
                  className="rounded-xl border bg-white p-6 sm:p-7"
                  style={{ borderColor: 'var(--ssds-border-default)' }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: 'var(--ssds-bg-brand-subtle)',
                          color: 'var(--ssds-text-brand)',
                        }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <span
                          className="ssds-mono text-xs font-semibold"
                          style={{ color: 'var(--ssds-text-brand)' }}
                        >
                          {tier.level}
                        </span>
                        <h3
                          className="text-lg font-bold tracking-[-0.015em]"
                          style={{ color: 'var(--ssds-text-primary)' }}
                        >
                          {tier.unit}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--ssds-text-brand)' }}>
                    {tier.role}
                  </p>

                  <ul
                    className="mt-4 space-y-2 border-t pt-4"
                    style={{ borderColor: 'var(--ssds-border-default)' }}
                  >
                    {tier.responsibilities.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: 'var(--ssds-green-600)' }}
                          aria-hidden="true"
                        />
                        <span style={{ color: 'var(--ssds-text-secondary)' }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Weekly Cadence Comparison */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {weeklyCadence.map((cad) => (
              <div
                key={cad.badge}
                className="flex items-start gap-4 rounded-xl border bg-white p-6"
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: 'var(--ssds-bg-brand-subtle)',
                    color: 'var(--ssds-text-brand)',
                  }}
                >
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <span
                    className="ssds-mono text-xs font-semibold uppercase"
                    style={{ color: 'var(--ssds-text-brand)' }}
                  >
                    {cad.badge}
                  </span>
                  <h3 className="mt-1 text-base font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                    {cad.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                    {cad.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reuse SATUSEHAT 4-step 7-1-7 SOP section */}
      <LandingRapidResponse />
    </LandingShell>
  )
}
