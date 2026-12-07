'use client'
// Structured SATUSEHAT panels for `/summary` (disease PE/EBS breakdown, CFR table, alert verification,
// PE vs EBS lab testing, variable completeness, & NAR reconciliation) and `/timeliness` (7-1-7).

import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  FlaskConical,
  Radio,
  ShieldAlert,
} from 'lucide-react'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import {
  type SummaryDiseaseBlock,
  type TimelinessMetric,
  type TimelinessResp,
  type ZoonosisSummaryResp,
  nf,
  toNum,
} from '@/lib/zoonosis-new-api'

type SummaryTab = 'semua' | 'penyakit' | 'cfr' | 'alert' | 'lab' | 'kelengkapan'

const SUMMARY_DISEASE_ORDER: Array<{
  key: '8_18' | '8_31' | '26' | '14' | '11'
  title: string
  badge: string
  accent: string
}> = [
  { key: '8_18', title: 'GHPR (Gigitan)', badge: 'Diag. 18', accent: 'border-t-rose-500' },
  { key: '8_31', title: 'Rabies', badge: 'Diag. 31', accent: 'border-t-red-700' },
  { key: '26', title: 'Leptospirosis', badge: 'Penyakit 26', accent: 'border-t-sky-600' },
  { key: '14', title: 'Anthraks', badge: 'Penyakit 14', accent: 'border-t-slate-700' },
  { key: '11', title: 'Flu Burung (AI)', badge: 'Penyakit 11', accent: 'border-t-amber-500' },
]

function parsePct(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0
  if (typeof v !== 'string') return 0
  const cleaned = v.replace(/%/g, '').replace(/,/g, '.').trim()
  if (!cleaned || cleaned === '-') return 0
  const n = Number(cleaned)
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0
}

function pctLabel(part: number, whole: number): string {
  if (!whole || whole <= 0) return '0%'
  return `${((part / whole) * 100).toFixed(1).replace('.', ',')}%`
}

