'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import AuthGuard from '@/components/AuthGuard'
import { TtdkToaster } from '@/components/ui/Satusehat'
import { isPublicLandingRoute } from '@/lib/access'

export default function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/'
  const isBare =
    isPublicLandingRoute(pathname) ||
    pathname === '/login' ||
    pathname === '/tv' ||
    pathname.startsWith('/tv/')

  const isDashboardPortal =
    pathname === '/dashboard-skdr' || pathname.startsWith('/dashboard-skdr/')
  const isMenu = pathname === '/menu' || pathname.startsWith('/menu/')

  return (
    <>
      {isBare ? (
        <AuthGuard>{children}</AuthGuard>
      ) : (
        <AppShell
          variant={isDashboardPortal ? 'dashboard-portal' : isMenu ? 'menu' : 'dashboard'}
        >
          {children}
        </AppShell>
      )}
      <TtdkToaster position="bottom-right" richColors closeButton />
    </>
  )
}
