'use client'
// Ringkasan kejadian Keracunan Pangan MBG — 100% SATUSEHAT Design System (--ttdk-* tokens & Ttdk* components)
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CalendarPlus, Check, ClipboardCheck, Eye, FlaskConical, History, Lock, LockOpen, Paperclip, Pencil, Printer, Send, Trash2, TrendingUp } from 'lucide-react'
import { TtdkAlert, TtdkBadge, TtdkButton, TtdkCard, TtdkInput, TtdkTextarea, ttdkToast } from '@/components/ui/Satusehat'
import Modal from '@/components/Modal'
import { SkeletonDetail } from '@/components/ui/Skeleton'
import { setBreadcrumbLeafLabel } from '@/components/layout/Breadcrumbs'
import { useAuth } from '@/lib/skdr-auth'
import { isFilled, visibleFields } from '@/lib/laporan/engine'
import { KP_STEPS } from '@/lib/keracunan-mbg/def'
import { hasil, rows } from '@/lib/keracunan-mbg/rules'
import { EVENT_LABEL, KP_API, KP_HREF, kpFetch, lampiranUrl, STATUS_FLOW, STATUS_LABEL, viewStatus, type KpRecord } from '@/lib/keracunan-mbg/api'
import { HasilPanel } from './KpFields'

type KpBadgeVariant = 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'disabled'
const kpStatusVariant = (st?: string): KpBadgeVariant => (st === 'ditutup' ? 'neutral' : st === 'dilaporkan' ? 'info' : st === 'draf' ? 'warning' : 'success')
const todayWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const numIn = (s: string) => { const t = s.replace(/[^\d]/g, ''); return t === '' ? null : Number(t) }

