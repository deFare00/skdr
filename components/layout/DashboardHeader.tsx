'use client'

import React from 'react'
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import Breadcrumbs from '@/components/layout/Breadcrumbs'
import UserMenu from '@/components/layout/UserMenu'

interface DashboardHeaderProps {
  onMenuOpen?: () => void
  onToggleCollapse?: () => void
  collapsed?: boolean
}

export default function DashboardHeader({
  onMenuOpen,
  onToggleCollapse,
  collapsed,
}: DashboardHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white/95 px-4 backdrop-blur-md sm:px-8"
      data-testid="dashboard-header"
    >
      <div className="flex min-w-0 items-center gap-3">
        {onMenuOpen && (
          <button
            type="button"
            onClick={onMenuOpen}
            className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-50 lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
            aria-label={collapsed ? 'Perluas navigasi samping' : 'Perkecil navigasi samping'}
            title={collapsed ? 'Perluas navigasi' : 'Perkecil navigasi'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}

        <Breadcrumbs inline />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <LanguageSwitcher compact />
        <UserMenu />
      </div>
    </header>
  )
}
