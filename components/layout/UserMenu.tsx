'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Settings2,
  UserCheck,
  UserPen,
} from 'lucide-react'
import { routeArea } from '@/lib/access'
import { loadLocalProfile, PROFILE_UPDATED_EVENT } from '@/lib/profile-storage'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'
import Modal from '@/components/Modal'
import {
  TtdkAlert,
  TtdkAvatar,
  TtdkBadge,
  TtdkButton,
  TtdkInput,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'

export function AreaSwitch() {
  const pathname = usePathname() || '/'
  const { user, can } = useAuth()
  const area = routeArea(pathname)
  const isMenu = pathname === '/menu' || pathname.startsWith('/menu/')

  const linkCls = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
      active
        ? 'bg-white text-[#00A896] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
    }`

  if (!user) return null

  return (
    <div className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F4F5F7] p-1 md:flex">
      <Link href="/dashboard" className={linkCls(area === 'dashboard' && !isMenu)}>
        <LayoutDashboard className="h-3.5 w-3.5" />
        <span>Dasbor</span>
      </Link>
      {can('tatakelola') && (
        <Link href="/tatakelola" className={linkCls(area === 'tatakelola')}>
          <Settings2 className="h-3.5 w-3.5" />
          <span>Tata Kelola</span>
        </Link>
      )}
      <Link href="/menu" className={linkCls(isMenu)}>
        <LayoutGrid className="h-3.5 w-3.5" />
        <span>Menu</span>
      </Link>
    </div>
  )
}

export function PasswordForm({
  onDone,
  onCancel,
}: {
  onDone: () => void
  onCancel?: () => void
}) {
  const { refresh } = useAuth()
  const [f, setF] = useState({ current: '', next: '', confirm: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!f.current || !f.next) {
      setErr('Lengkapi kata sandi saat ini dan kata sandi baru Anda terlebih dahulu.')
      return
    }
    if (f.next.length < 8) {
      setErr('Kata sandi baru harus terdiri dari minimal 8 karakter.')
      return
    }
    if (f.next !== f.confirm) {
      setErr('Konfirmasi kata sandi baru Anda belum sesuai.')
      return
    }

    setBusy(true)
    try {
      const res = await fetch(`${PUBLIC_BASE_PATH}/api/auth/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ current_password: f.current, new_password: f.next }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || j.success === false) {
        throw new Error(j.error || `HTTP ${res.status}`)
      }
      await refresh()
      ttdkToast.success('Kata sandi berhasil diperbarui')
      setF({ current: '', next: '', confirm: '' })
      onDone()
    } catch (e: any) {
      setErr(e?.message || 'Belum berhasil mengganti kata sandi. Silakan periksa kembali kata sandi Anda.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <TtdkAlert variant="danger" appearance="soft" title="Belum berhasil mengganti kata sandi" description={err} />}

      <TtdkInput
        label="Kata Sandi Saat Ini"
        type="password"
        required
        block
        size="sm"
        rounded="md"
        value={f.current}
        onChange={(e: any) => setF((p) => ({ ...p, current: e?.target?.value ?? '' }))}
        placeholder="Masukkan kata sandi saat ini"
      />

      <TtdkInput
        label="Kata Sandi Baru"
        type="password"
        required
        block
        size="sm"
        rounded="md"
        helperText="Minimal 8 karakter dan memuat huruf serta angka"
        value={f.next}
        onChange={(e: any) => setF((p) => ({ ...p, next: e?.target?.value ?? '' }))}
        placeholder="Masukkan kata sandi baru"
      />

      <TtdkInput
        label="Konfirmasi Kata Sandi Baru"
        type="password"
        required
        block
        size="sm"
        rounded="md"
        value={f.confirm}
        onChange={(e: any) => setF((p) => ({ ...p, confirm: e?.target?.value ?? '' }))}
        placeholder="Ulangi kata sandi baru"
      />

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={onCancel}>
            Batal
          </TtdkButton>
        )}
        <TtdkButton type="submit" variant="primary" size="sm" rounded="md" loading={busy}>
          Simpan Kata Sandi
        </TtdkButton>
      </div>
    </form>
  )
}

