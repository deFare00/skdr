import type { Metadata } from 'next'
import KontakPage from '@/components/landing/pages/KontakPage'

export const metadata: Metadata = {
  title: 'Kontak & Bantuan — SKDR Indonesia | Kemenkes RI',
  description:
    'Kanal informasi resmi Kementerian Kesehatan RI, Halo Kemenkes 1500-567, HELLO TITAN 1500 915, dan dukungan teknis petugas SKDR.',
}

export default function KontakRoutePage() {
  return <KontakPage />
}
