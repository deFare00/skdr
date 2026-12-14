'use client'
// PR 017 / PR 070: DB-driven navigation (app_settings.navigation_menu) supporting up to 3 levels cleanly.
import { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { convertConfigToSidebarGroups, DEFAULT_NAVIGATION_CONFIG, syncParameterNavigation, type SidebarGroup, type SidebarItem } from '@/lib/menu'
import { useSettings } from '@/lib/settings-context'
import { useTranslation } from '@/lib/i18n/LanguageContext'

const PE_TITLE_PREFIX = /^Formulir\s+Penyelidikan\s+Epidemiologi\s*\(PE\)\s*/i

export function peFormLabel(title: string) {
  return title.replace(PE_TITLE_PREFIX, '').trim() || title
}

function mapNavLabels(item: SidebarItem, t: (key: string) => string): SidebarItem {
  const itemLabel = item.labelKey ? t(item.labelKey) || item.label : item.label
  return {
    ...item,
    label: itemLabel,
    subItems: item.subItems?.map((sub) => mapNavLabels(sub, t)),
  }
}

/** Navigasi sidebar sepenuhnya dinamis dari database (app_settings.navigation_menu). */
export function useNavGroups(): SidebarGroup[] {
  const { settings } = useSettings()
  const { t } = useTranslation()

  return useMemo(() => {
    const rawConfig =
      settings.navigation_menu && settings.navigation_menu.length > 0
        ? settings.navigation_menu
        : DEFAULT_NAVIGATION_CONFIG

    const groups = convertConfigToSidebarGroups(syncParameterNavigation(rawConfig))

    return groups.map((g) => ({
      ...g,
      items: g.items.map((item) => mapNavLabels(item, t)),
    }))
  }, [settings.navigation_menu, t])
}

const under = (p: string, h: string) => p === h || p.startsWith(h.endsWith('/') ? h : `${h}/`)

export type NavMatch = {
  group: SidebarGroup
  item: SidebarItem
  sub?: SidebarItem
  sub2?: SidebarItem
  sub3?: SidebarItem
  len: number
}

/** Returns the deepest nav match for the current path (supports 4+ nested levels). */
export function useNavMatch(groups: SidebarGroup[]): NavMatch | null {
  const pathname = usePathname() || '/'
  return useMemo(() => {
    const collect = (
      node: SidebarItem,
      trail: SidebarItem[],
      out: { subs: SidebarItem[]; href?: string }[]
    ) => {
      out.push({ subs: trail, href: node.href })
      for (const child of node.subItems || []) {
        collect(child, [...trail, child], out)
      }
    }

    let best: NavMatch | null = null
    for (const group of groups) {
      for (const item of group.items) {
        const cands: { subs: SidebarItem[]; href?: string }[] = []
        collect(item, [], cands)
        for (const c of cands) {
          if (!c.href || c.href === '#') continue
          const ok = c.href === '/' ? pathname === '/' : under(pathname, c.href)
          if (ok && (!best || c.href.length > best.len)) {
            best = {
              group,
              item,
              sub: c.subs[0],
              sub2: c.subs[1],
              sub3: c.subs[2],
              len: c.href.length,
            }
          }
        }
      }
    }
    return best
  }, [groups, pathname])
}
