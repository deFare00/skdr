'use client'
// Wizard 4 Langkah Pemeriksaan LAB SLHS (36 field paritas penuh skdr.kemkes.go.id/form-slhs/add)
// 100% SATUSEHAT Design System (--ttdk-* tokens & Ttdk* components)
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  FlaskConical,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react'
import { TtdkAlert, TtdkBadge, TtdkButton, TtdkCard, TtdkChip, TtdkInput, ttdkToast as toast } from '@/components/ui/Satusehat'
import SearchSelect from '@/components/ui/SearchSelect'
import { SkeletonDetail } from '@/components/ui/Skeleton'
import { setBreadcrumbLeafLabel } from '@/components/layout/Breadcrumbs'
import { useAuth } from '@/lib/skdr-auth'
import { useGeo } from '@/lib/laporan/api'
import { peFetch } from '@/lib/pe-api'
import { KP_API, kpFetch, type KpSppg } from '@/lib/keracunan-mbg/api'
import {
  computeSlhsSummary,
  HASIL_ECOLI_OPTIONS,
  HASIL_KIMIA_OPTIONS,
  KATEGORI_UNIT_SLHS_OPTIONS,
  STATUS_UJI_OPTIONS,
  SUMBER_AIR_MBG_OPTIONS,
  type SlhsData,
  type SlhsRecord,
} from '@/lib/program-mbg/reference'

const STEPS = [
  { id: 's1', title: 'Pelapor & Pengambil', desc: 'A. Data Pelapor & B. Data Pengambil Sampel (field 1–10)' },
  { id: 's2', title: 'SPPG & Tanggal Lab', desc: 'C. Data SPPG & D. Tanggal Analisa Sampel (field 11–21)' },
  { id: 's3', title: 'Uji E-Coli & Kimia', desc: 'E. Pemeriksaan E-Coli & F. Cemaran Kimia + Rekomendasi Otomatis (field 22–36)' },
  { id: 's4', title: 'Tinjau & Kirim', desc: 'Periksa ringkasan hasil lab dan rekomendasi SLHS sebelum dikirim.' },
]

const CHEMICALS: { key: 'rhodamin' | 'methanyl' | 'boraks' | 'formalin'; label: string }[] = [
  { key: 'rhodamin', label: 'Rhodamin B' },
  { key: 'methanyl', label: 'Methanyl Yellow' },
  { key: 'boraks', label: 'Boraks' },
  { key: 'formalin', label: 'Formalin' },
]

const cellCls =
  'w-full min-w-0 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2.5 py-1.5 text-sm text-[var(--ttdk-text-icon-primary)] focus:border-[var(--ttdk-brand-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ttdk-brand-100)] disabled:bg-[var(--ttdk-bg-secondary-disabled)]'

function ToggleChips({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string | null | undefined
  options: readonly string[]
  disabled?: boolean
  onChange: (v: string | null) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((o) => {
        const on = value === o
        const neg = /Tidak Memenuhi|Tidak dilakukan/.test(o)
        return (
          <TtdkChip
            key={o}
            size="sm"
            rounded="md"
            variant={on ? (neg ? 'danger' : 'primary') : 'neutral'}
            appearance={on ? 'solid' : 'outline'}
            selected={on}
            disabled={disabled}
            label={o}
            onClick={() => !disabled && onChange(on ? null : o)}
          >
            {on && <Check className="h-3 w-3" strokeWidth={3} />}
          </TtdkChip>
        )
      })}
    </div>
  )
}

