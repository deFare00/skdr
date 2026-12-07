'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Eye, FilePlus2, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import { TableState } from '@/components/master/MasterUi'
import { peFetch } from '@/lib/pe-api'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

interface Row {
  id: number
  no_pe: string
  form_key: string
  form_title: string | null
  patient_initials: string | null
  kabkota: string | null
  province: string | null
  tgl_laporan: string | null
  classification: string | null
  overridden: boolean | null
  status: string
  updated_at: string | null
}
interface FormRow {
  form_key: string
  title: string
  cases: number
}
interface FormInfo {
  schema: {
    classification?: { rules: { code: string; label: string }[]; fallback?: { code: string; label: string } }
  }
  workflow: { status_labels: Record<string, string>; editable_status?: string[] }
}

const ALL_STATUS: [string, string][] = [
  ['all', 'Semua'],
  ['draf', 'Draf'],
  ['dikirim', 'Dikirim'],
  ['diverifikasi', 'Diverifikasi'],
  ['disetujui', 'Disetujui'],
  ['dikembalikan', 'Dikembalikan'],
]

function statusVariant(s: string): 'warning' | 'info' | 'primary' | 'success' | 'danger' | 'neutral' {
  if (s === 'disetujui' || s === 'diverifikasi') return 'success'
  if (s === 'dikirim') return 'info'
  if (s === 'draf' || s === 'dikembalikan') return 'warning'
  return 'neutral'
}

