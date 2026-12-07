'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpRight, Mail, MapPin, Phone, Shield } from 'lucide-react'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'

function SafeEmail({ local, domain }: { local: string; domain: string }) {
  return (
    <span className="inline-flex items-center font-medium text-white/85">
      <span>{local}</span>
      <span>@</span>
      <span>{domain}</span>
    </span>
  )
}

export default function LandingFooter() {
  const { user } = useAuth()
  const makePortalHref = (path: string) => (user ? path : `/login?redirect=${encodeURIComponent(path)}`)

  return (
    <footer
      className="relative overflow-hidden text-white"
      style={{ backgroundColor: 'var(--ssds-footer-bg)' }}
      data-testid="landing-footer"
    >
      {/* Subtle SATUSEHAT Pulse Motif */}
      <div
        className="pointer-events-none relative h-8 w-full overflow-hidden opacity-35"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M0 16 H520 L542 7 L562 25 L580 11 L596 16 H844 L864 6 L882 26 L900 10 L916 16 H1440"
            stroke="#80dcd8"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="ssds-wrap pb-12 pt-10 sm:pb-14 sm:pt-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1.5">
                <img
                  src={`${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`}
                  alt="Logo Kemenkes RI"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[-0.015em] text-white">
                  SKDR INDONESIA
                </p>
                <p className="ssds-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#80dcd8]">
                  Kementerian Kesehatan RI
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
              Sistem Kewaspadaan Dini dan Respon (SKDR) untuk deteksi dini, pemantauan sinyal, dan pengendalian
              penyakit menular berpotensi KLB terintegrasi ekosistem SATUSEHAT.
            </p>

            <div
              className="mt-5 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium text-[#b2eeec]"
              style={{
                borderColor: 'rgba(128, 220, 216, 0.22)',
                backgroundColor: 'rgba(13, 107, 103, 0.28)',
              }}
            >
              <Shield className="h-3.5 w-3.5 shrink-0 text-[#80dcd8]" aria-hidden="true" />
              <span>Terintegrasi Ekosistem SATUSEHAT</span>
            </div>
          </div>

          {/* Halaman Publik */}
          <div className="lg:col-span-2">
            <h3 className="ssds-mono mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#80dcd8]">
              Halaman Publik
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="transition-colors hover:text-white">
                  Tentang SKDR
                </Link>
              </li>
              <li>
                <Link href="/fitur" className="transition-colors hover:text-white">
                  Fitur &amp; Layanan
                </Link>
              </li>
              <li>
                <Link href="/panduan" className="transition-colors hover:text-white">
                  Panduan / Alur
                </Link>
              </li>
              <li>
                <Link href="/publikasi" className="transition-colors hover:text-white">
                  Publikasi / Data
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="transition-colors hover:text-white">
                  Kontak / Bantuan
                </Link>
              </li>
            </ul>
          </div>

          {/* Portal Petugas */}
          <div className="lg:col-span-3">
            <h3 className="ssds-mono mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#80dcd8]">
              Portal Surveilans
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link
                  href={makePortalHref('/dashboard')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Dasbor Utama SKDR</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link
                  href={makePortalHref('/dasbor/ebs-ibs')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Dasbor IBS &amp; EBS</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link
                  href={makePortalHref('/dashboard/spasial')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Peta Spasial Kewaspadaan</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link
                  href={makePortalHref('/dashboard/matriks-analisa')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Matriks Analisa Wilayah</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link
                  href={makePortalHref('/ebs')}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>Pelaporan Sinyal EBS</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Kontak Resmi */}
          <div className="lg:col-span-3">
            <h3 className="ssds-mono mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#80dcd8]">
              Kontak Resmi
            </h3>
            <ul className="space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
                <span>
                  Direktorat Jenderal Penanggulangan Penyakit, Jl. H.R. Rasuna Said Blok X-5 Kav. 4–9, Jakarta
                  Selatan 12950
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
                <span>Halo Kemenkes 1500-567 · HELLO TITAN 1500 915</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#80dcd8]" aria-hidden="true" />
                <SafeEmail local="skdr" domain="kemkes.go.id" />
              </li>
            </ul>
          </div>
        </div>

        <div
          className="mt-10 flex flex-col items-start justify-between gap-3 border-t pt-6 text-xs text-white/60 sm:flex-row sm:items-center"
          style={{ borderColor: 'rgba(128, 220, 216, 0.16)' }}
        >
          <p>&copy; 2026 Kementerian Kesehatan Republik Indonesia. Seluruh hak cipta dilindungi.</p>
          <p className="ssds-mono text-[11px] text-[#80dcd8]/85">
            SATUSEHAT DESIGN SYSTEM · STANDAR WHO 7-1-7
          </p>
        </div>
      </div>
    </footer>
  )
}
