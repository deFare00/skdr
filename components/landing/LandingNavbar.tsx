'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { TtdkButton } from '@/components/ui/Satusehat'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'

export const LANDING_NAV_ITEMS = [
  { label: 'Beranda', href: '/' },
  { label: 'Tentang SKDR', href: '/tentang' },
  { label: 'Fitur & Layanan', href: '/fitur' },
  { label: 'Panduan / Alur', href: '/panduan' },
  { label: 'Publikasi / Data', href: '/publikasi' },
  { label: 'Kontak / Bantuan', href: '/kontak' },
] as const

export default function LandingNavbar() {
  const { user, loading } = useAuth()
  const pathname = usePathname() || '/'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const portalHref = user ? '/dashboard' : '/login?redirect=%2Fdashboard'
  const ctaLabel = !loading && user ? 'Buka Dasbor' : 'Akses SKDR'

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        borderColor: 'var(--ssds-border-default)',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
      }}
      data-testid="landing-navbar"
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-10 xl:px-16">
        {/* Brand Lockup: explicit shrink-0 prevents overlap on narrower viewports */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3 focus:outline-none"
          aria-label="SKDR Kementerian Kesehatan RI - Beranda"
          onClick={() => setMobileMenuOpen(false)}
        >
          <img
            src={`${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`}
            alt="Logo Kementerian Kesehatan RI"
            className="h-8 w-auto shrink-0 object-contain"
          />
          <span
            className="hidden h-5 w-px shrink-0 sm:inline-block"
            style={{ backgroundColor: 'var(--ssds-border-default)' }}
            aria-hidden="true"
          />
          <div className="flex shrink-0 items-baseline gap-2 whitespace-nowrap">
            <span
              className="text-[15px] font-bold tracking-[-0.02em]"
              style={{ color: 'var(--ssds-text-primary)' }}
            >
              SKDR
            </span>
            <span
              className="hidden font-mono text-[11px] font-semibold uppercase tracking-[0.06em] xl:inline"
              style={{ color: 'var(--ssds-text-brand)' }}
            >
              Kemenkes RI
            </span>
          </div>
        </Link>

        {/* Desktop 6-Item Navigation */}
        <nav
          className="hidden min-w-0 items-center gap-1 lg:flex xl:gap-2"
          aria-label="Navigasi Utama SKDR"
        >
          {LANDING_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="relative inline-flex h-16 shrink-0 items-center whitespace-nowrap px-2.5 text-[13px] transition-colors xl:px-3 xl:text-[14px]"
                style={{
                  fontWeight: active ? 600 : 500,
                  color: active ? 'var(--ssds-text-brand)' : 'var(--ssds-text-secondary)',
                }}
              >
                <span className="hover:text-[#141313]">{item.label}</span>
                {active ? (
                  <span
                    className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full xl:inset-x-3"
                    style={{ backgroundColor: 'var(--ssds-green-600)' }}
                    aria-hidden="true"
                  />
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* Right Primary CTA */}
        <div className="hidden shrink-0 items-center lg:flex">
          <Link href={portalHref} className="inline-flex">
            <TtdkButton
              type="button"
              variant="primary"
              appearance="solid"
              size="sm"
              className="whitespace-nowrap px-4"
              iconRight={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
              data-testid="landing-navbar-cta"
            >
              {ctaLabel}
            </TtdkButton>
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors hover:bg-[#f7f8f9] lg:hidden"
          style={{
            borderColor: 'var(--ssds-border-default)',
            color: 'var(--ssds-text-primary)',
          }}
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="border-t bg-white px-4 pb-6 pt-4 sm:px-8 lg:hidden"
          style={{ borderColor: 'var(--ssds-border-default)' }}
        >
          <nav className="flex flex-col gap-1" aria-label="Navigasi Seluler SKDR">
            {LANDING_NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--ssds-bg-brand-subtle)' : 'transparent',
                    color: active ? 'var(--ssds-text-brand)' : 'var(--ssds-text-primary)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <span>{item.label}</span>
                  {active ? (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--ssds-green-600)' }}
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              )
            })}
          </nav>

          <div
            className="mt-4 border-t pt-4"
            style={{ borderColor: 'var(--ssds-border-default)' }}
          >
            <Link
              href={portalHref}
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full"
            >
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="md"
                className="w-full justify-center"
                iconRight={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
              >
                {ctaLabel}
              </TtdkButton>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  )
}