export default function DaftarPePage() {
  const [forms, setForms] = useState<FormRow[]>([])
  const [infos, setInfos] = useState<Record<string, FormInfo>>({})
  const [form, setForm] = useState('')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [del, setDel] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    peFetch<{ data: FormRow[] }>('/api/v1/pe/forms')
      .then(async (j) => {
        setForms(j.data)
        const entries = await Promise.all(
          j.data.map((f) =>
            peFetch<{ data: FormInfo }>(`/api/v1/pe/forms/${f.form_key}`)
              .then((x) => [f.form_key, x.data] as const)
              .catch(() => null),
          ),
        )
        setInfos(Object.fromEntries(entries.filter((x): x is [string, FormInfo] => x !== null)))
      })
      .catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams({ page: String(page), per_page: String(perPage) })
      if (form) qs.set('form', form)
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      const j = await peFetch<{
        data: Row[]
        total: number
        total_pages: number
        by_status: Record<string, number>
      }>(`/api/v1/pe/cases?${qs}`)
      setRows(j.data)
      setTotal(j.total)
      setTotalPages(j.total_pages)
      setByStatus(j.by_status)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [form, status, search, page, perPage])

  useEffect(() => {
    load()
  }, [load])

  const editable = (r: Row) => (r.form_key && infos[r.form_key]?.workflow.editable_status) || ['draf', 'dikembalikan']
  const statusLabel = (s: string) =>
    Object.values(infos).find((i) => i.workflow.status_labels[s])?.workflow.status_labels[s] || s
  const classLabel = (fk: string, code: string) => {
    const cl = infos[fk]?.schema.classification
    return [...(cl?.rules || []), ...(cl?.fallback ? [cl.fallback] : [])].find((x) => x.code === code)?.label || code
  }

  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await peFetch(`/api/v1/pe/cases/${del.id}`, { method: 'DELETE' })
      toast.success(`Draf ${del.no_pe} dihapus`)
      setDel(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setDeleting(false)
    }
  }

  const allCount = Object.values(byStatus).reduce((a, b) => a + b, 0)

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Penyelidikan Epidemiologi"
        title="Daftar Penyelidikan Epidemiologi"
        subtitle="Seluruh laporan PE dari semua formulir penyakit yang terdaftar."
        actions={
          <>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={load}
              disabled={loading}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat ulang
            </TtdkButton>
            {forms.length > 0 && (
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={() => setAddOpen(true)}>
                <FilePlus2 className="mr-1.5 h-4 w-4" />
                Tambah PE
              </TtdkButton>
            )}
          </>
        }
      />

      <div className="skdr-card flex flex-wrap items-center gap-3 p-3">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Cari No. PE, inisial pasien, kab/kota…"
          />
        </div>
        <div className="w-56">
          <TtdkSelectbox
            size="sm"
            rounded="md"
            clearable
            placeholder="Semua penyakit"
            value={form}
            options={[
              { value: '', label: 'Semua penyakit' },
              ...forms.map((f) => ({ value: f.form_key, label: `${f.title} (${f.cases})` })),
            ]}
            onChange={(v) => {
              setForm(String(v ?? ''))
              setPage(1)
            }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ALL_STATUS.map(([s, label]) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s)
                setPage(1)
              }}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                status === s
                  ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-strong)] text-white'
                  : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-brand-50)]'
              }`}
            >
              {label} {s === 'all' ? allCount : byStatus[s] || 0}
            </button>
          ))}
        </div>
        <div className="ml-auto text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
          Total: <span className="font-bold text-[var(--ttdk-text-icon-primary)]">{total.toLocaleString('id-ID')}</span>
        </div>
      </div>

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>No. PE</TtdkTableHead>
                <TtdkTableHead>Penyakit</TtdkTableHead>
                <TtdkTableHead>Pasien</TtdkTableHead>
                <TtdkTableHead>Wilayah</TtdkTableHead>
                <TtdkTableHead>Tgl. Laporan</TtdkTableHead>
                <TtdkTableHead>Klasifikasi</TtdkTableHead>
                <TtdkTableHead>Status</TtdkTableHead>
                <TtdkTableHead>Diperbarui</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const fk = r.form_key || ''
                const canEdit = editable(r).includes(r.status)
                return (
                  <TtdkTableRow key={r.id}>
                    <TtdkTableCell>
                      <Link
                        href={`/pe/${fk}/${r.id}?mode=lihat`}
                        className="font-mono font-semibold text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_pe}
                      </Link>
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <Link
                        href={`/pe/${fk}`}
                        className="font-semibold text-[var(--ttdk-text-icon-primary)] hover:text-[var(--ttdk-brand-strong)]"
                      >
                        {r.form_title || fk}
                      </Link>
                    </TtdkTableCell>
                    <TtdkTableCell>{r.patient_initials || '—'}</TtdkTableCell>
                    <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                      {r.kabkota || '—'}
                      {r.province ? ` · ${r.province}` : ''}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                      {r.tgl_laporan || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      {r.classification ? (
                        <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                          {classLabel(fk, r.classification)}
                          {r.overridden ? ' *' : ''}
                        </TtdkBadge>
                      ) : (
                        <span className="text-[var(--ttdk-text-icon-secondary)]">Belum diklasifikasi</span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant={statusVariant(r.status)} appearance="soft" size="sm" rounded="full" dot>
                        {statusLabel(r.status)}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {r.updated_at ? `${r.updated_at} WIB` : '—'}
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`/pe/${fk}/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_pe}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat (hanya baca)">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {canEdit ? (
                          <Link href={`/pe/${fk}/${r.id}`} aria-label={`Ubah ${r.no_pe}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Ubah">
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        ) : (
                          <TtdkButton type="button" variant="neutral" appearance="ghost" size="sm" rounded="md" iconOnly disabled title={`Tidak dapat diubah: status ${statusLabel(r.status)}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </TtdkButton>
                        )}
                        {r.status === 'draf' ? (
                          <TtdkButton
                            type="button"
                            variant="danger"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            iconOnly
                            onClick={() => setDel(r)}
                            title="Hapus"
                            aria-label={`Hapus ${r.no_pe}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </TtdkButton>
                        ) : (
                          <TtdkButton type="button" variant="neutral" appearance="ghost" size="sm" rounded="md" iconOnly disabled title="Hanya draf yang dapat dihapus">
                            <Trash2 className="h-3.5 w-3.5" />
                          </TtdkButton>
                        )}
                      </div>
                    </TtdkTableCell>
                  </TtdkTableRow>
                )
              })}
            </TtdkTableBody>
          </TtdkTable>
        </div>

        <TableState loading={loading} error={error} empty={rows.length === 0} />

        {rows.length > 0 && (
          <div className="px-4 pb-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={perPage}
              onPage={setPage}
              onPerPage={(n) => {
                setPerPage(n)
                setPage(1)
              }}
            />
          </div>
        )}
      </div>

      <Modal open={addOpen} title="Pilih formulir penyakit PE" onClose={() => setAddOpen(false)}>
        <div className="space-y-2">
          <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">
            Pilih formulir penyakit untuk membuat laporan PE baru:
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {forms.map((f) => (
              <Link
                key={f.form_key}
                href={`/pe/${f.form_key}/baru`}
                onClick={() => setAddOpen(false)}
                className="skdr-card flex items-center justify-between p-3 text-xs font-bold text-[var(--ttdk-text-icon-primary)] hover:border-[var(--ttdk-brand-300)] hover:bg-[var(--ttdk-brand-50)]"
              >
                <span>{f.title}</span>
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {f.cases} kasus
                </TtdkBadge>
              </Link>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={!!del} title="Hapus draf PE" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert
              variant="danger"
              appearance="soft"
              rounded="md"
              title={`Hapus draf ${del.no_pe}?`}
              description="Draf akan disembunyikan dari daftar (soft delete) dan tercatat dalam audit log."
            />
            <div className="flex justify-end gap-2">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                onClick={() => setDel(null)}
                disabled={deleting}
              >
                Batal
              </TtdkButton>
              <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={doDelete} loading={deleting}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {deleting ? 'Menghapus…' : 'Hapus'}
              </TtdkButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
