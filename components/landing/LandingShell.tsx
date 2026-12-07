'use client'

import React, { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import LandingNavbar from '@/components/landing/LandingNavbar'
import LandingFooter from '@/components/landing/LandingFooter'
import LandingModals from '@/components/landing/LandingModals'

export function LandingShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--ssds-bg-page)',
        color: 'var(--ssds-text-primary)',
      }}
    >
      <LandingNavbar />
      <main className="flex-1">{children}</main>
      <LandingFooter />
      <LandingModals />
    </div>
  )
}

type LandingSubpageHeroProps = {
  eyebrow: string
  title: string
  description: string
  breadcrumbLabel: string
  actions?: ReactNode
}

export function LandingSubpageHero({
  eyebrow,
  title,
  description,
  breadcrumbLabel,
  actions,
}: LandingSubpageHeroProps) {
  return (
    <section
      className="relative overflow-hidden border-b bg-white"
      style={{ borderColor: 'var(--ssds-border-default)' }}
    >
      <div className="ssds-dots-corner absolute inset-0" aria-hidden="true" />

      <div className="ssds-wrap relative z-10 py-12 sm:py-16 lg:py-20">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium"
          style={{ color: 'var(--ssds-text-secondary)' }}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0d6b67]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
          <span className="font-semibold" style={{ color: 'var(--ssds-text-brand)' }}>
            {breadcrumbLabel}
          </span>
        </nav>

        <div className="max-w-3xl">
          <p className="ssds-eyebrow mb-3">{eyebrow}</p>
          <h1 className="ssds-display-subpage">{title}</h1>
          <p className="ssds-lead mt-4 max-w-2xl">{description}</p>
          {actions ? <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  )
}
