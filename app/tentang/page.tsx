import type { Metadata } from 'next'
import TentangPage from '@/components/landing/pages/TentangPage'

export const metadata: Metadata = {
  title: 'Tentang SKDR — Sistem Kewaspadaan Dini dan Respon | Kemenkes RI',
  description:
    'Latar belakang, peran deteksi dini potensi KLB (Kejadian Luar Biasa), dan alur kerja surveilans SKDR Indonesia terintegrasi SATUSEHAT.',
}

export default function TentangRoutePage() {
  return <TentangPage />
}
