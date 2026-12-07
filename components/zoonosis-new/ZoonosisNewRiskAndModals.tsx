'use client'
// Optional Risk Factor panels (/rabies-risk, /leptospirosis-risk - off by default per API spec)
// plus interactive detail modals (/cfr-cases, /cluster-curve/:id).

import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bug,
  Calendar,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TtdkBadge, TtdkButton, TtdkSelectbox } from '@/components/ui/Satusehat'
import { RECHARTS_AXIS_TICK, RECHARTS_GRID_STROKE, RECHARTS_TOOLTIP_STYLE, SATUSEHAT_SEMANTIC } from '@/lib/satusehat-theme'
import {
  type CfrCasesResp,
  type ClusterCurveResp,
  type LeptoRiskResp,
  type RabiesRiskResp,
  type ZoonosisMetadata,
  type ZoonosisNewFilters,
  DIAGNOSA_LABELS,
  STATUS_CASE_LABELS,
  nf,
  qsFrom,
  toNum,
  zFetch,
} from '@/lib/zoonosis-new-api'

const MONTH_NAMES = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function CfrCasesModal({
  open,
  onClose,
  filters,
  initialDisease,
  initialRow,
  initialMeninggal,
}: {
  open: boolean
  onClose: () => void
  filters: ZoonosisNewFilters
  initialDisease?: string
  initialRow?: number
  initialMeninggal?: number
}) {
  const [disease, setDisease] = useState(initialDisease || filters.id_penyakit || '8')
  const [rowIdx, setRowIdx] = useState(initialRow ?? 0)
  const [meninggalOnly, setMeninggalOnly] = useState(initialMeninggal ?? 0)
  const [data, setData] = useState<CfrCasesResp | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (initialDisease !== undefined) setDisease(initialDisease || '8')
    if (initialRow !== undefined) setRowIdx(initialRow)
    if (initialMeninggal !== undefined) setMeninggalOnly(initialMeninggal)
  }, [initialDisease, initialRow, initialMeninggal])

  useEffect(() => {
    if (!open) return
    const ctrl = new AbortController()
    setLoading(true)
    setErr(null)
    const qs = qsFrom({
      tgl1: filters.tgl1,
      tgl2: filters.tgl2,
      id_prop: filters.id_prop || '0',
      id_kota: filters.id_kota || '0',
      id_kec: filters.id_kec || '0',
      id_pusk: filters.id_pusk || '0',
      id_penyakit: disease,
      row: rowIdx,
      meninggal: meninggalOnly,
    })
    zFetch<CfrCasesResp>(`/cfr-cases?${qs}`, ctrl.signal)
      .then((res) => setData(res))
      .catch((e) => {
        if (ctrl.signal.aborted) return
        setErr(e?.message || 'Gagal memuat daftar laporan CFR')
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [open, filters, disease, rowIdx, meninggalOnly])

  if (!open) return null

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      data-testid="cfr-cases-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Rincian Laporan Baris CFR {data?.label ? `— ${data.label}` : ''}
            </h3>
            <p className="text-xs text-slate-500">
              Sumber endpoint <code className="font-mono">/cfr-cases</code> (maksimal 500 laporan non-PII)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Inline parameter bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-5 py-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--ttdk-text-icon-primary)]">
            <span>Penyakit:</span>
            <div className="w-44">
              <TtdkSelectbox
                size="sm"
                value={disease}
                options={[
                  { value: '8', label: 'GHPR / Rabies (8)' },
                  { value: '11', label: 'Flu Burung (11)' },
                  { value: '14', label: 'Anthraks (14)' },
                  { value: '26', label: 'Leptospirosis (26)' },
                ]}
                onChange={(v) => setDisease(String(v))}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-[var(--ttdk-text-icon-primary)]">
            <span>Baris Kelompok:</span>
            <div className="w-32">
              <TtdkSelectbox
                size="sm"
                value={String(rowIdx)}
                options={[
                  { value: '0', label: 'Baris 0' },
                  { value: '1', label: 'Baris 1' },
                  { value: '2', label: 'Baris 2' },
                ]}
                onChange={(v) => setRowIdx(Number(v))}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-[var(--ttdk-text-icon-primary)]">
            <span>Cakupan:</span>
            <div className="w-48">
              <TtdkSelectbox
                size="sm"
                value={String(meninggalOnly)}
                options={[
                  { value: '1', label: 'Khusus Meninggal (1)' },
                  { value: '0', label: 'Seluruh Laporan Baris (0)' },
                ]}
                onChange={(v) => setMeninggalOnly(Number(v))}
              />
            </div>
          </div>
          {data && (
            <div className="ml-auto">
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                {nf(data.rows.length)} baris ditampilkan
              </TtdkBadge>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs font-semibold text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat daftar laporan CFR...
            </div>
          ) : err ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">{err}</div>
          ) : !data || data.rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
              Tidak ada laporan pada kombinasi kelompok & filter saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">No. PE</th>
                    <th className="px-3 py-2.5">Tgl Laporan</th>
                    <th className="px-3 py-2.5">Diagnosa</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Unit Pelapor</th>
                    <th className="px-3 py-2.5">Kab/Kota</th>
                    <th className="px-3 py-2.5">Minggu Epi</th>
                    <th className="px-3 py-2.5">Tgl Meninggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.map((r) => {
                    const st = STATUS_CASE_LABELS[String(r.status_kasus)] || {
                      label: `Status ${r.status_kasus}`,
                      cls: 'border-slate-200 bg-slate-50 text-slate-700',
                    }
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-mono font-semibold text-slate-800">{r.no_pe}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-600">{r.tgl_laporan}</td>
                        <td className="px-3 py-2 font-medium text-slate-700">
                          {r.diagnosa_no ? DIAGNOSA_LABELS[r.diagnosa_no] || `Kode ${r.diagnosa_no}` : '-'}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-700">{r.unit || '-'}</td>
                        <td className="px-3 py-2 text-slate-700">{r.kota || '-'}</td>
                        <td className="px-3 py-2 font-mono text-slate-600">
                          M{r.minggu || '-'}/{r.week_year || '-'}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-rose-700">{r.tgl_meninggal || '-'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function ClusterCurveModal({
  clusterId,
  onClose,
}: {
  clusterId: string | null
  onClose: () => void
}) {
  const [data, setData] = useState<ClusterCurveResp | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!clusterId) return
    const ctrl = new AbortController()
    setLoading(true)
    setErr(null)
    zFetch<ClusterCurveResp>(`/cluster-curve/${clusterId}`, ctrl.signal)
      .then((res) => setData(res))
      .catch((e) => {
        if (ctrl.signal.aborted) return
        setErr(e?.message || 'Gagal memuat kurva epidemi klaster')
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [clusterId])

  const curveData = useMemo(() => {
    if (!data?.rows) return []
    const buckets = new Map<string, { label: string; count: number }>()
    for (const r of data.rows) {
      const k = r.week_year && r.minggu ? `M${r.minggu}/${r.week_year}` : r.tgl
      const prev = buckets.get(k)
      if (prev) prev.count += 1
      else buckets.set(k, { label: k, count: 1 })
    }
    return Array.from(buckets.values())
  }, [data?.rows])

  if (!clusterId) return null

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      data-testid="cluster-curve-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Kurva Epidemi & Anggota Klaster {data?.cluster ? `— ${data.cluster.nama_cluster}` : `#${clusterId}`}
            </h3>
            <p className="text-xs text-slate-500">
              Sumber endpoint <code className="font-mono">/cluster-curve/{clusterId}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs font-semibold text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat kurva klaster...
            </div>
          ) : err ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">{err}</div>
          ) : data ? (
            <>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">No. Klaster / KLB</span>
                  <div className="mt-0.5 font-mono font-bold text-slate-900">
                    {data.cluster.no_cluster} {data.cluster.no_klb ? `· KLB: ${data.cluster.no_klb}` : ''}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Penyakit & Wilayah</span>
                  <div className="mt-0.5 font-bold text-slate-800">{data.cluster.nama_penyakit}</div>
                  <div className="text-slate-500">{data.cluster.kota}</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Paparan & Inkubasi</span>
                  <div className="mt-0.5 font-semibold text-slate-800">
                    {data.cluster.sumber_paparan || '-'} ({data.cluster.lokasi_paparan || '-'})
                  </div>
                  <div className="text-slate-500">Inkubasi: {data.cluster.inkubasi ?? '-'} hari</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Status & Terkait EBS</span>
                  <div className="mt-0.5 font-bold text-primary">{data.cluster.status_otomatis || '-'}</div>
                  <div className="font-mono text-[11px] text-slate-500">EBS: {data.cluster.no_ebs || '-'}</div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Kurva Epidemi Kasus Anggota ({nf(data.rows.length)} kasus)
                </h4>
                {curveData.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">Belum ada anggota kasus tercatat.</div>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={curveData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                        <XAxis dataKey="label" tick={RECHARTS_AXIS_TICK} />
                        <YAxis allowDecimals={false} tick={RECHARTS_AXIS_TICK} />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Bar dataKey="count" name="Jumlah Kasus" fill={SATUSEHAT_SEMANTIC.brandDeep} radius={[4, 4, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2">No. PE</th>
                      <th className="px-3 py-2">Tanggal</th>
                      <th className="px-3 py-2">Acuan</th>
                      <th className="px-3 py-2">Minggu Epi</th>
                      <th className="px-3 py-2">Kecamatan</th>
                      <th className="px-3 py-2">Status Kasus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((r) => {
                      const st = STATUS_CASE_LABELS[String(r.status_kasus)]
                      return (
                        <tr key={r.id}>
                          <td className="px-3 py-2 font-mono font-semibold text-slate-800">{r.no_pe}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-600">{r.tgl}</td>
                          <td className="px-3 py-2 text-slate-500">{r.tgl_src}</td>
                          <td className="px-3 py-2 font-mono text-slate-600">
                            M{r.minggu}/{r.week_year}
                          </td>
                          <td className="px-3 py-2 text-slate-700">{r.kecamatan || '-'}</td>
                          <td className="px-3 py-2">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                st?.cls || 'border-slate-200 bg-slate-50 text-slate-700'
                              }`}
                            >
                              {st?.label || r.status_kasus}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function RiskFactorSection({
  tahun,
  filters,
  refreshKey,
}: {
  tahun: string
  filters: ZoonosisNewFilters
  refreshKey: number
}) {
  // Per Postman spec: "Panel ini nonaktif secara default di dashboard"
  const [enabled, setEnabled] = useState(false)
  const [rabies, setRabies] = useState<RabiesRiskResp | null>(null)
  const [lepto, setLepto] = useState<LeptoRiskResp | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    const ctrl = new AbortController()
    setLoading(true)
    setErr(null)
    const rQs = qsFrom({ tahun, id_prop: filters.id_prop || '0' })
    const lQs = qsFrom({ tahun, id_prop: filters.id_prop || '0', id_kota: filters.id_kota || '0' })
    Promise.all([
      zFetch<RabiesRiskResp>(`/rabies-risk?${rQs}`, ctrl.signal),
      zFetch<LeptoRiskResp>(`/leptospirosis-risk?${lQs}`, ctrl.signal),
    ])
      .then(([r, l]) => {
        setRabies(r)
        setLepto(l)
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setErr(e?.message || 'Gagal memuat panel faktor risiko')
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [enabled, tahun, filters.id_prop, filters.id_kota, refreshKey])

  const rabiesTrendChart = useMemo(
    () =>
      (rabies?.trend || []).map((t) => ({
        name: MONTH_NAMES[toNum(t.bulan)] || `B${t.bulan}`,
        n: toNum(t.n),
      })),
    [rabies?.trend],
  )

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs" data-testid="zoonosis-new-risk">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <Bug className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Profil Faktor Risiko GHPR/Rabies & Leptospirosis
            </h2>
            <p className="text-xs text-slate-500">
              Panel opsional dari endpoint <code className="font-mono text-[11px]">/rabies-risk</code> &{' '}
              <code className="font-mono text-[11px]">/leptospirosis-risk</code> (nonaktif secara default sesuai spesifikasi API)
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled((v) => !v)}
          data-testid="toggle-risk-panels"
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            enabled
              ? 'border-primary-dark bg-primary text-white shadow-xs'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>{enabled ? 'Panel Risiko Aktif' : 'Aktifkan Panel Faktor Risiko'}</span>
        </button>
      </div>

      {!enabled ? (
        <div className="px-5 py-5 text-xs text-slate-500">
          Klik tombol <b>Aktifkan Panel Faktor Risiko</b> di atas untuk memuat analisis hewan penular, lokasi gigitan, vaksinasi VAR (Rabies), serta distribusi usia, jenis kelamin, dan pekerjaan (Leptospirosis) untuk tahun <b>{tahun}</b>.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-10 text-xs font-semibold text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" /> Memuat data faktor risiko Rabies & Leptospirosis...
        </div>
      ) : err ? (
        <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">{err}</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-2">
          {/* Rabies Risk Card */}
          <div className="space-y-4 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Faktor Risiko GHPR / Rabies</h3>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                Tahun {tahun}
              </span>
            </div>

            {rabies && (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Total Kasus Risiko</div>
                    <div className="mt-0.5 text-lg font-extrabold text-slate-900">{nf(rabies.kpi.total)}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Rerata Inkubasi</div>
                    <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {rabies.kpi.avg_inkubasi ?? '-'} <span className="text-[10px] font-normal">hr</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Cuci Luka Ya</div>
                    <div className="mt-0.5 text-lg font-extrabold text-primary">{nf(rabies.kpi.cuci_luka_ya)}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">VAR D1–D4</div>
                    <div className="mt-0.5 font-mono text-xs font-bold text-slate-700">
                      {nf(rabies.kpi.var_d1)} / {nf(rabies.kpi.var_d2)} / {nf(rabies.kpi.var_d3)} / {nf(rabies.kpi.var_d4)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">Jenis Hewan Penular (HPR)</div>
                    <div className="space-y-1.5">
                      {rabies.hpr.map((x, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
                          <span className="font-semibold text-slate-700">{x.hpr}</span>
                          <span className="font-mono font-bold text-slate-900">{nf(x.n)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">Kondisi HPR</div>
                    <div className="space-y-1.5">
                      {rabies.kondisi.map((x, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
                          <span className="font-semibold text-slate-700">{x.kondisi_hpr}</span>
                          <span className="font-mono font-bold text-slate-900">{nf(x.n)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">Lokasi Gigitan Terbanyak</div>
                  <div className="flex flex-wrap gap-1.5">
                    {rabies.lokasi.slice(0, 8).map((x, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                      >
                        <span className="font-medium text-slate-700">{x.lokasi_gigitan}</span>
                        <span className="font-mono font-bold text-rose-700">{nf(x.n)}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {rabiesTrendChart.length > 0 && (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={rabiesTrendChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                        <XAxis dataKey="name" tick={RECHARTS_AXIS_TICK} />
                        <YAxis tick={RECHARTS_AXIS_TICK} />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Bar dataKey="n" name="Kasus Bulanan" fill={SATUSEHAT_SEMANTIC.danger} radius={[3, 3, 0, 0]} maxBarSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Leptospirosis Risk Card */}
          <div className="space-y-4 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Profil Risiko & Demografi Leptospirosis</h3>
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                Tahun {tahun}
              </span>
            </div>

            {lepto && (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Total Kasus</div>
                    <div className="mt-0.5 text-lg font-extrabold text-slate-900">{nf(lepto.kpi.total)}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Suspek</div>
                    <div className="mt-0.5 text-lg font-extrabold text-amber-700">{nf(lepto.kpi.suspek)}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Konfirmasi</div>
                    <div className="mt-0.5 text-lg font-extrabold text-emerald-700">{nf(lepto.kpi.konfirmasi)}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Meninggal</div>
                    <div className="mt-0.5 text-lg font-extrabold text-rose-700">{nf(lepto.kpi.meninggal)}</div>
                  </div>
                </div>

                {lepto.usia.length > 0 && (
                  <div className="h-48 w-full">
                    <div className="mb-1 text-[11px] font-bold uppercase text-slate-500">Distribusi Kategori Usia</div>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={lepto.usia.map((u) => ({ name: u.kat_usia, n: toNum(u.n) }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} vertical={false} />
                        <XAxis dataKey="name" tick={RECHARTS_AXIS_TICK} />
                        <YAxis tick={RECHARTS_AXIS_TICK} />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Bar dataKey="n" name="Jumlah" fill={SATUSEHAT_SEMANTIC.blueStrong} radius={[3, 3, 0, 0]} maxBarSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">Jenis Kelamin</div>
                    <div className="space-y-1.5">
                      {lepto.kelamin.map((x, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
                          <span className="font-semibold text-slate-700">{x.kelamin}</span>
                          <span className="font-mono font-bold text-slate-900">{nf(x.n)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">Pekerjaan Berisiko</div>
                    <div className="space-y-1.5">
                      {lepto.pekerjaan.length === 0 ? (
                        <div className="text-xs text-slate-400">Tidak ada rincian pekerjaan.</div>
                      ) : (
                        lepto.pekerjaan.map((x, idx) => (
                          <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs">
                            <span className="font-semibold capitalize text-slate-700">{x.pekerjaan}</span>
                            <span className="font-mono font-bold text-slate-900">{nf(x.n)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
