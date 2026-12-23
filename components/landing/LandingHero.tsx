'use client'

import React from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Radar,
} from 'lucide-react'
import { triggerModal } from '@/components/landing/LandingModals'
import { TtdkButton } from '@/components/ui/Satusehat'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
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
      className="relative overflow-hidden border-b bg-[#062f2d]"
      style={{
        borderColor: 'var(--ssds-border-default)',
      }}
      data-testid="landing-hero"
    >
      {/* Hero Banner Background Image (herobannerskdr.webp) */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('${PUBLIC_BASE_PATH}/images/herobannerskdr.webp')`,
        }}
        aria-hidden="true"
      />
      {/* SATUSEHAT Deep Teal Scrim for Crisp Typography Contrast while Showcasing Illustration */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(4, 32, 31, 0.72) 0%, rgba(6, 47, 45, 0.54) 48%, rgba(4, 32, 31, 0.78) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="ssds-wrap relative z-10 pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
        {/* Clean Editorial Intro */}
        <div className="mx-auto max-w-4xl text-center">
          <div
            className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 backdrop-blur-xs"
            style={{
              backgroundColor: 'rgba(225, 251, 250, 0.14)',
              borderColor: 'rgba(128, 220, 216, 0.45)',
            }}
          >
            <Activity className="h-3.5 w-3.5 text-[#80dcd8]" aria-hidden="true" />
            <span
              className="ssds-eyebrow"
              style={{ letterSpacing: '0.07em', color: '#e1fbfa' }}
            >
              Kementerian Kesehatan RI · SATUSEHAT Surveilans
            </span>
          </div>

          <h1
            className="ssds-display"
            style={{ color: '#ffffff', textShadow: '0 2px 16px rgba(4, 32, 31, 0.45)' }}
          >
            Kenali Sinyal Lebih Awal,{' '}
            <span className="block sm:inline" style={{ color: '#80dcd8' }}>
              Respons Lebih Cepat.
            </span>
          </h1>

          <p
            className="ssds-lead mx-auto mt-6 max-w-2xl"
            style={{ color: 'rgba(242, 254, 254, 0.92)' }}
          >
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
                className="ssds-hero-outline-btn"
                ui={{
                  color: '#ffffff',
                  borderColor: 'rgba(255, 255, 255, 0.85)',
                  background: 'rgba(255, 255, 255, 0.08)',
                  hover: {
                    color: '#141313',
                    borderColor: '#141313',
                    background: '#ffffff',
                  },
                }}
                data-testid="hero-secondary-cta"
              >
                Pelajari Alur Surveilans
              </TtdkButton>
            </Link>
          </div>

          {/* Crisp Verification Metadata Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#e1fbfa] sm:text-[13px]">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
              38 Provinsi &amp; 514 Kab/Kota
            </span>
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
              Standar Ketahanan WHO 7-1-7
            </span>
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
              Terintegrasi IBS · EBS · Form PE · MBG
            </span>
          </div>
        </div>

        {/* Subtle divider */}
        <div
          className="mx-auto mt-14 h-px max-w-5xl"
          style={{ backgroundColor: 'rgba(225, 251, 250, 0.25)' }}
          aria-hidden="true"
        />

        {/* 3 SATUSEHAT Capability Summary Cards */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {quickModules.map((mod) => {
            const Icon = mod.icon
            return (
              <div
                key={mod.index}
                className="group flex flex-col justify-between rounded-xl border bg-white/95 p-6 shadow-sm backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#80dcd8] hover:bg-white hover:shadow-md"
                style={{ borderColor: 'rgba(228, 229, 231, 0.9)' }}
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
