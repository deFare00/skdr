'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Bird,
  CheckCircle2,
  CloudLightning,
  Flame,
  Hospital,
  Plane,
  Radio,
  Share2,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { ErrorState, SkeletonCards } from '@/components/ui/Skeleton'
import { TtdkBadge, TtdkButton, TtdkCard } from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'

type ConnectorSpec = {
  id: string
  title: string
  desc: string
  href: string
  endpoint: string
  icon: any
}

const CONNECTORS: ConnectorSpec[] = [
  {
    id: 'ebs',
    title: 'Sinkronisasi EBS',
    desc: 'Penarikan data sinyal rumor, kejadian tidak biasa, serta pemetaan diagnosa EBS nasional.',
    href: '/ebs',
    endpoint: '/api/v1/admin/ebs/status',
    icon: Radio,
  },
  {
    id: 'bnpb',
    title: 'BNPB Kebencanaan',
    desc: 'Integrasi kejadian bencana alam dan hidrometeorologi berdampak pada risiko KLB.',
    href: '/integrasi/bnpb',
    endpoint: '/api/v1/integrasi/bnpb/status',
    icon: CloudLightning,
  },
  {
    id: 'firms',
    title: 'NASA FIRMS (Karhutla)',
    desc: 'Pemantauan hotspot kebakaran hutan & lahan untuk korelasi lonjakan ISPA.',
    href: '/integrasi/firms',
    endpoint: '/api/v1/integrasi/firms/status',
    icon: Flame,
  },
  {
    id: 'flight',
    title: 'Flight Connect',
    desc: 'Mobilitas penerbangan & bandara pintu masuk untuk kesiapsiagaan penyakit menular lintas batas.',
    href: '/integrasi/flight',
    endpoint: '/api/v1/integrasi/flight/status',
    icon: Plane,
  },
  {
    id: 'wildlife',
    title: 'Satwa Liar (SIZE)',
    desc: 'Keterpaduan sinyal zoonosis antar-sektor hewan, lingkungan, dan manusia.',
    href: '/integrasi/satwa-liar',
    endpoint: '/api/v1/integrasi/satwa-liar/status',
    icon: Bird,
  },
  {
    id: 'fasyankes',
    title: 'Sinkronisasi Fasyankes',
    desc: 'Referensi unit pelapor Puskesmas dan Rumah Sakit pada skema SKDR & Alert.',
    href: '/master/puskesmas',
    endpoint: '/api/v1/admin/fasyankes/status',
    icon: Hospital,
  },
]

export default function IntegrasiHubPage() {
  const [statuses, setStatuses] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all(
      CONNECTORS.map((c) =>
        peFetch(c.endpoint)
          .then((res) => [c.id, res?.data ?? res] as const)
          .catch(() => [c.id, null] as const),
      ),
    )
      .then((entries) => {
        if (!active) return
        setStatuses(Object.fromEntries(entries))
      })
      .catch((e) => active && setError(e?.message || 'Status integrasi belum berhasil dimuat'))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [tick])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Interoperabilitas &amp; Konektor"
        title="Pusat Integrasi Ekosistem SKDR"
        subtitle="Pantau dan kelola sinkronisasi sumber data eksternal mulai dari EBS, kebencanaan BNPB, hotspot karhutla NASA FIRMS, Flight Connect, hingga jaringan satwa liar."
      />

      {error ? (
        <ErrorState message={error} onRetry={() => setTick((x) => x + 1)} />
      ) : loading ? (
        <SkeletonCards count={6} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CONNECTORS.map((c) => {
            const Icon = c.icon
            const st = statuses[c.id]
            const isRunning = Boolean(st?.running)
            return (
              <TtdkCard key={c.id} variant="bordered" rounded="md" className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <TtdkBadge variant={isRunning ? 'info' : st ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      {isRunning ? 'Sinkronisasi Berjalan' : st ? 'Terhubung' : 'Siaga'}
                    </TtdkBadge>
                  </div>
                  <h2 className="mt-4 text-base font-bold text-[#141313]">{c.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{c.desc}</p>
                  {st?.total !== undefined || st?.count !== undefined ? (
                    <p className="mt-3 text-xs font-semibold text-[#0d6b67] tabular-nums">
                      Rekaman terpantau: {st.total ?? st.count}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link href={c.href}>
                    <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="lg">
                      <span>Kelola Integrasi</span>
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </TtdkButton>
                  </Link>
                  <Share2 className="h-4 w-4 text-slate-300" aria-hidden="true" />
                </div>
              </TtdkCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
