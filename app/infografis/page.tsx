'use client'

import React from 'react'
import PageHeader from '@/components/PageHeader'
import SkdrBuletinView from '@/components/dasbor-skdr/SkdrBuletinView'
import { defaultSkdrFilter } from '@/lib/dasbor-skdr-filter'

export default function InfografisPage() {
  const filter = defaultSkdrFilter()

  return (
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Diseminasi &amp; Komunikasi Risiko"
        title="Infografis Digital SKDR"
        subtitle="Ringkasan visual mingguan indikator ketahanan 7-1-7, cakupan laporan fasyankes, serta penyakit prioritas siap cetak dan unduh."
      />
      <SkdrBuletinView f={filter} defaultTab="infografis" />
    </div>
  )
}