export default function KpDetail({ id }: { id: number }) {
  const { can } = useAuth()
  const [rec, setRec] = useState<KpRecord | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [tutup, setTutup] = useState(false)

  const load = useCallback(async () => {
    try { const j = await kpFetch<{ data: KpRecord }>(`${KP_API}/${id}`); setRec(j.data) } catch (e) { setErr(e instanceof Error ? e.message : String(e)) }
  }, [id])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    setBreadcrumbLeafLabel(rec?.no_laporan || null)
    return () => setBreadcrumbLeafLabel(null)
  }, [rec?.no_laporan])

  if (err) return <div className="w-full p-6"><TtdkAlert variant="danger" appearance="soft" title="Gagal memuat laporan" description={err} /></div>
  if (!rec) return <SkeletonDetail />

  const d = rec.data
  const h = hasil(d)
  const vs = viewStatus(rec.status, rec.lab_status)
  const input = can('pe_input')
  const flowIdx = STATUS_FLOW.indexOf(vs as any)
  const act = async (path: string, body?: unknown, ok?: string) => {
    setBusy(true)
    try { const j = await kpFetch<{ data: KpRecord }>(`${KP_API}/${id}/${path}`, { method: 'POST', body }); setRec(j.data); if (ok) ttdkToast.success(ok); return true }
    catch (e) { ttdkToast.error(e instanceof Error ? e.message : String(e)); return false } finally { setBusy(false) }
  }
  const pos = rows(d, 'sampel').filter((s) => s.mikro === 'Positif' || s.kimia === 'Positif')

  return (
    <div className="w-full space-y-5 bg-page px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
      <header className="skdr-section-head grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6" data-testid="page-header">
        <div className="min-w-0 lg:col-span-7">
          <h1 className="skdr-section-title">{d.nama_sppg || 'Kejadian Keracunan Pangan MBG'}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ttdk-text-icon-secondary)]">
            <span className="font-sans font-semibold tabular-nums text-[var(--ttdk-text-icon-primary)]">{rec.no_laporan}</span>
            <span>· {[d.kecamatan_nama, rec.kabkota, rec.provinsi].filter(Boolean).join(', ') || 'Wilayah belum diisi'}</span>
            {d.tgl_kejadian && <span>· kejadian {String(d.tgl_kejadian).replace('T', ' ')} WIB</span>}
            <TtdkBadge variant={kpStatusVariant(vs)} appearance="soft" size="sm" rounded="full" dot>{STATUS_LABEL[vs]}</TtdkBadge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
          <Link href={KP_HREF}>
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconLeft={<ArrowLeft className="h-3.5 w-3.5" />}>Daftar</TtdkButton>
          </Link>
          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => window.print()} iconLeft={<Printer className="h-3.5 w-3.5" />}>Cetak</TtdkButton>
          <Link href={`${KP_HREF}/${id}/s1?mode=lihat`}>
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconLeft={<Eye className="h-3.5 w-3.5" />}>Lihat Isian</TtdkButton>
          </Link>
          {input && rec.status !== 'ditutup' && (
            <Link href={`${KP_HREF}/${id}/s1`} data-testid="kp-lengkapi">
              <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" iconLeft={<Pencil className="h-3.5 w-3.5" />}>
                {rec.status === 'draf' ? 'Lanjutkan' : 'Lengkapi'}
              </TtdkButton>
            </Link>
          )}
          {input && rec.status === 'draf' && (
            <Link href={`${KP_HREF}/${id}/s6`}>
              <TtdkButton type="button" variant="primary" size="sm" rounded="md" iconLeft={<Send className="h-3.5 w-3.5" />}>Tinjau &amp; Kirim</TtdkButton>
            </Link>
          )}
          {input && rec.status === 'dilaporkan' && (
            <TtdkButton type="button" variant="neutral" appearance="solid" size="sm" rounded="md" onClick={() => setTutup(true)} disabled={busy} data-testid="kp-tutup" iconLeft={<Lock className="h-3.5 w-3.5" />}>
              Tutup Kejadian
            </TtdkButton>
          )}
          {input && rec.status === 'ditutup' && (
            <TtdkButton type="button" variant="warning" appearance="soft" size="sm" rounded="md" onClick={() => window.confirm('Buka kembali kejadian ini?') && act('buka', undefined, 'Kejadian dibuka kembali')} disabled={busy} data-testid="kp-buka" iconLeft={<LockOpen className="h-3.5 w-3.5" />}>
              Buka Kembali
            </TtdkButton>
          )}
        </div>
      </header>

      {/* Alur status 5 tahap */}
      <TtdkCard variant="bordered" size="sm" rounded="md">
        <ol className="grid grid-cols-5 gap-1 text-center text-[10px] font-semibold sm:text-xs" aria-label="Alur status">
          {STATUS_FLOW.map((s, i) => {
            const done = flowIdx >= 0 && (i < flowIdx || (s === 'ditutup' && vs === 'ditutup'))
            const cur = s === vs
            const skipped = vs === 'ditutup' && (s === 'menunggu_lab' || s === 'hasil_lab') && rec.lab_status === 'belum'
            return (
              <li
                key={s}
                className={`flex flex-col items-center gap-1 rounded-[var(--ttdk-radius-md)] px-1 py-2 ${
                  cur
                    ? 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]'
                    : done
                      ? 'text-[var(--ttdk-color-green-600)]'
                      : 'text-[var(--ttdk-text-icon-disabled)]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                    cur
                      ? 'border-[var(--ttdk-brand-default)] bg-[var(--ttdk-brand-default)] text-[var(--ttdk-text-icon-stay-white)]'
                      : done
                        ? 'border-[var(--ttdk-color-green-500)] bg-[var(--ttdk-color-green-500)] text-[var(--ttdk-text-icon-stay-white)]'
                        : 'border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-card)]'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className={skipped ? 'line-through opacity-60' : ''}>{STATUS_LABEL[s]}</span>
              </li>
            )
          })}
        </ol>
      </TtdkCard>

      {rec.status === 'ditutup' && d.tutup && (
        <TtdkAlert
          variant="neutral"
          appearance="soft"
          rounded="md"
          title={`Ditutup ${d.tutup.tanggal}${d.tutup.oleh ? ` oleh ${d.tutup.oleh}` : ''}`}
          description={`Kesimpulan: ${d.tutup.kesimpulan}${d.tutup.penyebab ? ` · Penyebab: ${d.tutup.penyebab}` : ''}`}
        />
      )}
      {rec.status === 'draf' && rec.errors.length > 0 && (
        <TtdkAlert variant="warning" appearance="soft" rounded="md" title={`${rec.errors.length} isian belum valid — lengkapi sebelum dikirim.`} />
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <TtdkCard variant="bordered" size="md" rounded="md" title="Ringkasan Epidemiologi">
            <HasilPanel h={h} />
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              {[['Rawat inap', d.rawat_inap], ['Rawat jalan', d.rawat_jalan], ['Sembuh', d.sembuh], ['Terpapar', h.terpapar]].map(([l, v]) => (
                <div key={l as string}>
                  <dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">{l}</dt>
                  <dd className="text-base font-bold tabular-nums text-[var(--ttdk-text-icon-primary)]">{v ?? '—'}</dd>
                </div>
              ))}
            </dl>
            {rows(d, 'gejala').length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-[11px] font-semibold text-[var(--ttdk-text-icon-secondary)]">Gejala Dilaporkan</p>
                <div className="space-y-1.5">
                  {[...rows(d, 'gejala')].sort((a, b) => (b.jumlah ?? 0) - (a.jumlah ?? 0)).map((g) => {
                    const pct = h.kasus ? Math.round(((g.jumlah ?? 0) / h.kasus) * 100) : 0
                    return (
                      <div key={g.nama} className="flex items-center gap-2 text-xs">
                        <span className="w-36 shrink-0 truncate text-[var(--ttdk-text-icon-primary)]">{g.nama}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--ttdk-color-neutral-100)]">
                          <span className="block h-full rounded-full bg-[var(--ttdk-brand-default)]" style={{ width: `${Math.min(100, pct)}%` }} />
                        </span>
                        <span className="w-16 text-right tabular-nums text-[var(--ttdk-text-icon-secondary)]">{g.jumlah ?? '–'} · {pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </TtdkCard>

          <Harian rec={rec} setRec={setRec} canEdit={input && rec.status === 'dilaporkan'} />

          <TtdkCard
            variant="bordered"
            size="md"
            rounded="md"
            title={
              <span className="inline-flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Laboratorium
              </span>
            }
            extra={
              input && rec.status !== 'ditutup' ? (
                <Link href={`${KP_HREF}/${id}/s5`} className="text-xs font-semibold text-[var(--ttdk-brand-strong)] hover:underline">
                  {rec.lab_status === 'belum' ? 'Catat pengiriman sampel' : 'Perbarui hasil lab'}
                </Link>
              ) : undefined
            }
          >
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              {[['Laboratorium', d.lab_nama], ['Diambil', d.lab_tgl_ambil], ['Dikirim', d.lab_tgl_kirim], ['Hasil keluar', d.lab_tgl_hasil]].map(([l, v]) => (
                <div key={l as string}>
                  <dt className="text-[11px] font-semibold text-[var(--ttdk-text-icon-disabled)]">{l}</dt>
                  <dd className="text-[var(--ttdk-text-icon-primary)]">{v ? String(v).replace('T', ' ') : '—'}</dd>
                </div>
              ))}
            </dl>
            {rows(d, 'sampel').length > 0 ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-left text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    <tr>
                      <th className="py-1.5">Sampel</th>
                      <th>Kategori</th>
                      <th>Mikrobiologi</th>
                      <th>Kimia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows(d, 'sampel').map((s, i) => (
                      <tr key={i} className="border-t border-[var(--ttdk-stroke-subtle)]">
                        <td className="py-2 text-[var(--ttdk-text-icon-primary)]">
                          <div className="font-medium">{s.sampel || '—'}</div>
                          {s.sumber && <div className="text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{s.sumber}</div>}
                        </td>
                        <td className="text-[var(--ttdk-text-icon-secondary)]">{s.kategori || '—'}</td>
                        <td>
                          <TtdkBadge variant={s.mikro === 'Positif' ? 'danger' : s.mikro === 'Negatif' ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                            {s.mikro || 'Belum'}
                          </TtdkBadge>
                          {s.mikro_detail && <div className="mt-0.5 text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{s.mikro_detail}</div>}
                        </td>
                        <td>
                          <TtdkBadge variant={s.kimia === 'Positif' ? 'danger' : s.kimia === 'Negatif' ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                            {s.kimia || 'Belum'}
                          </TtdkBadge>
                          {s.kimia_detail && <div className="mt-0.5 text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">{s.kimia_detail}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="mt-3 text-xs text-[var(--ttdk-text-icon-disabled)]">Belum ada sampel dicatat.</p>}
            {pos.length > 0 && (
              <p className="mt-2.5 text-xs font-semibold text-[var(--ttdk-text-icon-status-error-strong)]">
                {pos.length} sampel positif: {pos.map((s) => s.sampel || s.kategori).join(', ')}
              </p>
            )}
          </TtdkCard>
        </div>

        <aside className="space-y-4 xl:col-span-4">
          <TtdkCard variant="bordered" size="sm" rounded="md">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">Kelengkapan Laporan</h2>
            <ul className="space-y-1">
              {KP_STEPS.map((st, i) => {
                const fields = visibleFields(st, d).filter((f) => !f.key.startsWith('_'))
                const isi = fields.filter((f) => isFilled(d[f.key])).length
                const n = rec.errors.filter((e) => e.step === st.id).length
                return (
                  <li key={st.id}>
                    <Link href={`${KP_HREF}/${id}/${st.id}${input && rec.status !== 'ditutup' ? '' : '?mode=lihat'}`} className="flex items-center gap-2 rounded-[var(--ttdk-radius-sm)] px-2 py-1.5 text-xs hover:bg-[var(--ttdk-bg-base-secondary)]">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-[var(--ttdk-text-icon-stay-white)] ${n ? 'bg-[var(--ttdk-color-coral-500)]' : isi ? 'bg-[var(--ttdk-color-green-500)]' : 'bg-[var(--ttdk-color-neutral-300)]'}`}>
                        {n || i + 1}
                      </span>
                      <span className="flex-1 font-medium text-[var(--ttdk-text-icon-primary)]">{st.title}</span>
                      <span className="tabular-nums text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">{isi}/{fields.length}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </TtdkCard>

          <TtdkCard variant="bordered" size="sm" rounded="md">
            <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              <ClipboardCheck className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Pengawasan Gizi SPPG
            </h2>
            {rec.pengawasan ? (
              <div className="space-y-1 text-xs">
                <Link href={`/pengawasan-gizi/${rec.pengawasan.id}?mode=lihat`} className="font-sans font-semibold tabular-nums text-[var(--ttdk-brand-strong)] hover:underline">{rec.pengawasan.no_kunjungan}</Link>
                <p className="text-[var(--ttdk-text-icon-secondary)]">Kunjungan {rec.pengawasan.tanggal || '—'} · {rec.pengawasan.form_terkirim}/13 formulir</p>
                <p className="text-[var(--ttdk-text-icon-secondary)]">Ketaatan: <b className="text-[var(--ttdk-text-icon-primary)]">{rec.pengawasan.rekap_ketaatan || '—'}</b> · Daya terima: <b className="text-[var(--ttdk-text-icon-primary)]">{rec.pengawasan.rekap_daya_terima || '—'}</b></p>
              </div>
            ) : <p className="text-xs text-[var(--ttdk-text-icon-disabled)]">{d.nama_sppg ? 'Belum ada kunjungan pengawasan gizi untuk SPPG ini.' : 'Isi nama SPPG untuk menautkan hasil pengawasan gizi.'}</p>}
          </TtdkCard>

          {rec.lampiran.length > 0 && (
            <TtdkCard variant="bordered" size="sm" rounded="md">
              <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
                <Paperclip className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Lampiran
              </h2>
              <ul className="space-y-1 text-xs">
                {rec.lampiran.map((l) => (
                  <li key={l.id}>
                    <a href={lampiranUrl(id, l.id)} target="_blank" rel="noreferrer" className="font-medium text-[var(--ttdk-brand-strong)] hover:underline">{l.nama_file}</a>{' '}
                    <span className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">· {l.kategori === 'lab' ? 'hasil lab' : l.kategori === 'gejala' ? 'dokumentasi gejala' : 'umum'}</span>
                  </li>
                ))}
              </ul>
            </TtdkCard>
          )}

          <TtdkCard variant="bordered" size="sm" rounded="md">
            <h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              <History className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Riwayat
            </h2>
            <ul className="space-y-2 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
              {rec.events.map((e, i) => (
                <li key={i} className="border-l-2 border-[var(--ttdk-stroke-subtle)] pl-2">
                  <span className="font-sans text-[10.5px] tabular-nums text-[var(--ttdk-text-icon-disabled)]">{e.at} WIB</span>
                  <br />
                  <span className="font-medium text-[var(--ttdk-text-icon-primary)]">{EVENT_LABEL[e.event] || e.event}</span>
                  {e.note ? ` · ${e.note}` : ''}
                  {e.actor ? ` · ${e.actor}` : ''}
                </li>
              ))}
            </ul>
          </TtdkCard>
        </aside>
      </div>

      <Modal open={tutup} title="Tutup kejadian" onClose={() => !busy && setTutup(false)}>
        <TutupForm busy={busy} onCancel={() => setTutup(false)} labBelum={rec.lab_status !== 'hasil'} onSubmit={async (b) => { if (await act('tutup', b, 'Kejadian ditutup')) setTutup(false) }} />
      </Modal>
    </div>
  )
}

function Harian({ rec, setRec, canEdit }: { rec: KpRecord; setRec: (r: KpRecord) => void; canEdit: boolean }) {
  const last = rec.updates[0]
  const blank = () => ({ tanggal: todayWib(), kasus: last?.kasus ?? rec.data.jumlah_kasus ?? null, meninggal: last?.meninggal ?? rec.data.jumlah_meninggal ?? 0, rawat_inap: null as number | null, rawat_jalan: null as number | null, sembuh: null as number | null, catatan: '' })
  const [f, setF] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [open, setOpen] = useState(false)
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }))
  const submit = async () => {
    if (f.kasus === null || f.meninggal === null) { ttdkToast.error('Isi jumlah kasus dan meninggal (kumulatif)'); return }
    setSaving(true)
    try {
      const j = await kpFetch<{ data: KpRecord; warnings: string[] }>(`${KP_API}/${rec.id}/harian`, { method: 'POST', body: { ...f, catatan: f.catatan.trim() || null } })
      setRec(j.data); setOpen(false)
      ttdkToast.success(`Update ${f.tanggal} tersimpan`)
      j.warnings?.forEach((w) => ttdkToast.warning(w))
    } catch (e) { ttdkToast.error(e instanceof Error ? e.message : String(e)) } finally { setSaving(false) }
  }
  const remove = async (uid: number, tgl: string) => {
    if (!window.confirm(`Hapus update tanggal ${tgl}?`)) return
    try { const j = await kpFetch<{ data: KpRecord }>(`${KP_API}/${rec.id}/harian/${uid}`, { method: 'DELETE' }); setRec(j.data); ttdkToast.success('Update dihapus') } catch (e) { ttdkToast.error(e instanceof Error ? e.message : String(e)) }
  }
  const series = [...rec.updates].reverse()
  const max = Math.max(1, ...series.map((u) => u.kasus))
  return (
    <div data-testid="kp-harian">
      <TtdkCard
        variant="bordered"
        size="md"
        rounded="md"
        title={
          <span className="inline-flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--ttdk-brand-strong)]" /> Update Kasus Harian
          </span>
        }
        extra={
          canEdit && !open ? (
            <TtdkButton type="button" variant="primary" appearance="solid" size="sm" onClick={() => { setF(blank()); setOpen(true) }} data-testid="kp-harian-add" iconLeft={<CalendarPlus className="h-3.5 w-3.5" />}>
              Tambah Update
            </TtdkButton>
          ) : undefined
        }
      >
        {rec.status === 'draf' && <p className="text-xs text-[var(--ttdk-text-icon-disabled)]">Update harian tersedia setelah laporan dikirim.</p>}
        {open && (
          <div className="mb-4 space-y-3 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-brand-200)] bg-[var(--ttdk-brand-subtle)]/35 p-3">
            <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">Isi angka <b>kumulatif</b> sampai tanggal ini. Update terbaru otomatis menjadi total kejadian.</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
              <div className="col-span-2">
                <TtdkInput type="date" size="sm" rounded="lg" block label="Tanggal" max={todayWib()} min={String(rec.data.tgl_kejadian || '').slice(0, 10) || undefined} value={f.tanggal} onChange={(e: any) => set('tanggal', e.target.value)} />
              </div>
              {([['kasus', 'Kasus *'], ['meninggal', 'Meninggal *'], ['rawat_inap', 'Rawat Inap'], ['rawat_jalan', 'Rawat Jalan']] as const).map(([k, l]) => (
                <TtdkInput key={k} size="sm" rounded="lg" block label={l} value={f[k] ?? ''} placeholder="—" inputClass="text-center tabular-nums" onChange={(e: any) => set(k, numIn(e.target.value))} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
              <TtdkInput size="sm" rounded="lg" block label="Sembuh" value={f.sembuh ?? ''} placeholder="—" inputClass="text-center tabular-nums" onChange={(e: any) => set('sembuh', numIn(e.target.value))} />
              <div className="col-span-2 sm:col-span-5">
                <TtdkInput size="sm" rounded="lg" block label="Catatan" maxLength={500} value={f.catatan} placeholder="mis. 7 kasus baru dari SDN 2" onChange={(e: any) => set('catatan', e.target.value)} />
              </div>
            </div>
            {last && f.kasus !== null && f.kasus < last.kasus && (
              <p className="text-xs font-medium text-[var(--ttdk-text-icon-status-warning-strong)]">⚠ Kasus lebih kecil dari update sebelumnya ({last.kasus}) — angka harus kumulatif.</p>
            )}
            <div className="flex justify-end gap-2">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" onClick={() => setOpen(false)} disabled={saving}>Batal</TtdkButton>
              <TtdkButton type="button" variant="primary" appearance="solid" size="sm" onClick={submit} disabled={saving} loading={saving} data-testid="kp-harian-simpan" iconLeft={<Check className="h-3.5 w-3.5" />}>Simpan Update</TtdkButton>
            </div>
          </div>
        )}
        {series.length > 0 ? (
          <>
            <div className="mb-3 flex h-24 items-end gap-1 rounded-[var(--ttdk-radius-md)] bg-[var(--ttdk-bg-base-secondary)] px-2 pt-2" aria-label="Grafik kasus kumulatif">
              {series.map((u) => (
                <div key={u.id} className="flex min-w-0 flex-1 flex-col items-center gap-0.5" title={`${u.tanggal}: ${u.kasus} kasus, ${u.meninggal} meninggal`}>
                  <span className="text-[9px] font-bold tabular-nums text-[var(--ttdk-text-icon-secondary)]">{u.kasus}</span>
                  <span className="w-full max-w-[28px] rounded-t bg-[var(--ttdk-brand-default)]" style={{ height: `${Math.max(4, (u.kasus / max) * 64)}px` }} />
                  <span className="truncate text-[9px] text-[var(--ttdk-text-icon-disabled)]">{u.tanggal.slice(5)}</span>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                  <tr><th className="py-1">Tanggal</th><th className="text-right">Kasus</th><th className="text-right">Baru</th><th className="text-right">Meninggal</th><th className="text-right">Inap</th><th className="text-right">Jalan</th><th className="text-right">Sembuh</th><th className="pl-3">Catatan</th><th /></tr>
                </thead>
                <tbody>
                  {rec.updates.map((u, i) => {
                    const prev = rec.updates[i + 1]
                    const base = prev ? prev.kasus : rec.data._awal?.jumlah_kasus
                    const baru = typeof base === 'number' ? u.kasus - base : null
                    return (
                      <tr key={u.id} className="border-t border-[var(--ttdk-stroke-subtle)]">
                        <td className="py-1.5 font-sans tabular-nums text-[var(--ttdk-text-icon-primary)]">{u.tanggal}</td>
                        <td className="text-right font-semibold tabular-nums text-[var(--ttdk-text-icon-primary)]">{u.kasus}</td>
                        <td className={`text-right tabular-nums ${baru && baru > 0 ? 'font-semibold text-[var(--ttdk-text-icon-status-error-strong)]' : 'text-[var(--ttdk-text-icon-disabled)]'}`}>{baru === null ? '—' : baru > 0 ? `+${baru}` : baru}</td>
                        <td className={`text-right tabular-nums ${u.meninggal ? 'font-bold text-[var(--ttdk-text-icon-status-error-strong)]' : 'text-[var(--ttdk-text-icon-secondary)]'}`}>{u.meninggal}</td>
                        <td className="text-right tabular-nums text-[var(--ttdk-text-icon-secondary)]">{u.rawat_inap ?? '—'}</td>
                        <td className="text-right tabular-nums text-[var(--ttdk-text-icon-secondary)]">{u.rawat_jalan ?? '—'}</td>
                        <td className="text-right tabular-nums text-[var(--ttdk-text-icon-secondary)]">{u.sembuh ?? '—'}</td>
                        <td className="max-w-[220px] truncate pl-3 text-[var(--ttdk-text-icon-secondary)]" title={u.catatan || ''}>
                          {u.catatan || ''}
                          <span className="block text-[10px] text-[var(--ttdk-text-icon-disabled)]">{u.created_by_name}</span>
                        </td>
                        <td>
                          {canEdit && (
                            <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly onClick={() => remove(u.id, u.tanggal)} aria-label={`Hapus update ${u.tanggal}`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </TtdkButton>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : rec.status !== 'draf' && <p className="text-xs text-[var(--ttdk-text-icon-disabled)]">Belum ada update. Angka laporan awal: {rec.data.jumlah_kasus ?? '—'} kasus, {rec.data.jumlah_meninggal ?? '—'} meninggal.</p>}
      </TtdkCard>
    </div>
  )
}

function TutupForm({ busy, labBelum, onCancel, onSubmit }: { busy: boolean; labBelum: boolean; onCancel: () => void; onSubmit: (b: { kesimpulan: string; penyebab: string | null }) => void }) {
  const [kes, setKes] = useState('')
  const [peny, setPeny] = useState('')
  const PRESET = ['KLB keracunan pangan — sumber pangan MBG terkonfirmasi lab', 'KLB keracunan pangan — sumber diduga pangan MBG (tanpa konfirmasi lab)', 'Bukan keracunan pangan MBG']
  return (
    <div className="space-y-3 text-xs">
      {labBelum && <TtdkAlert variant="warning" appearance="soft" title="Hasil laboratorium belum dicatat. Kejadian tetap dapat ditutup." />}
      <div className="ttdk-form-item">
        <label htmlFor="kp-kes" className="ttdk-form-label">Kesimpulan <span className="ttdk-form-required">*</span></label>
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {PRESET.map((p) => (
            <TtdkButton key={p} type="button" rounded="full" size="sm" variant={kes === p ? 'primary' : 'neutral'} appearance={kes === p ? 'solid' : 'outline'} onClick={() => setKes(p)}>
              {p}
            </TtdkButton>
          ))}
        </div>
        <TtdkTextarea id="kp-kes" size="sm" rows={3} maxLength={500} showCount value={kes} onChange={(e: any) => setKes(e.target.value)} block />
      </div>
      <div className="ttdk-form-item">
        <label htmlFor="kp-peny" className="ttdk-form-label">Penyebab / faktor risiko <span className="ttdk-form-optional">(Opsional)</span></label>
        <TtdkTextarea id="kp-peny" size="sm" rows={2} maxLength={500} showCount value={peny} placeholder="mis. nasi disimpan suhu ruang > 4 jam" onChange={(e: any) => setPeny(e.target.value)} block />
      </div>
      <div className="flex justify-end gap-2">
        <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" onClick={onCancel} disabled={busy}>Batal</TtdkButton>
        <TtdkButton type="button" variant="danger" appearance="solid" size="sm" disabled={busy || !kes.trim()} loading={busy} onClick={() => onSubmit({ kesimpulan: kes.trim(), penyebab: peny.trim() || null })} iconLeft={<Lock className="h-3.5 w-3.5" />}>Tutup Kejadian</TtdkButton>
      </div>
    </div>
  )
}
