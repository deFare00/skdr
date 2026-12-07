'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Construction, LayoutDashboard } from 'lucide-react'
import { tr } from '@/lib/i18n/LanguageContext'
import { TtdkBadge, TtdkButton, TtdkCard, TtdkText } from '@/components/ui/Satusehat'

export default function UnderDevelopment({ description }: { description?: string } = {}) {
  const router = useRouter()

  return (
    <div className="flex min-h-[calc(100vh-140px)] w-full items-center justify-center bg-[var(--ttdk-bg-base-primary)] p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-lg text-center">
        <TtdkCard variant="bordered" rounded="lg" size="lg" className="p-6 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]">
            <Construction className="h-8 w-8" />
          </div>

          <div className="mt-5 flex flex-col items-center space-y-2.5">
            <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full" dot>
              {tr('skdr.layout.comingSoon')}
            </TtdkBadge>

            <TtdkText as="h1" size="2xl" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              {tr('skdr.layout.underDevTitle')}
            </TtdkText>

            <p className="mx-auto max-w-sm text-sm leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
              {description || tr('skdr.layout.this_page_is_currently_under_development')}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--ttdk-stroke-subtle)] pt-6">
            <Link href="/dashboard">
              <TtdkButton type="button" variant="primary" size="md" rounded="md">
                <LayoutDashboard className="mr-1.5 h-4 w-4" />
                <span>{tr('skdr.layout.back_to_dashboard')}</span>
              </TtdkButton>
            </Link>

            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="md"
              rounded="md"
              onClick={() => router.back()}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              <span>{tr('skdr.layout.go_back')}</span>
            </TtdkButton>
          </div>
        </TtdkCard>
      </div>
    </div>
  )
}
