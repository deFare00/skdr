'use client'
// Renderer isian khusus Keracunan Pangan MBG — 100% SATUSEHAT Design System (--ttdk-* tokens & Ttdk* components)
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Activity, Check, Download, FileUp, FlaskConical, Info, Lightbulb, Loader2, Paperclip, Plus, Search, Sparkles, Trash2, Wand2, X } from 'lucide-react'
import { TtdkBadge, TtdkButton, TtdkCheckbox, TtdkChip, TtdkInput, ttdkToast } from '@/components/ui/Satusehat'
import SearchSelect from '@/components/ui/SearchSelect'
import { FieldView, type FieldCtx } from '@/components/laporan/LaporanFields'
import { isReq, type Data, type FieldDef } from '@/lib/laporan/engine'
import { GEJALA, HASIL_LAB, PETUGAS, SAMPEL_KATEGORI, SOP, SUMBER_AIR, cnt, hasil, rows, saranDiagnosa, totalPorsi, type Hasil } from '@/lib/keracunan-mbg/rules'
import { KP_API, kpFetch, lampiranUrl, uploadKpLampiran, type KpLampiran, type KpSppg } from '@/lib/keracunan-mbg/api'

export interface KpCtx {
  fctx: FieldCtx
  data: Data
  readOnly: boolean
  lampiranReadOnly: boolean
  errs: Record<string, string[]>
  warns: Record<string, string[]>
  show: (key: string) => boolean
  touch: (key: string) => void
  set: (key: string, v: any, extra?: Data) => void
  patch: (p: Data) => void
  today: string
  rid: number | null
  ensureSaved: () => Promise<number | null>
  lampiran: KpLampiran[]
  setLampiran: (l: KpLampiran[]) => void
  limits: { max_bytes: number; tipe: string[] }
}

const OPT: Record<string, string[]> = { sumber_air: SUMBER_AIR, sampel_kategori: SAMPEL_KATEGORI, hasil_lab: HASIL_LAB, yt: ['Ya', 'Tidak'] }
const opts = (l: string[]) => l.map((x) => ({ value: x, label: x }))
const cellCls =
  'w-full min-w-0 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2 py-1.5 text-sm text-[var(--ttdk-text-icon-primary)] focus:border-[var(--ttdk-brand-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ttdk-brand-100)] disabled:bg-[var(--ttdk-bg-secondary-disabled)]'
