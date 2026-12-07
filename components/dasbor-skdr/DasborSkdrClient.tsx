'use client'
// PR 057 (Revised): Unified Orchestrator Client for Dasbor SKDR Terpadu
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  Award,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import SkdrFilterPanel from '@/components/dasbor-skdr/SkdrFilterPanel'
import SkdrRingkasanView from '@/components/dasbor-skdr/SkdrRingkasanView'
import SkdrTrenView from '@/components/dasbor-skdr/SkdrTrenView'
import SkdrDistribusiView from '@/components/dasbor-skdr/SkdrDistribusiView'
import Skdr717View from '@/components/dasbor-skdr/Skdr717View'
import SkdrDeteksiView from '@/components/dasbor-skdr/SkdrDeteksiView'
import SkdrBuletinView from '@/components/dasbor-skdr/SkdrBuletinView'
import {
  activeFilterCount,
  defaultSkdrFilter,
  readSkdrFilter,
  skdrHref,
  SKDR_PAGES,
  writeSkdrFilter,
  type SkdrFilter,
  type SkdrTab,
} from '@/lib/dasbor-skdr-filter'

const PANEL_KEY = 'skdr-dasbor-filter-panel-open'

export default function DasborSkdrClient({ page: tab }: { page: SkdrTab }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [f, setF] = useState<SkdrFilter>(defaultSkdrFilter())
  const [ready, setReady] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)

  // Initialize from URL search params & localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search)
      setF(readSkdrFilter(sp))
      const savedPanel = window.localStorage.getItem(PANEL_KEY)
      if (savedPanel !== null) {
        setPanelOpen(savedPanel === '1')
      }
      setReady(true)
    }
  }, [])

  // Explicit apply handler: updates applied filter and updates URL search params
  const handleApply = useCallback((applied: SkdrFilter) => {
    setF(applied)
    if (typeof window !== 'undefined') {
      const qs = writeSkdrFilter(applied)
      const newUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`
      window.history.replaceState(null, '', newUrl)
    }
  }, [])

  const togglePanel = () => {
    setPanelOpen((cur) => {
      const next = !cur
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PANEL_KEY, next ? '1' : '0')
      }
      return next
    })
  }

  const meta = SKDR_PAGES.find((p) => p.key === tab) || SKDR_PAGES[0]
  const count = activeFilterCount(f, tab)

  return (
    <div className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8" data-testid="dasbor-skdr-root">
      {/* Page Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wider text-[var(--ttdk-brand-strong)]">
            {meta.eyebrow}
          </div>
          <h1 className="text-2xl font-black text-[var(--ttdk-text-icon-primary)] tracking-tight mt-0.5">
            {meta.title}
          </h1>
          <p className="text-xs text-[var(--ttdk-text-icon-secondary)] mt-1 max-w-4xl">{meta.desc}</p>
        </div>

        {/* Filter Toggle Button */}
        <div className="flex items-center gap-2">
          <TtdkButton
            type="button"
            size="sm"
            rounded="md"
            variant={panelOpen ? 'primary' : 'neutral'}
            appearance={panelOpen ? 'soft' : 'outline'}
            onClick={togglePanel}
            iconLeft={panelOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          >
            {panelOpen ? 'Sembunyikan Filter' : 'Buka Filter'}
            {!panelOpen && count > 0 && (
              <TtdkBadge variant="primary" appearance="solid" size="sm" rounded="full" className="ml-1.5">
                {count}
              </TtdkBadge>
            )}
          </TtdkButton>
        </div>
      </div>

      {/* Secondary Quick Navigation Pills (1-Click Switcher between the 6 sub-dashboards) */}
      <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-3">
        <nav
          className="flex flex-wrap items-center gap-1.5 overflow-x-auto py-1"
          aria-label="Sub-dasbor SKDR"
        >
          {SKDR_PAGES.map((item) => {
            const Icon = item.icon
            const isActive = item.key === tab
            return (
              <Link
                key={item.key}
                href={skdrHref(item.key)}
                className={`inline-flex items-center gap-2 rounded-[var(--ttdk-radius-sm)] px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--ttdk-brand-default)] text-white shadow-xs'
                    : 'bg-[var(--ttdk-bg-card)] border border-[var(--ttdk-stroke-subtle)] text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)] hover:text-[var(--ttdk-text-icon-primary)]'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-[var(--ttdk-text-icon-secondary)]'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Main Layout: Dynamic Sidebar Filter Panel + View Content */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Left Filter Panel (Collapsible, Auto Height, No Horizontal Overflow) */}
        {panelOpen && (
          <div className="w-full shrink-0 lg:sticky lg:top-4 lg:w-[280px] max-w-full">
            <SkdrFilterPanel
              f={f}
              onApply={handleApply}
              tab={tab}
              onClose={() => setPanelOpen(false)}
            />
          </div>
        )}

        {/* Right Active View Content (Clean, No Duplicate In-Card Filters) */}
        <div className="min-w-0 flex-1 w-full">
          {tab === 'ringkasan' && <SkdrRingkasanView f={f} onApply={handleApply} />}
          {tab === 'tren' && <SkdrTrenView f={f} />}
          {tab === 'distribusi' && <SkdrDistribusiView f={f} />}
          {tab === '717' && <Skdr717View f={f} />}
          {tab === 'deteksi' && <SkdrDeteksiView f={f} />}
          {tab === 'buletin' && <SkdrBuletinView f={f} />}
        </div>
      </div>
    </div>
  )
}
