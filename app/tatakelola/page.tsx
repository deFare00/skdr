'use client'

import AreaHub from '@/components/layout/AreaHub'
import { useTranslation } from '@/lib/i18n/LanguageContext'

export default function TatakelolaHubPage() {
  const { t } = useTranslation()
  return (
    <AreaHub
      area="tatakelola"
      selfHref="/tatakelola"
      title={t('skdr.access.tatakelolaTitle') || 'Tata Kelola & Operasional Data'}
      subtitle={
        t('skdr.access.tatakelolaSubtitle') ||
        'Kelola formulir pelaporan surveilans, master referensi nasional, sinkronisasi eksternal, dan hak akses pengguna.'
      }
    />
  )
}
