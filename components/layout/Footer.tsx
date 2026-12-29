'use client'

import React from 'react'
import { useSettings } from '@/lib/settings-context'
import { useTranslation } from '@/lib/i18n/LanguageContext'

export default function Footer() {
  const { settings } = useSettings()
  const { t } = useTranslation()

  const footerText =
    settings.footer_text === 'Disease Surveillance AI'
      ? 'SKDR Indonesia'
      : settings.footer_text || 'SKDR Indonesia'

  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white px-4 py-5 sm:px-8">
      <div className="flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
        <p>
          &copy; {new Date().getFullYear()}{' '}
          <span className="font-semibold text-slate-700">{footerText}</span>
        </p>
        {/* <span>{t('footer.subtitle')}</span> */}
      </div>
    </footer>
  )
}
