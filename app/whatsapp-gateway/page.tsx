'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BellRing, CheckCircle2, MessageSquare, PhoneCall, ShieldCheck } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { TtdkAlert, TtdkBadge, TtdkButton, TtdkCard } from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'

export default function WhatsAppGatewayPage() {
  const [alertCount, setAlertCount] = useState<number>(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    peFetch('/api/v1/alert-skdr')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : []
        setAlertCount(list.length)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Notifikasi &amp; Kanal Cepat"
        title="WhatsApp Gateway Peringatan Dini"
        subtitle="Integrasi penyebaran notifikasi sinyal darurat dan verifikasi alert < 24 jam kepada tim surveilans dinas kesehatan serta petugas TGC."
        actions={
          <Link href="/ebs/laporan">
            <TtdkButton type="button" variant="primary" appearance="solid" size="sm" rounded="lg">
              Lihat Antrean EBS
            </TtdkButton>
          </Link>
        }
      />

      <TtdkAlert
        variant="info"
        appearance="soft"
        rounded="md"
        title="Status Konfigurasi Provider Gateway"
        description="Kanal pengiriman pesan otomatis menggunakan kredensial gateway eksternal pada lingkungan server. Silakan hubungi tim infrastruktur Kemenkes RI untuk pengikatan token WhatsApp Business API instansi."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <TtdkCard variant="bordered" rounded="md" className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Alert Terdeteksi</span>
            <BellRing className="h-4 w-4 text-[#00A896]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#0d6b67]">
            {loading ? '…' : alertCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Sinyal alert aktif dari mesin SKDR</p>
        </TtdkCard>

        <TtdkCard variant="bordered" rounded="md" className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">SLA Eskalasi</span>
            <CheckCircle2 className="h-4 w-4 text-[#00A896]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#141313]">&lt; 24 Jam</p>
          <p className="mt-1 text-xs text-slate-500">Target verifikasi sinyal KLB berjenjang</p>
        </TtdkCard>

        <TtdkCard variant="bordered" rounded="md" className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Kanal Cadangan</span>
            <PhoneCall className="h-4 w-4 text-[#00A896]" />
          </div>
          <p className="mt-2 text-base font-bold text-[#141313]">HELLO TITAN 1500 915</p>
          <p className="mt-1 text-xs text-slate-500">Hotline PHEOC Kemenkes RI 24/7</p>
        </TtdkCard>
      </div>

      <TtdkCard variant="bordered" rounded="md" className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#141313]">Pemicu Otomatis Peringatan WhatsApp</h2>
              <p className="text-xs text-slate-500">Aturan standar notifikasi lintas jenjang SKDR</p>
            </div>
          </div>
          <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
            <ShieldCheck className="mr-1 h-3 w-3" />
            WHO 7-1-7
          </TtdkBadge>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
          <li>1. Peningkatan kasus sindrom mingguan IBS melewati ambang historis EARS / Alert SKDR.</li>
          <li>2. Sinyal EBS baru berprioritas tinggi (Antraks, Rabies, Flu Burung, Keracunan MBG).</li>
          <li>3. Eskalasi lintas wilayah ketika respons verifikasi Dinkes mendekati batas 24 jam.</li>
        </ul>
      </TtdkCard>
    </div>
  )
}