const fmt = (x: number | null | undefined, suf = '') => (x === null || x === undefined ? '—' : `${String(x).replace('.', ',')}${suf}`)
const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
const parseNum = (s: string) => { const t = s.replace(/[^\d]/g, ''); return t === '' ? null : Number(t) }
let seq = 0
const rid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`

export function KpFieldView({ f, ctx }: { f: FieldDef; ctx: KpCtx }) {
  if (f.type !== 'mbg') return <FieldView f={f} ctx={ctx.fctx} />
  const kind = f.mbg!.kind
  const shown = ctx.show(f.key)
  const errs = shown ? ctx.errs[f.key] || [] : []
  const warns = ctx.warns[f.key] || []
  const wide = f.wide || ['sekolah', 'gejala', 'sop', 'rows', 'petugas', 'lampiran', 'hasil', 'saran'].includes(kind)
  const bare = ['hasil', 'sum', 'inkubasi', 'pct', 'saran'].includes(kind)
  const req = isReq(f, ctx.data)
  return (
    <div data-field={f.key} className={`ttdk-form-item ${wide ? 'sm:col-span-2' : ''} ${f.child ? 'border-l-2 border-[var(--ttdk-brand-200)] pl-3' : ''} min-w-0`}>
      {!bare && (
        <label htmlFor={`kp-${f.key}`} className="ttdk-form-label flex-wrap">
          <span>{f.label}</span>
          {req ? <span className="ttdk-form-required" aria-hidden="true">*</span> : <span className="ttdk-form-optional">(Opsional)</span>}
          {ctx.fctx.auto[f.key] && (
            <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
              <span className="inline-flex items-center gap-1" title={ctx.fctx.auto[f.key]}>
                <Sparkles size={10} /> Otomatis
              </span>
            </TtdkBadge>
          )}
        </label>
      )}
      <Control f={f} ctx={ctx} invalid={errs.length > 0} />
      {f.hint && !errs.length && <p className="ttdk-form-helper-text">{f.hint}</p>}
      {errs.map((m, i) => <p key={`e${i}`} className="ttdk-form-error-msg" role="alert">{m}</p>)}
      {warns.map((m, i) => <p key={`w${i}`} className="ttdk-form-helper-text font-medium text-[var(--ttdk-text-icon-status-warning-strong)]">⚠ {m}</p>)}
    </div>
  )
}

function Control({ f, ctx, invalid }: { f: FieldDef; ctx: KpCtx; invalid: boolean }) {
  const p = f.mbg!
  switch (p.kind) {
    case 'datetime': return <DateTime f={f} ctx={ctx} invalid={invalid} />
    case 'chips': return <Chips value={ctx.data[f.key]} options={p.options} disabled={ctx.readOnly} onChange={(v) => { ctx.set(f.key, v); ctx.touch(f.key) }} id={`kp-${f.key}`} />
    case 'hasil': return <HasilPanel h={hasil(ctx.data)} compact={!!p.compact} />
    case 'sum': return <SumCheck ctx={ctx} keys={p.keys} label={p.label} />
    case 'inkubasi': return <Inkubasi ctx={ctx} apply={!!p.apply} />
    case 'pct': { const h = hasil(ctx.data); return <Chip tone={h.pct_penjamah === null ? 'muted' : h.pct_penjamah >= 80 ? 'ok' : 'warn'}>Penjamah terlatih: <b>{fmt(h.pct_penjamah, '%')}</b>{h.pct_penjamah !== null && h.pct_penjamah < 80 ? ' — di bawah 80%' : ''}</Chip> }
    case 'labstatus': { const s = hasil(ctx.data).lab_status; return <Chip tone={s === 'hasil' ? 'ok' : s === 'dikirim' ? 'info' : 'muted'}><FlaskConical className="h-3.5 w-3.5" /> {s === 'hasil' ? 'Hasil Lab' : s === 'dikirim' ? 'Menunggu hasil lab' : 'Belum ada sampel'}</Chip> }
    case 'sppg': return <Sppg f={f} ctx={ctx} invalid={invalid} />
    case 'sekolah': return <Sekolah ctx={ctx} />
    case 'gejala': return <Gejala ctx={ctx} />
    case 'sop': return <Sop ctx={ctx} />
    case 'rows': return <Rows f={f} ctx={ctx} />
    case 'petugas': return <Petugas ctx={ctx} />
    case 'saran': return <Saran ctx={ctx} />
    case 'lampiran': return <LampiranBox ctx={ctx} kategori={p.kategori} label={f.label} />
  }
  return null
}

export function Chip({ tone, children }: { tone: 'ok' | 'warn' | 'info' | 'muted' | 'bad'; children: ReactNode }) {
  const cls = {
    ok: 'border-[var(--ttdk-color-green-200)] bg-[var(--ttdk-color-green-100)] text-[var(--ttdk-color-green-700)]',
    warn: 'border-[var(--ttdk-color-yellow-200)] bg-[var(--ttdk-color-yellow-100)] text-[var(--ttdk-text-icon-status-warning-strong)]',
    info: 'border-[var(--ttdk-color-brand-blue-200)] bg-[var(--ttdk-color-brand-blue-100)] text-[var(--ttdk-color-brand-blue-700)]',
    muted: 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]',
    bad: 'border-[var(--ttdk-color-red-200)] bg-[var(--ttdk-color-red-100)] text-[var(--ttdk-text-icon-status-error-strong)]',
  }[tone]
  return <div className={`inline-flex flex-wrap items-center gap-1.5 rounded-[var(--ttdk-radius-sm)] border px-3 py-2 text-xs ${cls}`}>{children}</div>
}

export function Chips({ value, options, disabled, onChange, id, size = 'md' }: { value: any; options: string[]; disabled?: boolean; onChange: (v: string | null) => void; id?: string; size?: 'sm' | 'md' }) {
  return (
    <div id={id} role="radiogroup" className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value === o
        const neg = /^Tidak/.test(o)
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
            {on && <Check className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} strokeWidth={3} />}
          </TtdkChip>
        )
      })}
    </div>
  )
}

function DateTime({ f, ctx, invalid }: { f: FieldDef; ctx: KpCtx; invalid: boolean }) {
  const v: string = ctx.data[f.key] || ''
  const now = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 16)
  const date = v.slice(0, 10)
  const time = v.length > 10 ? v.slice(11, 16) : ''
  const setParts = (d: string, t: string) => ctx.set(f.key, d ? `${d}T${t || '00:00'}` : null)
  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <TtdkInput
            id={`kp-${f.key}`}
            type="date"
            size="sm"
            rounded="lg"
            block
            error={invalid}
            max={ctx.today}
            disabled={ctx.readOnly}
            value={date}
            onChange={(e: any) => setParts(e.target.value, time)}
            onBlur={() => ctx.touch(f.key)}
          />
        </div>
        <div className="w-[120px] shrink-0">
          <TtdkInput
            type="time"
            size="sm"
            rounded="lg"
            block
            aria-label={`Jam ${f.label}`}
            disabled={ctx.readOnly || !date}
            value={time}
            inputClass="tabular-nums"
            onChange={(e: any) => setParts(date, e.target.value)}
            onBlur={() => ctx.touch(f.key)}
          />
        </div>
      </div>
      {!ctx.readOnly && (
        <div className="flex flex-wrap gap-1.5">
          {f.mbg?.now && (
            <TtdkChip size="sm" variant="neutral" appearance="outline" rounded="full" label="Sekarang" onClick={() => ctx.set(f.key, now())} />
          )}
          {[['Hari ini', 0], ['Kemarin', -1]].map(([l, dd]) => (
            <TtdkChip
              key={l as string}
              size="sm"
              variant="neutral"
              appearance="outline"
              rounded="full"
              label={l as string}
              onClick={() => {
                const x = new Date(`${ctx.today}T00:00:00Z`)
                x.setUTCDate(x.getUTCDate() + (dd as number))
                setParts(x.toISOString().slice(0, 10), time)
              }}
            />
          ))}
          {f.key === 'jam_gejala' && ctx.data.jam_makan && !v && (
            <TtdkChip
              size="sm"
              variant="primary"
              appearance="soft"
              rounded="full"
              label="Hari yang sama dgn makan"
              onClick={() => setParts(String(ctx.data.jam_makan).slice(0, 10), '')}
            />
          )}
        </div>
      )}
    </div>
  )
}

export function HasilPanel({ h, compact }: { h: Hasil; compact?: boolean }) {
  const box = (label: string, val: string, sub: string, tone: string) => (
    <div className={`rounded-[var(--ttdk-radius-md)] border px-3 py-2 ${tone}`}>
      <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">{label}</div>
      <div className="text-lg font-bold tabular-nums">{val}</div>
      <div className="text-[10px] opacity-75">{sub}</div>
    </div>
  )
  const arTone =
    h.ar === null
      ? 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]'
      : h.ar >= 20
        ? 'border-[var(--ttdk-color-red-200)] bg-[var(--ttdk-color-red-100)] text-[var(--ttdk-text-icon-status-error-strong)]'
        : 'border-[var(--ttdk-brand-200)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]'
  const cfrTone = h.cfr
    ? 'border-[var(--ttdk-color-red-200)] bg-[var(--ttdk-color-red-100)] text-[var(--ttdk-text-icon-status-error-strong)]'
    : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]'
  const neutralTone = 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-primary)]'
  return (
    <div className={`grid gap-2 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
      {box('Attack rate', fmt(h.ar, '%'), h.terpapar !== null ? `${h.kasus ?? '–'} dari ${h.terpapar} terpapar${h.terpapar_sumber === 'porsi' ? ' (total porsi)' : ''}` : 'isi porsi sekolah / jumlah terpapar', arTone)}
      {box('CFR', fmt(h.cfr, '%'), `${h.meninggal ?? '–'} meninggal dari ${h.kasus ?? '–'} kasus`, cfrTone)}
      {box('Sekolah', String(h.sekolah), h.sekolah ? 'tercatat' : 'belum ada daftar', neutralTone)}
      {!compact && box('Inkubasi (saran)', fmt(h.inkubasi_saran, ' jam'), 'jam makan → gejala pertama', neutralTone)}
    </div>
  )
}

