'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { PasswordForm } from '@/components/layout/UserMenu'
import {
  TtdkAlert,
  TtdkAvatar,
  TtdkBadge,
  TtdkBreadcrumb,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkText,
  TtdkTextarea,
  ttdkToast,
} from '@/components/ui/Satusehat'
import { loadLocalProfile, saveLocalProfile } from '@/lib/profile-storage'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { useAuth } from '@/lib/skdr-auth'

interface ProfileApiData {
  id: string
  username: string
  full_name: string | null
  email: string
  role: string
  role_name: string
  permissions: string[]
  is_active: boolean
  created_at: string | null
  last_login_at: string | null
  can_update_remote: boolean
}

export default function EditProfileView() {
  const { user, refresh } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [apiMode, setApiMode] = useState<'dynamic' | 'hybrid_static' | 'static'>('hybrid_static')
  const [remoteMeta, setRemoteMeta] = useState<ProfileApiData | null>(null)
  const [saveNotice, setSaveNotice] = useState<{ variant: 'success' | 'info' | 'danger'; title: string; text: string } | null>(null)

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    nip: '',
    phone: '',
    jabatan: '',
    instansi: '',
    alamat: '',
  })

  const loadProfile = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${PUBLIC_BASE_PATH}/api/auth/profile`, {
        cache: 'no-store',
        credentials: 'same-origin',
      })
      const json = await res.json().catch(() => null)
      const data: ProfileApiData | null = json?.success ? json.data : null
      if (json?.mode) setApiMode(json.mode)
      setRemoteMeta(data)

      const uid = data?.id || user?.id
      const local = loadLocalProfile(uid)

      setForm({
        full_name:
          (data?.can_update_remote ? data.full_name : local.full_name || data?.full_name) ||
          user?.full_name ||
          user?.username ||
          '',
        email:
          (data?.can_update_remote ? data.email : local.email || data?.email) || '',
        nip: local.nip || '',
        phone: local.phone || '',
        jabatan: local.jabatan || (data?.role_name || user?.role_name || 'Pengelola Surveilans SKDR'),
        instansi:
          local.instansi ||
          (user?.scope?.label
            ? `Dinas Kesehatan ${user.scope.label}`
            : 'Direktorat Surveilans dan Kekarantinaan Kesehatan · Kemenkes RI'),
        alamat: local.alamat || '',
      })
    } catch {
      const local = loadLocalProfile(user?.id)
      setForm({
        full_name: local.full_name || user?.full_name || user?.username || '',
        email: local.email || '',
        nip: local.nip || '',
        phone: local.phone || '',
        jabatan: local.jabatan || user?.role_name || '',
        instansi: local.instansi || 'Kementerian Kesehatan Republik Indonesia',
        alamat: local.alamat || '',
      })
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.full_name, user?.username, user?.role_name, user?.scope?.label])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveNotice(null)

    if (!form.full_name.trim()) {
      setSaveNotice({
        variant: 'danger',
        title: 'Validasi Gagal',
        text: 'Nama lengkap wajib diisi.',
      })
      return
    }
    if (form.email.trim() && (!form.email.includes('@') || !form.email.includes('.') || form.email.includes(' '))) {
      setSaveNotice({
        variant: 'danger',
        title: 'Validasi Email',
        text: 'Format alamat email belum valid.',
      })
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`${PUBLIC_BASE_PATH}/api/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || json.success === false) {
        throw new Error(json.error || `HTTP ${res.status}`)
      }

      const uid = remoteMeta?.id || user?.id
      if (uid) {
        saveLocalProfile(uid, {
          full_name: json.mode === 'dynamic' ? undefined : form.full_name.trim(),
          email: json.mode === 'dynamic' ? undefined : form.email.trim(),
          nip: form.nip.trim(),
          phone: form.phone.trim(),
          jabatan: form.jabatan.trim(),
          instansi: form.instansi.trim(),
          alamat: form.alamat.trim(),
        })
      }

      if (json.mode === 'dynamic') {
        await refresh()
        setSaveNotice({
          variant: 'success',
          title: 'Profil Diperbarui (API Dinamis)',
          text: 'Nama lengkap & email berhasil diperbarui di database SKDR. Informasi kepegawaian tambahan disimpan pada perangkat Anda.',
        })
        ttdkToast.success('Profil berhasil disimpan ke server SKDR')
      } else {
        setSaveNotice({
          variant: 'info',
          title: 'Profil Disimpan Secara Lokal (Statis)',
          text:
            json.message ||
            'Perubahan profil disimpan secara lokal di browser sambil menunggu endpoint API self-profile backend tersedia untuk peran ini.',
        })
        ttdkToast.success('Perubahan profil berhasil disimpan')
      }
    } catch (er: any) {
      setSaveNotice({
        variant: 'danger',
        title: 'Gagal Menyimpan Profil',
        text: er?.message || 'Terjadi kendala saat memperbarui profil.',
      })
    } finally {
      setSaving(false)
    }
  }

  const displayName = form.full_name || user?.full_name || user?.username || 'Pengguna SKDR'
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—'
    const dt = new Date(iso)
    if (Number.isNaN(dt.getTime())) return iso
    return dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="edit-profile-page">
      <div className="px-0.5">
        <TtdkBreadcrumb
          separator="chevron"
          items={[
            { label: 'Beranda', href: `${PUBLIC_BASE_PATH}/dashboard` },
            { label: 'Akun Pengguna' },
            { label: 'Edit Profil' },
          ]}
        />
      </div>

      <PageHeader
        eyebrow="Pengaturan Akun"
        title="Edit Profil Pengguna"
        subtitle="Kelola informasi identitas akun surveilans, unit kerja, dan keamanan kata sandi Anda."
        actions={
          <Link href="/dashboard">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              iconLeft={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Kembali ke Dashboard
            </TtdkButton>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Summary Card */}
        <div className="space-y-4 lg:col-span-4">
          <TtdkCard variant="bordered" rounded="md" size="md" className="bg-white">
            <div className="flex flex-col items-center text-center">
              <TtdkAvatar
                initials={initials || 'U'}
                size="lg"
                variant="primary"
                status="online"
                rounded="full"
              />
              <TtdkText as="h2" size="md" weight="bold" className="mt-3 text-[#141313]">
                {displayName}
              </TtdkText>
              <p className="text-xs text-[#62686f]">@{remoteMeta?.username || user?.username || '—'}</p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  <UserCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                  {remoteMeta?.role_name || user?.role_name || user?.role || 'Pengguna'}
                </TtdkBadge>
                <TtdkBadge
                  variant={apiMode === 'dynamic' ? 'success' : 'warning'}
                  appearance="soft"
                  size="sm"
                  rounded="full"
                  dot
                >
                  {apiMode === 'dynamic' ? 'Sinkron API SKDR' : 'Profil Statis / Lokal'}
                </TtdkBadge>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#e4e5e7] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#62686f]">
                  <MapPin className="h-3.5 w-3.5 text-[#0d6b67]" aria-hidden="true" />
                  Cakupan Wilayah
                </span>
                <strong className="text-right text-[#141313]">
                  {user?.scope?.label || 'Nasional (38 Provinsi)'}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#62686f]">
                  <BadgeCheck className="h-3.5 w-3.5 text-[#0d6b67]" aria-hidden="true" />
                  Status Akun
                </span>
                <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                  Aktif
                </TtdkBadge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#62686f]">Login Terakhir</span>
                <span className="font-medium tabular-nums text-[#141313]">
                  {formatDate(remoteMeta?.last_login_at)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#62686f]">Hak Akses</span>
                <span className="font-semibold text-[#0d6b67]">
                  {(user?.permissions || []).includes('*')
                    ? 'Akses Penuh (*)'
                    : `${(user?.permissions || []).length} modul`}
                </span>
              </div>
            </div>
          </TtdkCard>

          <TtdkAlert
            variant="info"
            appearance="soft"
            rounded="md"
            title="Status Integrasi Profil"
            description={
              apiMode === 'dynamic'
                ? 'Nama lengkap, email, dan kata sandi terhubung langsung ke API backend SKDR (.env.yosua). Bidang NIP, telepon, jabatan, dan alamat kantor disimpan lokal di browser.'
                : 'Autentikasi sesi & Ganti Kata Sandi terhubung langsung ke API backend SKDR (.env.yosua). Karena endpoint edit profil mandiri belum tersedia untuk peran ini, perubahan biodata disimpan secara lokal.'
            }
          />
        </div>

        {/* Right Edit Form + Security Card */}
        <div className="space-y-6 lg:col-span-8">
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#141313]">Informasi Identitas &amp; Unit Kerja</h3>
                  <p className="text-xs font-normal text-[#62686f]">
                    Pastikan nama lengkap dan informasi kontak sesuai dengan data petugas surveilans.
                  </p>
                </div>
              </div>
            }
          >
            {saveNotice && (
              <div className="mb-4" data-testid="profile-save-alert">
                <TtdkAlert
                  variant={saveNotice.variant}
                  appearance="soft"
                  rounded="md"
                  title={saveNotice.title}
                  description={saveNotice.text}
                />
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TtdkInput
                  label="Nama Lengkap"
                  placeholder="Masukkan nama lengkap"
                  required
                  block
                  size="sm"
                  rounded="md"
                  disabled={loading}
                  iconLeft={<User className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                  value={form.full_name}
                  onChange={(e: any) => setForm((p) => ({ ...p, full_name: e?.target?.value ?? '' }))}
                />

                <TtdkInput
                  label="Nama Pengguna (Username)"
                  block
                  size="sm"
                  rounded="md"
                  disabled
                  helperText="Username ditetapkan oleh administrator"
                  value={remoteMeta?.username || user?.username || ''}
                />

                <TtdkInput
                  label="Email Resmi"
                  type="email"
                  placeholder="nama@kemkes.go.id"
                  block
                  size="sm"
                  rounded="md"
                  disabled={loading}
                  iconLeft={<Mail className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                  value={form.email}
                  onChange={(e: any) => setForm((p) => ({ ...p, email: e?.target?.value ?? '' }))}
                />

                <TtdkInput
                  label="NIP / ID Pegawai"
                  placeholder="Contoh: 199001012015031002"
                  block
                  size="sm"
                  rounded="md"
                  disabled={loading}
                  helperText="Data pelengkap profil lokal"
                  value={form.nip}
                  onChange={(e: any) => setForm((p) => ({ ...p, nip: e?.target?.value ?? '' }))}
                />

                <TtdkInput
                  label="No. Telepon / WhatsApp"
                  placeholder="Contoh: 0812xxxxxxxx"
                  block
                  size="sm"
                  rounded="md"
                  disabled={loading}
                  iconLeft={<Phone className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                  value={form.phone}
                  onChange={(e: any) => setForm((p) => ({ ...p, phone: e?.target?.value ?? '' }))}
                />

                <TtdkInput
                  label="Jabatan"
                  placeholder="Contoh: Epidemiolog Kesehatan Ahli Muda"
                  block
                  size="sm"
                  rounded="md"
                  disabled={loading}
                  value={form.jabatan}
                  onChange={(e: any) => setForm((p) => ({ ...p, jabatan: e?.target?.value ?? '' }))}
                />
              </div>

              <TtdkInput
                label="Instansi / Unit Kerja"
                placeholder="Contoh: Dinas Kesehatan Provinsi DKI Jakarta"
                block
                size="sm"
                rounded="md"
                disabled={loading}
                iconLeft={<Building2 className="h-4 w-4 text-[#62686f]" aria-hidden="true" />}
                value={form.instansi}
                onChange={(e: any) => setForm((p) => ({ ...p, instansi: e?.target?.value ?? '' }))}
              />

              <TtdkTextarea
                label="Alamat Kantor / Catatan"
                placeholder="Alamat unit kerja atau keterangan tambahan"
                rows={3}
                block
                size="sm"
                rounded="md"
                disabled={loading}
                value={form.alamat}
                onChange={(e: any) => setForm((p) => ({ ...p, alamat: e?.target?.value ?? '' }))}
              />

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e4e5e7] pt-4">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={() => void loadProfile()}
                  disabled={saving || loading}
                >
                  Reset
                </TtdkButton>
                <TtdkButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  rounded="md"
                  loading={saving}
                  iconLeft={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
                  data-testid="save-profile-btn"
                >
                  Simpan Perubahan Profil
                </TtdkButton>
              </div>
            </form>
          </TtdkCard>

          {/* Security / Password Card (Dynamic via /api/auth/password) */}
          <TtdkCard
            variant="bordered"
            rounded="md"
            size="md"
            className="bg-white"
            headerBorder
            title={
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#141313]">Keamanan Akun &amp; Kata Sandi</h3>
                  <p className="text-xs font-normal text-[#62686f]">
                    Terhubung langsung ke API autentikasi backend SKDR (POST /api/auth/password).
                  </p>
                </div>
              </div>
            }
            extra={
              <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full" dot>
                <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                API Dinamis
              </TtdkBadge>
            }
          >
            <PasswordForm onDone={() => {}} />
          </TtdkCard>
        </div>
      </div>
    </div>
  )
}