function ProgressPill({ value, pctText, barColor }: { value: number; pctText: string; barColor: string }) {
  const w = parsePct(pctText)
  return (
    <div className="min-w-[104px] space-y-1">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
        <span className="font-bold text-slate-800">{nf(value)}</span>
        <span className="text-slate-500">{pctText || '-'}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${w}%` }} />
      </div>
    </div>
  )
}

export function ZoonosisNewSummarySection({
  data,
  onOpenCfrModal,
}: {
  data: ZoonosisSummaryResp
  onOpenCfrModal: (opts: { disease: string; row: number; meninggal: number }) => void
}) {
  const [tab, setTab] = useState<SummaryTab>('semua')

  const diseaseBlocks = SUMMARY_DISEASE_ORDER.map((meta) => ({
    ...meta,
    block: data[meta.key] as SummaryDiseaseBlock | undefined,
  })).filter((x): x is typeof x & { block: SummaryDiseaseBlock } => Boolean(x.block))

  const alertRows = Array.isArray(data._alert_status) ? data._alert_status : []
  const labPeRows = Array.isArray(data._lab) ? data._lab : []
  const labEbsRows = Array.isArray(data._lab_ebs) ? data._lab_ebs : []
  const lengkapRows = Array.isArray(data._lengkap) ? data._lengkap : []
  const cfrBlock = data._cfr
  const narBlock = data._nar
  const periodText =
    data._filter?.tgl1 && data._filter?.tgl2 ? `${data._filter.tgl1} s/d ${data._filter.tgl2}` : null

  const show = (t: Exclude<SummaryTab, 'semua'>) => tab === 'semua' || tab === t

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5" data-testid="zoonosis-new-integrated-summary">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Ringkasan Terintegrasi: Beban Kasus PE–EBS, CFR, Lab, Kelengkapan & NAR
              </h3>
              <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full" dot>
                Terhubung Live
              </TtdkBadge>
            </div>
            <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">
              Sumber endpoint <code className="font-mono text-[11px]">/summary</code>
              {periodText ? ` · Periode ${periodText}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] p-1 text-[11px] font-bold">
          {(
            [
              ['semua', 'Semua Panel'],
              ['penyakit', 'PE & EBS'],
              ['cfr', 'Tabel CFR'],
              ['alert', 'Status Alert'],
              ['lab', 'Lab PE & EBS'],
              ['kelengkapan', 'Kelengkapan & NAR'],
            ] as [SummaryTab, string][]
          ).map(([id, label]) => (
            <TtdkButton
              key={id}
              type="button"
              size="sm"
              variant={tab === id ? 'primary' : 'neutral'}
              appearance={tab === id ? 'solid' : 'ghost'}
              onClick={() => setTab(id)}
            >
              {label}
            </TtdkButton>
          ))}
        </div>
      </div>

      {/* 1. Per-disease PE + EBS comparison cards */}
      {show('penyakit') && diseaseBlocks.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-primary" /> Rekap Penyakit Form PE & Sinyal EBS Terkait
            </span>
            <span className="font-normal normal-case text-slate-400">
              Berdasarkan rentang tanggal laporan filter aktif
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {diseaseBlocks.map(({ key, title, badge, accent, block }) => (
              <div
                key={key}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 border-t-4 ${accent} bg-slate-50/40 p-3.5 space-y-3`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">{title}</div>
                      <div className="text-[10px] font-semibold text-slate-400">{badge}</div>
                    </div>
                    {block.minggu_no && (
                      <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                        M{block.minggu_no}: {nf(block.minggu_ini ?? 0)}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xl font-extrabold text-slate-900">{nf(block.total)}</span>
                      <span className="ml-1 text-[11px] text-slate-500">kasus PE</span>
                    </div>
                    <span className="text-[11px] font-bold text-rose-600">
                      {nf(block.meninggal_semua)} mgl
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
                    <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 border border-slate-200/80">
                      Tautan EBS: <b>{nf(block.ebs_linked)}</b>
                    </span>
                    {toNum(block.ebs_none) > 0 && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800 border border-amber-200">
                        Non-EBS: <b>{nf(block.ebs_none)}</b>
                      </span>
                    )}
                    <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 border border-slate-200/80">
                      Konf: <b className="text-emerald-700">{nf(block.konfirmasi)}</b>
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 border border-slate-200/80">
                      Lab: <b>{nf(block.diperiksa_lab)}</b>
                    </span>
                  </div>
                </div>

                {block.ebs && (
                  <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-[10px] space-y-1">
                    <div className="font-bold uppercase tracking-wider text-slate-400">Sinyal EBS Terkait</div>
                    <div className="grid grid-cols-3 gap-1 text-center font-mono">
                      <div className="rounded bg-slate-50 py-1">
                        <div className="text-[9px] text-slate-400">Alert</div>
                        <div className="font-bold text-slate-800">{nf(block.ebs.alert)}</div>
                      </div>
                      <div className="rounded bg-slate-50 py-1">
                        <div className="text-[9px] text-slate-400">Verif</div>
                        <div className="font-bold text-emerald-700">{nf(block.ebs.terverifikasi)}</div>
                      </div>
                      <div className="rounded bg-slate-50 py-1">
                        <div className="text-[9px] text-slate-400">Kasus</div>
                        <div className="font-bold text-primary">{nf(block.ebs.kasus)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CFR Table (_cfr) */}
      {show('cfr') && cfrBlock && Array.isArray(cfrBlock.groups) && cfrBlock.groups.length > 0 && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                <ShieldAlert className="h-4 w-4 text-rose-600" /> Matriks Case Fatality Rate (CFR) per Klasifikasi Kasus
              </h4>
              <p className="text-[11px] text-slate-500">
                Klik tombol <b>Lihat</b> pada baris dengan kasus/kematian untuk meninjau laporan individual (<code className="font-mono">/cfr-cases</code>).
              </p>
            </div>

            {toNum(cfrBlock.cek_total) > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  Perlu verifikasi status akhir ({nf(cfrBlock.cek_total)} meninggal non-konfirmasi):{' '}
                  <b>{(cfrBlock.cek_items || []).join(', ')}</b>
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Penyakit & Klasifikasi</th>
                  <th className="px-3 py-2 text-right">Total Kasus</th>
                  <th className="px-3 py-2 text-right">Akhir Diketahui</th>
                  <th className="px-3 py-2 text-right">Meninggal</th>
                  <th className="px-3 py-2 text-right">Status Unknown</th>
                  <th className="px-3 py-2 text-right">CFR (95% CI)</th>
                  <th className="px-3 py-2 text-right">Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cfrBlock.groups.map((grp) =>
                  grp.rows.map((row, rIdx) => {
                    const hasData = toNum(row.total) > 0 || toNum(row.meninggal) > 0
                    const isConf = toNum(row.konf) === 1
                    return (
                      <tr key={`${grp.id}-${rIdx}`} className={isConf ? 'bg-emerald-50/20 hover:bg-slate-50' : 'hover:bg-slate-50/80'}>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            {rIdx === 0 && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                {grp.nama}
                              </span>
                            )}
                            <span className={isConf ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}>
                              {row.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{nf(row.total)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-700">{nf(row.known)}</td>
                        <td className={`px-3 py-2 text-right font-mono font-bold ${toNum(row.meninggal) > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                          {nf(row.meninggal)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-500">{nf(row.unknown)}</td>
                        <td className="px-3 py-2 text-right font-mono">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              row.cfr === 'tidak dihitung*'
                                ? 'bg-slate-100 text-slate-500'
                                : row.cfr && row.cfr !== '-'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {row.cfr || '-'}
                            {row.ci ? ` (${row.ci})` : ''}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            disabled={!hasData}
                            onClick={() =>
                              onOpenCfrModal({
                                disease: String(grp.id),
                                row: rIdx,
                                meninggal: toNum(row.meninggal) > 0 ? 1 : 0,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Eye className="h-3 w-3" /> Lihat
                          </button>
                        </td>
                      </tr>
                    )
                  }),
                )}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-400">
            * Baris bertanda bintang merupakan klasifikasi non-konfirmasi (suspek/probabel/GHPR); CFR resmi hanya dihitung pada kasus terkonfirmasi dengan status akhir diketahui.
          </p>
        </div>
      )}

      {/* 3. Alert EBS Status (_alert_status) */}
      {show('alert') && alertRows.length > 0 && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              <Bell className="h-4 w-4 text-primary" /> Status Verifikasi & Respons Alert EBS per Penyakit
            </h4>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Penyakit / Diagnosa</th>
                  <th className="px-3 py-2 text-right">Total Alert</th>
                  <th className="px-3 py-2">Terverifikasi</th>
                  <th className="px-3 py-2">Direspons</th>
                  <th className="px-3 py-2 text-right">Verif. Belum Respons</th>
                  <th className="px-3 py-2 text-right">Belum Verifikasi</th>
                  <th className="px-3 py-2 text-right">Discarded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alertRows.map((r) => (
                  <tr key={r.key} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-bold text-slate-900">{r.nama}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{nf(r.n)}</td>
                    <td className="px-3 py-2">
                      <ProgressPill value={r.terverifikasi} pctText={r.pct_verifikasi} barColor="bg-emerald-500" />
                    </td>
                    <td className="px-3 py-2">
                      <ProgressPill value={r.direspons} pctText={r.pct_direspons} barColor="bg-primary" />
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-amber-700 font-semibold">
                      {nf(r.verif_belum_respons)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-rose-600 font-semibold">
                      {nf(r.belum_verifikasi)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-500">{nf(r.discarded)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Laboratorium Form PE vs Sinyal EBS (_lab & _lab_ebs) */}
      {show('lab') && (labPeRows.length > 0 || labEbsRows.length > 0) && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {labPeRows.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                <FlaskConical className="h-4 w-4 text-sky-600" /> Pemeriksaan Laboratorium (Form PE)
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-2.5 py-2">Penyakit</th>
                      <th className="px-2.5 py-2 text-right">Total PE</th>
                      <th className="px-2.5 py-2 text-right">Diperiksa</th>
                      <th className="px-2.5 py-2 text-right">Positif</th>
                      <th className="px-2.5 py-2 text-right">Negatif</th>
                      <th className="px-2.5 py-2 text-right">Menunggu</th>
                      <th className="px-2.5 py-2 text-right">Tidak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {labPeRows.map((r) => (
                      <tr key={r.key} className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2 font-sans font-bold text-slate-800">{r.nama}</td>
                        <td className="px-2.5 py-2 text-right text-slate-800">{nf(r.n)}</td>
                        <td className="px-2.5 py-2 text-right">
                          <span className="font-bold text-sky-700">{nf(r.diperiksa)}</span>{' '}
                          <span className="text-[10px] text-slate-400">({r.pct_diperiksa})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          <span className="font-bold text-emerald-700">{nf(r.positif)}</span>{' '}
                          <span className="text-[10px] text-slate-400">({r.pct_positif})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right text-slate-600">{nf(r.negatif)}</td>
                        <td className="px-2.5 py-2 text-right text-amber-700">{nf(r.menunggu)}</td>
                        <td className="px-2.5 py-2 text-right text-slate-500">{nf(r.tidak)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {labEbsRows.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                <FlaskConical className="h-4 w-4 text-primary" /> Pemeriksaan Laboratorium (Sinyal EBS Terverifikasi)
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-2.5 py-2">Penyakit</th>
                      <th className="px-2.5 py-2 text-right">Terverif.</th>
                      <th className="px-2.5 py-2 text-right">Alert Cek</th>
                      <th className="px-2.5 py-2 text-right">Orang Cek</th>
                      <th className="px-2.5 py-2 text-right">Positif</th>
                      <th className="px-2.5 py-2 text-right">Menunggu</th>
                      <th className="px-2.5 py-2 text-right">Belum Isi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {labEbsRows.map((r) => (
                      <tr key={r.key} className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2 font-sans font-bold text-slate-800">{r.nama}</td>
                        <td className="px-2.5 py-2 text-right text-slate-800">{nf(r.terverifikasi)}</td>
                        <td className="px-2.5 py-2 text-right">
                          <span className="font-bold text-primary">{nf(r.diperiksa)}</span>{' '}
                          <span className="text-[10px] text-slate-400">({r.pct_alert})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          <span className="font-bold text-slate-800">{nf(r.orang_periksa)}</span>{' '}
                          <span className="text-[10px] text-slate-400">({r.pct_kasus})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          <span className="font-bold text-emerald-700">{nf(r.positif)}</span>{' '}
                          <span className="text-[10px] text-slate-400">({r.pct_positif})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right text-amber-700">{nf(r.menunggu)}</td>
                        <td className="px-2.5 py-2 text-right text-slate-500">{nf(r.belum_isi)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Kelengkapan Variabel (_lengkap) & Rekonsiliasi NAR (_nar) */}
      {show('kelengkapan') && (lengkapRows.length > 0 || narBlock) && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {lengkapRows.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                <ClipboardCheck className="h-4 w-4 text-primary" /> Kelengkapan Variabel Form PE
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-2.5 py-2">Penyakit</th>
                      <th className="px-2.5 py-2 text-right">Total PE</th>
                      <th className="px-2.5 py-2 text-right">Taut EBS</th>
                      <th className="px-2.5 py-2 text-right">Onset</th>
                      <th className="px-2.5 py-2 text-right">Tgl PE</th>
                      <th className="px-2.5 py-2 text-right">Status Akhir</th>
                      <th className="px-2.5 py-2 text-right">NIK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {lengkapRows.map((r) => (
                      <tr key={r.key} className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2 font-sans font-bold text-slate-800">{r.nama}</td>
                        <td className="px-2.5 py-2 text-right font-bold text-slate-900">{nf(r.n)}</td>
                        <td className="px-2.5 py-2 text-right">
                          {nf(r.ebs)} <span className="text-[10px] text-slate-400">({pctLabel(r.ebs, r.n)})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {nf(r.onset)} <span className="text-[10px] text-slate-400">({pctLabel(r.onset, r.n)})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {nf(r.tgl_pe)} <span className="text-[10px] text-slate-400">({pctLabel(r.tgl_pe, r.n)})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {nf(r.akhir)} <span className="text-[10px] text-slate-400">({pctLabel(r.akhir, r.n)})</span>
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          {nf(r.nik)} <span className="text-[10px] text-slate-400">({pctLabel(r.nik, r.n)})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {narBlock && (
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                  <Database className="h-4 w-4 text-primary" /> Rekonsiliasi Data NAR–SKDR & NIK
                </h4>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    narBlock.table_ready === 1
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {narBlock.table_ready === 1 ? 'Tabel NAR Aktif' : 'Tabel Sinkronisasi NAR Belum Aktif'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-slate-500">Total Kasus</div>
                  <div className="font-mono text-sm font-extrabold text-slate-900">{nf(narBlock.total?.n)}</div>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-slate-500">Ada NIK</div>
                  <div className="font-mono text-sm font-extrabold text-sky-700">
                    {nf(narBlock.total?.nik)} <span className="text-[10px] font-normal text-slate-500">({narBlock.pct_nik})</span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-slate-500">Cocok NAR</div>
                  <div className="font-mono text-sm font-extrabold text-emerald-700">
                    {nf(narBlock.total?.cocok)} <span className="text-[10px] font-normal text-slate-500">({narBlock.pct_cocok})</span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                  <div className="text-[10px] font-semibold text-slate-500">Hanya di NAR</div>
                  <div className="font-mono text-sm font-extrabold text-slate-700">
                    {narBlock.nar_only_available ? nf(narBlock.total?.nar_only) : '-'}
                  </div>
                </div>
              </div>

              {Array.isArray(narBlock.rows) && narBlock.rows.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-2.5 py-2">Penyakit</th>
                        <th className="px-2.5 py-2 text-right">Total</th>
                        <th className="px-2.5 py-2 text-right">Ada NIK</th>
                        <th className="px-2.5 py-2 text-right">Tanpa NIK</th>
                        <th className="px-2.5 py-2 text-right">Cocok NAR</th>
                        <th className="px-2.5 py-2 text-right">Perlu Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {narBlock.rows.map((r) => (
                        <tr key={r.key} className="hover:bg-slate-50/70">
                          <td className="px-2.5 py-2 font-sans font-bold text-slate-800">{r.nama}</td>
                          <td className="px-2.5 py-2 text-right text-slate-800">{nf(r.n)}</td>
                          <td className="px-2.5 py-2 text-right">
                            {nf(r.nik)} <span className="text-[10px] text-slate-400">({r.pct_nik})</span>
                          </td>
                          <td className="px-2.5 py-2 text-right text-amber-700">{nf(r.tanpa_nik)}</td>
                          <td className="px-2.5 py-2 text-right">
                            {nf(r.cocok)} <span className="text-[10px] text-slate-400">({r.pct_cocok})</span>
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-500">{nf(r.perlu_update)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function MetricCard717({
  code,
  metric,
  accent,
}: {
  code: string
  metric?: TimelinessMetric
  accent: string
}) {
  if (!metric) return null
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${accent} bg-slate-50/50 p-3 text-xs space-y-1.5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-slate-700">
          {code}: {metric.label}
        </span>
        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-extrabold text-primary border border-slate-200">
          {toNum(metric.pct).toFixed(1)}%
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-slate-600">
        <span className="text-emerald-700 font-semibold">OK: {nf(metric.ok)}</span>
        <span className="text-rose-600 font-semibold">Gagal: {nf(metric.gagal)}</span>
        {metric.belum !== undefined && <span className="text-amber-700">Belum: {nf(metric.belum)}</span>}
        <span className="text-slate-400">N/A: {nf(metric.na)}</span>
      </div>
      {metric.mean !== null && metric.mean !== undefined && (
        <div className="text-[10px] text-slate-500">
          Rerata durasi: <b className="font-mono">{metric.mean}</b> hari
        </div>
      )}
    </div>
  )
}

export function ZoonosisNewTimelinessBody({ data }: { data: TimelinessResp }) {
  const tot = data.total
  const perP = Array.isArray(data.per_p) ? data.per_p : []

  return (
    <div className="space-y-3 text-xs">
      {tot ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="font-semibold text-slate-600">Total Laporan EBS Periode</span>
            <span className="font-mono text-sm font-extrabold text-slate-900">{nf(tot.total_laporan)}</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <MetricCard717 code="T1" metric={tot.t1} accent="border-l-sky-500" />
            <MetricCard717 code="T2" metric={tot.t2} accent="border-l-indigo-500" />
            <MetricCard717 code="T3" metric={tot.t3} accent="border-l-amber-500" />
            {tot.c717 && (
              <div className="rounded-xl border border-emerald-200 border-l-4 border-l-emerald-600 bg-emerald-50/40 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {tot.c717.label}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-extrabold text-emerald-700 border border-emerald-200">
                    {toNum(tot.c717.pct).toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="font-semibold text-emerald-700">OK: {nf(tot.c717.ok)}</span>
                  <span className="font-semibold text-rose-600">Gagal: {nf(tot.c717.gagal)}</span>
                </div>
              </div>
            )}
          </div>
        </>
      ) : null}

      {perP.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-2.5 py-2">Penyakit</th>
                <th className="px-2.5 py-2 text-right">Lap.</th>
                <th className="px-2.5 py-2 text-right">T1 %</th>
                <th className="px-2.5 py-2 text-right">T2 %</th>
                <th className="px-2.5 py-2 text-right">T3 %</th>
                <th className="px-2.5 py-2 text-right">7-1-7 %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {perP.map((p) => (
                <tr key={p.key} className="hover:bg-slate-50/70">
                  <td className="px-2.5 py-1.5 font-sans font-bold text-slate-800">{p.nama}</td>
                  <td className="px-2.5 py-1.5 text-right">{nf(p.total_laporan)}</td>
                  <td className="px-2.5 py-1.5 text-right">{toNum(p.t1?.pct).toFixed(1)}%</td>
                  <td className="px-2.5 py-1.5 text-right">{toNum(p.t2?.pct).toFixed(1)}%</td>
                  <td className="px-2.5 py-1.5 text-right">{toNum(p.t3?.pct).toFixed(1)}%</td>
                  <td className="px-2.5 py-1.5 text-right font-bold text-emerald-700">{toNum(p.c717?.pct).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.note && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
          {String(data.note)}
        </div>
      )}
    </div>
  )
}
