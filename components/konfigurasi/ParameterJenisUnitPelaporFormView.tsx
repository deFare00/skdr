'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Loader2, Save } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import {
  TtdkAlert,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkRadio,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'
import { type TriStateChoice } from '@/lib/parameter-penyakit'
import {
  loadJenisUnitPelaporRows,
  saveJenisUnitPelaporRows,
  type JenisUnitPelaporRow,
} from '@/lib/parameter-jenis-unit-pelapor'

interface FormState {
  data: string
  aktif_status: TriStateChoice
}

type FieldErrors = Partial<Record<'data', string>>

const EMPTY_FORM: FormState = {
  data: '',
  aktif_status: 'ya',
}

const AKTIF_OPTIONS: { label: string; value: TriStateChoice }[] = [
  { label: 'Ya', value: 'ya' },
  { label: 'Tidak', value: 'tidak' },
  { label: '-', value: '-' },
]

export default function ParameterJenisUnitPelaporFormView({ mode }: { mode: 'create' | 'edit' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editCode = (searchParams.get('code') || '').trim()

  const [rows, setRows] = useState<JenisUnitPelaporRow[]>([])
  const [editingRow, setEditingRow] = useState<JenisUnitPelaporRow | null>(null)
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

    loadJenisUnitPelaporRows(false)
      .then((loaded) => {
        if (!active) return
        setRows(loaded)

        if (mode === 'edit') {
          const found = loaded.find(
            (r) =>
              r.id.toLowerCase() === editCode.toLowerCase() ||
              r.data.toLowerCase() === editCode.toLowerCase()
          )
          if (!found) {
            setLoadError(`Data Jenis Unit Pelapor "${editCode || '—'}" tidak ditemukan.`)
            return
          }
          setEditingRow(found)
          setForm({
            data: found.data,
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
            : 'Data parameter Jenis Unit Pelapor belum berhasil dimuat.'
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

  const handleBack = () => {
    router.push('/konfigurasi/parameter/umum/jenis-unit-pelapor')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const nextErrors: FieldErrors = {}

    const cleanData = form.data.trim()
    if (!cleanData) {
      nextErrors.data = 'Data Jenis Unit Pelapor wajib diisi.'
    }

    const duplicate = rows.find(
      (r) => r.data.toLowerCase() === cleanData.toLowerCase() && r.id !== editingRow?.id
    )
    if (duplicate) {
      nextErrors.data = `Jenis Unit Pelapor "${cleanData}" sudah terdaftar.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setFormError('Mohon periksa kembali isian yang ditandai sebelum menyimpan.')
      return
    }

    const nextUrut = editingRow
      ? editingRow.urut
      : rows.reduce((max, r) => Math.max(max, r.urut), 0) + 1

    const record: JenisUnitPelaporRow = {
      id: editingRow ? editingRow.id : cleanData,
      data: cleanData,
      aktif: form.aktif_status === 'ya',
      aktif_status: form.aktif_status,
      urut: nextUrut,
    }

    const nextRows =
      mode === 'edit' && editingRow
        ? rows.map((r) => (r.id === editingRow.id ? record : r))
        : [...rows, record]

    setSaving(true)
    try {
      await saveJenisUnitPelaporRows(nextRows)
      ttdkToast.success(
        mode === 'edit'
          ? `Jenis Unit Pelapor ${cleanData} berhasil diperbarui.`
          : `Jenis Unit Pelapor ${cleanData} berhasil ditambahkan.`
      )
      router.push(
        `/konfigurasi/parameter/umum/jenis-unit-pelapor?highlight=${encodeURIComponent(record.id)}`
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

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-jenis-unit-pelapor-form-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum · Jenis Unit Pelapor"
        title={
          mode === 'edit'
            ? `Edit Jenis Unit Pelapor${editingRow ? ` (${editingRow.data})` : ''}`
            : 'Tambah Jenis Unit Pelapor'
        }
        subtitle="Kelola klasifikasi sumber data dan unit pelapor yang digunakan pada Parameter Alert serta pelaporan SKDR."
        actions={
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={handleBack}
            data-testid="jenis-unit-back-btn"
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
              Memuat formulir Jenis Unit Pelapor...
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
              Kembali ke Tabel Jenis Unit Pelapor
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

            <section className="space-y-4">
              <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-2.5">
                <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                  Data Sumber Data
                </TtdkText>
                <TtdkText
                  as="p"
                  size="xs"
                  className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]"
                >
                  Jenis Unit Pelapor berstatus aktif (Ya) akan tampil sebagai pilihan pada Parameter Alert dan filter unit pelapor.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <TtdkInput
                  label="Data"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: Puskesmas, Rumah Sakit, Klinik, PHEOC"
                  helperText="Nama klasifikasi sumber data atau jenis unit pelapor SKDR"
                  value={form.data}
                  error={Boolean(fieldErrors.data)}
                  errorMessage={fieldErrors.data}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, data: e.target.value }))
                    clearFieldError('data')
                  }}
                />

                <div className="ttdk-form-item">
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
              <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">
                <span className="font-semibold text-[var(--ttdk-color-red-600,#d93025)]">*</span> Wajib diisi
              </p>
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
                  data-testid="jenis-unit-save-btn"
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
