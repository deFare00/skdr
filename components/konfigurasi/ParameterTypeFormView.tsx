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
  loadParameterTypeRows,
  saveParameterTypeRows,
  type AlertParameterTypeRow,
} from '@/lib/parameter-type'

interface FormState {
  alert_parameter: string
  aktif_status: TriStateChoice
}

type FieldErrors = Partial<Record<'alert_parameter', string>>

const EMPTY_FORM: FormState = {
  alert_parameter: '',
  aktif_status: 'ya',
}

const AKTIF_OPTIONS: { label: string; value: TriStateChoice }[] = [
  { label: 'Ya', value: 'ya' },
  { label: 'Tidak', value: 'tidak' },
  { label: '-', value: '-' },
]

export default function ParameterTypeFormView({ mode }: { mode: 'create' | 'edit' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editCode = (searchParams.get('code') || '').trim()

  const [rows, setRows] = useState<AlertParameterTypeRow[]>([])
  const [editingRow, setEditingRow] = useState<AlertParameterTypeRow | null>(null)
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

    loadParameterTypeRows(false)
      .then((loaded) => {
        if (!active) return
        setRows(loaded)

        if (mode === 'edit') {
          const found = loaded.find(
            (r) =>
              r.id.toLowerCase() === editCode.toLowerCase() ||
              r.alert_parameter.toLowerCase() === editCode.toLowerCase()
          )
          if (!found) {
            setLoadError(`Data Alert Parameter Type "${editCode || '—'}" tidak ditemukan.`)
            return
          }
          setEditingRow(found)
          setForm({
            alert_parameter: found.alert_parameter,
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
          err instanceof Error ? err.message : 'Data Alert Parameter Type belum berhasil dimuat.'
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
    router.push('/konfigurasi/parameter/umum/parameter-type')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const nextErrors: FieldErrors = {}

    const cleanParam = form.alert_parameter.trim()
    if (!cleanParam) {
      nextErrors.alert_parameter = 'Alert Parameter wajib diisi.'
    }

    const duplicate = rows.find(
      (r) =>
        r.alert_parameter.toLowerCase() === cleanParam.toLowerCase() && r.id !== editingRow?.id
    )
    if (duplicate) {
      nextErrors.alert_parameter = `Alert Parameter "${cleanParam}" sudah terdaftar.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setFormError('Mohon periksa kembali isian yang ditandai sebelum menyimpan.')
      return
    }

    const nextUrut = editingRow
      ? editingRow.urut
      : rows.reduce((max, r) => Math.max(max, r.urut), 0) + 1

    const record: AlertParameterTypeRow = {
      id: editingRow ? editingRow.id : cleanParam,
      alert_parameter: cleanParam,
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
      await saveParameterTypeRows(nextRows)
      ttdkToast.success(
        mode === 'edit'
          ? `Alert Parameter ${cleanParam} berhasil diperbarui.`
          : `Alert Parameter ${cleanParam} berhasil ditambahkan.`
      )
      router.push(
        `/konfigurasi/parameter/umum/parameter-type?highlight=${encodeURIComponent(record.id)}`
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
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-type-form-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum · Parameter Type"
        title={
          mode === 'edit'
            ? `Edit Alert Parameter Type${editingRow ? ` (${editingRow.alert_parameter})` : ''}`
            : 'Tambah Alert Parameter Type'
        }
        subtitle="Kelola master Alert Parameter Type yang digunakan sebagai acuan parameter perhitungan peringatan dini pada SKDR."
        actions={
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={handleBack}
            data-testid="parameter-type-back-btn"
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
              Memuat formulir Alert Parameter Type...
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
              Kembali ke Tabel Parameter Type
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
                  Data Alert Parameter Type
                </TtdkText>
                <TtdkText
                  as="p"
                  size="xs"
                  className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]"
                >
                  Alert Parameter dengan status aktif (Ya) akan tersedia untuk konfigurasi ambang perhitungan alert.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <TtdkInput
                  label="Alert Parameter"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: CompTu, Factor, Max, Min"
                  helperText="Nama unik tipe parameter alert (mis. CompTu, Factor, NumYears)"
                  value={form.alert_parameter}
                  error={Boolean(fieldErrors.alert_parameter)}
                  errorMessage={fieldErrors.alert_parameter}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, alert_parameter: e.target.value }))
                    clearFieldError('alert_parameter')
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
                  data-testid="parameter-type-save-btn"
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
