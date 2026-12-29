'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bug,
  FileSpreadsheet,
  LayoutDashboard,
  MapPin,
  Radio,
  Utensils,
  X,
} from 'lucide-react'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useSettings } from '@/lib/settings-context'

export const DASHBOARD_PORTAL_ITEMS = [
  {
    key: 'home',
    label: 'Home Dashboard',
    href: '/dashboard-skdr',
    icon: LayoutDashboard,
  },
  {
    key: 'ibs',
    label: 'IBS',
    href: '/dashboard-skdr/ibs',
    icon: FileSpreadsheet,
  },
  {
    key: 'ebs',
    label: 'EBS',
    href: '/dashboard-skdr/ebs',
    icon: Radio,
  },
  {
    key: 'mbg',
    label: 'MBG',
    href: '/dashboard-skdr/mbg',
    icon: Utensils,
  },
  {
    key: 'zoonosis',
    label: 'Zoonosis',
    href: '/dashboard-skdr/zoonosis',
    icon: Bug,
  },
  {
    key: 'risiko',
    label: 'Pemetaan Risiko',
    href: '/dashboard-skdr/pemetaan-risiko',
    icon: MapPin,
  },
] as const

interface Props {
  open: boolean
  collapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}

export default function DashboardPortalSidebar({ open, collapsed, onClose }: Props) {
  const pathname = usePathname() || '/dashboard-skdr'
  const { settings } = useSettings()

  const logoSrc = settings.sidebar_logo_url
    ? `${PUBLIC_BASE_PATH}${settings.sidebar_logo_url}`
    : `${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`

  const isItemActive = (key: (typeof DASHBOARD_PORTAL_ITEMS)[number]['key']) => {
    if (pathname === '/dashboard-skdr/ibs' || pathname.startsWith('/dashboard-skdr/ibs/')) return key === 'ibs'
    if (pathname === '/dashboard-skdr/ebs' || pathname.startsWith('/dashboard-skdr/ebs/')) return key === 'ebs'
    if (pathname === '/dashboard-skdr/mbg' || pathname.startsWith('/dashboard-skdr/mbg/')) return key === 'mbg'
    if (pathname === '/dashboard-skdr/zoonosis' || pathname.startsWith('/dashboard-skdr/zoonosis/')) return key === 'zoonosis'
    if (pathname === '/dashboard-skdr/pemetaan-risiko' || pathname.startsWith('/dashboard-skdr/pemetaan-risiko/')) return key === 'risiko'
    if (pathname === '/dashboard-skdr') return key === 'home'
    return false
  }

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isMini = collapsed && !isMobileDrawer

    return (
      <div
        className={`flex h-full flex-col bg-[#F4F5F7] select-none ${
          isMini ? 'px-3 py-6' : 'px-5 py-6'
        }`}
      >
        {/* Brand Lockup: strictly Kemenkes logo + SKDR text */}
        <div
          className={`mb-6 flex items-center ${
            isMini ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          <Link
            href="/dashboard-skdr"
            onClick={onClose}
            className="flex min-w-0 items-center gap-2.5 focus:outline-none"
            aria-label="SKDR"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt="Logo Kemenkes RI"
              className={
                isMini
                  ? 'h-7 w-7 shrink-0 object-contain object-left'
                  : 'h-7 w-auto shrink-0 object-contain sm:h-8'
              }
            />
            {!isMini && (
              <span className="shrink-0 whitespace-nowrap text-lg font-extrabold leading-none tracking-[-0.02em] text-[#141313]">
                SKDR
              </span>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700 lg:hidden"
              aria-label="Tutup menu navigasi"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>

        {/* Dedicated 6-Item Dashboard Navigation Sidebar */}
        <nav
          className="flex flex-1 flex-col overflow-y-auto pr-1"
          aria-label="Navigasi Dashboard SKDR"
          data-testid="dashboard-portal-nav"
        >
          {!isMini && (
            <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Dashboard SKDR
            </p>
          )}

          <ul className="space-y-1.5">
            {DASHBOARD_PORTAL_ITEMS.map((item) => {
              const Icon = item.icon
              const active = isItemActive(item.key)
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    data-testid={`portal-sidebar-${item.key}`}
                    className={`group flex w-full items-center rounded-xl transition-all ${
                      isMini
                        ? 'justify-center px-2 py-2.5'
                        : 'gap-2.5 px-3.5 py-2.5 text-sm'
                    } ${
                      active
                        ? 'bg-white font-semibold text-[#00A896] shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
                        : 'font-medium text-slate-600 hover:bg-white/60 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      size={16}
                      strokeWidth={2}
                      className={`shrink-0 ${
                        active ? 'text-[#00A896]' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    {!isMini && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>

          {!isMini && (
            <div className="mt-auto border-t border-slate-200/70 px-2 pt-4">
              <p className="text-[11px] font-medium tracking-tight text-slate-400">
                SKDR · Kementerian Kesehatan RI
              </p>
            </div>
          )}
        </nav>
      </div>
    )
  }

  return (
    <>
      <aside
        className={`hidden shrink-0 bg-[#F4F5F7] transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-[76px]' : 'w-[270px]'
        }`}
        data-testid="dashboard-portal-sidebar"
      >
        {renderSidebarBody(false)}
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Dashboard SKDR"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] bg-[#F4F5F7] shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  )
}