export default function UserMenu() {
  const { user, loading, logout } = useAuth()
  const pathname = usePathname() || '/'
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [localName, setLocalName] = useState<string>('')
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!user?.id) {
      setLocalName('')
      return
    }
    const sync = () => {
      const ov = loadLocalProfile(user.id)
      setLocalName(ov.full_name?.trim() || '')
    }
    sync()
    window.addEventListener(PROFILE_UPDATED_EVENT, sync)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, sync)
  }, [user?.id, user?.full_name])

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  if (loading) {
    return <div className="h-9 w-24 animate-pulse rounded-[var(--ttdk-radius-sm)] bg-[var(--ttdk-bg-base-secondary)]" />
  }

  if (!user) {
    const redirect =
      pathname === '/login' || pathname === '/menu' || pathname.startsWith('/menu/')
        ? ''
        : `?redirect=${encodeURIComponent(pathname)}`
    return (
      <Link href={`/login${redirect}`} data-testid="login-link">
        <TtdkButton type="button" variant="primary" size="sm" rounded="md" className="gap-1.5">
          <LogIn className="h-3.5 w-3.5" />
          <span>Masuk</span>
        </TtdkButton>
      </Link>
    )
  }

  const displayName = localName || user.full_name || user.username
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        data-testid="user-menu-btn"
        className="flex items-center gap-2.5 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2.5 py-1.5 text-left transition hover:border-[var(--ttdk-brand-300)] hover:bg-[var(--ttdk-brand-50)]"
      >
        <TtdkAvatar initials={initials || 'U'} size="sm" variant="primary" status="online" rounded="full" />
        <div className="hidden min-w-0 max-w-[136px] text-left sm:block">
          <div className="truncate text-xs font-bold text-[var(--ttdk-text-icon-primary)]">{displayName}</div>
          <div className="truncate text-[10px] font-medium text-[var(--ttdk-text-icon-secondary)]">
            {user.role_name || user.role}
          </div>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--ttdk-text-icon-secondary)] transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="skdr-card absolute right-0 z-50 mt-2 w-72 overflow-hidden p-1.5 shadow-xl"
          data-testid="user-menu-dropdown"
        >
          <div className="rounded-[var(--ttdk-radius-sm)] bg-[var(--ttdk-bg-base-secondary)] p-3">
            <div className="flex items-center gap-2.5">
              <TtdkAvatar initials={initials || 'U'} size="md" variant="primary" rounded="full" />
              <div className="min-w-0 flex-1">
                <TtdkText as="p" size="sm" weight="bold" truncate style={{ color: 'var(--ttdk-text-icon-primary)' }}>
                  {displayName}
                </TtdkText>
                <p className="truncate text-[11px] text-[var(--ttdk-text-icon-secondary)]">@{user.username}</p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                <UserCheck className="mr-1 h-3 w-3" />
                {user.role_name || user.role}
              </TtdkBadge>
            </div>
          </div>

          <div className="my-1.5 space-y-0.5">
            <Link
              href="/profil"
              onClick={() => setOpen(false)}
              data-testid="edit-profile-link"
              className="flex w-full items-center gap-2 rounded-[var(--ttdk-radius-xs)] px-3 py-2 text-xs font-semibold text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-brand-50)]"
            >
              <UserPen className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />
              <span>Edit Profil</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setPwOpen(true)
              }}
              className="flex w-full items-center gap-2 rounded-[var(--ttdk-radius-xs)] px-3 py-2 text-xs font-semibold text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-brand-50)]"
            >
              <KeyRound className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />
              <span>Ganti Kata Sandi</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                setOpen(false)
                await logout()
                router.replace('/login')
              }}
              data-testid="logout-btn"
              className="flex w-full items-center gap-2 rounded-[var(--ttdk-radius-xs)] px-3 py-2 text-xs font-semibold text-[var(--ttdk-color-red-600,#d93025)] hover:bg-[var(--ttdk-color-red-100,#fdecec)]"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}

      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Ganti Kata Sandi"
        subtitle="Perbarui kata sandi akun Anda untuk menjaga keamanan akses surveilans."
        maxW="max-w-md"
      >
        <PasswordForm onDone={() => setPwOpen(false)} onCancel={() => setPwOpen(false)} />
      </Modal>
    </div>
  )
}
