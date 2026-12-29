'use client'

import React, { useEffect, useState } from 'react'
import { useNavGroups, useNavMatch } from '@/lib/nav'
import AuthGuard from '@/components/AuthGuard'
import DashboardHeader from '@/components/layout/DashboardHeader'
import DashboardPortalSidebar from '@/components/layout/DashboardPortalSidebar'
import DashboardSidebar from '@/components/layout/DashboardSidebar'
import MenuSidebar from '@/components/layout/MenuSidebar'
import Footer from '@/components/layout/Footer'

const COLLAPSE_KEY = 'skdr-sidebar-collapsed'

export default function AppShell({
  children,
  variant = 'dashboard',
}: {
  children: React.ReactNode
  variant?: 'dashboard' | 'dashboard-portal' | 'menu'
}) {
  const groups = useNavGroups()
  const match = useNavMatch(groups)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1')
    } catch {}
  }, [])

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0')
      } catch {}
      return next
    })
  }

  return (
    <div className="flex min-h-screen w-full bg-[#F4F5F7] font-sans text-[#141313] antialiased">
      {variant === 'dashboard-portal' ? (
        <DashboardPortalSidebar
          open={mobileOpen}
          collapsed={collapsed}
          onClose={() => setMobileOpen(false)}
          onToggleCollapse={toggleCollapse}
        />
      ) : variant === 'menu' ? (
        <MenuSidebar
          open={mobileOpen}
          collapsed={collapsed}
          onClose={() => setMobileOpen(false)}
          onToggleCollapse={toggleCollapse}
        />
      ) : (
        <DashboardSidebar
          open={mobileOpen}
          collapsed={collapsed}
          menuGroups={groups}
          match={match}
          onClose={() => setMobileOpen(false)}
          onToggleCollapse={toggleCollapse}
        />
      )}

      {/* Inset white workspace container matching SATUSEHAT Design System (--ttdk-radius-lg: 16px) */}
      <div className="skdr-shell-sheet flex min-w-0 flex-1 flex-col overflow-x-clip bg-white lg:m-4 lg:rounded-2xl lg:border lg:border-slate-200/60 lg:shadow-sm">
        <DashboardHeader
          onMenuOpen={() => setMobileOpen(true)}
          onToggleCollapse={toggleCollapse}
          collapsed={collapsed}
        />

        <main className="flex-1 bg-white">
          <AuthGuard>{children}</AuthGuard>
        </main>

        <Footer />
      </div>
    </div>
  )
}