function SumCheck({ ctx, keys, label }: { ctx: KpCtx; keys: string[]; label: string }) {
  const vals = keys.map((k) => cnt(ctx.data, k))
  if (vals.every((x, i) => x === null || keys[i] === 'jumlah_meninggal')) return null
  const total = vals.reduce<number>((a, x) => a + (x ?? 0), 0)
  const kasus = cnt(ctx.data, 'jumlah_kasus')
  if (kasus === null) return null
  return <Chip tone={total === kasus ? 'ok' : 'warn'}><Activity className="h-3.5 w-3.5" /> {label}: <b className="tabular-nums">{total}</b> {total === kasus ? '= jumlah kasus ✓' : `≠ jumlah kasus (${kasus})`}</Chip>
}

function Inkubasi({ ctx, apply }: { ctx: KpCtx; apply: boolean }) {
  const h = hasil(ctx.data)
  if (h.inkubasi_saran === null) {
    return (
      <p className="ttdk-form-helper-text">
        <Info className="mr-1 inline h-3 w-3" />
        Isi tanggal &amp; jam makan serta gejala pertama (langkah 1) untuk menghitung perkiraan masa inkubasi.
      </p>
    )
  }
  const val = String(h.inkubasi_saran).replace('.', ',')
  const empty = ['inkubasi_min', 'inkubasi_max', 'inkubasi_rata', 'inkubasi_median'].every((k) => !ctx.data[k])
  return (
    <Chip tone="info">
      <Wand2 className="h-3.5 w-3.5" /> Makan → gejala pertama: <b>{val} jam</b>
      {apply && !ctx.readOnly && (
        <TtdkButton
          type="button"
          variant="info"
          appearance="solid"
          size="sm"
          rounded="md"
          onClick={() => ctx.patch(empty ? { inkubasi_min: val } : { inkubasi_min: ctx.data.inkubasi_min || val })}
        >
          Pakai sebagai inkubasi terpendek
        </TtdkButton>
      )}
    </Chip>
  )
}

