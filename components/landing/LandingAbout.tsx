'use client'

import React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  FileBarChart2,
  MapPinned,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/lib/skdr-auth'

export default function LandingAbout() {
  const { user } = useAuth()
  const makePortalUrl = (target: string) =>
    user ? target : `/login?redirect=${encodeURIComponent(target)}`

  const pillars = [
    {
      code: 'IBS',
      title: 'Surveilans Berbasis Indikator (IBS)',
      summary:
        'Pemantauan tren mingguan (Minggu Epidemiologi M1–M52/53) atas 24+ sindrom penyakit menular dari Puskesmas, Rumah Sakit, dan Lab untuk mendeteksi peningkatan kasus melampaui ambang historis.',
      tags: ['Laporan Rutin Mingguan', 'Kurva Ambang C1–C3', 'Kelengkapan & Ketepatan'],
    },
    {
      code: 'EBS',
      title: 'Surveilans Berbasis Kejadian (EBS)',
      summary:
        'Penangkapan cepat dan verifikasi sinyal rumor kesehatan masyarakat, klaster tidak biasa, kejadian keracunan pangan (MBG), atau ancaman zoonosis lintas sektor One Health.',
      tags: ['Deteksi Sinyal & Rumor', 'Verifikasi < 24 Jam', 'Investigasi Form PE'],
    },
  ]

  const quickDirectories = [
    {
      index: '01',
      title: 'Tentang SKDR',
      desc: 'Latar belakang regulasi, peran deteksi dini KLB, dan tata kelola berjenjang.',
      href: '/tentang',
      action: 'Baca Profil',
    },
    {
      index: '02',
      title: 'Fitur & Layanan',
      desc: 'Pelaporan mingguan IBS, alert EBS, visualisasi spasial, dan koordinasi respon.',
      href: '/fitur',
      action: 'Lihat Fitur',
    },
    {
      index: '03',
      title: 'Panduan / Alur Pelaporan',
      desc: 'Alur berjenjang dari Fasyankes hingga Pusat dan implementasi standar WHO 7-1-7.',
      href: '/panduan',
      action: 'Buka Panduan',
    },
    {
      index: '04',
      title: 'Publikasi / Data',
      desc: 'Referensi penyakit prioritas nasional, ringkasan buletin epidemiologi, & tautan data.',
      href: '/publikasi',
      action: 'Telusuri Data',
    },
    {
      index: '05',
      title: 'Kontak / Bantuan Teknis',
      desc: 'Kanal resmi Kemenkes RI, layanan bantuan petugas Dinkes, & HELLO TITAN 1500 915.',
      href: '/kontak',
      action: 'Hubungi Kami',
    },
  ]

  const workspaceShortcuts = [
    {
      label: 'Dasbor Analitik SKDR',
      href: makePortalUrl('/dashboard'),
      icon: Activity,
    },
    {
      label: 'Pemantauan IBS & EBS',
      href: makePortalUrl('/dasbor/ebs-ibs'),
      icon: FileBarChart2,
    },
    {
      label: 'Peta Spasial Kewaspadaan',
      href: makePortalUrl('/dashboard/spasial'),
      icon: MapPinned,
    },
  ]

  return (
    <>
      {/* Two Pillars + Institutional Governance */}
      <section
        id="tentang"
        className="border-b bg-white py-16 sm:py-20"
        style={{ borderColor: 'var(--ssds-border-default)' }}
        data-testid="landing-about"
      >
        <div className="ssds-wrap">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left: Surveilans Purpose & Two Pillars */}
            <div className="lg:col-span-7">
              <p className="ssds-eyebrow mb-3">Tujuan &amp; Pilar Surveilans</p>
              <h2 className="ssds-h2">
                Satu Ekosistem Kewaspadaan Dini Berbasis Indikator &amp; Kejadian.
              </h2>
              <p className="ssds-lead mt-4">
                SKDR dibangun untuk memperkuat ketahanan kesehatan nasional dengan mengintegrasikan pelaporan rutin
                fasyankes dan sinyal kejadian lapangan secara real-time dalam standar ekosistem SATUSEHAT.
              </p>

              <div className="mt-8 space-y-4">
                {pillars.map((pillar) => (
                  <div
                    key={pillar.code}
                    className="rounded-xl border bg-white p-6"
                    style={{ borderColor: 'var(--ssds-border-default)' }}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className="ssds-mono inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--ssds-bg-brand-subtle)',
                          color: 'var(--ssds-text-brand)',
                        }}
                      >
                        {pillar.code}
                      </span>
                      <h3
                        className="text-base font-semibold sm:text-lg"
                        style={{ color: 'var(--ssds-text-primary)' }}
                      >
                        {pillar.title}
                      </h3>
                    </div>

                    <p
                      className="mt-3 text-sm leading-relaxed"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      {pillar.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {pillar.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border px-2.5 py-1 text-xs font-medium"
                          style={{
                            borderColor: 'var(--ssds-border-default)',
                            backgroundColor: 'var(--ssds-bg-subtle)',
                            color: 'var(--ssds-text-secondary)',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Stewardship + Workspace Shortcuts */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              <div
                className="rounded-xl border p-6 sm:p-7"
                style={{
                  borderColor: 'var(--ssds-border-default)',
                  backgroundColor: 'var(--ssds-bg-subtle)',
                }}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: 'var(--ssds-bg-brand-subtle)',
                      color: 'var(--ssds-text-brand)',
                    }}
                  >
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="ssds-eyebrow">Pengelola Resmi</p>
                    <h3
                      className="mt-1 text-base font-semibold sm:text-lg"
                      style={{ color: 'var(--ssds-text-primary)' }}
                    >
                      Direktorat Jenderal Penanggulangan Penyakit
                    </h3>
                    <p
                      className="mt-1.5 text-sm leading-relaxed"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      Kementerian Kesehatan Republik Indonesia · Jl. H.R. Rasuna Said Blok X-5 Kav. 4–9, Jakarta
                      Selatan 12950.
                    </p>
                  </div>
                </div>

                <div
                  className="mt-6 space-y-3 border-t pt-5 text-sm"
                  style={{ borderColor: 'var(--ssds-border-default)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-2 font-medium"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      <Calendar className="h-4 w-4" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
                      Pemantauan Sinyal &amp; Alert
                    </span>
                    <span className="ssds-mono text-xs font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                      24/7 · M1–M52/53
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-2 font-medium"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      <ShieldCheck className="h-4 w-4" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
                      Interoperabilitas Data
                    </span>
                    <span className="ssds-mono text-xs font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                      SATUSEHAT API
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-2 font-medium"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      <Phone className="h-4 w-4" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
                      Hotline Surveilans Nasional
                    </span>
                    <span className="ssds-mono text-xs font-semibold" style={{ color: 'var(--ssds-text-brand)' }}>
                      HELLO TITAN 1500 915
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Portal Access Box */}
              <div
                className="rounded-xl border bg-white p-6"
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <p className="ssds-eyebrow mb-2">Akses Cepat Portal Petugas</p>
                <p className="mb-4 text-sm" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Masuk ke lingkungan operasional SKDR sesuai tingkat kewenangan fasyankes dan dinas kesehatan.
                </p>

                <div className="space-y-2.5">
                  {workspaceShortcuts.map((shortcut) => {
                    const Icon = shortcut.icon
                    return (
                      <Link
                        key={shortcut.label}
                        href={shortcut.href}
                        className="group flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition-colors hover:border-[#80dcd8] hover:bg-[#f2fefe]"
                        style={{
                          borderColor: 'var(--ssds-border-default)',
                          color: 'var(--ssds-text-primary)',
                        }}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon
                            className="h-4 w-4"
                            style={{ color: 'var(--ssds-text-brand)' }}
                            aria-hidden="true"
                          />
                          <span>{shortcut.label}</span>
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          style={{ color: 'var(--ssds-text-secondary)' }}
                          aria-hidden="true"
                        />
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SATUSEHAT Index Directory linking to Dedicated Subpages */}
      <section
        className="border-b py-16 sm:py-20"
        style={{
          backgroundColor: 'var(--ssds-bg-subtle)',
          borderColor: 'var(--ssds-border-default)',
        }}
        data-testid="landing-directory"
      >
        <div className="ssds-wrap">
          <div className="mb-10 max-w-2xl">
            <p className="ssds-eyebrow mb-2">Informasi &amp; Direktori Publik</p>
            <h2 className="ssds-h2">Eksplorasi Ekosistem SKDR</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
              Akses panduan operasional, ringkasan fitur layanan, publikasi data surveilans, serta kanal bantuan
              teknis resmi.
            </p>
          </div>

          <div
            className="overflow-hidden rounded-xl border bg-white"
            style={{ borderColor: 'var(--ssds-border-default)' }}
          >
            {quickDirectories.map((item, idx) => (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex flex-col gap-3 px-6 py-5 transition-colors hover:bg-[#f2fefe] sm:flex-row sm:items-center sm:justify-between ${
                  idx > 0 ? 'border-t' : ''
                }`}
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
                  <span
                    className="ssds-mono text-xs font-semibold"
                    style={{ color: 'var(--ssds-text-brand)' }}
                  >
                    {item.index}
                  </span>
                  <div>
                    <h3
                      className="text-base font-semibold transition-colors group-hover:text-[#0d6b67]"
                      style={{ color: 'var(--ssds-text-primary)' }}
                    >
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-sm" style={{ color: 'var(--ssds-text-secondary)' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>

                <span
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold transition-transform group-hover:translate-x-0.5"
                  style={{ color: 'var(--ssds-text-brand)' }}
                >
                  <span>{item.action}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
