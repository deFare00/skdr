'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '@/lib/skdr-auth'
import { safeRedirect } from '@/lib/access'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkText,
} from '@/components/ui/Satusehat'

function LoginInner() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useSearchParams()
  const redirect = safeRedirect(params.get('redirect'))
  const { user, loading: authLoading, login } = useAuth()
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
      setErr('Harap isi nama pengguna dan kata sandi terlebih dahulu.')
      return
    }
    setErr('')
    setBusy(true)
    try {
      await login(username.trim(), password)
      router.replace(redirect)
    } catch (er: any) {
      setErr(er?.message || 'Autentikasi gagal. Periksa kembali nama pengguna dan kata sandi Anda.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-x-clip bg-[#ffffff] px-4 py-6 sm:px-6 lg:px-8">
      {/* SATUSEHAT subtle dot-matrix & top brand wash */}
      <div
        className="ssds-dots pointer-events-none absolute inset-x-0 top-0 h-[440px] opacity-75"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px]"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(62% 72% at 82% 8%, rgba(22, 179, 172, 0.10) 0%, transparent 70%), radial-gradient(48% 58% at 12% 16%, rgba(18, 143, 138, 0.06) 0%, transparent 70%)',
        }}
      />

      {/* Top Navigation Strip */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${PUBLIC_BASE_PATH}/images/Logo-Kemenkes.png`}
            alt="Kementerian Kesehatan Republik Indonesia"
            className="h-9 w-auto object-contain"
          />
          <span className="h-5 w-px bg-[#e4e5e7]" aria-hidden="true" />
          <span className="text-sm font-bold tracking-tight text-[#141313]">SKDR</span>
        </Link>

        <Link href="/" data-testid="back-landing">
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            iconLeft={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Kembali ke Beranda
          </TtdkButton>
        </Link>
      </header>

      {/* Main Two-Column SATUSEHAT Auth Container */}
      <main className="relative z-10 mx-auto my-8 grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left Brand & Surveillance Pillars */}
        <section className="hidden space-y-6 lg:col-span-6 lg:block">
          <div className="space-y-3">
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              Portal Resmi Surveilans Nasional · Kemenkes RI
            </TtdkBadge>
            <TtdkText
              as="h1"
              size="3xl"
              weight="bold"
              style={{
                color: 'var(--ttdk-text-icon-primary)',
                lineHeight: 1.18,
                letterSpacing: '-0.025em',
              }}
            >
              Sistem Kewaspadaan Dini dan Respon (SKDR)
            </TtdkText>
            <p className="max-w-xl text-sm leading-relaxed text-[#62686f]">
              Platform terpadu Kementerian Kesehatan RI untuk pemantauan sinyal epidemiologi IBS &amp; EBS,
              Penyelidikan Epidemiologi Zoonosis One Health, pemetaan risiko spasial, serta pengawasan Program MBG.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <TtdkCard
              variant="bordered"
              rounded="md"
              size="sm"
              className="border-[#e4e5e7] bg-[#f7f8f9]"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#141313]">Target WHO 7-1-7</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#62686f]">
                    Deteksi ≤7 hari · Notifikasi ≤1 hari · Respon ≤7 hari
                  </div>
                </div>
              </div>
            </TtdkCard>

            <TtdkCard
              variant="bordered"
              rounded="md"
              size="sm"
              className="border-[#e4e5e7] bg-[#f7f8f9]"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#141313]">38 Provinsi · 514 Kab/Kota</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#62686f]">
                    Terintegrasi langsung dengan unit pelapor nasional
                  </div>
                </div>
              </div>
            </TtdkCard>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#62686f]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0d6b67]" aria-hidden="true" />
            <span>Standar antarmuka SATUSEHAT Design System · Akses terproteksi RBAC berjenjang</span>
          </div>
        </section>

        {/* Right Sign-In Card */}
        <section className="lg:col-span-6">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="lg"
            className="mx-auto w-full max-w-[440px] border-[#e4e5e7] bg-white shadow-xs"
            data-testid="login-card"
          >
            <div className="mb-6 space-y-1.5">
              <p className="ssds-eyebrow">Autentikasi Akun</p>
              <TtdkText
                as="h2"
                size="xl"
                weight="bold"
                style={{ color: 'var(--ttdk-text-icon-primary)' }}
              >
                Masuk ke Portal SKDR
              </TtdkText>
              <p className="text-xs leading-relaxed text-[#62686f]">
                {t('skdr.auth.loginSubtitle') === 'skdr.auth.loginSubtitle'
                  ? 'Gunakan nama pengguna atau email resmi serta kata sandi akun SKDR Anda.'
                  : t('skdr.auth.loginSubtitle')}
              </p>
            </div>

            {err && (
              <div className="mb-4" data-testid="login-error">
                <TtdkAlert
                  variant="danger"
                  appearance="soft"
                  rounded="md"
                  title="Belum Berhasil Masuk"
                  description={err}
                />
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <TtdkInput
                label="Nama Pengguna atau Email"
                placeholder="Masukkan username atau email"
                required
                block
                size="md"
                rounded="md"
                autoComplete="username"
                iconLeft={<User className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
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
                rounded="md"
                autoComplete="current-password"
                iconLeft={<Lock className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="text-[#62686f] transition hover:text-[#141313]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                value={password}
                onChange={(e: any) => setPassword(e?.target?.value ?? '')}
              />

              <div className="pt-1">
                <TtdkButton
                  type="submit"
                  variant="primary"
                  size="md"
                  rounded="md"
                  block
                  loading={busy}
                  iconLeft={<LogIn className="h-4 w-4" aria-hidden="true" />}
                  data-testid="login-submit"
                >
                  {busy ? 'Memverifikasi Kredensial...' : 'Masuk ke Dashboard'}
                </TtdkButton>
              </div>
            </form>

            <div className="mt-5 flex items-center gap-2 border-t border-[#e4e5e7] pt-4 text-[11px] text-[#62686f]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0d6b67]" aria-hidden="true" />
              <span>Dilindungi enkripsi kata sandi Argon2id &amp; sesi cookie HttpOnly.</span>
            </div>
          </TtdkCard>
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl border-t border-[#e4e5e7] pt-4 text-center text-xs text-[#62686f]">
        © {new Date().getFullYear()} Kementerian Kesehatan Republik Indonesia · Sistem Kewaspadaan Dini dan Respon (SKDR)
      </footer>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-xs text-[#62686f]">
          Memuat halaman masuk…
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  )
}
