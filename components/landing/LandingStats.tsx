'use client'

import React from 'react'
import { CheckCircle2, Gauge, Globe2 } from 'lucide-react'

const FOUNDATION_METRICS = [
  {
    index: '01',
    value: '<24 Jam',
    label: 'Target Verifikasi Sinyal',
    detail: 'Penilaian dan konfirmasi berjenjang untuk setiap sinyal rumor maupun peringatan dini penyakit menular potensial KLB.',
    icon: CheckCircle2,
  },
  {
    index: '02',
    value: '38 Provinsi',
    label: 'Cakupan Nasional Terpadu',
    detail: 'Menghubungkan laporan rutin fasyankes, Puskesmas, Rumah Sakit, Dinkes Kab/Kota, Provinsi, hingga Kementerian Kesehatan RI.',
    icon: Globe2,
  },
  {
    index: '03',
    value: '7-1-7',
    label: 'Standar Ketahanan WHO',
    detail: 'Metrik pemantauan terukur: 7 hari deteksi dini, 1 hari notifikasi & verifikasi resmi, serta 7 hari respon awal tuntas.',
    icon: Gauge,
  },
]

export default function LandingStats() {
  return (
    <section
      className="border-b py-14 sm:py-16"
      style={{
        backgroundColor: 'var(--ssds-bg-subtle)',
        borderColor: 'var(--ssds-border-default)',
      }}
      data-testid="landing-stats"
    >
      <div className="ssds-wrap">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {FOUNDATION_METRICS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.index}
                className="flex flex-col justify-between rounded-xl border bg-white p-6 sm:p-7"
                style={{ borderColor: 'var(--ssds-border-default)' }}
              >
                <div className="mb-5 flex items-center justify-between">
                  <span
                    className="ssds-mono inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em]"
                    style={{ color: 'var(--ssds-text-brand)' }}
                  >
                    <span>{item.index}</span>
                    <span className="opacity-40">/</span>
                    <span>STANDAR SKDR</span>
                  </span>
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: 'var(--ssds-bg-brand-subtle)',
                      color: 'var(--ssds-text-brand)',
                    }}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                </div>

                <div>
                  <p
                    className="ssds-mono text-3xl font-bold tracking-[-0.03em] sm:text-4xl"
                    style={{ color: 'var(--ssds-text-primary)' }}
                  >
                    {item.value}
                  </p>
                  <p
                    className="mt-2 text-base font-semibold"
                    style={{ color: 'var(--ssds-text-primary)' }}
                  >
                    {item.label}
                  </p>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: 'var(--ssds-text-secondary)' }}
                  >
                    {item.detail}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
