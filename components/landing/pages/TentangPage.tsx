'use client'

import React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Building2,
  GitBranch,
  Globe2,
  Radar,
  ShieldCheck,
} from 'lucide-react'
import { LandingShell, LandingSubpageHero } from '@/components/landing/LandingShell'
import { TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function TentangPage() {
  const { user } = useAuth()
  const portalHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard'

  const mandates = [
    {
      index: '01',
      title: 'Deteksi Dini Potensi KLB',
      desc: 'Mengidentifikasi peningkatan kasus penyakit menular melebihi ambang historis maupun sinyal rumor tidak biasa sebelum meluas menjadi Kejadian Luar Biasa (KLB).',
      icon: Radar,
    },
    {
      index: '02',
      title: 'Surveilans Dua Jalur (IBS & EBS)',
      desc: 'Menggabungkan ketepatan data rutin mingguan berbasis sindrom (IBS) dengan kelincahan penangkapan sinyal lapangan berbasis kejadian (EBS).',
      icon: Activity,
    },
    {
      index: '03',
      title: 'Tata Kelola Berjenjang Nasional',
      desc: 'Menghubungkan fasyankes tingkat pertama, RS rujukan, Dinkes Kabupaten/Kota, Dinkes Provinsi, hingga Kemenkes RI dalam satu siklus verifikasi terpadu.',
      icon: GitBranch,
    },
  ]

  const workflowStages = [
    {
      step: 'Tahap 01',
      title: 'Pengumpulan Data & Sinyal Lapangan',
      actor: 'Puskesmas, RS, Klinik, Laboratorium & Masyarakat',
      detail:
        'Pelaporan kasus mingguan sindrom prioritas (M1–M52/53) serta pelaporan cepat sinyal EBS ketika ditemukan rumor atau klaster kejadian luar biasa.',
    },
    {
      step: 'Tahap 02',
      title: 'Analisis Ambang Peringatan (Alert Generation)',
      actor: 'Mesin Analisis SKDR & Tim Surveilans Daerah',
      detail:
        'Sistem membandingkan jumlah kasus mingguan terhadap ambang batas kewaspadaan serta menandai wilayah berstatus alert untuk verifikasi.',
    },
    {
      step: 'Tahap 03',
      title: 'Verifikasi Epidemiologi & Eskalasi < 24 Jam',
      actor: 'Dinkes Kab/Kota, Dinkes Provinsi & PHEOC Pusat',
      detail:
        'Petugas melakukan triase lapangan guna membedakan sinyal positif palsu, rumor tervalidasi, dan indikasi KLB yang membutuhkan respons segera.',
    },
    {
      step: 'Tahap 04',
      title: 'Penyelidikan Epidemiologi & Respon Terkoordinasi',
      actor: 'Tim Gerak Cepat (TGC) & Lintas Sektor One Health',
      detail:
        'Pengisian Form PE terstandar, pengiriman spesimen laboratorium, pelacakan kontak, serta pengendalian faktor risiko secara terukur.',
    },
  ]

  return (
    <LandingShell>
      <LandingSubpageHero
        eyebrow="Tentang Sistem Surveilans"
        title="Tentang SKDR Indonesia"
        description="Sistem Kewaspadaan Dini dan Respon (SKDR) merupakan infrastruktur surveilans epidemiologi nasional Kementerian Kesehatan RI untuk mendeteksi dini sinyal dan mengendalikan potensi Kejadian Luar Biasa di seluruh Indonesia."
        breadcrumbLabel="Tentang SKDR"
        actions={
          <>
            <Link href="/panduan" className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="md"
                iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Lihat Alur Pelaporan
              </TtdkButton>
            </Link>
            <Link href={portalHref} className="inline-flex">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="md">
                Masuk Portal SKDR
              </TtdkButton>
            </Link>
          </>
        }
      />

      {/* Background & Strategic Role */}
      <section
        className="border-b py-16 sm:py-20"
        style={{
          backgroundColor: 'var(--ssds-bg-subtle)',
          borderColor: 'var(--ssds-border-default)',
        }}
      >
        <div className="ssds-wrap">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="ssds-eyebrow mb-3">Latar Belakang &amp; Mandat</p>
              <h2 className="ssds-h2">Menjaga Ketahanan Kesehatan Nasional Sejak Sinyal Pertama</h2>
              <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                Sebagai negara kepulauan dengan mobilitas penduduk tinggi dan risiko penyakit zoonosis maupun
                lingkungan, Indonesia memerlukan sistem peringatan dini yang cepat, seragam, dan terverifikasi.
              </p>
              <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                SKDR mendukung implementasi standar <strong>International Health Regulations (IHR 2005)</strong> serta
                transformasi sistem ketahanan kesehatan dalam ekosistem <strong>SATUSEHAT</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-1">
              {mandates.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.index}
                    className="flex flex-col gap-3 rounded-xl border bg-white p-6 sm:flex-row sm:items-start sm:gap-5"
                    style={{ borderColor: 'var(--ssds-border-default)' }}
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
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
                        PILAR {item.index}
                      </span>
                      <h3
                        className="mt-1 text-base font-semibold"
                        style={{ color: 'var(--ssds-text-primary)' }}
                      >
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Surveillance Workflow */}
      <section
        className="border-b bg-white py-16 sm:py-20"
        style={{ borderColor: 'var(--ssds-border-default)' }}
      >
        <div className="ssds-wrap">
          <div className="mb-10 max-w-2xl">
            <p className="ssds-eyebrow mb-2">Siklus Operasional</p>
            <h2 className="ssds-h2">Alur Kerja Surveilans SKDR</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
              Empat tahapan berkesinambungan mulai dari pengumpulan sinyal di fasyankes hingga pengendalian lapangan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {workflowStages.map((stage) => (
              <div
                key={stage.step}
                className="flex flex-col justify-between rounded-xl border bg-white p-6 sm:p-7"
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="ssds-mono rounded-md px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--ssds-bg-brand-subtle)',
                        color: 'var(--ssds-text-brand)',
                      }}
                    >
                      {stage.step}
                    </span>
                    <span className="text-xs font-medium" style={{ color: 'var(--ssds-text-secondary)' }}>
                      {stage.actor}
                    </span>
                  </div>
                  <h3
                    className="mt-4 text-lg font-semibold tracking-[-0.015em]"
                    style={{ color: 'var(--ssds-text-primary)' }}
                  >
                    {stage.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                    {stage.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border p-6 sm:flex-row sm:items-center"
            style={{
              borderColor: 'var(--ssds-green-200)',
              backgroundColor: 'var(--ssds-bg-brand-subtle)',
            }}
          >
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white"
                style={{ color: 'var(--ssds-text-brand)' }}
              >
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                  Dikelola oleh Direktorat Jenderal Penanggulangan Penyakit — Kemenkes RI
                </p>
                <p className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Terintegrasi bersama 38 Dinas Kesehatan Provinsi dan 514 Dinas Kesehatan Kabupaten/Kota.
                </p>
              </div>
            </div>

            <Link href="/fitur" className="inline-flex shrink-0">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="sm"
                iconRight={<Globe2 className="h-4 w-4" aria-hidden="true" />}
              >
                Jelajahi Fitur Sistem
              </TtdkButton>
            </Link>
          </div>
        </div>
      </section>
    </LandingShell>
  )
}
