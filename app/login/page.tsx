'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '@/lib/skdr-auth'
import { safeRedirect } from '@/lib/access'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { TtdkAlert, TtdkBadge, TtdkButton, TtdkCard, TtdkInput, TtdkText } from '@/components/ui/Satusehat'

function LoginInner() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useSearchParams()
  const redirect = safeRedirect(params.get('redirect'))
  const { user, loading: authLoading, previewMode, login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!authLoading && user) router.replace(redirect)
  }, [authLoading, user, redirect, router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setErr('Harap isi nama pengguna dan kata sandi.')
      return
    }
    setErr('')
    setBusy(true)
    try {
      await login(username.trim(), password)
      router.replace(redirect)
    } catch (er: any) {
      setErr(er?.message || 'Autentikasi gagal. Periksa kembali kredensial Anda.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between bg-[var(--ttdk-bg-base-primary)] px-4 py-8 sm:px-6 lg:px-8">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-60"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 15%, rgba(22, 179, 172, 0.08) 0%, transparent 45%), radial-gradient(circle at 18% 20%, rgba(56, 153, 254, 0.06) 0%, transparent 40%), linear-gradient(to right, rgba(228, 229, 231, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(228, 229, 231, 0.4) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
          maskImage: 'linear-gradient(to bottom, black 65%, transparent 100%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <Link href="/" data-testid="back-landing">
          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Kembali ke Beranda
          </TtdkButton>
        </Link>
      </div>

      <main className="relative z-10 mx-auto my-8 grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="hidden space-y-5 lg:col-span-6 lg:block">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`}
              alt="Kementerian Kesehatan Republik Indonesia"
              className="h-10 w-auto object-contain"
            />
          </div>
          <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
            Portal Resmi Surveilans Nasional
          </TtdkBadge>
          <TtdkText as="h1" size="3xl" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)', lineHeight: 1.2 }}>
            Sistem Kewaspadaan Dini dan Respon (SKDR)
          </TtdkText>
          <p className="text-sm leading-relaxed text-[var(--ttdk-text-icon-secondary)]">
            Akses terintegrasi untuk pemantauan sinyal epidemiologi IBS & EBS, Penyelidikan Epidemiologi Zoonosis One
            Health, serta pengawasan standar gizi Program MBG.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <TtdkCard variant="flat" rounded="md" size="sm" className="bg-[var(--ttdk-bg-base-secondary)]">
              <div className="text-xs font-bold text-[var(--ttdk-brand-700)]">Target 7-1-7</div>
              <div className="mt-0.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                Deteksi ≤7h · Notifikasi ≤1h · Respon ≤7h
              </div>
            </TtdkCard>
            <TtdkCard variant="flat" rounded="md" size="sm" className="bg-[var(--ttdk-bg-base-secondary)]">
              <div className="text-xs font-bold text-[var(--ttdk-brand-700)]">38 Provinsi · 514 Kab/Kota</div>
              <div className="mt-0.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                Integrasi faskes nasional real-time
              </div>
            </TtdkCard>
          </div>
        </div>

        <div className="lg:col-span-6">
          <TtdkCard variant="bordered" rounded="md" size="lg" className="mx-auto w-full max-w-md shadow-sm">
            <div className="mb-6 space-y-2 text-center lg:text-left">
              <div className="flex items-center justify-center gap-2 lg:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`}
                  alt="Kemenkes RI"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <TtdkText as="h2" size="xl" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
                Masuk ke Portal SKDR
              </TtdkText>
              <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">
                {t('skdr.auth.loginSubtitle') === 'skdr.auth.loginSubtitle'
                  ? 'Masukkan nama pengguna dan kata sandi resmi Anda.'
                  : t('skdr.auth.loginSubtitle')}
              </p>
            </div>

            {previewMode && (
              <div className="mb-4 rounded-xl border border-[#b2eeec] bg-[#f2fefe] p-3.5 text-xs text-[#094946]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">Mode Preview Aktif</p>
                    <p className="mt-0.5 text-[11px] text-[#0d6b67]">
                      Akun demo: <code>admin</code> · Kata sandi: <code>Skdr@2026Admin</code>
                    </p>
                  </div>
                  <TtdkButton
                    type="button"
                    variant="primary"
                    appearance="outline"
                    size="sm"
                    rounded="md"
                    onClick={() => {
                      setUsername('admin')
                      setPassword('Skdr@2026Admin')
                      setErr('')
                    }}
                  >
                    Isi Akun Preview
                  </TtdkButton>
                </div>
              </div>
            )}

            {err && (
              <div className="mb-4" data-testid="login-error">
                <TtdkAlert variant="danger" appearance="soft" rounded="md" title="Belum Berhasil Masuk" description={err} />
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <TtdkInput
                label="Nama Pengguna"
                placeholder="Masukkan username"
                required
                block
                size="md"
                rounded="lg"
                autoComplete="username"
                iconLeft={<User className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
                value={username}
                onChange={(e: any) => setUsername(e?.target?.value ?? '')}
              />

              <TtdkInput
                label="Kata Sandi"
                type={showPw ? 'text' : 'password'}
                placeholder="Masukkan kata sandi"
                required
                block
                size="md"
                rounded="lg"
                autoComplete="current-password"
                iconLeft={<Lock className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                value={password}
                onChange={(e: any) => setPassword(e?.target?.value ?? '')}
              />

              <TtdkButton
                type="submit"
                variant="primary"
                size="lg"
                rounded="lg"
                block
                loading={busy}
                className="mt-2"
                data-testid="login-submit"
              >
                <LogIn className="mr-2 h-4 w-4" />
                <span>{busy ? 'Memverifikasi...' : 'Masuk'}</span>
              </TtdkButton>
            </form>

            <div className="mt-5 flex items-center gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-4 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ttdk-brand-strong)]" />
              <span>Koneksi dilindungi autentikasi sesi HttpOnly & RBAC berjenjang.</span>
            </div>
          </TtdkCard>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl text-center text-xs text-[var(--ttdk-text-icon-secondary)]">
        © {new Date().getFullYear()} Kementerian Kesehatan Republik Indonesia · SATUSEHAT Design System
      </footer>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-xs">Memuat...</div>}>
      <LoginInner />
    </Suspense>
  )
}
