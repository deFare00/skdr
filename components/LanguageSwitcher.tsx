'use client'

import React from 'react'
import { Languages } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { TtdkButton } from '@/components/ui/Satusehat'

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useTranslation()
  const next = locale === 'id' ? 'en' : 'id'

  return (
    <TtdkButton
      type="button"
      variant="neutral"
      appearance="outline"
      size="sm"
      rounded="md"
      onClick={() => setLocale(next)}
      title={locale === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
      className="gap-1.5"
    >
      <Languages className="h-3.5 w-3.5" />
      <span>{compact ? locale.toUpperCase() : locale === 'id' ? 'ID' : 'EN'}</span>
    </TtdkButton>
  )
}
