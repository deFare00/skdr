'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, LayoutGrid } from 'lucide-react'
import { useSettings } from '@/lib/settings-context'
import { useAuth } from '@/lib/skdr-auth'
import { getActiveCategories, getActiveModules, isModulePermitted } from '@/lib/modules'
import { resolveMenuIcon } from '@/lib/menu'
import PageHeader from '@/components/PageHeader'
import SearchInput from '@/components/SearchInput'
import { SatusehatEmpty, TtdkBadge, TtdkCard, TtdkTabs, TtdkText } from '@/components/ui/Satusehat'

export default function MenuPage() {
  const { settings } = useSettings()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('all')

  const modules = useMemo(() => {
    const all = getActiveModules(settings.navigation_menu)
    return all.filter((m) => isModulePermitted(m, user?.permissions))
  }, [settings.navigation_menu, user?.permissions])

  const categories = useMemo(() => getActiveCategories(modules), [modules])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return modules.filter((m) => {
      const catOk = activeCat === 'all' || m.category === activeCat
      const qOk =
        !q ||
        m.label.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.subItems || []).some((s) => s.label.toLowerCase().includes(q))
      return catOk && qOk
    })
  }, [modules, activeCat, search])

  const tabItems = useMemo(
    () => [
      { label: 'Semua Modul', value: 'all', badge: modules.length },
      ...categories.map((c) => ({
        label: c.name,
        value: c.name,
        badge: c.modules.length,
      })),
    ],
    [categories, modules.length],
  )

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8" data-testid="menu-page">
      <PageHeader
        eyebrow="Direktori Aplikasi"
        title="Menu Lengkap Modul SKDR"
        subtitle="Telusuri seluruh modul dasbor analitik, form surveilans lapangan, master data, dan tata kelola yang aktif untuk peran Anda."
      />

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="w-full max-w-md">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari modul, formulir, atau subhalaman..."
          />
        </div>
        <TtdkBadge variant="primary" appearance="soft" size="md" rounded="full">
          {filtered.length} modul tersedia
        </TtdkBadge>
      </div>

      <div className="overflow-x-auto">
        <TtdkTabs
          items={tabItems}
          value={activeCat}
          onChange={setActiveCat}
          variant="pills"
          size="sm"
          rounded="full"
        />
      </div>

      {filtered.length === 0 ? (
        <SatusehatEmpty
          icon={<LayoutGrid className="h-5 w-5" />}
          title="Modul tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau pilih kategori modul lainnya."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((mod) => {
            const Icon = resolveMenuIcon(mod.icon)
            const subs = (mod.subItems || []).filter((s) => s.enabled !== false)
            return (
              <TtdkCard
                key={mod.id}
                variant="bordered"
                rounded="md"
                size="md"
                hoverable
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[var(--ttdk-radius-sm)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                      {mod.category}
                    </TtdkBadge>
                  </div>

                  <div>
                    <Link
                      href={mod.path}
                      className="group inline-flex items-center gap-1 text-sm font-bold text-[var(--ttdk-text-icon-primary)] hover:text-[var(--ttdk-brand-strong)]"
                    >
                      <TtdkText as="span" size="sm" weight="bold">
                        {mod.label}
                      </TtdkText>
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </Link>
                    {mod.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
                        {mod.description}
                      </p>
                    )}
                  </div>
                </div>

                {subs.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-[var(--ttdk-stroke-subtle)] pt-2.5">
                    {subs.map((s) => (
                      <Link
                        key={s.id}
                        href={s.path}
                        className="rounded-[var(--ttdk-radius-xs)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] px-2 py-1 text-[11px] font-semibold text-[var(--ttdk-text-icon-primary)] hover:border-[var(--ttdk-brand-300)] hover:bg-[var(--ttdk-brand-subtle)] hover:text-[var(--ttdk-brand-700)]"
                      >
                        {s.label}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="border-t border-[var(--ttdk-stroke-subtle)] pt-2.5">
                    <Link
                      href={mod.path}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ttdk-brand-strong)] hover:underline"
                    >
                      Buka modul <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </TtdkCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
