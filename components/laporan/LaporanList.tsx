'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Eye, FilePlus2, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import SearchInput from '@/components/SearchInput'
import { TableState } from '@/components/master/MasterUi'
import { useAuth } from '@/lib/skdr-auth'
import type { FormDef } from '@/lib/laporan/engine'
import { weeksOf } from '@/lib/laporan/engine'
import { lapFetch, STATUS_LABEL } from '@/lib/laporan/api'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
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
  no_laporan: string
  status: string
  tahun: number | null
  minggu: number | null
  tgl_laporan: string | null
  tgl_rumor: string | null
  penyakit: string | null
  penyakit_terverifikasi: string | null
  kasus: number | null
  kematian: number | null
  kunjungan: number | null
  unit: string | null
  jenis_unit: string | null
  petugas: string | null
  kabkota: string | null
  status_kejadian: string | null
  klb: string | null
  klb_status: string | null
  nama_pasien?: string | null
  kelamin?: string | null
  umur?: string | null
  penyakit_label?: string | null
  tgl_periksa?: string | null
  status_akhir?: string | null
  error_count: number
  updated_at: string | null
  created_by_name?: string | null
}

const LP: Record<string, string> = { L: 'Laki-laki', P: 'Perempuan' }

function statusVariant(s: string): 'primary' | 'success' | 'warning' | 'danger' | 'neutral' {
  if (s === 'terkirim' || s === 'dikirim' || s === 'final' || s === 'terverifikasi') return 'success'
  if (s === 'draf') return 'warning'
  if (s === 'ditolak') return 'danger'
  return 'neutral'
}

