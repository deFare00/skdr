'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FilePlus, Radio, Smartphone, Stethoscope } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { TtdkBadge, TtdkButton, TtdkCard } from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'

export default function IbsMobilePage() {
  const [unitCount, setUnitCount] = useState<number | null>(null)

  useEffect(() => {
    peFetch('/api/v1/master/provinces')
      .then((res) => {
        const provs = res?.data || res?.provinces || []
        if (Array.isArray(provs) && provs.length > 0) setUnitCount(provs.length)
      })
      .catch(() => {})
  }, [])

  const quickEntries = [
    {
      title: 'Entri Laporan Agregat Mingguan IBS',
      desc: 'Input cepat kasus mingguan M1–M52/53 dari perangkat seluler petugas Puskesmas & RS.',
      href: '/ibs/laporan/baru',
      cta: 'Buka Form Agregat',
      icon: FilePlus,
    },
    {
      title: 'Form Individu IBS',
      desc: 'Pencatatan data klinis per pasien secara ringkas di ruang triase dan instalasi gawat darurat.',
      href: '/ibs/individu/baru',
      cta: 'Catat Pasien',
      icon: Stethoscope,
    },
    {
      title: 'Laporkan Sinyal EBS Lapangan',
      desc: 'Unggah rumor, foto kejadian luar biasa, dan koordinat lapangan secara seketika < 24 jam.',
      href: '/ebs/laporan/baru',
      cta: 'Kirim Sinyal EBS',
      icon: Radio,
    },
  ]

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="SKDR IBS · Akses Lapangan"
        title="SKDR - Mobile &amp; Entri Cepat Lapangan"
        subtitle="Antarmuka responsif dan formulir pelaporan cepat untuk petugas surveilans Puskesmas, Rumah Sakit, dan Tim Gerak Cepat di perangkat mobile."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {quickEntries.map((item) => {
          const Icon = item.icon
          return (
            <TtdkCard key={item.href} variant="bordered" rounded="md" className="flex flex-col justify-between p-5">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--ttdk-radius-md)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-[var(--ttdk-text-icon-primary)]">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">{item.desc}</p>
              </div>
              <div className="mt-5 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
                <Link href={item.href}>
                  <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
                    <span>{item.cta}</span>
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </TtdkButton>
                </Link>
              </div>
            </TtdkCard>
          )
        })}
      </div>

      <TtdkCard variant="bordered" rounded="md" className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ttdk-radius-md)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[var(--ttdk-text-icon-primary)]">Kesiapan Sinkronisasi Seluler</h3>
                <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Siap Digunakan
                </TtdkBadge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
                Seluruh formulir SKDR mendukung layar ponsel dan tablet untuk pengiriman draf maupun finalisasi
                langsung ke server pusat
                {unitCount !== null ? ` (${unitCount} provinsi referensi aktif)` : ''}.
              </p>
            </div>
          </div>
          <Link href="/ibs/laporan">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="lg">
              Lihat Data Agregat
            </TtdkButton>
          </Link>
        </div>
      </TtdkCard>
    </div>
  )
}
