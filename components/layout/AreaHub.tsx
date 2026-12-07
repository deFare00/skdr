'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useNavGroups } from '@/lib/nav'
import { useAuth } from '@/lib/skdr-auth'
import { routeNeed } from '@/lib/access'
import PageHeader from '@/components/PageHeader'
import { TtdkBadge, TtdkCard, TtdkText } from '@/components/ui/Satusehat'

export default function AreaHub({
  area,
  title,
  subtitle,
  selfHref,
}: {
  area: 'dashboard' | 'tatakelola'
  title: string
  subtitle: string
  selfHref: string
}) {
  const groups = useNavGroups()
  const { can } = useAuth()

  const visibleGroups = groups
    .filter((g) => g.enabled !== false && (!g.area || g.area === area))
    .filter((g) => !g.permission || can(g.permission))
    .map((g) => ({
      ...g,
      items: g.items
        .filter((it) => it.enabled !== false && it.href !== selfHref)
        .filter((it) => {
          if (!it.href || it.href === '#') return true
          const n = routeNeed(it.href)
          return n.kind !== 'perm' || can(n.perm)
        }),
    }))
    .filter((g) => g.items.length > 0)

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={area === 'dashboard' ? 'Portal Analitik' : 'Operasional & Tata Kelola'}
        title={title}
        subtitle={subtitle}
      />

      <div className="space-y-8">
        {visibleGroups.map((g) => (
          <section key={g.id || g.title} className="space-y-3">
            <div className="flex items-center gap-2 border-b border-[var(--ttdk-stroke-subtle)] pb-2">
              <TtdkText as="h2" size="sm" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
                {g.title}
              </TtdkText>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {g.items.length} Modul
              </TtdkBadge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {g.items.map((item) => {
                const Icon = item.icon
                const href = item.href && item.href !== '#' ? item.href : item.subItems?.[0]?.href || '#'
                const subs = (item.subItems || []).filter((s) => s.enabled !== false)
                return (
                  <TtdkCard
                    key={item.id || item.label}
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
                        {item.badge && (
                          <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                            {item.badge}
                          </TtdkBadge>
                        )}
                      </div>

                      <div>
                        <Link
                          href={href}
                          className="group inline-flex items-center gap-1 text-sm font-bold text-[var(--ttdk-text-icon-primary)] hover:text-[var(--ttdk-brand-strong)]"
                        >
                          <span>{item.label}</span>
                          <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </Link>
                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {subs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-[var(--ttdk-stroke-subtle)] pt-2.5">
                        {subs.slice(0, 4).map((s) => (
                          <Link
                            key={s.id || s.href}
                            href={s.href || '#'}
                            className="rounded-[var(--ttdk-radius-xs)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] px-2 py-1 text-[11px] font-semibold text-[var(--ttdk-text-icon-primary)] hover:border-[var(--ttdk-brand-300)] hover:bg-[var(--ttdk-brand-subtle)] hover:text-[var(--ttdk-brand-700)]"
                          >
                            {s.label}
                          </Link>
                        ))}
                        {subs.length > 4 && (
                          <span className="px-1.5 py-1 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                            +{subs.length - 4} lainnya
                          </span>
                        )}
                      </div>
                    )}
                  </TtdkCard>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
