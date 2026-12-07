import type { Metadata } from 'next'
import PanduanPage from '@/components/landing/pages/PanduanPage'

export const metadata: Metadata = {
  title: 'Panduan & Alur Pelaporan — SKDR Indonesia | Kemenkes RI',
  description:
    'Alur pelaporan berjenjang SKDR dari Puskesmas dan Rumah Sakit ke Dinas Kesehatan hingga tingkat pusat beserta kerangka respon 7-1-7.',
}

export default function PanduanRoutePage() {
  return <PanduanPage />
}
