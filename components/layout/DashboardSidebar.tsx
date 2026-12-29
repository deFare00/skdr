'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ExternalLink, Search, X } from 'lucide-react'
import { type SidebarGroup, type SidebarItem } from '@/lib/menu'
import { type NavMatch } from '@/lib/nav'
import { useSettings } from '@/lib/settings-context'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'
import { routeNeed } from '@/lib/access'

interface Props {
  open: boolean
  collapsed: boolean
  menuGroups: SidebarGroup[]
  match: NavMatch | null
  onClose: () => void
  onToggleCollapse: () => void
}

const isActivePath = (pathname: string, href?: string) => {
  if (!href || href === '#') return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function hasAnyActiveDescendant(pathname: string, item: SidebarItem): boolean {
  if (isActivePath(pathname, item.href)) return true
  return (item.subItems || []).some((sub) => hasAnyActiveDescendant(pathname, sub))
}

function firstDescendantHref(item: SidebarItem): string {
  if (item.href && item.href !== '#') return item.href
  for (const sub of item.subItems || []) {
    const h = firstDescendantHref(sub)
    if (h && h !== '#') return h
  }
  return '#'
}

export default function DashboardSidebar({
  open,
  collapsed,
  menuGroups,
  match,
  onClose,
}: Props) {
  const pathname = usePathname() || '/'
  const { settings } = useSettings()
  const { user, can } = useAuth()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [query, setQuery] = useState('')

  useEffect(() => {
    setExpanded((prev) => {
      const next = { ...prev }
      if (match?.item?.id) next[match.item.id] = true
      if (match?.sub?.id) next[match.sub.id] = true
      if (match?.sub2?.id) next[match.sub2.id] = true
      if (match?.sub3?.id) next[match.sub3.id] = true
      return next
    })
  }, [match?.item?.id, match?.sub?.id, match?.sub2?.id, match?.sub3?.id])

  const logoSrc = settings.sidebar_logo_url
    ? `${PUBLIC_BASE_PATH}${settings.sidebar_logo_url}`
    : `${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`

  const permittedGroups = useMemo(() => {
    const filterItem = (it: SidebarItem): SidebarItem | null => {
      if (it.enabled === false) return null
      const filteredSubs = (it.subItems || [])
        .map(filterItem)
        .filter((x): x is SidebarItem => Boolean(x))
      if (filteredSubs.length > 0) {
        return { ...it, subItems: filteredSubs }
      }
      if (it.href && it.href !== '#') {
        const n = routeNeed(it.href)
        if (n.kind === 'perm' && !can(n.perm)) return null
      }
      return { ...it, subItems: undefined }
    }

    return menuGroups
      .filter((g) => g.enabled !== false)
      .filter((g) => !g.permission || (user && can(g.permission)))
      .map((g) => ({
        ...g,
        items: g.items.map(filterItem).filter((x): x is SidebarItem => Boolean(x)),
      }))
      .filter((g) => g.items.length > 0)
  }, [menuGroups, user, can])

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: {
      key: string
      label: string
      trail: string
      href: string
      icon: SidebarItem['icon']
      badge?: string
      openInNewTab?: boolean
    }[] = []

    const walk = (item: SidebarItem, trail: string[]) => {
      const subs = (item.subItems || []).filter((s) => s.enabled !== false)
      if (subs.length > 0) {
        for (const sub of subs) walk(sub, [...trail, item.label])
        return
      }
      if (item.href && item.href !== '#') {
        const haystack = [...trail, item.label].join(' ').toLowerCase()
        if (haystack.includes(q)) {
          out.push({
            key: item.id || `${trail.join('-')}-${item.href}`,
            label: item.label,
            trail: trail.join(' › '),
            href: item.href,
            icon: item.icon,
            badge: item.badge,
            openInNewTab: item.openInNewTab,
          })
        }
      }
    }

    for (const g of permittedGroups) {
      for (const item of g.items) {
        walk(item, g.title && g.title !== 'Navigasi Utama' ? [g.title] : [])
      }
    }
    return out
  }, [permittedGroups, query])

  const renderSidebarItem = (item: SidebarItem, depth: number, isMini: boolean) => {
    const Icon = item.icon
    const visibleSubs = (item.subItems || []).filter((s) => s.enabled !== false)
    const hasSubs = visibleSubs.length > 0
    const itemKey = item.id || `${depth}-${item.label}`
    const descendantActive = hasSubs && visibleSubs.some((s) => hasAnyActiveDescendant(pathname, s))
    const directActive = isActivePath(pathname, item.href)
    const isOpen = expanded[itemKey] ?? (descendantActive || directActive)

    if (hasSubs && !isMini) {
      const paddingCls =
        depth === 0
          ? 'px-3.5 py-2.5 text-sm'
          : depth === 1
          ? 'px-3 py-2 text-[13px]'
          : 'px-2.5 py-1.5 text-[12.5px]'
      const iconSize = depth === 0 ? 16 : 14
      const folderActive = descendantActive || directActive
      return (
        <li key={itemKey}>
          <button
            type="button"
            onClick={() => setExpanded((p) => ({ ...p, [itemKey]: !isOpen }))}
            className={`group flex w-full items-center justify-between gap-2.5 rounded-xl text-left transition-all ${paddingCls} ${
              folderActive
                ? 'font-semibold text-slate-900'
                : 'font-medium text-slate-600 hover:bg-white/60 hover:text-slate-900'
            }`}
            aria-expanded={isOpen}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                size={iconSize}
                strokeWidth={2}
                className={`shrink-0 ${
                  folderActive ? 'text-[#00A896]' : 'text-slate-400 group-hover:text-slate-600'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <ChevronDown
              size={14}
              className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isOpen && (
            <ul
              className={`mt-1 space-y-1 border-l border-slate-200/90 pl-2.5 ${
                depth === 0 ? 'ml-4' : 'ml-3'
              }`}
            >
              {visibleSubs.map((sub) => renderSidebarItem(sub, depth + 1, false))}
            </ul>
          )}
        </li>
      )
    }

    const href = item.href && item.href !== '#' ? item.href : firstDescendantHref(item)
    const active = directActive || (isMini && descendantActive)
    const paddingCls = isMini
      ? 'justify-center px-2 py-2.5'
      : depth === 0
      ? 'justify-between gap-3 px-3.5 py-2.5 text-sm'
      : depth === 1
      ? 'justify-between gap-2.5 px-3 py-2 text-[13px]'
      : 'justify-between gap-2 px-3 py-1.5 text-[12.5px]'
    const iconSize = depth === 0 ? 16 : 14

    const linkClass = `group flex w-full items-center rounded-xl transition-all ${paddingCls} ${
      active
        ? 'bg-white font-semibold text-[#00A896] shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
        : 'font-medium text-slate-600 hover:bg-white/60 hover:text-slate-900'
    }`

    const linkInner = (
      <>
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon
            size={iconSize}
            strokeWidth={2}
            className={`shrink-0 ${active ? 'text-[#00A896]' : 'text-slate-400 group-hover:text-slate-600'}`}
          />
          {!isMini && <span className="truncate">{item.label}</span>}
        </span>
        {!isMini && item.badge ? (
          <span className="shrink-0 rounded-md border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            {item.badge}
          </span>
        ) : !isMini && item.openInNewTab ? (
          <ExternalLink
            size={13}
            className="shrink-0 text-slate-400 transition-colors group-hover:text-[#00A896]"
            aria-hidden="true"
          />
        ) : null}
      </>
    )

    return (
      <li key={itemKey}>
        {item.openInNewTab ? (
          <a
            href={`${PUBLIC_BASE_PATH}${href}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            title={`${item.label} (Buka di halaman baru)`}
            data-testid={`sidebar-link-${item.id || itemKey}`}
            className={linkClass}
          >
            {linkInner}
          </a>
        ) : (
          <Link
            href={href}
            onClick={onClose}
            title={item.label}
            aria-current={active ? 'page' : undefined}
            className={linkClass}
          >
            {linkInner}
          </Link>
        )}
      </li>
    )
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
          className={`mb-5 flex items-center ${
            isMini ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          <Link
            href="/beranda"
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

        {/* Pill Search Bar inside Sidebar (DocsShell pattern) */}
        {!isMini && (
          <div className="relative mb-5">
            <div className="flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white px-4 py-2.5 shadow-2xs transition-colors focus-within:border-[#00A896]">
              <Search size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                placeholder="Cari halaman atau modul..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
                aria-label="Cari halaman atau modul"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="shrink-0 text-slate-400 transition-colors hover:text-slate-700"
                  aria-label="Bersihkan pencarian"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Search Results or Hierarchical Sections */}
        {!isMini && query.trim() ? (
          <div className="flex-1 space-y-1 overflow-y-auto pr-1">
            {searchResults.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Belum ada halaman yang cocok
              </p>
            ) : (
              searchResults.map((res) => {
                const ResIcon = res.icon
                const active = isActivePath(pathname, res.href)
                const cls = `flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs transition-all ${
                  active
                    ? 'bg-white font-semibold text-[#00A896] shadow-[0_1px_3px_rgba(0,0,0,0.06)]'
                    : 'font-medium text-slate-700 hover:bg-white/60 hover:text-slate-900'
                }`
                const content = (
                  <>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ResIcon
                        size={15}
                        strokeWidth={2}
                        className={`shrink-0 ${active ? 'text-[#00A896]' : 'text-slate-400'}`}
                      />
                      <span className="truncate">
                        {res.trail ? (
                          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            {res.trail} ·
                          </span>
                        ) : null}
                        {res.label}
                      </span>
                    </div>
                    {res.badge ? (
                      <span className="shrink-0 rounded-md border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {res.badge}
                      </span>
                    ) : res.openInNewTab ? (
                      <ExternalLink size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                    ) : null}
                  </>
                )
                return res.openInNewTab ? (
                  <a
                    key={res.key}
                    href={`${PUBLIC_BASE_PATH}${res.href}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      setQuery('')
                      onClose()
                    }}
                    className={cls}
                  >
                    {content}
                  </a>
                ) : (
                  <Link
                    key={res.key}
                    href={res.href}
                    onClick={() => {
                      setQuery('')
                      onClose()
                    }}
                    className={cls}
                  >
                    {content}
                  </Link>
                )
              })
            )}
          </div>
        ) : (
          <nav
            className="flex-1 space-y-5 overflow-y-auto pr-1"
            aria-label="Menu Navigasi Sidebar"
          >
            {permittedGroups.map((group) => (
              <div key={group.id || group.title}>
                {!isMini && group.title && group.title !== 'Navigasi Utama' && (
                  <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {group.title}
                  </p>
                )}

                <ul className="space-y-1">
                  {group.items.map((item) => renderSidebarItem(item, 0, isMini))}
                </ul>
              </div>
            ))}

            {!isMini && (
              <div className="mt-auto border-t border-slate-200/70 px-2 pt-4">
                <p className="text-[11px] font-medium tracking-tight text-slate-400">
                  SKDR · Kementerian Kesehatan RI
                </p>
              </div>
            )}
          </nav>
        )}
      </div>
    )
  }

  return (
    <>
      <aside
        className={`hidden shrink-0 bg-[#F4F5F7] transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-[76px]' : 'w-[270px]'
        }`}
        data-testid="dashboard-sidebar"
      >
        {renderSidebarBody(false)}
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi"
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