export default function SlhsWizard({ id, viewOnly = false }: { id: number | null; viewOnly?: boolean }) {
  const router = useRouter()
  const { can, user } = useAuth()
  const geo = useGeo()
  const editable = !viewOnly && can('pe_input')

  const [rec, setRec] = useState<SlhsRecord | null>(null)
  const [data, setData] = useState<SlhsData>({})
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [loadErr, setLoadErr] = useState<string | null>(null)

  // SPPG autocomplete
  const [sppgOpen, setSppgOpen] = useState(false)
  const [sppgList, setSppgList] = useState<KpSppg[]>([])
  const [sppgLoading, setSppgLoading] = useState(false)
  const sppgTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    geo.loadProvinces()
    if (!id) {
      setData({
        petugas_pelapor: user?.full_name || user?.username || 'Administrator',
        uji_makanan: 'Dilakukan',
        uji_air: 'Dilakukan',
        uji_alat: 'Dilakukan',
        uji_rhodamin: 'Dilakukan',
        uji_methanyl: 'Dilakukan',
        uji_boraks: 'Dilakukan',
        uji_formalin: 'Dilakukan',
      })
      return
    }
    let off = false
    setLoading(true)
    peFetch<{ data: SlhsRecord }>(`/api/v1/program-mbg/slhs/${id}`)
      .then((res) => {
        if (off) return
        setRec(res.data)
        setData(res.data.data || {})
      })
      .catch((e) => !off && setLoadErr(e instanceof Error ? e.message : String(e)))
      .finally(() => !off && setLoading(false))
    return () => {
      off = true
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setBreadcrumbLeafLabel(rec?.no_slhs || null)
    return () => setBreadcrumbLeafLabel(null)
  }, [rec?.no_slhs])

  useEffect(() => {
    if (data.provinsi_id) geo.loadKab(String(data.provinsi_id))
    if (data.kabkota_id) geo.loadKec(String(data.kabkota_id))
  }, [data.provinsi_id, data.kabkota_id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sppgOpen || !editable) return
    if (sppgTimer.current) clearTimeout(sppgTimer.current)
    sppgTimer.current = setTimeout(async () => {
      setSppgLoading(true)
      const qs = new URLSearchParams()
      if (data.nama_sppg?.trim()) qs.set('q', data.nama_sppg.trim())
      if (data.kabkota_id) qs.set('kabkota_id', String(data.kabkota_id))
      try {
        const j = await kpFetch<{ data: KpSppg[] }>(`${KP_API}-ref/sppg?${qs}`)
        setSppgList(j.data || [])
      } catch {
        setSppgList([])
      } finally {
        setSppgLoading(false)
      }
    }, 200)
    return () => {
      if (sppgTimer.current) clearTimeout(sppgTimer.current)
    }
  }, [sppgOpen, data.nama_sppg, data.kabkota_id, editable])

  const set = (patch: Partial<SlhsData>) => {
    if (!editable) return
    setData((prev) => ({ ...prev, ...patch }))
  }

  const summary = useMemo(() => computeSlhsSummary(data), [data])

  const errors = useMemo(() => {
    const out: { step: number; msg: string }[] = []
    if (!data.wilayah_id) out.push({ step: 0, msg: 'Wilayah pengambil sampel wajib dipilih' })
    if (!data.kecamatan) out.push({ step: 1, msg: 'Kecamatan SPPG wajib dipilih' })
    return out
  }, [data.wilayah_id, data.kecamatan])

  const saveRecord = async (submit: boolean, exitAfter = false) => {
    if (submit && errors.length > 0) {
      toast.error(errors[0].msg)
      setStepIdx(errors[0].step)
      return
    }
    setSaving(true)
    try {
      const targetId = rec?.id || id
      const res = targetId
        ? await peFetch<{ data: SlhsRecord }>(`/api/v1/program-mbg/slhs/${targetId}`, {
            method: 'PUT',
            body: { data, submit },
          })
        : await peFetch<{ data: SlhsRecord }>('/api/v1/program-mbg/slhs', {
            method: 'POST',
            body: { data, submit },
          })
      setRec(res.data)
      toast.success(submit ? `Pemeriksaan SLHS ${res.data.no_slhs} berhasil dikirim` : `Draf SLHS ${res.data.no_slhs} tersimpan`)
      if (submit || exitAfter) router.push('/program-mbg/lab-slhs')
      else if (!targetId) router.replace(`/program-mbg/lab-slhs/${res.data.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  if (loadErr) return <div className="w-full p-6"><TtdkAlert variant="danger" appearance="soft" title="Gagal memuat Pemeriksaan SLHS" description={loadErr} /></div>
  if (loading) return <SkeletonDetail />

  const katUnitOpts = KATEGORI_UNIT_SLHS_OPTIONS.map((x) => ({ value: x, label: x }))
  const sumberAirOpts = SUMBER_AIR_MBG_OPTIONS.map((x) => ({ value: x, label: x }))
  const ecoliOpts = HASIL_ECOLI_OPTIONS.map((x) => ({ value: x, label: x }))
  const reqDone = (data.wilayah_id ? 1 : 0) + (data.kecamatan ? 1 : 0)
  const pct = Math.round((reqDone / 2) * 100)

  return (
    <div className="w-full space-y-5 bg-page px-3 py-5 pb-24 sm:px-6 sm:py-6 md:pb-6 lg:px-8">
      <header className="skdr-section-head grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
        <div className="min-w-0 lg:col-span-7">
          <h1 className="skdr-section-title">Formulir Pemeriksaan LAB SLHS</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ttdk-text-icon-secondary)]">
            <span className="font-sans font-semibold tabular-nums text-[var(--ttdk-text-icon-primary)]">
              {rec ? `ID LAB SLHS: ${rec.no_slhs}` : 'Pemeriksaan baru (ID otomatis saat disimpan)'}
            </span>
            {rec && (
              <TtdkBadge variant={rec.status === 'dikirim' ? 'success' : 'warning'} appearance="soft" size="sm" rounded="full" dot>
                {rec.status === 'dikirim' ? 'Terkirim' : 'Draf'}
              </TtdkBadge>
            )}
            <TtdkBadge
              variant={summary.rekomendasi === 'Direkomendasikan' ? 'success' : summary.rekomendasi === 'Tidak Direkomendasikan' ? 'danger' : 'neutral'}
              appearance="soft"
              size="sm"
              rounded="full"
            >
              Rekomendasi: {summary.rekomendasi === '-' ? 'Belum dinilai' : summary.rekomendasi}
            </TtdkBadge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
          <Link href="/program-mbg/lab-slhs">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" iconLeft={<ArrowLeft className="h-3.5 w-3.5" />}>Daftar</TtdkButton>
          </Link>
          {rec && (
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" onClick={() => window.print()} iconLeft={<Printer className="h-3.5 w-3.5" />}>Cetak</TtdkButton>
          )}
          {rec && editable && (
            <Link href="/program-mbg/lab-slhs/baru">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" iconLeft={<FilePlus2 className="h-3.5 w-3.5" />}>Baru</TtdkButton>
            </Link>
          )}
          {editable && (
            <>
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" loading={saving} onClick={() => saveRecord(false, false)} iconLeft={<Save className="h-3.5 w-3.5" />}>
                Simpan
              </TtdkButton>
              <TtdkButton type="button" variant="primary" appearance="soft" size="sm" loading={saving} onClick={() => saveRecord(false, true)} iconLeft={<LogOut className="h-3.5 w-3.5" />}>
                Simpan &amp; Keluar
              </TtdkButton>
            </>
          )}
        </div>
      </header>

      {/* Stepper 4 Langkah solid SATUSEHAT */}
      <div className="skdr-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">Kemajuan Wajib</span>
            <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
              <span className="tabular-nums">{reqDone}/2 wajib terisi · {pct}%</span>
            </TtdkBadge>
          </div>
          <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">{STEPS[stepIdx].desc}</span>
        </div>
        <div className="my-2.5 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--ttdk-color-neutral-100)]">
            <div className="h-full rounded-full bg-[var(--ttdk-brand-default)] transition-[width] duration-300" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs font-bold tabular-nums text-[var(--ttdk-text-icon-secondary)]">{pct}%</span>
        </div>
        <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {STEPS.map((st, i) => {
            const active = i === stepIdx
            const stepErr = errors.some((e) => e.step === i)
            return (
              <li key={st.id}>
                <button
                  type="button"
                  onClick={() => setStepIdx(i)}
                  className={`flex w-full items-center gap-2 rounded-[var(--ttdk-radius-md)] border px-3 py-2 text-left text-xs transition ${
                    active
                      ? 'border-[var(--ttdk-brand-300)] bg-[var(--ttdk-brand-subtle)] font-bold text-[var(--ttdk-brand-700)]'
                      : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] font-medium text-[var(--ttdk-text-icon-primary)] hover:bg-[var(--ttdk-bg-base-secondary)]'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      !stepErr && (i < stepIdx || (i < 2 && reqDone === 2))
                        ? 'bg-[var(--ttdk-color-green-500)] text-[var(--ttdk-text-icon-stay-white)]'
                        : active
                          ? 'bg-[var(--ttdk-brand-default)] text-[var(--ttdk-text-icon-stay-white)]'
                          : 'bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]'
                    }`}
                  >
                    {!stepErr && i < stepIdx ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="truncate">{st.title}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-9">
          {stepIdx === 0 && (
            <>
              <TtdkCard variant="bordered" size="md" rounded="md" title="A. Data Pelapor" subtitle="Informasi otomatis & kontak pelapor pemeriksaan SLHS.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">No. SLHS</label>
                    <div className="flex min-h-[36px] items-center rounded-[var(--ttdk-radius-input-lg)] border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-secondary-disabled)] px-3 text-xs text-[var(--ttdk-text-icon-secondary)]">
                      {rec?.no_slhs || 'Generate Otomatis'}
                    </div>
                  </div>
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Tanggal Pelaporan</label>
                    <div className="flex min-h-[36px] items-center rounded-[var(--ttdk-radius-input-lg)] border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-secondary-disabled)] px-3 text-xs text-[var(--ttdk-text-icon-secondary)]">
                      {data.tgl_pelaporan || 'Otomatis saat disimpan'}
                    </div>
                  </div>
                  <TtdkInput size="sm" rounded="lg" block label="Petugas Pelapor" disabled={!editable} value={data.petugas_pelapor || ''} onChange={(e: any) => set({ petugas_pelapor: e.target.value })} />
                  <TtdkInput size="sm" rounded="lg" block type="tel" label="HP Pelapor" optional disabled={!editable} value={data.hp_pelapor || ''} placeholder="08xx…" onChange={(e: any) => set({ hp_pelapor: e.target.value })} />
                  <div className="sm:col-span-2">
                    <TtdkInput size="sm" rounded="lg" block type="email" label="Email Pelapor" optional disabled={!editable} value={data.email_pelapor || ''} placeholder="email@instansi.go.id" onChange={(e: any) => set({ email_pelapor: e.target.value })} />
                  </div>
                </div>
              </TtdkCard>

              <TtdkCard variant="bordered" size="md" rounded="md" title="B. Data Pengambil Sampel" subtitle="Instansi dan petugas pengambil sampel laboratorium.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Kategori Unit <span className="ttdk-form-optional">(Opsional)</span></label>
                    <SearchSelect options={katUnitOpts} value={data.kategori_unit || null} disabled={!editable} placeholder="Pilih kategori unit (8 opsi)…" onChange={(v) => set({ kategori_unit: v })} />
                  </div>
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Wilayah <span className="ttdk-form-required">*</span></label>
                    <SearchSelect
                      options={geo.provinces || []}
                      value={data.wilayah_id ? String(data.wilayah_id) : null}
                      disabled={!editable}
                      placeholder="Cari dari 38 provinsi…"
                      onOpen={geo.loadProvinces}
                      onChange={(v, o) => set({ wilayah_id: v ? Number(v) : null, wilayah_nama: o?.label || null })}
                    />
                  </div>
                  <TtdkInput size="sm" rounded="lg" block label="Petugas Pengambil Sampel" optional disabled={!editable} value={data.pengambil_nama || ''} onChange={(e: any) => set({ pengambil_nama: e.target.value })} />
                  <TtdkInput size="sm" rounded="lg" block type="tel" label="HP Pengambil Sampel" optional disabled={!editable} value={data.pengambil_hp || ''} placeholder="08xx…" onChange={(e: any) => set({ pengambil_hp: e.target.value })} />
                  <div className="sm:col-span-2">
                    <TtdkInput size="sm" rounded="lg" block type="email" label="Email Pengambil Sampel" optional disabled={!editable} value={data.pengambil_email || ''} placeholder="email@…" onChange={(e: any) => set({ pengambil_email: e.target.value })} />
                  </div>
                </div>
              </TtdkCard>
            </>
          )}

          {stepIdx === 1 && (
            <>
              <TtdkCard variant="bordered" size="md" rounded="md" title="C. Data SPPG" subtitle="Pilih lokasi dan cari SPPG terdaftar (Yayasan & Kode SPPG otomatis terisi).">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Provinsi</label>
                    <SearchSelect
                      options={geo.provinces || []}
                      value={data.provinsi_id ? String(data.provinsi_id) : null}
                      disabled={!editable}
                      placeholder="Cari provinsi…"
                      onOpen={geo.loadProvinces}
                      onChange={(v, o) => set({ provinsi_id: v ? Number(v) : null, provinsi_nama: o?.label || null, kabkota_id: null, kabkota_nama: null, kecamatan: null, kecamatan_nama: null })}
                    />
                  </div>
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Kab / Kota</label>
                    <SearchSelect
                      options={geo.kab[data.provinsi_id ? String(data.provinsi_id) : 'all'] || []}
                      value={data.kabkota_id ? String(data.kabkota_id) : null}
                      disabled={!editable}
                      placeholder="Cari kab/kota…"
                      onOpen={() => geo.loadKab(data.provinsi_id ? String(data.provinsi_id) : 'all')}
                      onChange={(v, o) =>
                        set({
                          provinsi_id: data.provinsi_id || (o && 'province_id' in o ? Number((o as any).province_id) : null),
                          kabkota_id: v ? Number(v) : null,
                          kabkota_nama: o?.label || null,
                          kecamatan: null,
                          kecamatan_nama: null,
                        })
                      }
                    />
                  </div>
                  <div className="ttdk-form-item">
                    <label className="ttdk-form-label">Kecamatan <span className="ttdk-form-required">*</span></label>
                    <SearchSelect
                      options={data.kabkota_id ? geo.kec[String(data.kabkota_id)] || [] : []}
                      disabled={!editable || !data.kabkota_id}
                      disabledHint="Pilih Kab/Kota dulu"
                      value={data.kecamatan || null}
                      placeholder="Cari kecamatan…"
                      onOpen={() => data.kabkota_id && geo.loadKec(String(data.kabkota_id))}
                      onChange={(v, o) => set({ kecamatan: v, kecamatan_nama: o?.label || v })}
                    />
                  </div>
                  <TtdkInput size="sm" rounded="lg" block label="Desa / Kelurahan" optional disabled={!editable} value={data.desa || ''} onChange={(e: any) => set({ desa: e.target.value })} />

                  <div className="ttdk-form-item relative sm:col-span-2">
                    <TtdkInput
                      size="sm"
                      rounded="lg"
                      block
                      label="Nama SPPG (Pencarian Cepat)"
                      optional
                      iconLeft={<Search className="h-3.5 w-3.5" />}
                      disabled={!editable}
                      value={data.nama_sppg || ''}
                      placeholder="Ketik untuk mencari SPPG terdaftar — Yayasan & Kode SPPG terisi otomatis…"
                      onFocus={() => setSppgOpen(true)}
                      onBlur={() => setTimeout(() => setSppgOpen(false), 160)}
                      onChange={(e: any) => {
                        set({ nama_sppg: e.target.value })
                        setSppgOpen(true)
                      }}
                    />
                    {sppgOpen && editable && (sppgLoading || sppgList.length > 0) && (
                      <ul
                        style={{ boxShadow: 'var(--ttdk-shadow-md)' }}
                        className="absolute z-40 mt-1 max-h-56 w-full overflow-auto rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] py-1 text-xs"
                      >
                        {sppgLoading && <li className="flex items-center gap-1.5 px-3 py-2 text-[var(--ttdk-text-icon-disabled)]"><Loader2 className="h-3 w-3 animate-spin" /> Mencari SPPG…</li>}
                        {sppgList.map((s) => (
                          <li key={s.nama}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                set({
                                  nama_sppg: s.nama,
                                  yayasan_sppg: s.yayasan || data.yayasan_sppg || '',
                                  kode_sppg: s.kode || data.kode_sppg || '',
                                })
                                setSppgOpen(false)
                              }}
                              className="block w-full px-3 py-2 text-left hover:bg-[var(--ttdk-brand-subtle)]/50"
                            >
                              <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">{s.nama}</span>
                              <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{[s.yayasan, s.kode].filter(Boolean).join(' · ')}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <TtdkInput size="sm" rounded="lg" block label="Yayasan SPPG" optional disabled={!editable} value={data.yayasan_sppg || ''} onChange={(e: any) => set({ yayasan_sppg: e.target.value })} />
                  <TtdkInput size="sm" rounded="lg" block label="Kode SPPG" optional disabled={!editable} value={data.kode_sppg || ''} onChange={(e: any) => set({ kode_sppg: e.target.value })} />
                </div>
              </TtdkCard>

              <TtdkCard variant="bordered" size="md" rounded="md" title="D. Tanggal Analisa Sampel" subtitle="Rekam alur waktu pengambilan hingga pengiriman hasil ke Dinas Kesehatan.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TtdkInput type="date" size="sm" rounded="lg" block label="Tanggal Pengambilan Sampel" optional disabled={!editable} value={data.tgl_ambil || ''} onChange={(e: any) => set({ tgl_ambil: e.target.value })} />
                  <TtdkInput type="date" size="sm" rounded="lg" block label="Tanggal Pemeriksaan" optional disabled={!editable} value={data.tgl_periksa || ''} onChange={(e: any) => set({ tgl_periksa: e.target.value })} />
                  <TtdkInput type="date" size="sm" rounded="lg" block label="Tanggal Selesai Pemeriksaan" optional disabled={!editable} value={data.tgl_selesai || ''} onChange={(e: any) => set({ tgl_selesai: e.target.value })} />
                  <TtdkInput type="date" size="sm" rounded="lg" block label="Tanggal Pengiriman Hasil ke Dinkes" optional disabled={!editable} value={data.tgl_kirim_dinkes || ''} onChange={(e: any) => set({ tgl_kirim_dinkes: e.target.value })} />
                </div>
              </TtdkCard>
            </>
          )}

          {stepIdx === 2 && (
            <>
              <TtdkCard variant="bordered" size="md" rounded="md" title="E. Jenis & Hasil Pemeriksaan E-Coli" subtitle="Pilih status pengujian, lalu tambahkan sampel makanan, sumber air, dan usap alat makan.">
                <div className="space-y-5">
                  {/* 22-23: Uji Makanan */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ttdk-text-icon-primary)]">1. Uji Makanan (E-Coli)</span>
                      <ToggleChips value={data.uji_makanan} options={STATUS_UJI_OPTIONS} disabled={!editable} onChange={(v) => set({ uji_makanan: v })} />
                    </div>
                    {data.uji_makanan === 'Dilakukan' && (
                      <div className="space-y-2 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] p-3">
                        {(data.sample_makanan || []).map((row, idx) => (
                          <div key={row.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px_36px]">
                            <input
                              className={cellCls}
                              disabled={!editable}
                              placeholder="Nama sampel makanan (mis. Nasi Putih, Ayam Semur)…"
                              value={row.nama}
                              onChange={(e) => {
                                const next = [...(data.sample_makanan || [])]
                                next[idx] = { ...next[idx], nama: e.target.value }
                                set({ sample_makanan: next })
                              }}
                            />
                            <SearchSelect
                              options={ecoliOpts}
                              value={row.hasil || null}
                              disabled={!editable}
                              placeholder="Hasil uji…"
                              onChange={(v) => {
                                const next = [...(data.sample_makanan || [])]
                                next[idx] = { ...next[idx], hasil: v || '' }
                                set({ sample_makanan: next })
                              }}
                            />
                            {editable && (
                              <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly onClick={() => set({ sample_makanan: (data.sample_makanan || []).filter((_, n) => n !== idx) })}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </TtdkButton>
                            )}
                          </div>
                        ))}
                        {editable && (
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="outline"
                            size="sm"
                            onClick={() => set({ sample_makanan: [...(data.sample_makanan || []), { id: `m${Date.now()}`, nama: '', hasil: '' }] })}
                            iconLeft={<Plus className="h-3.5 w-3.5" />}
                          >
                            Tambah Sampel Makanan
                          </TtdkButton>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 24-25: Pengujian Air */}
                  <div className="space-y-2.5 border-t border-[var(--ttdk-stroke-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ttdk-text-icon-primary)]">2. Pengujian Air (E-Coli)</span>
                      <ToggleChips value={data.uji_air} options={STATUS_UJI_OPTIONS} disabled={!editable} onChange={(v) => set({ uji_air: v })} />
                    </div>
                    {data.uji_air === 'Dilakukan' && (
                      <div className="space-y-2 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] p-3">
                        {(data.sample_air || []).map((row, idx) => (
                          <div key={row.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px_36px]">
                            <SearchSelect
                              options={sumberAirOpts}
                              value={row.sumber || null}
                              disabled={!editable}
                              placeholder="Pilih sumber air…"
                              onChange={(v) => {
                                const next = [...(data.sample_air || [])]
                                next[idx] = { ...next[idx], sumber: v || '' }
                                set({ sample_air: next })
                              }}
                            />
                            <SearchSelect
                              options={ecoliOpts}
                              value={row.hasil || null}
                              disabled={!editable}
                              placeholder="Hasil uji…"
                              onChange={(v) => {
                                const next = [...(data.sample_air || [])]
                                next[idx] = { ...next[idx], hasil: v || '' }
                                set({ sample_air: next })
                              }}
                            />
                            {editable && (
                              <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly onClick={() => set({ sample_air: (data.sample_air || []).filter((_, n) => n !== idx) })}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </TtdkButton>
                            )}
                          </div>
                        ))}
                        {editable && (
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="outline"
                            size="sm"
                            onClick={() => set({ sample_air: [...(data.sample_air || []), { id: `a${Date.now()}`, sumber: '', hasil: '' }] })}
                            iconLeft={<Plus className="h-3.5 w-3.5" />}
                          >
                            Tambah Sampel Sumber Air
                          </TtdkButton>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 26-27: Usap Alat Makan */}
                  <div className="space-y-2.5 border-t border-[var(--ttdk-stroke-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ttdk-text-icon-primary)]">3. Pengujian Usap / Alat Makan</span>
                      <ToggleChips value={data.uji_alat} options={STATUS_UJI_OPTIONS} disabled={!editable} onChange={(v) => set({ uji_alat: v })} />
                    </div>
                    {data.uji_alat === 'Dilakukan' && (
                      <div className="space-y-2 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] p-3">
                        {(data.sample_alat || []).map((row, idx) => (
                          <div key={row.id || idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px_36px]">
                            <input
                              className={cellCls}
                              disabled={!editable}
                              placeholder="Nama alat makan (mis. Food Tray Stainless, Sendok)…"
                              value={row.alat}
                              onChange={(e) => {
                                const next = [...(data.sample_alat || [])]
                                next[idx] = { ...next[idx], alat: e.target.value }
                                set({ sample_alat: next })
                              }}
                            />
                            <SearchSelect
                              options={ecoliOpts}
                              value={row.hasil || null}
                              disabled={!editable}
                              placeholder="Hasil uji…"
                              onChange={(v) => {
                                const next = [...(data.sample_alat || [])]
                                next[idx] = { ...next[idx], hasil: v || '' }
                                set({ sample_alat: next })
                              }}
                            />
                            {editable && (
                              <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly onClick={() => set({ sample_alat: (data.sample_alat || []).filter((_, n) => n !== idx) })}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </TtdkButton>
                            )}
                          </div>
                        ))}
                        {editable && (
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="outline"
                            size="sm"
                            onClick={() => set({ sample_alat: [...(data.sample_alat || []), { id: `u${Date.now()}`, alat: '', hasil: '' }] })}
                            iconLeft={<Plus className="h-3.5 w-3.5" />}
                          >
                            Tambah Sampel Alat Makan
                          </TtdkButton>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </TtdkCard>

              <TtdkCard variant="bordered" size="md" rounded="md" title="F. Jenis & Hasil Pemeriksaan Cemaran Kimia" subtitle="Hasil pengujian muncul otomatis ketika parameter dipilih 'Dilakukan'.">
                <div className="divide-y divide-[var(--ttdk-stroke-subtle)]">
                  {CHEMICALS.map((c) => {
                    const ujiKey = `uji_${c.key}` as keyof SlhsData
                    const hasilKey = `hasil_${c.key}` as keyof SlhsData
                    const ujiVal = data[ujiKey] as string | null | undefined
                    const hasilVal = data[hasilKey] as string | null | undefined
                    return (
                      <div key={c.key} className="space-y-2 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--ttdk-text-icon-primary)]">Pengujian {c.label}</span>
                          <ToggleChips
                            value={ujiVal}
                            options={STATUS_UJI_OPTIONS}
                            disabled={!editable}
                            onChange={(v) => set({ [ujiKey]: v, ...(v !== 'Dilakukan' ? { [hasilKey]: null } : {}) })}
                          />
                        </div>
                        {ujiVal === 'Dilakukan' && (
                          <div className="border-l-2 border-[var(--ttdk-brand-200)] pl-3">
                            <p className="mb-1 text-[11px] font-medium text-[var(--ttdk-text-icon-secondary)]">Hasil Pengujian {c.label}</p>
                            <ToggleChips value={hasilVal} options={HASIL_KIMIA_OPTIONS} disabled={!editable} onChange={(v) => set({ [hasilKey]: v })} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </TtdkCard>

              <TtdkAlert
                variant={summary.rekomendasi === 'Direkomendasikan' ? 'success' : summary.rekomendasi === 'Tidak Direkomendasikan' ? 'danger' : 'info'}
                appearance="soft"
                rounded="md"
                title={`36. Rekomendasi SLHS Otomatis: ${summary.rekomendasi === '-' ? 'Menunggu Hasil Pengujian' : summary.rekomendasi}`}
                description={
                  summary.rekomendasi === 'Direkomendasikan'
                    ? `Seluruh ${summary.memenuhiCount} parameter uji memenuhi standar / tidak memiliki faktor risiko.`
                    : summary.rekomendasi === 'Tidak Direkomendasikan'
                      ? `Terdapat ${summary.tidakMemenuhiCount} parameter tidak memenuhi standar — SPPG memerlukan perbaikan sanitasi sebelum penerbitan SLHS.`
                      : 'Lengkapi hasil uji E-Coli atau Cemaran Kimia untuk menampilkan rekomendasi otomatis.'
                }
              />
            </>
          )}

          {stepIdx === 3 && (
            <div className="space-y-4">
              {errors.length > 0 ? (
                <TtdkAlert variant="warning" appearance="soft" rounded="md" title={`${errors.length} isian wajib belum lengkap`}>
                  <ul className="mt-1 space-y-1 text-xs">
                    {errors.map((e, i) => (
                      <li key={i}>
                        <button type="button" onClick={() => setStepIdx(e.step)} className="font-semibold underline">
                          • {e.msg}
                        </button>
                      </li>
                    ))}
                  </ul>
                </TtdkAlert>
              ) : (
                <TtdkAlert variant="success" appearance="soft" rounded="md" title="Semua isian wajib lengkap — Pemeriksaan LAB SLHS siap dikirim." />
              )}

              <TtdkCard
                variant="bordered"
                size="md"
                rounded="md"
                title="Ringkasan Data Pemeriksaan SLHS"
                extra={editable ? <TtdkButton type="button" variant="primary" appearance="ghost" size="sm" onClick={() => setStepIdx(0)} iconLeft={<Pencil className="h-3 w-3" />}>Ubah</TtdkButton> : undefined}
              >
                <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-xs sm:grid-cols-2">
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">Pengambil Sampel</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{data.pengambil_nama || '—'} ({data.kategori_unit || '—'} · {data.wilayah_nama || '—'})</dd></div>
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">SPPG &amp; Yayasan</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{data.nama_sppg || '—'}{data.yayasan_sppg ? ` · ${data.yayasan_sppg}` : ''}</dd></div>
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">Lokasi SPPG</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{[data.desa, data.kecamatan_nama || data.kecamatan, data.kabkota_nama, data.provinsi_nama].filter(Boolean).join(', ') || '—'}</dd></div>
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">Jadwal Analisa</dt><dd className="text-[var(--ttdk-text-icon-primary)]">Ambil: {data.tgl_ambil || '—'} · Periksa: {data.tgl_periksa || '—'} · Selesai: {data.tgl_selesai || '—'}</dd></div>
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">Ringkasan Uji Lab</dt><dd className="text-[var(--ttdk-text-icon-primary)]">{summary.totalUjiDilakukan} parameter dinilai ({summary.memenuhiCount} memenuhi · {summary.tidakMemenuhiCount} tidak memenuhi)</dd></div>
                  <div><dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">Rekomendasi SLHS</dt><dd className="font-bold text-[var(--ttdk-brand-strong)]">{summary.rekomendasi}</dd></div>
                </dl>
              </TtdkCard>
            </div>
          )}

          {/* Bottom step nav */}
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]/95 px-3 py-2.5 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" disabled={stepIdx === 0} onClick={() => setStepIdx((s) => s - 1)} iconLeft={<ArrowLeft className="h-4 w-4" />}>
              Sebelumnya
            </TtdkButton>
            {stepIdx < STEPS.length - 1 ? (
              <TtdkButton type="button" variant="primary" size="sm" onClick={() => setStepIdx((s) => s + 1)} iconRight={<ArrowRight className="h-4 w-4" />}>
                {stepIdx === STEPS.length - 2 ? 'Tinjau' : 'Berikutnya'}
              </TtdkButton>
            ) : (
              <TtdkButton type="button" variant="primary" size="sm" disabled={!editable || saving} loading={saving} onClick={() => saveRecord(true, true)} iconLeft={<Send className="h-4 w-4" />}>
                Kirim Pemeriksaan SLHS
              </TtdkButton>
            )}
          </div>
        </div>

        {/* Right Sidebar Live Summary */}
        <aside className="space-y-4 xl:col-span-3">
          <TtdkCard variant="bordered" size="sm" rounded="md">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              <FlaskConical className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Ringkasan Uji SLHS
            </div>
            <dl className="space-y-1.5 text-xs text-[var(--ttdk-text-icon-secondary)]">
              <div className="flex justify-between gap-2"><dt>Status Lab</dt><dd className="font-semibold text-[var(--ttdk-text-icon-primary)]">{summary.statusLab}</dd></div>
              <div className="flex justify-between gap-2"><dt>Parameter Dinilai</dt><dd className="font-semibold tabular-nums text-[var(--ttdk-text-icon-primary)]">{summary.totalUjiDilakukan}</dd></div>
              <div className="flex justify-between gap-2"><dt>Memenuhi Standar</dt><dd className="font-semibold tabular-nums text-[var(--ttdk-color-green-600)]">{summary.memenuhiCount}</dd></div>
              <div className="flex justify-between gap-2"><dt>Tidak Memenuhi</dt><dd className="font-semibold tabular-nums text-[var(--ttdk-text-icon-status-error-strong)]">{summary.tidakMemenuhiCount}</dd></div>
              <div className="flex justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-1.5">
                <dt>Rekomendasi</dt>
                <dd className="font-bold text-[var(--ttdk-brand-strong)]">{summary.rekomendasi}</dd>
              </div>
            </dl>
          </TtdkCard>

          <TtdkCard variant="bordered" size="sm" rounded="md">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              <ClipboardList className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Info SPPG
            </div>
            <p className="text-xs font-semibold text-[var(--ttdk-text-icon-primary)]">{data.nama_sppg || 'Belum dipilih'}</p>
            {data.yayasan_sppg && <p className="mt-0.5 text-[11px] text-[var(--ttdk-text-icon-secondary)]">{data.yayasan_sppg}</p>}
            {data.kode_sppg && <p className="mt-0.5 font-mono text-[11px] text-[var(--ttdk-text-icon-disabled)]">{data.kode_sppg}</p>}
          </TtdkCard>
        </aside>
      </div>
    </div>
  )
}
