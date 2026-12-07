import type { Metadata } from 'next'
import PublikasiPage from '@/components/landing/pages/PublikasiPage'

export const metadata: Metadata = {
  title: 'Publikasi & Data Surveilans — SKDR Indonesia | Kemenkes RI',
  description:
    'Ringkasan buletin mingguan SKDR, infografis indikator kewaspadaan 7-1-7, referensi penyakit prioritas, dan tautan portal data surveilans.',
}

export default function PublikasiRoutePage() {
  return <PublikasiPage />
}
