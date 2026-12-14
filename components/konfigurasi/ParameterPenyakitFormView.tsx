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
  TtdkInputNumber,
  TtdkRadio,
  TtdkSelectbox,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'
import {
  loadPenyakitParameterRows,
  savePenyakitParameterRows,
  type PenyakitParameterRow,
  type TriStateChoice,
  type TypeAlertValue,
} from '@/lib/parameter-penyakit'
import {
  buildSeedAlertTypeRows,
  loadAlertTypeParameterRows,
  toTypeAlertSelectOptions,
  type AlertTypeParameterRow,
} from '@/lib/parameter-alert-type'

interface FormState {
  code: string
  kode_sms: string
  nama_penyakit: string
  title: string
  denominator: string
  sts_share: TriStateChoice
  urut: number | undefined
  aktif_status: TriStateChoice
  type_alert: TypeAlertValue
  factor: string
  comptu: string
  min_val: string
  max_val: string
}

type FieldErrors = Partial<Record<'code' | 'nama_penyakit' | 'title' | 'denominator' | 'urut', string>>

const EMPTY_FORM: FormState = {
  code: '',
  kode_sms: '',
  nama_penyakit: '',
  title: '',
  denominator: '100000',
  sts_share: '-',
  urut: 1,
  aktif_status: 'ya',
  type_alert: '',
  factor: '',
  comptu: '',
  min_val: '',
  max_val: '',
}

const TRI_STATE_OPTIONS: { label: string; value: TriStateChoice }[] = [
  { label: 'Ya', value: 'ya' },
  { label: 'Tidak', value: 'tidak' },
  { label: '-', value: '-' },
]

