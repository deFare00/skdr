import type { Metadata } from 'next'
import FiturPage from '@/components/landing/pages/FiturPage'

export const metadata: Metadata = {
  title: 'Fitur & Layanan — SKDR Indonesia | Kemenkes RI',
  description:
    'Ringkasan kapabilitas utama SKDR: pelaporan rutin mingguan IBS, pemantauan sinyal/alert EBS, dasbor visualisasi spasial, dan koordinasi respon.',
}

export default function FiturRoutePage() {
  return <FiturPage />
}
