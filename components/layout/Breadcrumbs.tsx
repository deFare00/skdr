'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Breadcrumb, { type BreadcrumbItem } from '@ttdk-design-system/library-react/web/breadcrumb'
import '@ttdk-design-system/library-react/web/breadcrumb/breadcrumb.css'
import { useNavGroups, useNavMatch } from '@/lib/nav'
import { routeArea } from '@/lib/access'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'

const DASHBOARD_PORTAL_CRUMBS: Record<string, string> = {
  '/dashboard-skdr': 'Home Dashboard',
  '/dashboard-skdr/ibs': 'IBS',
  '/dashboard-skdr/ebs': 'EBS',
  '/dashboard-skdr/mbg': 'MBG',
  '/dashboard-skdr/zoonosis': 'Zoonosis',
  '/dashboard-skdr/pemetaan-risiko': 'Pemetaan Risiko',
}

const SPECIAL_TITLES: Record<string, string> = {
  '/beranda': 'Beranda',
  '/dashboard': 'Dashboard',
  '/dashboard-skdr': 'Home Dashboard',
  '/tatakelola': 'Tata Kelola',
  '/konfigurasi/parameter/umum/penyakit': 'Penyakit',
  '/menu': 'Menu Aplikasi',
  '/penyakit': 'Penyakit',
  '/klaster': 'Klaster Penyakit',
  '/laboratorium': 'Laboratorium',
}

type Crumb = { label: string; route?: string; current?: boolean }

export const BREADCRUMB_LABEL_EVENT = 'skdr:breadcrumb-label'

export function setBreadcrumbLeafLabel(label: string | null) {
  if (typeof window === 'undefined') return
  ;(window as unknown as { __skdrBreadcrumbLeaf?: { path: string; label: string | null } }).__skdrBreadcrumbLeaf = {
    path: window.location.pathname,
    label,
  }
  window.dispatchEvent(new CustomEvent(BREADCRUMB_LABEL_EVENT, { detail: { path: window.location.pathname, label } }))
}

function pushUnique(list: Crumb[], next: Crumb) {
  const cleanLabel = next.label.trim()
  if (!cleanLabel) return
  const prev = list[list.length - 1]
  if (prev && prev.label.toLowerCase() === cleanLabel.toLowerCase()) {
    if (!prev.route && next.route) prev.route = next.route
    return
  }
  list.push({ ...next, label: cleanLabel })
}

