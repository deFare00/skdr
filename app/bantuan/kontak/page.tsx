'use client'

import React from 'react'
import Link from 'next/link'
import { BookOpen, Clock, Headphones, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { TtdkButton, TtdkCard } from '@/components/ui/Satusehat'

function SafeContactEmail({ local, domain }: { local: string; domain: string }) {
  return (
    <span className="ssds-mono inline-flex items-center text-sm font-semibold text-[#141313]">
      <span>{local}</span>
      <span>@</span>
      <span>{domain}</span>
    </span>
  )
}

export default function BantuanKontakPage() {
  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Bantuan · Kontak Resmi"
        title="Kontak Layanan &amp; Dukungan Teknis SKDR"
        subtitle="Kanal komunikasi resmi Kementerian Kesehatan Republik Indonesia untuk eskalasi KLB dan dukungan teknis operasional petugas surveilans."
        actions={
          <Link href="/dokumentasi">
            <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="lg">
              <BookOpen className="mr-1.5 h-3.5 w-3.5" />
              Petunjuk Penggunaan
            </TtdkButton>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <TtdkCard variant="bordered" rounded="md" className="p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <Phone className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[#141313]">Hotline Surveilans &amp; Kemenkes</h2>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <p>
              Surveilans &amp; KLB:{' '}
              <span className="ssds-mono font-semibold text-[#141313]">HELLO TITAN 1500 915</span>
            </p>
            <p>
              Halo Kemenkes: <span className="ssds-mono font-semibold text-[#141313]">1500-567</span>
            </p>
            <p>
              Telepon Kantor: <span className="ssds-mono font-semibold text-[#141313]">(021) 5290-6111</span>
            </p>
          </div>
        </TtdkCard>

        <TtdkCard variant="bordered" rounded="md" className="p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <Mail className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[#141313]">Surel Meja Layanan</h2>
          <div className="mt-3 space-y-2.5 text-xs text-slate-600">
            <div>
              <p>Koordinasi Teknis SKDR:</p>
              <SafeContactEmail local="skdr" domain="kemkes.go.id" />
            </div>
            <div>
              <p>Informasi Umum Kementerian:</p>
              <SafeContactEmail local="info" domain="kemkes.go.id" />
            </div>
          </div>
        </TtdkCard>

        <TtdkCard variant="bordered" rounded="md" className="p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <MapPin className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[#141313]">Kantor Pusat Pengelola</h2>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Direktorat Jenderal Penanggulangan Penyakit, Jl. H.R. Rasuna Said Blok X-5 Kav. 4–9, Kuningan, Jakarta
            Selatan 12950.
          </p>
        </TtdkCard>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F4F5F7] p-5 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <Clock className="mt-0.5 h-4 w-4 text-[#00A896]" />
          <div>
            <p className="text-xs font-bold text-[#141313]">Pemantauan PHEOC 24/7</p>
            <p className="mt-0.5 text-xs text-slate-500">Siaga sepanjang minggu untuk sinyal darurat KLB.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Headphones className="mt-0.5 h-4 w-4 text-[#00A896]" />
          <div>
            <p className="text-xs font-bold text-[#141313]">Bantuan Admin Berjenjang</p>
            <p className="mt-0.5 text-xs text-slate-500">Koordinasi aktivasi akun melalui Dinkes Kab/Kota &amp; Provinsi.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 text-[#00A896]" />
          <div>
            <p className="text-xs font-bold text-[#141313]">Standar SATUSEHAT</p>
            <p className="mt-0.5 text-xs text-slate-500">Audit trail &amp; keamanan akses data kesehatan resmi.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