function RadioGroupField({
  label,
  name,
  value,
  onChange,
}: {
  label: string
  name: string
  value: TriStateChoice
  onChange: (next: TriStateChoice) => void
}) {
  return (
    <div className="ttdk-form-item">
      <span className="ttdk-form-label">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex min-h-[48px] flex-wrap items-center gap-6 rounded-[var(--ttdk-radius-sm,8px)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)] px-4 py-2"
      >
        {TRI_STATE_OPTIONS.map((opt) => (
          <TtdkRadio
            key={opt.value}
            name={name}
            value={opt.value}
            size="md"
            variant="primary"
            label={opt.label}
            checked={value === opt.value}
            onChange={(checked) => {
              if (checked) onChange(opt.value)
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default function ParameterPenyakitFormView({ mode }: { mode: 'create' | 'edit' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editCode = (searchParams.get('code') || '').trim()

  const [rows, setRows] = useState<PenyakitParameterRow[]>([])
  const [alertTypeRows, setAlertTypeRows] = useState<AlertTypeParameterRow[]>(() =>
    buildSeedAlertTypeRows()
  )
  const [editingRow, setEditingRow] = useState<PenyakitParameterRow | null>(null)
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

    Promise.all([
      loadPenyakitParameterRows(false),
      loadAlertTypeParameterRows(false).catch(() => buildSeedAlertTypeRows()),
    ])
      .then(([loaded, loadedAlertTypes]) => {
        if (!active) return
        setRows(loaded)
        setAlertTypeRows(loadedAlertTypes)

        if (mode === 'edit') {
          const found = loaded.find(
            (r) => r.id.toLowerCase() === editCode.toLowerCase() || r.code.toLowerCase() === editCode.toLowerCase()
          )
          if (!found) {
            setLoadError(`Data parameter penyakit dengan kode "${editCode || '—'}" tidak ditemukan.`)
            return
          }
          setEditingRow(found)
          setForm({
            code: found.code,
            kode_sms: found.kode_sms,
            nama_penyakit: found.nama_penyakit,
            title: found.title,
            denominator: String(found.denominator),
            sts_share: found.sts_share,
            urut: found.urut,
            aktif_status: found.aktif_status,
            type_alert: found.type_alert,
            factor: found.factor,
            comptu: found.comptu,
            min_val: found.min_val,
            max_val: found.max_val,
          })
        } else {
          const nextUrut = loaded.reduce((max, r) => Math.max(max, r.urut), 0) + 1
          setEditingRow(null)
          setForm({ ...EMPTY_FORM, urut: nextUrut })
        }
      })
      .catch((err) => {
        if (!active) return
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Data parameter penyakit belum berhasil dimuat.'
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
    router.push('/konfigurasi/parameter/umum/penyakit')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const nextErrors: FieldErrors = {}

    const cleanCode = form.code.trim().toUpperCase()
    const cleanSms = form.kode_sms.trim().toUpperCase()
    const cleanNama = form.nama_penyakit.trim()
    const cleanTitle = form.title.trim()
    const denom = Number(form.denominator.replace(/,/g, '').trim())
    const urut = form.urut !== undefined ? Math.trunc(Number(form.urut)) : NaN

    if (!cleanCode) nextErrors.code = 'Kode penyakit wajib diisi.'
    if (!cleanNama) nextErrors.nama_penyakit = 'Nama penyakit wajib diisi.'
    if (!cleanTitle) nextErrors.title = 'Title wajib diisi.'
    if (!Number.isFinite(denom) || denom <= 0) {
      nextErrors.denominator = 'Denominator harus berupa angka lebih dari 0.'
    }
    if (!Number.isFinite(urut) || urut < 1) {
      nextErrors.urut = 'Urut harus berupa bilangan bulat minimal 1.'
    }

    const duplicate = rows.find((r) => r.code === cleanCode && r.id !== editingRow?.id)
    if (duplicate) {
      nextErrors.code = `Kode ${cleanCode} sudah digunakan oleh ${duplicate.nama_penyakit}.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setFormError('Mohon periksa kembali isian yang ditandai sebelum menyimpan.')
      return
    }

    const record: PenyakitParameterRow = {
      id: editingRow ? editingRow.id : cleanCode,
      code: cleanCode,
      kode_sms: cleanSms,
      nama_penyakit: cleanNama,
      title: cleanTitle,
      denominator: denom,
      sts_share: form.sts_share,
      urut,
      aktif: form.aktif_status === 'ya',
      aktif_status: form.aktif_status,
      type_alert: form.type_alert,
      factor: form.factor.trim(),
      comptu: form.comptu.trim(),
      min_val: form.min_val.trim(),
      max_val: form.max_val.trim(),
      is_total: editingRow?.is_total,
    }

    const nextRows =
      mode === 'edit' && editingRow
        ? rows.map((r) => (r.id === editingRow.id ? record : r))
        : [...rows, record]

    setSaving(true)
    try {
      await savePenyakitParameterRows(nextRows)
      ttdkToast.success(
        mode === 'edit'
          ? `Parameter ${cleanNama} berhasil diperbarui.`
          : `Parameter penyakit ${cleanNama} berhasil ditambahkan.`
      )
      router.push(`/konfigurasi/parameter/umum/penyakit?highlight=${encodeURIComponent(record.id)}`)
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
    <div className="skdr-page px-4 py-6 sm:px-8">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum · Penyakit"
        title={
          mode === 'edit'
            ? `Edit Parameter Penyakit${editingRow ? ` (${editingRow.code})` : ''}`
            : 'Tambah Parameter Penyakit'
        }
        subtitle="Atur identitas penyakit, status aktif, urutan tampil, tipe peringatan dini, serta ambang perhitungan SKDR."
        actions={
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            onClick={handleBack}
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
            <TtdkText as="span" size="sm" weight="medium" className="text-[var(--ttdk-text-icon-secondary)]">
              Memuat formulir parameter penyakit...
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
              Kembali ke Tabel Penyakit
            </TtdkButton>
          </div>
        </div>
      ) : (
        <TtdkCard variant="bordered" rounded="md" className="bg-white">
          <form onSubmit={handleSubmit} className="space-y-6">
            {formError && (
              <TtdkAlert variant="danger" appearance="soft" rounded="md" description={formError} />
            )}

            {/* Bagian 1: Identitas & Label Penyakit */}
            <section className="space-y-4">
              <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-2.5">
                <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                  Identitas Penyakit & Urutan
                </TtdkText>
                <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                  Kode sindrom, nama penyakit, judul ringkas tabel, denominator, dan urutan tampilan.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <TtdkInput
                  label="Code"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: 01AWD"
                  helperText="Kode unik sindrom SKDR"
                  value={form.code}
                  error={Boolean(fieldErrors.code)}
                  errorMessage={fieldErrors.code}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))
                    clearFieldError('code')
                  }}
                />

                <TtdkInput
                  label="Kode SMS"
                  optional
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: A"
                  helperText="Huruf atau kode laporan SMS mingguan"
                  value={form.kode_sms}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, kode_sms: e.target.value.toUpperCase() }))
                  }
                />

                <TtdkInput
                  label="Nama Penyakit"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: Diare Akut"
                  value={form.nama_penyakit}
                  error={Boolean(fieldErrors.nama_penyakit)}
                  errorMessage={fieldErrors.nama_penyakit}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, nama_penyakit: e.target.value }))
                    clearFieldError('nama_penyakit')
                  }}
                />

                <TtdkInput
                  label="Title"
                  required
                  size="md"
                  rounded="md"
                  block
                  placeholder="Contoh: Diare Akut atau Malaria"
                  helperText="Label singkat yang ditampilkan pada tabel dan grafik"
                  value={form.title}
                  error={Boolean(fieldErrors.title)}
                  errorMessage={fieldErrors.title}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, title: e.target.value }))
                    clearFieldError('title')
                  }}
                />

                <TtdkInput
                  label="Denominator"
                  required
                  type="text"
                  size="md"
                  rounded="md"
                  block
                  placeholder="100000"
                  helperText="Nilai pembagi insidensi (standar: 100,000.00)"
                  value={form.denominator}
                  error={Boolean(fieldErrors.denominator)}
                  errorMessage={fieldErrors.denominator}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setForm((f) => ({ ...f, denominator: e.target.value }))
                    clearFieldError('denominator')
                  }}
                />

                <TtdkInputNumber
                  label="Urut"
                  required
                  size="md"
                  rounded="md"
                  block
                  min={1}
                  step={1}
                  precision={0}
                  controls
                  controlsPosition="right"
                  placeholder="1"
                  helperText="Urutan bilangan bulat tampilan tabel"
                  value={form.urut ?? ''}
                  error={Boolean(fieldErrors.urut)}
                  errorMessage={fieldErrors.urut}
                  onValueChange={(val) => {
                    setForm((f) => ({ ...f, urut: val }))
                    clearFieldError('urut')
                  }}
                />
              </div>
            </section>

            {/* Bagian 2: Status Share & Aktif */}
            <section className="space-y-4 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
              <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-2.5">
                <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                  Status Pelaporan & Berbagi Data
                </TtdkText>
                <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                  Tentukan status berbagi data lintas modul serta status aktif penyakit di SKDR.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <RadioGroupField
                  label="Sts Share"
                  name="sts_share"
                  value={form.sts_share}
                  onChange={(val) => setForm((f) => ({ ...f, sts_share: val }))}
                />

                <RadioGroupField
                  label="Aktif"
                  name="aktif_status"
                  value={form.aktif_status}
                  onChange={(val) => setForm((f) => ({ ...f, aktif_status: val }))}
                />
              </div>
            </section>

            {/* Bagian 3: Parameter Alert & Ambang Batas */}
            <section className="space-y-4 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
              <div className="border-b border-[var(--ttdk-stroke-subtle)] pb-2.5">
                <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                  Parameter Peringatan Dini (Alert)
                </TtdkText>
                <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                  Metode deteksi alert dan parameter perhitungan ambang batas kasus.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <TtdkSelectbox
                    label="Type Alert"
                    optional
                    searchable
                    size="md"
                    rounded="md"
                    block
                    clearable
                    placeholder="Pilih tipe alert"
                    helperText="Opsi mengacu langsung pada Parameter Alert Type berstatus aktif (Ya)"
                    options={toTypeAlertSelectOptions(alertTypeRows, form.type_alert)}
                    value={form.type_alert}
                    onChange={(val) =>
                      setForm((f) => ({ ...f, type_alert: (val ? String(val) : '') as TypeAlertValue }))
                    }
                  />
                </div>

                <TtdkInput
                  label="Factor"
                  optional
                  size="md"
                  rounded="md"
                  block
                  placeholder="Masukkan nilai Factor"
                  value={form.factor}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, factor: e.target.value }))
                  }
                />

                <TtdkInput
                  label="Comptu"
                  optional
                  size="md"
                  rounded="md"
                  block
                  placeholder="Masukkan nilai Comptu"
                  value={form.comptu}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, comptu: e.target.value }))
                  }
                />

                <TtdkInput
                  label="Min"
                  optional
                  size="md"
                  rounded="md"
                  block
                  placeholder="Batas minimum (Min)"
                  value={form.min_val}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, min_val: e.target.value }))
                  }
                />

                <TtdkInput
                  label="Max"
                  optional
                  size="md"
                  rounded="md"
                  block
                  placeholder="Batas maksimum (Max)"
                  value={form.max_val}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, max_val: e.target.value }))
                  }
                />
              </div>
            </section>

            {/* Footer Aksi */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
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
              >
                <Save className="mr-1.5 h-4 w-4" />
                Simpan
              </TtdkButton>
            </div>
          </form>
        </TtdkCard>
      )}
    </div>
  )
}
