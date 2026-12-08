'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { AlertCircle, ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { tr } from '@/lib/i18n/LanguageContext'
import { useSettings } from '@/lib/settings-context'
import { checkNavigationRoute, type NavRouteInfo } from '@/lib/nav-route-checker'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import UnderDevelopment from '@/components/UnderDevelopment'
import { TtdkBadge, TtdkButton, TtdkCard, TtdkText } from '@/components/ui/Satusehat'

export default function NotFound() {
  const router = useRouter()
  const rawPathname = usePathname()
  const { settings } = useSettings()
  const [navInfo, setNavInfo] = useState<NavRouteInfo>({ isNav: false })

  useEffect(() => {
    let path = rawPathname || ''
    if (!path && typeof window !== 'undefined') path = window.location.pathname
    if (PUBLIC_BASE_PATH && (path.startsWith(`${PUBLIC_BASE_PATH}/`) || path === PUBLIC_BASE_PATH)) {
      path = path.slice(PUBLIC_BASE_PATH.length) || '/'
    } else if (path.startsWith('/nlp/') || path === '/nlp') {
      path = path.slice(4) || '/'
    }
    setNavInfo(checkNavigationRoute(path, settings.navigation_menu))
  }, [rawPathname, settings.navigation_menu])

  if (navInfo.isNav) return <UnderDevelopment />

  return (
    <div className="flex min-h-[calc(100vh-140px)] w-full items-center justify-center bg-[var(--ttdk-bg-base-primary)] p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-lg text-center">
        <TtdkCard variant="bordered" rounded="lg" size="lg" className="p-6 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]">
            <Compass className="h-8 w-8" />
          </div>

          <div className="mt-5 flex flex-col items-center space-y-2.5">
            <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
              <AlertCircle className="mr-1 h-3 w-3" />
              404 NOT FOUND
            </TtdkBadge>

            <TtdkText as="h1" size="2xl" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              {tr('skdr.layout.page_not_found')}
            </TtdkText>

            <p className="mx-auto max-w-sm text-sm leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
              {tr('skdr.layout.the_page_you_are_looking_for_does_not_ex')}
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