function Sppg({ f, ctx, invalid }: { f: FieldDef; ctx: KpCtx; invalid: boolean }) {
  const v: string = ctx.data[f.key] || ''
  const [open, setOpen] = useState(false)
  const [list, setList] = useState<KpSppg[]>([])
  const [loading, setLoading] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!open || ctx.readOnly) return
    if (t.current) clearTimeout(t.current)
    t.current = setTimeout(async () => {
      setLoading(true)
      const qs = new URLSearchParams()
      if (v.trim()) qs.set('q', v.trim())
      if (ctx.data.kabkota_id) qs.set('kabkota_id', String(ctx.data.kabkota_id))
      try { const j = await kpFetch<{ data: KpSppg[] }>(`${KP_API}-ref/sppg?${qs}`); setList(j.data || []) } catch { setList([]) } finally { setLoading(false) }
    }, 220)
    return () => { if (t.current) clearTimeout(t.current) }
  }, [open, v, ctx.data.kabkota_id, ctx.readOnly])

  const pick = (s: KpSppg) => {
    const extra: Data = {}
    if (s.yayasan) extra.yayasan_sppg = s.yayasan
    if (s.kode) extra.kode_sppg = s.kode
    if (s.provinsi_id && !ctx.data.provinsi_id) extra.provinsi_id = s.provinsi_id
    if (s.kabkota_id && !ctx.data.kabkota_id) { extra.kabkota_id = s.kabkota_id; if (!ctx.data.provinsi_id && s.provinsi_id) extra.provinsi_id = s.provinsi_id }
    ctx.set(f.key, s.nama, extra)
    setOpen(false)
  }

  return (
    <div className="relative">
      <TtdkInput
        id={`kp-${f.key}`}
        size="sm"
        rounded="lg"
        block
        error={invalid}
        iconLeft={<Search className="h-3.5 w-3.5" />}
        value={v}
        maxLength={200}
        disabled={ctx.readOnly}
        placeholder="Cari / ketik nama SPPG…"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => setOpen(false), 150); ctx.touch(f.key) }}
        onChange={(e: any) => { ctx.set(f.key, e.target.value); setOpen(true) }}
      />
      {open && !ctx.readOnly && (loading || list.length > 0) && (
        <ul
          style={{ boxShadow: 'var(--ttdk-shadow-md)' }}
          className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] py-1 text-xs"
          role="listbox"
        >
          {loading && <li className="flex items-center gap-1.5 px-3 py-2 text-[var(--ttdk-text-icon-disabled)]"><Loader2 className="h-3 w-3 animate-spin" /> Mencari SPPG…</li>}
          {list.map((s) => (
            <li key={s.nama}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                className="block w-full px-3 py-2 text-left hover:bg-[var(--ttdk-brand-subtle)]/50"
              >
                <span className="font-semibold text-[var(--ttdk-text-icon-primary)]">{s.nama}</span>
                <span className="block text-[10.5px] text-[var(--ttdk-text-icon-secondary)]">
                  {[s.yayasan, s.kode].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Sekolah({ ctx }: { ctx: KpCtx }) {
  const list = rows(ctx.data, 'sekolah')
  const ro = ctx.readOnly
  const put = (next: Data[]) => ctx.set('sekolah', next)
  const upd = (i: number, k: string, val: any) => put(list.map((r, n) => (n === i ? { ...r, [k]: val } : r)))
  const porsi = totalPorsi(ctx.data)
  const siswa = list.reduce((a, r) => a + (cnt(r, 'siswa') ?? 0), 0)
  return (
    <div className="space-y-2">
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]">
          <table className="w-full min-w-[740px] text-xs">
            <thead className="bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]"><tr>
              <th className="px-2 py-2 text-left font-semibold">Nama sekolah</th>
              <th className="w-24 px-1 py-2 font-semibold">Siswa</th>
              <th className="w-24 px-1 py-2 font-semibold">Porsi MBG</th>
              <th className="px-1 py-2 font-semibold">Pembina UKS</th>
              <th className="px-1 py-2 font-semibold">Uji organoleptik</th>
              <th className="px-1 py-2 font-semibold">Sarana CTPS</th>
              <th className="w-9" />
            </tr></thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={r.id || i} className="border-t border-[var(--ttdk-stroke-subtle)] align-middle">
                  <td className="px-1.5 py-1"><input aria-label={`Nama sekolah ${i + 1}`} className={cellCls} value={r.nama ?? ''} disabled={ro} maxLength={200} placeholder="mis. SDN 1 Sukamaju" onChange={(e) => upd(i, 'nama', e.target.value)} onBlur={() => ctx.touch('sekolah')} /></td>
                  {(['siswa', 'porsi'] as const).map((k) => <td key={k} className="px-1 py-1"><input aria-label={`${k} ${i + 1}`} inputMode="numeric" className={`${cellCls} text-center tabular-nums`} value={r[k] ?? ''} disabled={ro} placeholder="0" onChange={(e) => upd(i, k, parseNum(e.target.value))} /></td>)}
                  {(['uks', 'organoleptik', 'ctps'] as const).map((k) => <td key={k} className="px-1 py-1"><Chips size="sm" value={r[k]} options={['Ya', 'Tidak']} disabled={ro} onChange={(v) => upd(i, k, v)} /></td>)}
                  <td className="px-1">
                    {!ro && (
                      <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly aria-label={`Hapus sekolah ${i + 1}`} onClick={() => put(list.filter((_, n) => n !== i))}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </TtdkButton>
                    )}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)] font-semibold text-[var(--ttdk-text-icon-primary)]">
                <td className="px-2 py-1.5">Total ({list.length} sekolah)</td>
                <td className="text-center tabular-nums">{siswa || '—'}</td>
                <td className="text-center tabular-nums text-[var(--ttdk-brand-strong)]">{porsi ?? '—'}</td>
                <td colSpan={4} />
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {!ro && <TtdkButton type="button" variant="primary" appearance="outline" size="sm" onClick={() => put([...list, { id: rid() }])} iconLeft={<Plus className="h-3.5 w-3.5" />}>Tambah sekolah</TtdkButton>}
      {ro && !list.length && <p className="ttdk-form-helper-text">Belum ada sekolah.</p>}
    </div>
  )
}

function Gejala({ ctx }: { ctx: KpCtx }) {
  const list = rows(ctx.data, 'gejala')
  const ro = ctx.readOnly
  const kasus = cnt(ctx.data, 'jumlah_kasus')
  const [lain, setLain] = useState('')
  const idx = (nm: string) => list.findIndex((r) => String(r.nama || '').toLowerCase() === nm.toLowerCase())
  const toggle = (nm: string) => { const i = idx(nm); ctx.set('gejala', i >= 0 ? list.filter((_, n) => n !== i) : [...list, { nama: nm, jumlah: null }]); ctx.touch('gejala') }
  const setJ = (nm: string, v: number | null) => ctx.set('gejala', list.map((r) => (r.nama === nm ? { ...r, jumlah: v } : r)))
  const extra = list.filter((r) => !GEJALA.includes(r.nama))
  const item = (nm: string, custom = false) => {
    const i = idx(nm)
    const on = i >= 0
    const j = on ? cnt(list[i], 'jumlah') : null
    const over = on && j !== null && kasus !== null && j > kasus
    return (
      <div
        key={nm}
        className={`flex items-center gap-2 rounded-[var(--ttdk-radius-sm)] border px-2.5 py-1.5 ${
          on
            ? over
              ? 'border-[var(--ttdk-color-red-400)] bg-[var(--ttdk-color-red-100)]/40'
              : 'border-[var(--ttdk-brand-300)] bg-[var(--ttdk-brand-subtle)]/50'
            : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <TtdkCheckbox size="sm" checked={on} disabled={ro} onChange={() => toggle(nm)} label={`${nm}${custom ? ' (lain)' : ''}`} />
        </div>
        {on && (
          <span className="flex items-center gap-1">
            <input
              aria-label={`Jumlah kasus ${nm}`}
              inputMode="numeric"
              disabled={ro}
              value={list[i].jumlah ?? ''}
              placeholder="jml"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setJ(nm, parseNum(e.target.value))}
              onBlur={() => ctx.touch('gejala')}
              className={`w-14 rounded-[var(--ttdk-radius-xs)] border bg-[var(--ttdk-bg-card)] px-1.5 py-1 text-center text-xs tabular-nums text-[var(--ttdk-text-icon-primary)] ${
                list[i].jumlah === null || list[i].jumlah === undefined ? 'border-[var(--ttdk-color-yellow-400)]' : 'border-[var(--ttdk-stroke-subtle)]'
              }`}
            />
            <span className="w-10 text-right text-[10px] tabular-nums text-[var(--ttdk-text-icon-disabled)]">
              {j !== null && kasus ? `${Math.round((j / kasus) * 100)}%` : ''}
            </span>
          </span>
        )}
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">{GEJALA.map((g) => item(g))}{extra.map((r) => item(r.nama, true))}</div>
      {!ro && (
        <div className="flex max-w-sm items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              value={lain}
              maxLength={100}
              placeholder="Tambah gejala lain…"
              onChange={(e: any) => setLain(e.target.value)}
              onKeyDown={(e: any) => { if (e.key === 'Enter' && lain.trim()) { e.preventDefault(); if (idx(lain.trim()) < 0) toggle(lain.trim()); setLain('') } }}
            />
          </div>
          <TtdkButton type="button" variant="primary" appearance="outline" size="sm" rounded="md" iconOnly disabled={!lain.trim()} onClick={() => { if (idx(lain.trim()) < 0) toggle(lain.trim()); setLain('') }} aria-label="Tambah gejala lain">
            <Plus className="h-3.5 w-3.5" />
          </TtdkButton>
        </div>
      )}
      {list.length > 0 && <p className="ttdk-form-helper-text">{list.length} gejala dipilih{kasus ? ` · persentase dari ${kasus} kasus` : ''}</p>}
    </div>
  )
}

function Sop({ ctx }: { ctx: KpCtx }) {
  const list = rows(ctx.data, 'sop')
  const ro = ctx.readOnly
  const get = (nm: string) => list.find((r) => r.nama === nm) || { nama: nm }
  const put = (nm: string, k: 'ada' | 'dilakukan', v: string | null) => {
    const cur = { ...get(nm), [k]: v }
    if (k === 'ada' && v === 'Tidak Ada' && cur.dilakukan === 'Dilakukan') cur.dilakukan = null
    const others = list.filter((r) => r.nama !== nm)
    const keep = cur.ada || cur.dilakukan ? [...others, cur] : others
    ctx.set('sop', SOP.map((s) => keep.find((r) => r.nama === s)).filter(Boolean))
  }
  const all = () => ctx.set('sop', SOP.map((s) => ({ nama: s, ada: 'Ada', dilakukan: 'Dilakukan' })))
  const ada = list.filter((r) => r.ada === 'Ada').length
  const lak = list.filter((r) => r.dilakukan === 'Dilakukan').length
  const isi = list.filter((r) => r.ada).length
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">{isi}/26 dinilai</TtdkBadge>
        <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">{ada} ada</TtdkBadge>
        <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">{lak} dilakukan</TtdkBadge>
        {!ro && (
          <div className="ml-auto flex flex-wrap gap-1.5">
            <TtdkButton type="button" variant="primary" appearance="soft" size="sm" rounded="md" onClick={all}>
              Tandai semua Ada &amp; Dilakukan
            </TtdkButton>
            {list.length > 0 && (
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={() => ctx.set('sop', [])}>
                Kosongkan
              </TtdkButton>
            )}
          </div>
        )}
      </div>
      <div className="divide-y divide-[var(--ttdk-stroke-subtle)] overflow-hidden rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]">
        {SOP.map((s, i) => {
          const r = get(s)
          const odd = r.ada === 'Tidak Ada' && r.dilakukan === 'Dilakukan'
          return (
            <div key={s} className={`flex flex-col gap-1.5 px-3 py-2 sm:flex-row sm:items-center ${odd ? 'bg-[var(--ttdk-color-yellow-100)]/50' : ''}`}>
              <span className="min-w-0 flex-1 text-xs text-[var(--ttdk-text-icon-primary)]">
                <span className="mr-1.5 inline-block w-5 text-right font-mono text-[10px] text-[var(--ttdk-text-icon-disabled)]">{i + 1}.</span>
                {s}
              </span>
              <Chips size="sm" value={r.ada} options={['Ada', 'Tidak Ada']} disabled={ro} onChange={(v) => put(s, 'ada', v)} />
              <Chips size="sm" value={r.dilakukan} options={['Dilakukan', 'Tidak Dilakukan']} disabled={ro} onChange={(v) => put(s, 'dilakukan', v)} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

type Col = { k: string; l: string; opt?: string; yt?: boolean; num?: boolean; time?: boolean }
function Rows({ f, ctx }: { f: FieldDef; ctx: KpCtx }) {
  const cols: Col[] = f.mbg!.cols
  const list = rows(ctx.data, f.key)
  const ro = ctx.readOnly
  const put = (next: Data[]) => ctx.set(f.key, next)
  const upd = (i: number, k: string, v: any) => put(list.map((r, n) => (n === i ? { ...r, [k]: v } : r)))
  const quick: string[] | null = f.mbg!.quick ? OPT[f.mbg!.quick] : null
  const input = (c: Col, r: Data, i: number) => {
    const label = `${c.l} baris ${i + 1}`
    if (c.opt) return <SearchSelect options={opts(OPT[c.opt])} value={r[c.k] ?? null} disabled={ro} ariaLabel={label} placeholder="- Pilih -" onChange={(x) => upd(i, c.k, x)} onBlur={() => ctx.touch(f.key)} />
    if (c.yt) return <Chips size="sm" value={r[c.k]} options={['Ya', 'Tidak']} disabled={ro} onChange={(v) => upd(i, c.k, v)} />
    if (c.num) return <input aria-label={label} inputMode="numeric" className={`${cellCls} text-center tabular-nums`} value={r[c.k] ?? ''} disabled={ro} placeholder="0" onChange={(e) => upd(i, c.k, parseNum(e.target.value))} />
    return <input aria-label={label} className={cellCls} value={r[c.k] ?? ''} disabled={ro} maxLength={200} placeholder={c.time ? 'mis. 05.00–07.00' : ''} onChange={(e) => upd(i, c.k, e.target.value)} onBlur={() => ctx.touch(f.key)} />
  }
  return (
    <div className="space-y-2">
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]">
          <table className="w-full text-xs" style={{ minWidth: cols.length * 145 }}>
            <thead className="bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]">
              <tr>
                <th className="w-8 px-2 py-2">#</th>
                {cols.map((c) => <th key={c.k} className={`px-1.5 py-2 text-left font-semibold ${c.num ? 'w-24' : ''}`}>{c.l}</th>)}
                <th className="w-9" />
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={r.id || i} className="border-t border-[var(--ttdk-stroke-subtle)]">
                  <td className="px-2 text-center font-mono text-[10px] text-[var(--ttdk-text-icon-disabled)]">{i + 1}</td>
                  {cols.map((c) => <td key={c.k} className="px-1 py-1">{input(c, r, i)}</td>)}
                  <td className="px-1">
                    {!ro && (
                      <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly aria-label={`Hapus baris ${i + 1}`} onClick={() => put(list.filter((_, n) => n !== i))}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </TtdkButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!ro && (
        <div className="flex flex-wrap items-center gap-1.5">
          <TtdkButton type="button" variant="primary" appearance="outline" size="sm" onClick={() => put([...list, { id: rid() }])} iconLeft={<Plus className="h-3.5 w-3.5" />}>
            {f.mbg!.add || 'Tambah baris'}
          </TtdkButton>
          {quick && quick.map((q) => (
            <TtdkChip
              key={q}
              size="sm"
              variant="neutral"
              appearance="outline"
              rounded="full"
              label={`+ ${q}`}
              onClick={() => put([...list, { id: rid(), [cols[0].k]: q }])}
            />
          ))}
        </div>
      )}
      {ro && !list.length && <p className="ttdk-form-helper-text">Belum ada data.</p>}
    </div>
  )
}

function Petugas({ ctx }: { ctx: KpCtx }) {
  const h = hasil(ctx.data)
  return (
    <div className="rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {PETUGAS.map(([k, l]) => (
          <label key={k} data-field={k} className="text-[11px] font-semibold text-[var(--ttdk-text-icon-secondary)]">
            {l}
            <input
              inputMode="numeric"
              className={`${cellCls} mt-0.5 text-center tabular-nums`}
              value={ctx.data[k] ?? ''}
              disabled={ctx.readOnly}
              placeholder="0"
              onFocus={(e) => e.target.select()}
              onChange={(e) => ctx.set(k, parseNum(e.target.value))}
            />
          </label>
        ))}
        <div className="flex flex-col justify-end rounded-[var(--ttdk-radius-sm)] bg-[var(--ttdk-brand-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ttdk-brand-strong)]">
          Total petugas
          <span className="text-lg font-bold tabular-nums">{h.total_petugas ?? '—'}</span>
        </div>
      </div>
    </div>
  )
}

function Saran({ ctx }: { ctx: KpCtx }) {
  const list = saranDiagnosa(ctx.data)
  if (!list.length) {
    return (
      <p className="ttdk-form-helper-text">
        <Lightbulb className="mr-1 inline h-3 w-3" />
        Saran diagnosa banding (Compendium BPOM) muncul setelah gejala &amp; masa inkubasi diisi.
      </p>
    )
  }
  const cur = String(ctx.data.diagnosa_banding || '')
  const add = (nm: string) => ctx.set('diagnosa_banding', cur.includes(nm) ? cur : cur.trim() ? `${cur.trim()}; ${nm}` : nm)
  return (
    <div className="rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-color-yellow-200)] bg-[var(--ttdk-color-yellow-100)]/50 p-3">
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-status-warning-strong)]">
        <Lightbulb className="h-3.5 w-3.5" /> Saran — bukan diagnosis, keputusan tetap pada petugas
      </p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((s) => (
          <TtdkButton
            key={s.nama}
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            disabled={ctx.readOnly || cur.includes(s.nama)}
            onClick={() => add(s.nama)}
            title={`Dasar: ${s.alasan}`}
            iconLeft={cur.includes(s.nama) ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          >
            {s.nama}
          </TtdkButton>
        ))}
      </div>
    </div>
  )
}

export function LampiranBox({ ctx, kategori, label }: { ctx: KpCtx; kategori: KpLampiran['kategori']; label: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<{ name: string; pct: number }[]>([])
  const list = ctx.lampiran.filter((l) => l.kategori === kategori)
  const ro = ctx.lampiranReadOnly
  const pick = async (files: FileList | null) => {
    if (!files?.length) return
    const id = ctx.rid || (await ctx.ensureSaved())
    if (!id) { ttdkToast.error('Simpan laporan dulu (isi 4 isian wajib) sebelum mengunggah lampiran'); return }
    let cur = [...ctx.lampiran]
    for (const file of Array.from(files)) {
      if (file.size > ctx.limits.max_bytes) { ttdkToast.error(`${file.name}: ukuran maksimal ${fmtSize(ctx.limits.max_bytes)}`); continue }
      if (file.type && !ctx.limits.tipe.includes(file.type)) { ttdkToast.error(`${file.name}: tipe file tidak didukung`); continue }
      setBusy((b) => [...b, { name: file.name, pct: 0 }])
      try {
        const l = await uploadKpLampiran(id, kategori, file, (pct) => setBusy((b) => b.map((x) => (x.name === file.name ? { ...x, pct } : x))))
        cur = [...cur, l]; ctx.setLampiran(cur)
      } catch (e) { ttdkToast.error(`${file.name}: ${e instanceof Error ? e.message : String(e)}`) }
      finally { setBusy((b) => b.filter((x) => x.name !== file.name)) }
    }
    if (ref.current) ref.current.value = ''
  }
  const remove = async (l: KpLampiran) => {
    if (!ctx.rid || !window.confirm(`Hapus lampiran "${l.nama_file}"?`)) return
    try { await kpFetch(`${KP_API}/${ctx.rid}/lampiran/${l.id}`, { method: 'DELETE' }); ctx.setLampiran(ctx.lampiran.filter((x) => x.id !== l.id)) } catch (e) { ttdkToast.error(e instanceof Error ? e.message : 'Lampiran gagal dihapus') }
  }
  return (
    <div className="rounded-[var(--ttdk-radius-md)] border border-dashed border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)] p-3">
      <ul className="space-y-1.5">
        {list.map((l) => (
          <li key={l.id} className="flex items-center gap-2 rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2.5 py-1.5 text-xs">
            <Paperclip className="h-3.5 w-3.5 shrink-0 text-[var(--ttdk-brand-strong)]" />
            <a href={lampiranUrl(ctx.rid!, l.id)} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-[var(--ttdk-brand-strong)] hover:underline" title={l.nama_file}>{l.nama_file}</a>
            <span className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">{fmtSize(l.ukuran)}</span>
            <a href={lampiranUrl(ctx.rid!, l.id)} target="_blank" rel="noreferrer" aria-label="Unduh">
              <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" iconOnly><Download className="h-3.5 w-3.5" /></TtdkButton>
            </a>
            {!ro && (
              <TtdkButton type="button" variant="danger" appearance="ghost" size="sm" rounded="md" iconOnly onClick={() => remove(l)} aria-label={`Hapus ${l.nama_file}`}>
                <X className="h-3.5 w-3.5" />
              </TtdkButton>
            )}
          </li>
        ))}
        {busy.map((b) => <li key={b.name} className="flex items-center gap-2 px-2 text-[11px] text-[var(--ttdk-text-icon-secondary)]"><Loader2 className="h-3 w-3 animate-spin" /> {b.name} · {b.pct}%</li>)}
      </ul>
      {!ro && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input ref={ref} type="file" multiple accept={ctx.limits.tipe.join(',')} className="hidden" aria-label={label} onChange={(e) => pick(e.target.files)} />
          <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" onClick={() => ref.current?.click()} iconLeft={<FileUp className="h-3.5 w-3.5" />}>
            Unggah file
          </TtdkButton>
          <span className="text-[10.5px] text-[var(--ttdk-text-icon-disabled)]">PDF/JPG/PNG/WEBP/Word/Excel · maks. {fmtSize(ctx.limits.max_bytes)}</span>
        </div>
      )}
      {ro && !list.length && <p className="ttdk-form-helper-text">Tidak ada lampiran.</p>}
    </div>
  )
}
