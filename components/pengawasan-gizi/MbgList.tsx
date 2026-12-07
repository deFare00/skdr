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
import { MBG_API, MBG_HREF, mbgFetch, STATUS_LABEL, type MbgListRow } from '@/lib/pengawasan-gizi/api'
import { KesBadge } from './MbgFields'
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

export default function MbgList() {
  const { can } = useAuth()
  const [rows, setRows] = useState<MbgListRow[]>([])
  const [byStatus, setByStatus] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [del, setDel] = useState<MbgListRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams({ page: String(page), per_page: String(perPage) })
      if (status !== 'all') qs.set('status', status)
      if (search.trim()) qs.set('search', search.trim())
      const j = await mbgFetch<{
        data: MbgListRow[]
        total: number
        total_pages: number
        by_status: Record<string, number>
      }>(`${MBG_API}?${qs}`)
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
  }, [status, search, page, perPage])

  useEffect(() => {
    load()
  }, [load])

  const allCount = Object.values(byStatus).reduce((a, b) => a + b, 0)
  const doDelete = async () => {
    if (!del) return
    setDeleting(true)
    try {
      await mbgFetch(`${MBG_API}/${del.id}`, { method: 'DELETE' })
      toast.success(`Draf ${del.no_kunjungan} dihapus`)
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
        title="Pengawasan Gizi MBG"
        subtitle="Kunjungan pengawasan standar gizi Makan Bergizi Gratis ke SPPG oleh Tenaga Pelaksana Gizi Puskesmas — Formulir 1–13 dan rekapitulasi."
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
              <Link href={`${MBG_HREF}/baru`} data-testid="mbg-add">
                <TtdkButton type="button" variant="primary" size="sm" rounded="md">
                  <FilePlus2 className="mr-1.5 h-4 w-4" />
                  Tambah Kunjungan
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
            placeholder="Cari nomor, SPPG, pengawas, TPG, puskesmas, kab/kota…"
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
                <TtdkTableHead>Tanggal</TtdkTableHead>
                <TtdkTableHead>SPPG · Pengawas Gizi</TtdkTableHead>
                <TtdkTableHead>Puskesmas · TPG</TtdkTableHead>
                <TtdkTableHead>Formulir</TtdkTableHead>
                <TtdkTableHead>Ketaatan (F12)</TtdkTableHead>
                <TtdkTableHead>Daya Terima (F13)</TtdkTableHead>
                <TtdkTableHead>Status</TtdkTableHead>
                <TtdkTableHead>Diperbarui</TtdkTableHead>
                <TtdkTableHead align="right">Aksi</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => {
                const draft = r.status === 'draf'
                const pct = Math.round((r.form_terkirim / 13) * 100)
                return (
                  <TtdkTableRow key={r.id}>
                    <TtdkTableCell>
                      <Link
                        href={`${MBG_HREF}/${r.id}${draft && input ? '' : '?mode=lihat'}`}
                        className="font-mono font-semibold text-[var(--ttdk-brand-strong)] hover:underline"
                      >
                        {r.no_kunjungan}
                      </Link>
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                      {r.tanggal || '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <span className="font-medium text-[var(--ttdk-text-icon-primary)]">{r.nama_sppg || '—'}</span>
                      {r.nama_pengawas && (
                        <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                          {r.nama_pengawas}
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <div>{r.puskesmas || '—'}</div>
                      <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                        {[r.kabkota, r.nama_tpg].filter(Boolean).join(' · ')}
                      </span>
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--ttdk-bg-base-secondary)]">
                          <div
                            className="h-full rounded-full bg-[var(--ttdk-brand-default)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="tabular-nums text-[var(--ttdk-text-icon-primary)]">{r.form_terkirim}/13</span>
                      </div>
                      {r.form_draf > 0 && (
                        <span className="text-[10px] text-[var(--ttdk-color-yellow-700,#d97706)]">
                          {r.form_draf} draf
                        </span>
                      )}
                      {r.aspek_dinilai > 0 && (
                        <span className="block text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                          {r.aspek_sesuai}/{r.aspek_dinilai} aspek sesuai
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <KesBadge v={r.rekap_ketaatan} empty="—" />
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <KesBadge v={r.rekap_daya_terima} empty="—" />
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge
                        variant={draft ? 'warning' : 'success'}
                        appearance="soft"
                        size="sm"
                        rounded="full"
                        dot
                      >
                        {STATUS_LABEL[r.status] || r.status}
                      </TtdkBadge>
                      {r.error_count > 0 && (
                        <span className="mt-0.5 block text-[10px] text-[var(--ttdk-color-yellow-700,#d97706)]">
                          identitas belum lengkap
                        </span>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {r.updated_at ? `${r.updated_at} WIB` : '—'}
                      {r.created_by_name && <span className="block font-sans text-[10px]">{r.created_by_name}</span>}
                    </TtdkTableCell>
                    <TtdkTableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`${MBG_HREF}/${r.id}?mode=lihat`} aria-label={`Lihat ${r.no_kunjungan}`}>
                          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly title="Lihat">
                            <Eye className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </Link>
                        {draft && input && (
                          <Link href={`${MBG_HREF}/${r.id}`} aria-label={`Lanjutkan ${r.no_kunjungan}`}>
                            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconOnly title="Lanjutkan">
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
                            aria-label={`Hapus ${r.no_kunjungan}`}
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

      <Modal open={!!del} title="Hapus draf kunjungan" onClose={() => !deleting && setDel(null)}>
        {del && <DeleteBody no={del.no_kunjungan} deleting={deleting} onCancel={() => setDel(null)} onConfirm={doDelete} />}
      </Modal>
    </div>
  )
}

export function DeleteBody({
  no,
  deleting,
  onCancel,
  onConfirm,
}: {
  no: string
  deleting: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="space-y-4">
      <TtdkAlert
        variant="danger"
        appearance="soft"
        rounded="md"
        title={`Hapus draf ${no}?`}
        description="Kunjungan beserta seluruh formulir drafnya disembunyikan dari daftar (soft delete) dan tercatat di riwayat."
      />
      <div className="flex justify-end gap-2">
        <TtdkButton
          type="button"
          variant="neutral"
          appearance="outline"
          size="sm"
          rounded="md"
          onClick={onCancel}
          disabled={deleting}
        >
          Batal
        </TtdkButton>
        <TtdkButton type="button" variant="danger" size="sm" rounded="md" onClick={onConfirm} loading={deleting}>
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          {deleting ? 'Menghapus…' : 'Hapus'}
        </TtdkButton>
      </div>
    </div>
  )
}