export default function LaporanList({ def, subtitle }: { def: FormDef; subtitle?: string }) {
  const { can } = useAuth()
  const ebs = def.jenis === 'ebs'
  const ind = def.jenis === 'individu'
  const [rows, setRows] = useState<Row[]>([])
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [del, setDel] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams({ page: String(page), per_page: String(perPage) })
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      const j = await lapFetch<{
        data: Row[]
        total: number
        total_pages: number
        by_status: Record<string, number>
      }>(`/api/v1/laporan/${def.jenis}?${qs}`)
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
  }, [def.jenis, status, search, page, perPage])

  useEffect(() => {
    load()
  }, [load])

  const allCount = Object.values(byStatus).reduce((a, b) => a + b, 0)
  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await lapFetch(`/api/v1/laporan/${def.jenis}/${del.id}`, { method: 'DELETE' })
      toast.success(`Draf ${del.no_laporan} dihapus`)
      setDel(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setDeleting(false)
    }
  }
  const input = can('pe_input')

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Transaksi"
        title={def.title}
        subtitle={subtitle || def.description}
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
            {input && (
              <Link href={`${def.listHref}/baru`} data-testid={`lap-add-${def.jenis}`}>
                <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                  <FilePlus2 className="mr-1.5 h-4 w-4" />
                  {def.addLabel}
                </TtdkButton>
              </Link>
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
            placeholder={
              ebs
                ? 'Cari nomor, penyakit, rumor, unit, kab/kota…'
                : ind
                  ? 'Cari nomor, pasien, NIK, penyakit, unit, kab/kota…'
                  : 'Cari nomor, minggu, petugas, unit, kab/kota…'
            }
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'draf', 'dikirim'].map((s) => (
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
              {s === 'all' ? 'Semua' : STATUS_LABEL[s]} {s === 'all' ? allCount : byStatus[s] || 0}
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
                <TtdkTableHead>Nomor</TtdkTableHead>
                {ebs ? (
                  <>
                    <TtdkTableHead>Tgl Laporan</TtdkTableHead>
                    <TtdkTableHead>Penyakit Rumor / Terverifikasi</TtdkTableHead>
                    <TtdkTableHead>Tgl Rumor</TtdkTableHead>
                    <TtdkTableHead>Kasus / Mati</TtdkTableHead>
                  </>
                ) : ind ? (
                  <>
                    <TtdkTableHead>Pasien</TtdkTableHead>
                    <TtdkTableHead>Penyakit Agregat</TtdkTableHead>
                    <TtdkTableHead>Tgl Periksa</TtdkTableHead>
                    <TtdkTableHead>Periode</TtdkTableHead>
                  </>
                ) : (
                  <>
                    <TtdkTableHead>Periode</TtdkTableHead>
                    <TtdkTableHead>Kasus / Mati</TtdkTableHead>
                    <TtdkTableHead>Kunjungan</TtdkTableHead>
                  </>
                )}
                <TtdkTableHead>Unit · Wilayah</TtdkTableHead>
                {ebs && (
                  <>
                    <TtdkTableHead>Status Kejadian</TtdkTableHead>
                    <TtdkTableHead>KLB</TtdkTableHead>
                  </>
                )}
                <TtdkTableHead>Status</TtdkTableHead>
                <TtdkTableHead>Kelengkapan</TtdkTableHead>
                <TtdkTableHead>Diperbarui</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const draft = r.status === 'draf'
                const wk = !ebs && r.tahun && r.minggu ? weeksOf(r.tahun)[r.minggu - 1] : null
                const periode = r.minggu ? (
                  <>
                    Minggu {r.minggu}/{r.tahun}
                    {wk && <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{wk.label}</span>}
                  </>
                ) : (
                  '—'
                )
                return (
                  <TtdkTableRow key={r.id}>
                    <TtdkTableCell>
                      <Link
                        href={`${def.listHref}/${r.id}${draft && input ? '' : '?mode=lihat'}`}
                        className="font-mono font-semibold text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_laporan}
                      </Link>
                    </TtdkTableCell>
                    {ebs ? (
                      <>
                        <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                          {r.tgl_laporan || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <div className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.penyakit || '—'}</div>
                          {r.penyakit_terverifikasi && r.penyakit_terverifikasi !== r.penyakit && (
                            <span className="block text-[10px] text-[var(--ttdk-color-brand-blue-600,#1e81e8)]">
                              Terverifikasi: {r.penyakit_terverifikasi}
                            </span>
                          )}
                          {r.penyakit_terverifikasi && r.penyakit_terverifikasi === r.penyakit && (
                            <span className="block text-[10px] text-[var(--ttdk-brand-strong)]">✓ terverifikasi sama</span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                          {r.tgl_rumor || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">
                          {r.kasus ?? '—'} /{' '}
                          <span className={(r.kematian ?? 0) > 0 ? 'font-bold text-[var(--ttdk-color-red-600,#d93025)]' : ''}>
                            {r.kematian ?? 0}
                          </span>
                        </TtdkTableCell>
                      </>
                    ) : ind ? (
                      <>
                        <TtdkTableCell>
                          <span className="font-medium">{r.nama_pasien || '—'}</span>
                          {(r.kelamin || r.umur) && (
                            <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                              {[r.kelamin ? LP[r.kelamin] || r.kelamin : null, r.umur].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          <span>{r.penyakit_label || r.penyakit || '—'}</span>
                          {r.status_akhir === 'Meninggal' && (
                            <span className="block text-[10px] font-bold text-[var(--ttdk-color-red-600,#d93025)]">
                              Meninggal
                            </span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                          {r.tgl_periksa || '—'}
                        </TtdkTableCell>
                        <TtdkTableCell>{periode}</TtdkTableCell>
                      </>
                    ) : (
                      <>
                        <TtdkTableCell>{periode}</TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">
                          {r.kasus ?? 0} / {r.kematian ?? 0}
                        </TtdkTableCell>
                        <TtdkTableCell className="tabular-nums">{r.kunjungan ?? '—'}</TtdkTableCell>
                      </>
                    )}
                    <TtdkTableCell>
                      <div>{r.unit || '—'}</div>
                      {r.kabkota && (
                        <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{r.kabkota}</span>
                      )}
                      {!ebs && r.petugas && (
                        <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">Petugas: {r.petugas}</span>
                      )}
                      {ebs && r.jenis_unit && (
                        <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">{r.jenis_unit}</span>
                      )}
                    </TtdkTableCell>
                    {ebs && (
                      <>
                        <TtdkTableCell>
                          {r.status_kejadian ? (
                            <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                              {r.status_kejadian.length > 26
                                ? `${r.status_kejadian.slice(0, 24)}…`
                                : r.status_kejadian}
                            </TtdkBadge>
                          ) : (
                            <span className="text-[var(--ttdk-text-icon-secondary)]">—</span>
                          )}
                        </TtdkTableCell>
                        <TtdkTableCell>
                          {r.klb === 'Ya' ? (
                            <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
                              KLB{r.klb_status ? ` · ${r.klb_status}` : ''}
                            </TtdkBadge>
                          ) : r.klb === 'Tidak' ? (
                            <span className="text-[var(--ttdk-text-icon-secondary)]">Tidak</span>
                          ) : (
                            <span className="text-[var(--ttdk-text-icon-secondary)]">—</span>
                          )}
                        </TtdkTableCell>
                      </>
                    )}
                    <TtdkTableCell>
                      <TtdkBadge variant={statusVariant(r.status)} appearance="soft" size="sm" rounded="full" dot>
                        {STATUS_LABEL[r.status] || r.status}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell>
                      {r.error_count === 0 ? (
                        <span className="font-semibold text-[var(--ttdk-color-green-600,#3fa70b)]">Lengkap</span>
                      ) : (
                        <span className="text-[var(--ttdk-color-yellow-700,#d97706)]">
                          {r.error_count} isian belum valid
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {r.updated_at ? `${r.updated_at} WIB` : '—'}
                      {r.created_by_name && (
                        <span className="block font-sans text-[10px]">{r.created_by_name}</span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`${def.listHref}/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_laporan}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {draft && input && (
                          <Link href={`${def.listHref}/${r.id}`} aria-label={`Lanjutkan ${r.no_laporan}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Lanjutkan pengisian">
                              <Pencil className="h-3.5 w-3.5" />
                            </TtdkButton>
                          </Link>
                        )}
                        {draft && input && (
                          <TtdkButton
                            type="button"
                            variant="danger"
                            appearance="soft"
                            size="sm"
                            rounded="md"
                            iconOnly
                            onClick={() => setDel(r)}
                            title="Hapus draf"
                            aria-label={`Hapus ${r.no_laporan}`}
                          >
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

      <Modal open={!!del} title="Hapus draf" onClose={() => !deleting && setDel(null)}>
        {del && (
          <div className="space-y-4">
            <TtdkAlert
              variant="danger"
              appearance="soft"
              rounded="md"
              title={`Hapus draf ${del.no_laporan}?`}
              description="Draf disembunyikan dari daftar (soft delete) dan tercatat di riwayat."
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
              <TtdkButton
                type="button"
                variant="danger"
                size="sm"
                rounded="md"
                onClick={doDelete}
                loading={deleting}
              >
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
