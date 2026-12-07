'use client'

import React, { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { useNavGroups, useNavMatch } from '@/lib/nav'
import { routeArea } from '@/lib/access'
import DashboardSidebar from '@/components/layout/DashboardSidebar'

interface Props {
  open: boolean
  collapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}

export default function MenuSidebar({ open, collapsed, onClose, onToggleCollapse }: Props) {
  const pathname = usePathname() || '/'
  const allGroups = useNavGroups()
  const match = useNavMatch(allGroups)
  const area = routeArea(pathname)

  const areaGroups = useMemo(() => {
    if (pathname === '/menu' || pathname.startsWith('/menu/') || area === 'home') {
      return allGroups
    }
    const filtered = allGroups.filter((g) => !g.area || g.area === area)
    return filtered.length > 0 ? filtered : allGroups
  }, [allGroups, area, pathname])

  return (
    <DashboardSidebar
      open={open}
      collapsed={collapsed}
      menuGroups={areaGroups}
      match={match}
      onClose={onClose}
      onToggleCollapse={onToggleCollapse}
    />
  )
}
