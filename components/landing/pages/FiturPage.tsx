'use client'

import React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  MapPinned,
  ShieldCheck,
} from 'lucide-react'
import { LandingShell, LandingSubpageHero } from '@/components/landing/LandingShell'
import { triggerModal } from '@/components/landing/LandingModals'
import { TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function FiturPage() {
  const { user } = useAuth()
  const makePortalUrl = (target: string) =>
    user ? target : `/login?redirect=${encodeURIComponent(target)}`

  const capabilities = [
    {
      index: '01',
      title: 'Pelaporan Rutin Mingguan (IBS)',
      subtitle: 'Indicator-Based Surveillance · Minggu Epidemiologi M1–M52/53',
      description:
        'Mendukung pencatatan mingguan penyakit potensial KLB secara terstruktur dari unit pelapor Puskesmas, Rumah Sakit, dan laboratorium kesehatan.',
      points: [
        'Monitoring kelengkapan dan ketepatan laporan mingguan per wilayah.',
        'Pembandingan tren kasus lintas tahun dan lintas kabupaten/kota.',
        'Klasifikasi otomatis berdasarkan definisi operasional sindrom prioritas.',
      ],
      portalHref: makePortalUrl('/dasbor/ebs-ibs'),
      portalLabel: 'Buka Dasbor IBS & EBS',
      icon: FileSpreadsheet,
    },
    {
      index: '02',
      title: 'Pemantauan Sinyal & Alert (EBS & EARS)',
      subtitle: 'Event-Based Surveillance · Triase Cepat & Deteksi Lonjakan',
      description:
        'Menangkap sinyal rumor masyarakat, klaster penyakit infeksi tidak biasa, kejadian keracunan pangan (MBG), serta alert statistik C1–C3 secara cepat.',
      points: [
        'Antrean verifikasi alert dengan SLA respon kurang dari 24 jam.',
        'Notifikasi berjenjang otomatis untuk sinyal berstatus tervalidasi/KLB.',
        'Dukungan pelaporan sinyal dari fasyankes, media, serta lintas sektor One Health.',
      ],
      portalHref: makePortalUrl('/ebs'),
      portalLabel: 'Akses Modul EBS',
      modalKey: 'ebs' as const,
      icon: BellRing,
    },
    {
      index: '03',
      title: 'Dasbor Visualisasi & Pemetaan Spasial',
      subtitle: 'Analitik Multilevel · Matriks Wilayah & Peta Kewaspadaan',
      description:
        'Menyajikan grafik epidemiologi interaktif, matriks perbandingan indikator antar wilayah administratif, serta peta sebaran hotspot kewaspadaan.',
      points: [
        'Filter wilayah berjenjang (Nasional, Provinsi, Kab/Kota, Kecamatan, Fasyankes).',
        'Visualisasi kurva epidemiologis mingguan dan komparasi tingkat alert.',
        'Dukungan ekspor laporan situasional (SitRep) dan mode tampilan Command Center.',
      ],
      portalHref: makePortalUrl('/dashboard/spasial'),
      portalLabel: 'Buka Peta Spasial',
      icon: MapPinned,
    },
    {
      index: '04',
      title: 'Koordinasi Respon & Formulir PE',
      subtitle: 'Investigasi Kasus Individu, MBG & Pelacakan Ketahanan 7-1-7',
      description:
        'Memfasilitasi Penyelidikan Epidemiologi (Form PE) terstandar, manajemen spesimen laboratorium, dan koordinasi Tim Gerak Cepat lintas tingkat.',
      points: [
        'Formulir PE terstruktur untuk kasus zoonosis, PD3I, dan kejadian luar biasa pangan.',
        'Pelacakan linimasa kinerja 7-1-7 dari deteksi hingga penutupan respons.',
        'Rekap riwayat verifikasi dan audit trail petugas untuk akuntabilitas wilayah.',
      ],
      portalHref: makePortalUrl('/pe'),
      portalLabel: 'Lihat Modul Form PE',
      modalKey: 'pe' as const,
      icon: ClipboardList,
    },
  ]

  return (
    <LandingShell>
      <LandingSubpageHero
        eyebrow="Kapabilitas & Layanan Sistem"
        title="Fitur & Layanan SKDR"
        description="Empat pilar kapabilitas utama SKDR dalam mendukung pelaporan rutin mingguan, pemantauan sinyal/alert dini, visualisasi epidemiologi spasial, serta koordinasi respons lapangan."
        breadcrumbLabel="Fitur & Layanan"
        actions={
          <>
            <Link href={makePortalUrl('/dashboard')} className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="md"
                iconRight={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
              >
                Buka Dasbor Utama
              </TtdkButton>
            </Link>
            <Link href="/panduan" className="inline-flex">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="md">
                Panduan Alur Pelaporan
              </TtdkButton>
            </Link>
          </>
        }
      />

      {/* Core Capabilities Grid */}
      <section
        className="border-b py-16 sm:py-20"
        style={{
          backgroundColor: 'var(--ssds-bg-subtle)',
          borderColor: 'var(--ssds-border-default)',
        }}
      >
        <div className="ssds-wrap">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {capabilities.map((cap) => {
              const Icon = cap.icon
              return (
                <div
                  key={cap.index}
                  className="flex flex-col justify-between rounded-xl border bg-white p-6 sm:p-8"
                  style={{ borderColor: 'var(--ssds-border-default)' }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: 'var(--ssds-bg-brand-subtle)',
                          color: 'var(--ssds-text-brand)',
                        }}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span
                        className="ssds-mono text-xs font-semibold"
                        style={{ color: 'var(--ssds-text-brand)' }}
                      >
                        LAYANAN {cap.index}
                      </span>
                    </div>

                    <h2
                      className="mt-5 text-xl font-bold tracking-[-0.015em]"
                      style={{ color: 'var(--ssds-text-primary)' }}
                    >
                      {cap.title}
                    </h2>
                    <p
                      className="ssds-mono mt-1 text-xs font-medium"
                      style={{ color: 'var(--ssds-text-brand)' }}
                    >
                      {cap.subtitle}
                    </p>
                    <p
                      className="mt-3 text-sm leading-relaxed"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      {cap.description}
                    </p>

                    <ul
                      className="mt-5 space-y-2.5 border-t pt-5"
                      style={{ borderColor: 'var(--ssds-border-default)' }}
                    >
                      {cap.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5 text-sm">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: 'var(--ssds-green-600)' }}
                            aria-hidden="true"
                          />
                          <span style={{ color: 'var(--ssds-text-secondary)' }}>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
                    style={{ borderColor: 'var(--ssds-border-default)' }}
                  >
                    <Link
                      href={cap.portalHref}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-80"
                      style={{ color: 'var(--ssds-text-brand)' }}
                    >
                      <span>{cap.portalLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    {cap.modalKey ? (
                      <button
                        type="button"
                        onClick={() => triggerModal(cap.modalKey!)}
                        className="text-xs font-semibold transition-colors hover:text-[#141313]"
                        style={{ color: 'var(--ssds-text-secondary)' }}
                      >
                        Lihat Standar Operasional
                      </button>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Interoperability & Security Strip */}
      <section
        className="border-b bg-white py-14 sm:py-16"
        style={{ borderColor: 'var(--ssds-border-default)' }}
      >
        <div className="ssds-wrap">
          <div
            className="flex flex-col items-start justify-between gap-6 rounded-xl border p-6 sm:p-8 lg:flex-row lg:items-center"
            style={{
              borderColor: 'var(--ssds-border-default)',
              backgroundColor: 'var(--ssds-bg-subtle)',
            }}
          >
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
                <span className="ssds-eyebrow">Integrasi &amp; Keamanan Akses</span>
              </div>
              <h3
                className="text-lg font-bold tracking-[-0.015em] sm:text-xl"
                style={{ color: 'var(--ssds-text-primary)' }}
              >
                Kontrol Akses Berbasis Peran &amp; Wilayah (RBAC)
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                Setiap modul analitik dan formulir operasional dilindungi otorisasi berjenjang sesuai tingkat fasyankes,
                Dinkes Kab/Kota, Provinsi, serta Kementerian Kesehatan RI.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href={makePortalUrl('/dashboard/matriks-analisa')} className="inline-flex">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="md"
                  iconLeft={<Activity className="h-4 w-4" aria-hidden="true" />}
                >
                  Matriks Analisa
                </TtdkButton>
              </Link>
              <Link href="/kontak" className="inline-flex">
                <TtdkButton type="button" variant="primary" appearance="solid" size="md">
                  Bantuan Akses Petugas
                </TtdkButton>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </LandingShell>
  )
}
