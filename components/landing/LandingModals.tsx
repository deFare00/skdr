'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  ArrowRight,
  CheckCircle,
  CheckCircle2,
  Clock,
  FileText,
  Key,
  Lock,
  User,
} from 'lucide-react'
import { TtdkAlert, TtdkButton, TtdkInput, TtdkModal, TtdkText } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'
import { peFetch } from '@/lib/pe-api'

export type ModalType = 'portal' | 'dashboard' | 'ebs' | 'klb' | 'pe' | 'respons'

export function triggerModal(name: ModalType) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skdr:open-modal', { detail: name }))
  }
}

function FeatureDetailModal({ type, onClose }: { type: string | null; onClose: () => void }) {
  const contentMap: Record<
    string,
    {
      title: string
      subtitle: string
      icon: any
      iconBg: string
      iconColor: string
      description: string
      points: string[]
    }
  > = {
    ebs: {
      title: 'Event-Based Surveillance (EBS) Terintegrasi',
      subtitle: 'Surveilans Berbasis Kejadian untuk Deteksi Dini Ancaman Kesehatan',
      icon: Activity,
      iconBg: 'var(--ttdk-color-coral-100)',
      iconColor: 'var(--ttdk-color-coral-500)',
      description:
        'EBS mengumpulkan, memantau, dan menganalisis laporan kejadian tidak biasa dari berbagai sumber formal maupun komunitas, laboratorium, faskes, dan laporan petugas untuk mengidentifikasi sinyal ancaman kesehatan masyarakat sedini mungkin.',
      points: [
        'Pencatatan dan pelacakan sinyal rumor kesehatan dan potensi wabah',
        'Triase dan validasi sinyal oleh epidemiolog dalam hitungan jam',
        'Integrasi langsung ke dasbor analitik EBS & IBS SKDR',
        'Koordinasi lintas kementerian dan sektor terkait (One Health)',
      ],
    },
    klb: {
      title: 'Standar 24 Jam Respons Kejadian Luar Biasa (KLB)',
      subtitle: 'Protokol Siaga Penyelidikan Epidemiologi Cepat di Seluruh Wilayah',
      icon: Clock,
      iconBg: 'var(--ttdk-brand-subtle)',
      iconColor: 'var(--ttdk-brand-700)',
      description:
        'Setiap sinyal yang melampaui batas ambang kewaspadaan wajib diverifikasi dalam kurun waktu kurang dari 24 jam. Jika terkonfirmasi sebagai potensi KLB, Tim Gerak Cepat (TGC) segera dimobilisasi untuk penanggulangan sumber penularan.',
      points: [
        'Verifikasi sinyal oleh petugas surveilans Puskesmas & Dinkes',
        'Penerbitan laporan penyelidikan epidemiologi lapangan < 24 jam',
        'Pengambilan dan pengiriman spesimen laboratorium rujukan nasional',
        'Pemutusan rantai penularan dan pelaporan berkala hingga status KLB dicabut',
      ],
    },
    pe: {
      title: 'Laporan Kasus Penyelidikan Epidemiologi (PE)',
      subtitle: 'Instrumen Digital Terstandar Penelusuran Kontak dan Riwayat Paparan',
      icon: FileText,
      iconBg: 'var(--ttdk-color-brand-blue-100)',
      iconColor: 'var(--ttdk-color-brand-blue-700)',
      description:
        'Form PE digital mempermudah petugas surveilans di garda terdepan mengisi formulir investigasi kasus potensial wabah dengan standarisasi variabel Kementerian Kesehatan RI.',
      points: [
        'Pengisian formulir investigasi kasus secara digital & terstruktur',
        'Validasi data otomatis untuk mencegah inkonsistensi dan duplikasi entri',
        'Pelacakan riwayat paparan dan pemetaan geografis kluster kasus',
        'Rekap laporan komprehensif untuk evaluasi dan tindak lanjut pimpinan',
      ],
    },
    respons: {
      title: 'Kerangka Respons Cepat Surveilans Nasional',
      subtitle: 'Strategi Transformasi Digital Ketahanan Kesehatan Masyarakat Indonesia',
      icon: Activity,
      iconBg: 'var(--ttdk-brand-subtle)',
      iconColor: 'var(--ttdk-brand-700)',
      description:
        'Kementerian Kesehatan RI menerapkan kerangka kerja surveilans komprehensif berstandar global dengan target kinerja 7-1-7: mendeteksi ancaman kesehatan dalam 7 hari, melaporkan dan memverifikasi dalam 1 hari, serta menuntaskan respons awal dalam 7 hari.',
      points: [
        'Jaringan pelaporan fasyankes dan laboratorium surveilans nasional',
        'Penguatan surveilans aktif Puskesmas, Dinkes Kab/Kota, dan Provinsi di 38 Provinsi',
        'Pendekatan One Health terpadu (Kemenkes, Kementan, KLHK) dan Program MBG',
        'Dasbor pemantauan tren mingguan, peta choropleth, dan heatmap sinyal KLB',
      ],
    },
  }

  const current = (type && contentMap[type]) || contentMap.ebs
  const Icon = current.icon

  return (
    <TtdkModal
      open={Boolean(type)}
      onClose={onClose}
      size="lg"
      title={current.title}
      description={current.subtitle}
      footer={
        <div className="flex w-full justify-end">
          <TtdkButton
            type="button"
            variant="primary"
            appearance="solid"
            size="sm"
            onClick={onClose}
            style={{ borderRadius: 'var(--ttdk-radius-sm)' }}
          >
            Mengerti
          </TtdkButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center"
            style={{
              borderRadius: 'var(--ttdk-radius-sm)',
              backgroundColor: current.iconBg,
              color: current.iconColor,
            }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <p
            className="text-sm"
            style={{
              fontWeight: 'var(--ttdk-font-weight-regular)',
              lineHeight: 'var(--ttdk-line-height-body)',
              color: 'var(--ttdk-text-icon-secondary)',
            }}
          >
            {current.description}
          </p>
        </div>

        <div className="border-t pt-3" style={{ borderColor: 'var(--ttdk-stroke-subtle)' }}>
          <TtdkText
            as="h4"
            size="xs"
            weight="semibold"
            transform="uppercase"
            className="mb-2.5 block tracking-wider"
            style={{ color: 'var(--ttdk-text-icon-primary)' }}
          >
            Fitur &amp; Standar Operasional
          </TtdkText>
          <div className="space-y-2">
            {current.points.map((pt, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 text-xs sm:text-sm"
                style={{ fontWeight: 'var(--ttdk-font-weight-regular)', color: 'var(--ttdk-text-icon-primary)' }}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" style={{ color: 'var(--ttdk-brand-default)' }} />
                <span>{pt}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </TtdkModal>
  )
}

type LiveHomeSummary = {
  counts: {
    provinces_total: number
    diseases_total: number
    provinces_with_data: number
    diseases_with_data: number
    ebs_records: number
    pe_records: number
  }
  top_provinces: { id: number; name: string; diseases: number; ebs: { alerts: number; cases: number }; pe: { cases: number } }[]
}

function DashboardModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const [live, setLive] = useState<LiveHomeSummary | null>(null)
  const [loadingLive, setLoadingLive] = useState(false)

  useEffect(() => {
    if (!isOpen || !user) return
    let active = true
    setLoadingLive(true)
    peFetch<{ data: LiveHomeSummary }>('/api/v1/analytics/home')
      .then((res) => { if (active) setLive(res.data) })
      .catch(() => { if (active) setLive(null) })
      .finally(() => { if (active) setLoadingLive(false) })
    return () => { active = false }
  }, [isOpen, user])

  const nf = (v: number) => new Intl.NumberFormat('id-ID').format(v)
  const modules = [
    { name: 'Dasbor SKDR & Peta Nasional', desc: 'Agregasi sinyal EBS, kasus PE, peta choropleth provinsi/kabupaten, dan tren mingguan (W1–W52).' },
    { name: 'Dasbor SKDR EBS & IBS', desc: 'Analitik langsung dari transaksi Form Laporan EBS, Entri Data Agregat (24 penyakit), dan Form Individu.' },
    { name: 'Dasbor Program MBG', desc: 'Pemantauan Pengawasan Gizi SPPG (Form 1–13) serta investigasi kejadian Keracunan Pangan MBG.' },
    { name: 'Form Penyelidikan Epidemiologi (PE)', desc: 'Pencatatan kasus Antraks, Rabies, Leptospirosis, Flu Burung, hingga pelaporan rutin puskesmas.' },
  ]

  return (
    <TtdkModal
      open={isOpen}
      onClose={onClose}
      size="4xl"
      title="Dasbor Pemantauan Nasional SKDR"
      description="Pusat Data Surveilans Penyakit & Respon KLB Terkini"
      footer={
        <div className="flex w-full items-center justify-end gap-3">
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            onClick={onClose}
            style={{ borderRadius: 'var(--ttdk-radius-sm)' }}
          >
            Tutup
          </TtdkButton>
          <Link
            href={user ? '/dashboard' : '/login?redirect=%2Fdashboard'}
            onClick={onClose}
            className="ttdk-button"
            data-variant="primary"
            data-appearance="solid"
            data-size="sm"
            style={{ borderRadius: 'var(--ttdk-radius-sm)' }}
          >
            <span>{user ? 'Buka Dasbor SKDR' : 'Masuk untuk Lihat Data Live'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {user && live ? (
          <div
            className="grid grid-cols-2 gap-4 border p-4 text-center sm:grid-cols-4"
            style={{
              borderRadius: 'var(--ttdk-radius-sm)',
              borderColor: 'var(--ttdk-brand-200)',
              backgroundColor: 'var(--ttdk-brand-subtle)',
            }}
          >
            <div>
              <div className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>Provinsi Aktif</div>
              <div className="text-lg tabular-nums" style={{ fontWeight: 'var(--ttdk-font-weight-bold)', color: 'var(--ttdk-text-icon-primary)' }}>
                {nf(live.counts.provinces_with_data)} / {nf(live.counts.provinces_total)}
              </div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>Penyakit Terpantau</div>
              <div className="text-lg tabular-nums" style={{ fontWeight: 'var(--ttdk-font-weight-bold)', color: 'var(--ttdk-color-green-600)' }}>
                {nf(live.counts.diseases_with_data)} / {nf(live.counts.diseases_total)}
              </div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>Rekaman EBS</div>
              <div className="text-lg tabular-nums" style={{ fontWeight: 'var(--ttdk-font-weight-bold)', color: 'var(--ttdk-color-coral-600)' }}>
                {nf(live.counts.ebs_records)}
              </div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>Rekaman PE</div>
              <div className="text-lg tabular-nums" style={{ fontWeight: 'var(--ttdk-font-weight-bold)', color: 'var(--ttdk-brand-700)' }}>
                {nf(live.counts.pe_records)}
              </div>
            </div>
          </div>
        ) : null}

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4
              className="flex items-center gap-2 text-sm"
              style={{ fontWeight: 'var(--ttdk-font-weight-semibold)', color: 'var(--ttdk-text-icon-primary)' }}
            >
              <Activity className="h-4 w-4" style={{ color: 'var(--ttdk-brand-default)' }} />
              <span>{user ? 'Ringkasan Modul & Situasi Terkini' : 'Modul Analitik & Pelaporan SKDR'}</span>
            </h4>
            {loadingLive ? (
              <span className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
                Memuat data live...
              </span>
            ) : null}
          </div>

          {user && live?.top_provinces?.length ? (
            <div className="mb-4 space-y-2">
              {live.top_provinces.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-2 border bg-white p-3 text-xs sm:flex-row sm:items-center"
                  style={{ borderRadius: 'var(--ttdk-radius-sm)', borderColor: 'var(--ttdk-stroke-subtle)' }}
                >
                  <div>
                    <span className="text-sm" style={{ fontWeight: 'var(--ttdk-font-weight-semibold)', color: 'var(--ttdk-text-icon-primary)' }}>
                      {p.name}
                    </span>
                    <p className="mt-0.5" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
                      {nf(p.diseases)} penyakit tercatat
                    </p>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums" style={{ fontWeight: 'var(--ttdk-font-weight-semibold)' }}>
                    <span style={{ color: 'var(--ttdk-color-coral-600)' }}>EBS: {nf(p.ebs.cases)} kasus</span>
                    <span style={{ color: 'var(--ttdk-brand-700)' }}>PE: {nf(p.pe.cases)} kasus</span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {modules.map((m) => (
              <div
                key={m.name}
                className="border bg-white p-3.5 text-xs"
                style={{ borderRadius: 'var(--ttdk-radius-sm)', borderColor: 'var(--ttdk-stroke-subtle)' }}
              >
                <div style={{ fontWeight: 'var(--ttdk-font-weight-semibold)', color: 'var(--ttdk-text-icon-primary)' }}>
                  {m.name}
                </div>
                <p
                  className="mt-1"
                  style={{
                    fontWeight: 'var(--ttdk-font-weight-regular)',
                    lineHeight: 'var(--ttdk-line-height-body)',
                    color: 'var(--ttdk-text-icon-secondary)',
                  }}
                >
                  {m.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div
          className="flex items-start gap-3 border p-4 text-xs"
          style={{
            borderRadius: 'var(--ttdk-radius-sm)',
            borderColor: 'var(--ttdk-brand-200)',
            backgroundColor: 'var(--ttdk-brand-subtle)',
          }}
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0" style={{ color: 'var(--ttdk-brand-700)' }} />
          <div>
            <p style={{ fontWeight: 'var(--ttdk-font-weight-semibold)', color: 'var(--ttdk-brand-900)' }}>
              Akses Data Surveilans Terproteksi
            </p>
            <p className="mt-0.5" style={{ lineHeight: 'var(--ttdk-line-height-body)', color: 'var(--ttdk-text-icon-secondary)' }}>
              Data surveilans aktual, peta sebaran kabupaten/kota, serta pelaporan transaksi faskes dilindungi hak akses sesuai regulasi UU PDP. Silakan masuk melalui <strong>Akses SKDR</strong> untuk membuka dasbor lengkap.
            </p>
          </div>
        </div>
      </div>
    </TtdkModal>
  )
}

function PortalLoginModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter()
  const { user, login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await login(username.trim(), password)
      setIsSuccess(true)
      onClose()
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk. Periksa nama pengguna dan kata sandi.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <TtdkModal
      open={isOpen}
      onClose={onClose}
      size="md"
      title="Portal Akses SKDR"
      description="Sistem Kewaspadaan Dini & Respon"
    >
      {user ? (
        <div className="space-y-4 py-3 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center"
            style={{
              borderRadius: 'var(--ttdk-radius-md)',
              backgroundColor: 'var(--ttdk-color-green-200)',
              color: 'var(--ttdk-color-green-600)',
            }}
          >
            <CheckCircle className="h-7 w-7" />
          </div>
          <div>
            <TtdkText as="h4" size="md" weight="semibold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
              Anda Sudah Masuk
            </TtdkText>
            <p className="mt-1 text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
              Masuk sebagai <b>{user.full_name || user.username}</b> ({user.role_name}).
            </p>
          </div>
          <Link
            href="/dashboard"
            onClick={onClose}
            className="ttdk-button w-full"
            data-variant="primary"
            data-appearance="solid"
            data-size="md"
            style={{ borderRadius: 'var(--ttdk-radius-sm)' }}
          >
            <span>Buka Dasbor SKDR</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : isSuccess ? (
        <div className="space-y-3 py-6 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center"
            style={{
              borderRadius: 'var(--ttdk-radius-md)',
              backgroundColor: 'var(--ttdk-color-green-200)',
              color: 'var(--ttdk-color-green-600)',
            }}
          >
            <CheckCircle className="h-7 w-7" />
          </div>
          <TtdkText as="h4" size="lg" weight="semibold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
            Autentikasi Berhasil
          </TtdkText>
          <p className="text-xs" style={{ color: 'var(--ttdk-text-icon-secondary)' }}>
            Mengarahkan ke dashboard surveilans Anda...
          </p>
        </div>
      ) : (
        <form onSubmit={handleLogin} className="space-y-4">
          <TtdkInput
            label="Nama Pengguna / Email"
            type="text"
            required
            block
            size="md"
            rounded="md"
            value={username}
            onChange={(e: any) => setUsername(e?.target?.value ?? '')}
            placeholder="Nama pengguna atau email terdaftar"
            iconLeft={<User className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
          />

          <TtdkInput
            label="Kata Sandi"
            type="password"
            required
            block
            size="md"
            rounded="md"
            value={password}
            onChange={(e: any) => setPassword(e?.target?.value ?? '')}
            placeholder="••••••••"
            iconLeft={<Lock className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
          />

          {error ? (
            <TtdkAlert variant="danger" appearance="soft" rounded="md" description={error} />
          ) : null}

          <TtdkButton
            type="submit"
            variant="primary"
            appearance="solid"
            size="md"
            block
            loading={isLoading}
            style={{ borderRadius: 'var(--ttdk-radius-sm)' }}
          >
            <Key className="h-4 w-4" />
            <span>Masuk ke Sistem SKDR</span>
          </TtdkButton>

          <div className="pt-1 text-center">
            <a href="tel:1500915" className="text-xs hover:underline" style={{ fontWeight: 'var(--ttdk-font-weight-medium)', color: 'var(--ttdk-brand-strong)' }}>
              Lupa kata sandi? Hubungi Helpdesk Hello Titan (1500 915)
            </a>
          </div>
        </form>
      )}
    </TtdkModal>
  )
}

export default function LandingModals() {
  const [activeModal, setActiveModal] = useState<ModalType | null>(null)

  useEffect(() => {
    const onOpen = (e: Event) => {
      const customEvent = e as CustomEvent<ModalType>
      setActiveModal(customEvent.detail)
    }
    window.addEventListener('skdr:open-modal', onOpen)
    return () => window.removeEventListener('skdr:open-modal', onOpen)
  }, [])

  if (!activeModal) return null

  return (
    <>
      <PortalLoginModal isOpen={activeModal === 'portal'} onClose={() => setActiveModal(null)} />
      <DashboardModal isOpen={activeModal === 'dashboard'} onClose={() => setActiveModal(null)} />
      <FeatureDetailModal
        type={['ebs', 'klb', 'pe', 'respons'].includes(activeModal) ? activeModal : null}
        onClose={() => setActiveModal(null)}
      />
    </>
  )
}
