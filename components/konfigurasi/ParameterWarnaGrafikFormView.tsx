'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Calendar, Loader2, Save, User } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import {
  TtdkAlert,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkInputNumber,
  TtdkRadio,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'
import { type TriStateChoice } from '@/lib/parameter-penyakit'
import {
  clampByte,
  formatRgbLabel,
  loadWarnaGrafikRows,
  parseHexToRgb,
  rgbToHex,
  saveWarnaGrafikRows,
  type WarnaGrafikRow,
} from '@/lib/parameter-warna-grafik'

interface FormState {
  warna: string
  r: number | null
  g: number | null
  b: number | null
  aktif_status: TriStateChoice
}

type FieldErrors = Partial<Record<'warna' | 'rgb', string>>

const EMPTY_FORM: FormState = {
  warna: '#16B3AC',
  r: 22,
  g: 179,
  b: 172,
  aktif_status: 'ya',
}

const AKTIF_OPTIONS: { label: string; value: TriStateChoice }[] = [
  { label: 'Ya', value: 'ya' },
  { label: 'Tidak', value: 'tidak' },
  { label: '-', value: '-' },
]

function formatCreatedAt(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ParameterWarnaGrafikFormView({ mode }: { mode: 'create' | 'edit' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()
  const editCode = (searchParams.get('code') || '').trim()

  const [rows, setRows] = useState<WarnaGrafikRow[]>([])
  const [editingRow, setEditingRow] = useState<WarnaGrafikRow | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(null)

    loadWarnaGrafikRows(false)
      .then((loaded) => {
        if (!active) return
        setRows(loaded)

        if (mode === 'edit') {
          const found = loaded.find(
            (r) =>
              r.id.toLowerCase() === editCode.toLowerCase() ||
              r.warna.toLowerCase() === editCode.toLowerCase()
          )
          if (!found) {
            setLoadError(`Data Warna Grafik Dashboard "${editCode || '—'}" tidak ditemukan.`)
            return
          }
          setEditingRow(found)
          setForm({
            warna: found.warna,
            r: found.r,
            g: found.g,
            b: found.b,
            aktif_status: found.aktif_status,
          })
        } else {
          setEditingRow(null)
          setForm(EMPTY_FORM)
        }
      })
      .catch((err) => {
        if (!active) return
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Data parameter Warna Grafik Dashboard belum berhasil dimuat.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [editCode, mode])

  const clearFieldError = (key: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleHexChange = (rawVal: string) => {
    clearFieldError('warna')
    clearFieldError('rgb')
    const parsed = parseHexToRgb(rawVal)
    if (parsed) {
      setForm((f) => ({
        ...f,
        warna: rawVal,
        r: parsed.r,
        g: parsed.g,
        b: parsed.b,
      }))
    } else {
      setForm((f) => ({ ...f, warna: rawVal }))
    }
  }

  const handleColorPickerChange = (hexVal: string) => {
    const parsed = parseHexToRgb(hexVal)
    if (!parsed) return
    clearFieldError('warna')
    clearFieldError('rgb')
    setForm((f) => ({
      ...f,
      warna: parsed.hex,
      r: parsed.r,
      g: parsed.g,
      b: parsed.b,
    }))
  }

  const handleRgbChannelChange = (channel: 'r' | 'g' | 'b', val: number | null | undefined) => {
    clearFieldError('warna')
    clearFieldError('rgb')
    setForm((prev) => {
      const next = { ...prev, [channel]: val ?? null }
      if (next.r !== null && next.g !== null && next.b !== null) {
        next.warna = rgbToHex(next.r, next.g, next.b)
      }
      return next
    })
  }

  const handleBack = () => {
    router.push('/konfigurasi/parameter/umum/warna-grafik-dashboard-2')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const nextErrors: FieldErrors = {}

    const parsedHex = parseHexToRgb(form.warna)
    if (!form.warna.trim()) {
      nextErrors.warna = 'Warna (Hex) wajib diisi.'
    } else if (!parsedHex) {
      nextErrors.warna = 'Format kode warna tidak valid. Gunakan format Hex 6 digit (contoh: #16B3AC).'
    }

    if (
      form.r === null ||
      form.g === null ||
      form.b === null ||
      form.r < 0 ||
      form.r > 255 ||
      form.g < 0 ||
      form.g > 255 ||
      form.b < 0 ||
      form.b > 255
    ) {
      nextErrors.rgb = 'Nilai R, G, dan B harus berada di rentang 0 sampai 255.'
    }

    const finalHex = parsedHex
      ? parsedHex.hex
      : rgbToHex(form.r ?? 0, form.g ?? 0, form.b ?? 0)

    const duplicate = rows.find(
      (r) => r.warna.toLowerCase() === finalHex.toLowerCase() && r.id !== editingRow?.id
    )
    if (duplicate) {
      nextErrors.warna = `Warna "${finalHex}" sudah terdaftar.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setFormError('Mohon periksa kembali isian warna yang ditandai sebelum menyimpan.')
      return
    }

    const nextUrut = editingRow
      ? editingRow.urut
      : rows.reduce((max, r) => Math.max(max, r.urut), 0) + 1

    const actor = user?.full_name || user?.username || 'Administrator'

    const record: WarnaGrafikRow = {
      id: editingRow ? editingRow.id : finalHex,
      warna: finalHex,
      r: clampByte(parsedHex ? parsedHex.r : form.r ?? 0),
      g: clampByte(parsedHex ? parsedHex.g : form.g ?? 0),
      b: clampByte(parsedHex ? parsedHex.b : form.b ?? 0),
      aktif: form.aktif_status === 'ya',
      aktif_status: form.aktif_status,
      urut: nextUrut,
      created_by: editingRow?.created_by || actor,
      created_at: editingRow?.created_at || new Date().toISOString(),
    }

    const nextRows =
      mode === 'edit' && editingRow
        ? rows.map((r) => (r.id === editingRow.id ? record : r))
        : [...rows, record]

    setSaving(true)
    try {
      await saveWarnaGrafikRows(nextRows)
      ttdkToast.success(
        mode === 'edit'
          ? `Warna Grafik ${finalHex} berhasil diperbarui.`
          : `Warna Grafik ${finalHex} berhasil ditambahkan.`
      )
      router.push(
        `/konfigurasi/parameter/umum/warna-grafik-dashboard-2?highlight=${encodeURIComponent(
          record.id
        )}`
      )
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Perubahan belum berhasil disimpan. Periksa hak akses Tata Kelola Anda.'
      setFormError(msg)
      ttdkToast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const previewParsed = parseHexToRgb(form.warna)
  const previewHex = previewParsed
    ? previewParsed.hex
    : rgbToHex(form.r ?? 22, form.g ?? 179, form.b ?? 172)
  const previewR = previewParsed ? previewParsed.r : clampByte(form.r ?? 22)
  const previewG = previewParsed ? previewParsed.g : clampByte(form.g ?? 179)
  const previewB = previewParsed ? previewParsed.b : clampByte(form.b ?? 172)

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-warna-grafik-form-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum · Warna Grafik Dashboard 2"
        title={
          mode === 'edit'
            ? `Edit Warna Grafik Dashboard 2${editingRow ? ` (${editingRow.warna})` : ''}`
            : 'Tambah Warna Grafik Dashboard 2'
        }
        subtitle="Atur palet warna standar (Hex & RGB) yang digunakan pada visualisasi grafik dashboard SKDR."
        actions={
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={handleBack}
            data-testid="warna-grafik-back-btn"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Kembali ke Daftar
          </TtdkButton>
        }
      />

      {loading ? (
        <TtdkCard variant="bordered" rounded="md" className="bg-white">
          <div className="flex items-center justify-center gap-3 py-16">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ttdk-brand-strong)]" />
            <TtdkText
              as="span"
              size="sm"
              weight="medium"
              className="text-[var(--ttdk-text-icon-secondary)]"
            >
              Memuat formulir Warna Grafik Dashboard...
            </TtdkText>
          </div>
        </TtdkCard>
      ) : loadError ? (
        <div className="space-y-4">
          <TtdkAlert
            variant="danger"
            appearance="soft"
            rounded="md"
            title="Data Belum Berhasil Dimuat"
            description={loadError}
          />
          <div>
            <TtdkButton
              type="button"
              variant="primary"
              appearance="outline"
              size="md"
              rounded="lg"
              onClick={handleBack}
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Kembali ke Tabel Warna Grafik
            </TtdkButton>
          </div>
        </div>
      ) : (
        <TtdkCard variant="bordered" rounded="md" className="bg-white">
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {formError && (
              <TtdkAlert
                variant="danger"
                appearance="soft"
                rounded="md"
                title="Validasi Formulir"
                description={formError}
              />
            )}

            <section className="space-y-5">
              <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-2.5">
                <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                  Data Warna Standar Depkes
                </TtdkText>
                <TtdkText
                  as="p"
                  size="xs"
                  className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]"
                >
                  Pilih warna melalui pemilih warna, masukkan kode Hex, atau atur nilai R, G, B (0–255) secara otomatis tersinkronisasi.
                </TtdkText>
              </div>

              {/* Live Color Preview Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--ttdk-radius-sm,8px)] border border-[var(--ttdk-stroke-subtle)] bg-[#f7f8f9] px-4 py-3">
                <div className="flex items-center gap-3.5">
                  <label
                    className="relative flex h-11 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-black/15 shadow-2xs transition hover:scale-[1.02]"
                    style={{ backgroundColor: previewHex }}
                    title="Klik untuk memilih warna"
                  >
                    <input
                      type="color"
                      aria-label="Pemilih warna"
                      value={previewHex}
                      onChange={(e) => handleColorPickerChange(e.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <div>
                    <div className="text-xs font-semibold text-[var(--ttdk-text-icon-secondary)]">
                      Pratinjau Warna Grafik
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-sm font-bold text-[#141313]">
                      <span>{previewHex}</span>
                      <span className="text-[var(--ttdk-stroke-strong)]">·</span>
                      <span className="text-xs font-semibold text-[var(--ttdk-text-icon-secondary)]">
                        {formatRgbLabel(previewR, previewG, previewB)}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[var(--ttdk-text-icon-secondary)]">
                  Klik kotak warna untuk membuka pemilih warna
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Hex Color Input */}
                <TtdkInput
                  label="Warna"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: #FF0000 atau #16B3AC"
                  helperText="Kode warna Hex 6 digit (otomatis memperbarui nilai RGB)"
                  value={form.warna}
                  error={Boolean(fieldErrors.warna)}
                  errorMessage={fieldErrors.warna}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    handleHexChange(e.target.value)
                  }
                />

                {/* RGB 3-Channel Inputs */}
                <div className="ttdk-form-item">
                  <span className="ttdk-form-label">RGB</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    <TtdkInputNumber
                      aria-label="Nilai Red (R)"
                      size="md"
                      rounded="md"
                      block
                      min={0}
                      max={255}
                      step={1}
                      precision={0}
                      controls={false}
                      placeholder="R (0–255)"
                      value={form.r ?? ''}
                      error={Boolean(fieldErrors.rgb)}
                      onValueChange={(val) => handleRgbChannelChange('r', val)}
                    />
                    <TtdkInputNumber
                      aria-label="Nilai Green (G)"
                      size="md"
                      rounded="md"
                      block
                      min={0}
                      max={255}
                      step={1}
                      precision={0}
                      controls={false}
                      placeholder="G (0–255)"
                      value={form.g ?? ''}
                      error={Boolean(fieldErrors.rgb)}
                      onValueChange={(val) => handleRgbChannelChange('g', val)}
                    />
                    <TtdkInputNumber
                      aria-label="Nilai Blue (B)"
                      size="md"
                      rounded="md"
                      block
                      min={0}
                      max={255}
                      step={1}
                      precision={0}
                      controls={false}
                      placeholder="B (0–255)"
                      value={form.b ?? ''}
                      error={Boolean(fieldErrors.rgb)}
                      onValueChange={(val) => handleRgbChannelChange('b', val)}
                    />
                  </div>
                  {fieldErrors.rgb ? (
                    <p className="mt-1.5 text-xs text-[var(--ttdk-color-red-600,#d93025)]">
                      {fieldErrors.rgb}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--ttdk-text-icon-secondary)]">
                      Kanal warna Red, Green, dan Blue (masing-masing 0–255).
                    </p>
                  )}
                </div>

                {/* Aktif Radio Group */}
                <div className="ttdk-form-item md:col-span-2">
                  <span className="ttdk-form-label">Aktif</span>
                  <div
                    role="radiogroup"
                    aria-label="Aktif"
                    className="flex min-h-[48px] flex-wrap items-center gap-6 rounded-[var(--ttdk-radius-sm,8px)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)] px-4 py-2"
                  >
                    {AKTIF_OPTIONS.map((opt) => (
                      <TtdkRadio
                        key={opt.value}
                        name="aktif_status"
                        value={opt.value}
                        size="md"
                        variant="primary"
                        label={opt.label}
                        checked={form.aktif_status === opt.value}
                        onChange={(checked) => {
                          if (checked) setForm((f) => ({ ...f, aktif_status: opt.value }))
                        }}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--ttdk-text-icon-secondary)]">
                    Pilih Ya untuk mengaktifkan, Tidak untuk menonaktifkan, atau - jika belum ditetapkan.
                  </p>
                </div>
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ttdk-text-icon-secondary)]">
                <span>
                  <span className="font-semibold text-[var(--ttdk-color-red-600,#d93025)]">*</span>{' '}
                  Wajib diisi
                </span>
                {editingRow && (editingRow.created_by || editingRow.created_at) && (
                  <>
                    <span className="hidden text-[var(--ttdk-stroke-strong)] sm:inline">•</span>
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      Dibuat oleh:{' '}
                      <strong className="text-[#141313]">{editingRow.created_by || '—'}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Dibuat tanggal:{' '}
                      <strong className="text-[#141313]">
                        {formatCreatedAt(editingRow.created_at)}
                      </strong>
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="md"
                  rounded="lg"
                  onClick={handleBack}
                  disabled={saving}
                >
                  Batal
                </TtdkButton>
                <TtdkButton
                  type="submit"
                  variant="primary"
                  appearance="solid"
                  size="md"
                  rounded="lg"
                  loading={saving}
                  data-testid="warna-grafik-save-btn"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  Simpan
                </TtdkButton>
              </div>
            </div>
          </form>
        </TtdkCard>
      )}
    </div>
  )
}
