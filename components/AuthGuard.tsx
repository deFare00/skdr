'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowLeft, KeyRound, Loader2, ShieldAlert } from 'lucide-react'
import { routeNeed } from '@/lib/access'
import { UNAUTHORIZED_EVENT, useAuth } from '@/lib/skdr-auth'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { PasswordForm } from '@/components/layout/UserMenu'
import { TtdkButton, TtdkCard, TtdkText } from '@/components/ui/Satusehat'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const { user, loading, can, refresh } = useAuth()
  const { t } = useTranslation()
  const need = routeNeed(pathname)

  useEffect(() => {
    const on401 = () => {
      refresh().then((u) => {
        if (!u && need.kind !== 'public') {
          const qs = typeof window !== 'undefined' ? window.location.search : ''
          router.replace(`/login?redirect=${encodeURIComponent(`${pathname}${qs}`)}`)
        }
      })
    }
    window.addEventListener(UNAUTHORIZED_EVENT, on401)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, on401)
  }, [need.kind, pathname, refresh, router])

  useEffect(() => {
    if (loading || need.kind === 'public') return
    if (!user) {
      const qs = typeof window !== 'undefined' ? window.location.search : ''
      router.replace(`/login?redirect=${encodeURIComponent(`${pathname}${qs}`)}`)
    }
  }, [loading, need.kind, pathname, router, user])

  if (need.kind === 'public') return <>{children}</>

  if (loading || !user) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--ttdk-brand-strong)]" />
        <TtdkText as="p" size="xs" weight="semibold" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
          {loading ? t('common.loading') : t('common.redirecting')}
        </TtdkText>
      </div>
    )
  }

  if (user.must_change_password) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4 sm:p-6">
        <TtdkCard variant="bordered" rounded="md" size="lg" className="w-full max-w-md">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <TtdkText as="h2" size="md" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
                Perbarui Kata Sandi
              </TtdkText>
              <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">
                Akun baru atau yang baru direset wajib mengganti kata sandi sebelum melanjutkan.
              </p>
            </div>
          </div>
          <PasswordForm onDone={() => {}} />
        </TtdkCard>
      </div>
    )
  }

  if (need.kind === 'perm' && !can(need.perm)) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center p-4 sm:p-6">
        <TtdkCard variant="bordered" rounded="md" size="lg" className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ttdk-color-red-100,#fdecec)] text-[var(--ttdk-color-red-600,#d93025)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <TtdkText as="h2" size="lg" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
            Akses Dibatasi
          </TtdkText>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
            Akun <strong>{user.full_name || user.username}</strong> ({user.role_name || user.role}) tidak memiliki
            izin <code>{need.perm}</code> untuk mengakses halaman ini.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={() => router.back()}
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Kembali
            </TtdkButton>
            <Link href="/dashboard">
              <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                Ke Dasbor Utama
              </TtdkButton>
            </Link>
          </div>
        </TtdkCard>
      </div>
    )
  }

  return <>{children}</>
}
