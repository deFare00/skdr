import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import LayoutContent from '@/components/layout/LayoutContent'
import { SettingsProvider } from '@/lib/settings-context'
import { AuthProvider } from '@/lib/skdr-auth'
import { LanguageProvider } from '@/lib/i18n/LanguageContext'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'

const manrope = localFont({
  src: [
    { path: '../public/fonts/Manrope-400.woff2', weight: '400', style: 'normal' },
    { path: '../public/fonts/Manrope-500.woff2', weight: '500', style: 'normal' },
    { path: '../public/fonts/Manrope-600.woff2', weight: '600', style: 'normal' },
    { path: '../public/fonts/Manrope-700.woff2', weight: '700', style: 'normal' },
    { path: '../public/fonts/Manrope-800.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-manrope',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
})

export const metadata: Metadata = {
  title: 'SKDR Indonesia — Sistem Kewaspadaan Dini dan Respon Nasional',
  description:
    'Platform resmi surveilans epidemiologi, kewaspadaan dini, respon cepat (IBS/EBS), Zoonosis One Health, dan pengawasan Program MBG berstandar SATUSEHAT Design System.',
  icons: {
    icon: `${PUBLIC_BASE_PATH}/favicon.png`,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" className={manrope.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--ttdk-bg-base-primary)] font-sans text-[var(--ttdk-text-icon-primary)] antialiased">
        <SettingsProvider>
          <LanguageProvider>
            <AuthProvider>
              <LayoutContent>{children}</LayoutContent>
            </AuthProvider>
          </LanguageProvider>
        </SettingsProvider>
      </body>
    </html>
  )
}
