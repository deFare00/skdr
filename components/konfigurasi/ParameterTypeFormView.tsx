'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, List, Loader2, Plus, Save } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import {
  TtdkAlert,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkSelectbox,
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
  { label: '-', value: '-' },
  { label: 'Tidak', value: 'tidak' },
  { label: 'Ya', value: 'ya' },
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
  const [savingAction, setSavingAction] = useState<'stay' | 'exit' | null>(null)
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

  const handleResetToCreate = () => {
    setFormError(null)
    setFieldErrors({})
    if (mode === 'edit') {
      router.push('/konfigurasi/parameter/umum/parameter-type/tambah')
      return
    }
    setEditingRow(null)
    setForm(EMPTY_FORM)
  }

  const persistRecord = async (exitAfterSave: boolean) => {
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

    const isUpdate = Boolean(editingRow)
    const nextRows = isUpdate
      ? rows.map((r) => (r.id === editingRow!.id ? record : r))
      : [...rows, record]

    setSavingAction(exitAfterSave ? 'exit' : 'stay')
    try {
      await saveParameterTypeRows(nextRows)
      setRows(nextRows)
      setEditingRow(record)
      ttdkToast.success(
        isUpdate
          ? `Alert Parameter ${cleanParam} berhasil diperbarui.`
          : `Alert Parameter ${cleanParam} berhasil ditambahkan.`
      )
      if (exitAfterSave) {
        router.push(
          `/konfigurasi/parameter/umum/parameter-type?highlight=${encodeURIComponent(record.id)}`
        )
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Perubahan belum berhasil disimpan. Periksa hak akses Tata Kelola Anda.'
      setFormError(msg)
      ttdkToast.error(msg)
    } finally {
      setSavingAction(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await persistRecord(false)
  }

  const isBusy = savingAction !== null
  const isEditing = mode === 'edit' || Boolean(editingRow)

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-type-form-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum · Parameter Type"
        title={
          mode === 'edit' && editingRow
            ? `Alert Parameter Type (${editingRow.alert_parameter})`
            : 'Alert Parameter Type'
        }
        subtitle="Tambah atau perbarui master Alert Parameter Type untuk konfigurasi perhitungan peringatan dini SKDR."
      />

      {/* Action Bar Card matching reference workflow: Simpan, Simpan Dan Keluar, + Tambah, Kembali Ke Daftar */}
      <TtdkCard variant="bordered" rounded="md" size="sm" className="bg-white">
        <div className="flex flex-wrap items-center gap-2">
          <TtdkButton
            type="button"
            variant="primary"
            appearance="solid"
            size="sm"
            rounded="lg"
            loading={savingAction === 'stay'}
            disabled={loading || Boolean(loadError) || isBusy}
            onClick={() => persistRecord(false)}
            data-testid="parameter-type-save-btn"
          >
            <Save className="mr-1.5 h-4 w-4" />
            Simpan
          </TtdkButton>

          <TtdkButton
            type="button"
            variant="warning"
            appearance="solid"
            size="sm"
            rounded="lg"
            loading={savingAction === 'exit'}
            disabled={loading || Boolean(loadError) || isBusy}
            onClick={() => persistRecord(true)}
            data-testid="parameter-type-save-exit-btn"
          >
            <Save className="mr-1.5 h-4 w-4" />
            Simpan Dan Keluar
          </TtdkButton>

          <TtdkButton
            type="button"
            variant="primary"
            appearance="outline"
            size="sm"
            rounded="lg"
            disabled={loading || isBusy}
            onClick={handleResetToCreate}
            data-testid="parameter-type-new-btn"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah
          </TtdkButton>

          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="lg"
            disabled={isBusy}
            onClick={handleBack}
            data-testid="parameter-type-back-btn"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Kembali Ke Daftar
          </TtdkButton>
        </div>
      </TtdkCard>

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
              Kembali ke Daftar Alert Parameter Type
            </TtdkButton>
          </div>
        </div>
      ) : (
        <TtdkCard variant="bordered" rounded="md" className="bg-white">
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <TtdkText as="h2" size="lg" weight="bold" className="text-[#0d6b67]">
                {isEditing ? 'Edit Data Alert Parameter Type' : 'Tambah Data Baru'}
              </TtdkText>

              {/* SATUSEHAT active section tab */}
              <div className="mt-4 border-b border-[var(--ttdk-stroke-subtle)]">
                <div className="inline-flex items-center gap-2 border-b-2 border-[var(--ttdk-brand-strong)] px-3 pb-2.5 text-sm font-semibold text-[#0d6b67]">
                  <List className="h-4 w-4" aria-hidden="true" />
                  <span>Data Alert Parameter Type</span>
                </div>
              </div>
            </div>

            {formError && (
              <TtdkAlert
                variant="danger"
                appearance="soft"
                rounded="md"
                title="Validasi Formulir"
                description={formError}
              />
            )}

            <div className="max-w-2xl space-y-5">
              <TtdkInput
                label="Alert Parameter"
                required
                size="md"
                rounded="md"
                block
                placeholder="Contoh: CompTu, Factor, Max, Min"
                helperText="Nama unik parameter perhitungan alert pada SKDR"
                value={form.alert_parameter}
                error={Boolean(fieldErrors.alert_parameter)}
                errorMessage={fieldErrors.alert_parameter}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setForm((f) => ({ ...f, alert_parameter: e.target.value }))
                  clearFieldError('alert_parameter')
                }}
              />

              <div className="max-w-xs">
                <TtdkSelectbox
                  label="Aktif"
                  size="md"
                  rounded="md"
                  block
                  placeholder="Pilih status aktif"
                  options={AKTIF_OPTIONS}
                  value={form.aktif_status}
                  onChange={(val) => {
                    const next = String(val || '-') as TriStateChoice
                    if (next === '-' || next === 'tidak' || next === 'ya') {
                      setForm((f) => ({ ...f, aktif_status: next }))
                    }
                  }}
                />
              </div>
            </div>

            <div className="border-t border-[var(--ttdk-stroke-subtle)] pt-4">
              <p className="text-xs font-medium text-[var(--ttdk-color-red-600,#d93025)]">
                *) Wajib diisi
              </p>
            </div>
          </form>
        </TtdkCard>
      )}
    </div>
  )
}
