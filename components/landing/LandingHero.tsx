'use client'

import React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Layers,
  Radar,
} from 'lucide-react'
import { triggerModal } from '@/components/landing/LandingModals'
import { TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function LandingHero() {
  const { user } = useAuth()
  const portalHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard'

  const quickModules = [
    {
      index: '01',
      title: 'EBS Terintegrasi',
      desc: 'Pencatatan dan triase sinyal rumor maupun kejadian kesehatan tidak biasa secara terpadu lintas fasyankes dan masyarakat.',
      actionLabel: 'Pelajari EBS',
      modal: 'ebs' as const,
      routeHref: '/fitur',
      routeLabel: 'Lihat Kapabilitas',
      icon: Radar,
      accentBg: '#e1fbfa',
      accentColor: '#0d6b67',
    },
    {
      index: '02',
      title: 'Respon KLB < 24 Jam',
      desc: 'Protokol verifikasi sinyal berjenjang dan mobilisasi Tim Gerak Cepat (TGC) secara terkoordinasi di seluruh provinsi.',
      actionLabel: 'SOP Respon KLB',
      modal: 'klb' as const,
      routeHref: '/panduan',
      routeLabel: 'Alur Pelaporan',
      icon: BellRing,
      accentBg: '#e1fbfa',
      accentColor: '#0d6b67',
    },
    {
      index: '03',
      title: 'Laporan Kasus PE',
      desc: 'Formulir Penyelidikan Epidemiologi terstandar untuk pelacakan kontak, spesimen laboratorium, dan kasus KLB real-time.',
      actionLabel: 'Ringkasan Form PE',
      modal: 'pe' as const,
      routeHref: '/publikasi',
      routeLabel: 'Data & Referensi',
      icon: ClipboardList,
      accentBg: '#e1fbfa',
      accentColor: '#0d6b67',
    },
  ]

  return (
    <section
      className="relative overflow-hidden border-b bg-white"
      style={{
        backgroundColor: 'var(--ssds-bg-page)',
        borderColor: 'var(--ssds-border-default)',
      }}
      data-testid="landing-hero"
    >
      {/* SATUSEHAT Design System radial teal dot matrix background */}
      <div className="ssds-dots absolute inset-0" aria-hidden="true" />

      <div className="ssds-wrap relative z-10 pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        {/* Clean Editorial Intro (Removed "Arsitektur Deteksi Dini Nasional" card) */}
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
            style={{
              backgroundColor: 'var(--ssds-bg-brand-subtle)',
              borderColor: 'var(--ssds-green-200)',
            }}
          >
            <Activity className="h-3.5 w-3.5" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
            <span className="ssds-eyebrow" style={{ letterSpacing: '0.07em' }}>
              Kementerian Kesehatan RI · SATUSEHAT Surveilans
            </span>
          </div>

          <h1 className="ssds-display">
            Kenali Sinyal Lebih Awal,{' '}
            <span className="block sm:inline" style={{ color: 'var(--ssds-text-brand)' }}>
              Respons Lebih Cepat.
            </span>
          </h1>

          <p className="ssds-lead mx-auto mt-6 max-w-2xl">
            Sistem Kewaspadaan Dini dan Respon (SKDR) memadukan surveilans berbasis indikator mingguan (IBS) dan
            berbasis kejadian (EBS) untuk deteksi dini potensi Kejadian Luar Biasa serta pengendalian epidemiologi
            terpadu di seluruh Indonesia.
          </p>

          {/* Primary & Secondary CTAs using SATUSEHAT Buttons */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link href={portalHref} className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="lg"
                iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                data-testid="hero-primary-cta"
              >
                Pantau Dasbor SKDR
              </TtdkButton>
            </Link>

            <Link href="/panduan" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="lg"
                iconLeft={<Layers className="h-4 w-4" aria-hidden="true" />}
                data-testid="hero-secondary-cta"
              >
                Pelajari Alur Surveilans
              </TtdkButton>
            </Link>
          </div>

          {/* Crisp Verification Metadata Strip */}
          <div
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-[13px]"
            style={{ color: 'var(--ssds-text-secondary)' }}
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--ssds-green-600)' }} aria-hidden="true" />
              38 Provinsi &amp; 514 Kab/Kota
            </span>
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--ssds-green-600)' }} aria-hidden="true" />
              Standar Ketahanan WHO 7-1-7
            </span>
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--ssds-green-600)' }} aria-hidden="true" />
              Terintegrasi IBS · EBS · Form PE · MBG
            </span>
          </div>
        </div>

        {/* Dot rule divider from design-system-satusehat */}
        <div className="ssds-dot-rule mx-auto mt-14 max-w-5xl" aria-hidden="true" />

        {/* 3 SATUSEHAT Capability Summary Cards */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {quickModules.map((mod) => {
            const Icon = mod.icon
            return (
              <div
                key={mod.index}
                className="group flex flex-col justify-between rounded-xl border bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#80dcd8] hover:shadow-sm"
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <div>
                  <div className="mb-5 flex items-center justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-lg"
                      style={{ backgroundColor: mod.accentBg, color: mod.accentColor }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span
                      className="ssds-mono text-xs font-semibold"
                      style={{ color: 'var(--ssds-text-secondary)' }}
                    >
                      {mod.index}
                    </span>
                  </div>

                  <h2
                    className="text-lg font-semibold tracking-[-0.015em]"
                    style={{ color: 'var(--ssds-text-primary)' }}
                  >
                    {mod.title}
                  </h2>

                  <p
                    className="mt-2.5 text-sm leading-relaxed"
                    style={{ color: 'var(--ssds-text-secondary)' }}
                  >
                    {mod.desc}
                  </p>
                </div>

                <div
                  className="mt-6 flex items-center justify-between border-t pt-4 text-xs font-semibold"
                  style={{ borderColor: 'var(--ssds-border-default)' }}
                >
                  <button
                    type="button"
                    onClick={() => triggerModal(mod.modal)}
                    className="inline-flex items-center gap-1.5 transition-colors hover:opacity-80"
                    style={{ color: 'var(--ssds-text-brand)' }}
                  >
                    <span>{mod.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <Link
                    href={mod.routeHref}
                    className="transition-colors hover:text-[#141313]"
                    style={{ color: 'var(--ssds-text-secondary)' }}
                  >
                    {mod.routeLabel}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