export default function Breadcrumbs({ inline = false }: { inline?: boolean }) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const groups = useNavGroups()
  const match = useNavMatch(groups)
  const area = routeArea(pathname)
  const [dynamicLeaf, setDynamicLeaf] = useState<{ path: string; label: string } | null>(null)

  useEffect(() => {
    const readCurrent = () => {
      const saved = (window as unknown as { __skdrBreadcrumbLeaf?: { path: string; label: string | null } }).__skdrBreadcrumbLeaf
      if (saved?.label && saved.path === window.location.pathname) {
        setDynamicLeaf({ path: saved.path, label: saved.label })
      } else {
        setDynamicLeaf(null)
      }
    }
    readCurrent()
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ path: string; label: string | null }>).detail
      if (detail?.label) setDynamicLeaf({ path: detail.path, label: detail.label })
      else setDynamicLeaf(null)
    }
    window.addEventListener(BREADCRUMB_LABEL_EVENT, onCustom)
    return () => window.removeEventListener(BREADCRUMB_LABEL_EVENT, onCustom)
  }, [pathname])

  const items = useMemo(() => {
    const out: Crumb[] = []

    if (pathname === '/beranda') {
      return [{ label: 'Beranda', current: true }]
    }

    if (pathname === '/dashboard-skdr' || pathname.startsWith('/dashboard-skdr/')) {
      const subLabel = DASHBOARD_PORTAL_CRUMBS[pathname]
      if (pathname === '/dashboard-skdr') {
        return [
          { label: 'Dashboard', route: '/dashboard-skdr' },
          { label: 'Home Dashboard', current: true },
        ]
      }
      return [
        { label: 'Dashboard', route: '/dashboard-skdr' },
        {
          label:
            subLabel ||
            decodeURIComponent(pathname.split('/').pop() || '')
              .replace(/[-_]/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase()),
          current: true,
        },
      ]
    }

    if (match) {
      if (
        match.group?.title &&
        match.group.title !== 'Navigasi Utama' &&
        match.group.title.toLowerCase() !== match.item.label.toLowerCase()
      ) {
        pushUnique(out, { label: match.group.title })
      }
      const chain = [match.item, match.sub, match.sub2, match.sub3].filter(
        (node): node is NonNullable<typeof node> => Boolean(node)
      )
      const deepest = chain[chain.length - 1]
      const leafHref = deepest?.href && deepest.href !== '#' ? deepest.href : ''
      const trailingSub =
        leafHref && pathname.startsWith(`${leafHref}/`)
          ? pathname
              .slice(leafHref.length + 1)
              .split('/')
              .filter(Boolean)
          : []

      chain.forEach((node, idx) => {
        const isLast = idx === chain.length - 1 && trailingSub.length === 0
        pushUnique(out, {
          label: node.label,
          route: !isLast && node.href && node.href !== '#' ? node.href : undefined,
          current: isLast,
        })
      })

      trailingSub.forEach((seg, idx) => {
        const isLast = idx === trailingSub.length - 1
        const fullPath = `${PUBLIC_BASE_PATH}${pathname}`
        const overrideLabel =
          isLast &&
          dynamicLeaf &&
          (dynamicLeaf.path === fullPath ||
            dynamicLeaf.path === pathname ||
            (leafHref && dynamicLeaf.path.startsWith(`${PUBLIC_BASE_PATH}${leafHref}/`)))
            ? dynamicLeaf.label
            : null
        pushUnique(out, {
          label:
            overrideLabel ||
            decodeURIComponent(seg)
              .replace(/[-_]/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase()),
          current: isLast,
        })
      })
    } else {
      if (area === 'tatakelola') {
        pushUnique(out, { label: 'Tata Kelola', route: '/tatakelola' })
      } else if (area === 'dashboard' && pathname !== '/dashboard') {
        pushUnique(out, { label: 'Dashboard', route: '/dashboard' })
      }

      const exactTitle = SPECIAL_TITLES[pathname]
      if (exactTitle) {
        pushUnique(out, { label: exactTitle, current: true })
      } else {
        const segs = pathname.split('/').filter(Boolean)
        const last = segs[segs.length - 1]
        if (last) {
          pushUnique(out, {
            label: decodeURIComponent(last)
              .replace(/[-_]/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase()),
            current: true,
          })
        }
      }
    }

    if (out.length === 0) {
      out.push({ label: 'Beranda', current: true })
    } else {
      out.forEach((c, idx) => {
        c.current = idx === out.length - 1
      })
    }

    return out
  }, [area, dynamicLeaf, match, pathname])

  const breadcrumbItems: BreadcrumbItem[] = useMemo(
    () =>
      items.map((item) =>
        item.current
          ? { label: item.label, current: true }
          : {
              label: item.label,
              href: item.route ? `${PUBLIC_BASE_PATH}${item.route}` : '#',
            }
      ),
    [items]
  )

  const handleItemClick = (clicked: BreadcrumbItem, _index: number, event: React.MouseEvent) => {
    if (!clicked.href || clicked.href === '#') {
      event?.preventDefault?.()
      return
    }
    event?.preventDefault?.()
    const target = clicked.href.startsWith(PUBLIC_BASE_PATH)
      ? clicked.href.slice(PUBLIC_BASE_PATH.length) || '/'
      : clicked.href
    router.push(target)
  }

  const content = (
    <div className="flex min-w-0 flex-col justify-center gap-4" data-testid="breadcrumbs-bar">
      <Breadcrumb
        items={breadcrumbItems}
        separator="chevron"
        maxLabelLength={36}
        onItemClick={handleItemClick}
      />
    </div>
  )

  if (inline) return content

  return (
    <div className="border-b border-slate-100 bg-white px-4 py-3 sm:px-8">
      {content}
    </div>
  )
}
