// Client API & strict TypeScript definitions for Dasbor Zoonosis (New)
// Backed by server-side Rust proxy `/api/v1/zoonosis-new/*` -> ZOONOSIS_API_BASE_URL (.env)

import { PUBLIC_BASE_PATH } from '@/lib/public-path'

export interface DiseaseMeta {
  nama: string
  singkat: string
  warna?: string
  sheet?: string
}

export interface ProvinceMeta {
  id: string
  propinsi: string
}

export interface EpiWeekMeta {
  week: string
  week_year: string
  tgl1: string
  tgl2: string
}

export interface ZoonosisMetadata {
  penyakit: Record<string, DiseaseMeta>
  list_prop: ProvinceMeta[]
  minggu_aktif: string
  tahun_aktif: string
  minggu_list: EpiWeekMeta[]
  level: number
  akun_wil: {
    kel_place: number
    id_prop: number
    id_kota: number
    id_kecamatan: number
    id_puskesmas: number
  }
}

export interface CityOption {
  id: string
  kota: string
}

export interface DistrictOption {
  id: string
  distrik: string
}

export interface ReportingUnitOption {
  id: string
  puskesmas: string
}

export interface ZoonosisNewFilters {
  tgl1: string
  tgl2: string
  id_prop: string
  id_kota: string
  id_kec: string
  id_pusk: string
  id_penyakit: string
  diagnosa_no: string
  status: string
  sumber: string
}

export interface TrendRow {
  minggu?: string | number
  bulan?: string | number
  bulan_label?: string
  total: string | number
  s0: string | number
  s1: string | number
  s2: string | number
  ghpr?: string | number
  rabies?: string | number
  rabies_konf?: string | number
  meninggal: string | number
  konfirmasi: string | number
}

export interface ClusterItem {
  id: string
  no_cluster: string
  nama_cluster: string
  id_penyakit: string
  nama_penyakit: string
  id_prop: string
  id_kota: string
  kota: string
  propinsi: string
  status_cluster: number | string
  jumlah_terpapar: string | number
  tgl_mulai: string | null
  tgl_selesai: string | null
  tgl_pajanan_cluster: string | null
  sumber_paparan: string | null
  lokasi_paparan: string | null
  lat: number | string | null
  lng: number | string | null
  kasus: number | string
  konfirmasi: number | string
  konf_known?: number | string
  meninggal: number | string
  meninggal_semua?: number | string
  kasus_terakhir: string | null
  status_label: string
  ar: string | null
  cfr: string | null
  pos_src?: string | null
  inkubasi?: number | string | null
  aktif_otomatis?: number
  status_otomatis?: string
}

export interface ClusterCurveRow {
  id: string
  no_pe: string
  tgl: string
  tgl_src: string
  status_kasus: string
  akhir_no: string | null
  diagnosa_no: string | null
  id_penyakit: string
  minggu: string
  week_year: string
  plat: string | number | null
  plng: string | number | null
  pos_src?: string | null
  kecamatan?: string | null
}

export interface ClusterCurveResp {
  cluster: ClusterItem & {
    no_klb?: string | null
    no_ebs?: string | null
    keterangan?: string | null
    kriteria_cluster?: string | null
  }
  rows: ClusterCurveRow[]
}

export interface MapCountDictEntry {
  n: number
  nama: string
  id: number | string
}

export type MapCountDict = Record<string, MapCountDictEntry>

export interface MapCountListPoint {
  id: string
  nama: string
  kode_depdagri?: string
  lat: number | string
  lng: number | string
  n: number
}

export interface MapCasePoint {
  id: string
  no_pe: string
  tgl_laporan: string
  status_kasus: string
  akhir_no: string | null
  diagnosa_no: string | null
  id_kec: string | null
  nama_kec: string | null
  kode_depdagri: string | null
  lat: string | number
  lng: string | number
  kota_domisili: string | null
  unit_pelapor: string | null
}

export interface MapEbsAlertPoint {
  id_puskesmas: string
  id_kota: string
  unit: string
  propinsi: string
  kota: string
  kecamatan: string
  laporan: string | number
  kasus_belum: string | number
  tgl_terakhir: string
  lat: string | number
  lng: string | number
}

export interface EbsSummaryResp {
  total: {
    minggu_ini: string | number
    bulan_ini: string | number
    tahun_ini: string | number
    meninggal_minggu: string | number
    meninggal_bulan: string | number
  }
  per_penyakit: Array<Record<string, any>>
}

export interface SummaryDiseaseBreakdown {
  diagnosa_no: string
  total: number
  meninggal: number
  cfr_n: number
  cfr_d: number
  is_konf: number
  cfr: string | null
}

export interface SummaryDiseaseBlock {
  total: number
  ebs_linked: number
  ebs_none: number
  konfirmasi: number
  meninggal: number
  meninggal_semua: number
  cfr_d: number
  cfr_n: number
  akhir_unknown: number
  st0: number
  st1: number
  st2: number
  ghpr: number
  rabies: number
  diperiksa_lab: number
  cfr: string | null
  cfr_pct: number | null
  breakdown?: SummaryDiseaseBreakdown[]
  info?: {
    nama: string
    singkat: string
    warna?: string
    sheet?: string
  }
  ebs?: {
    alert: number
    terverifikasi: number
    dalam_lingkup: number
    investigasi: number
    kasus: number
    kematian: number
  }
  minggu_ini?: number
  minggu_no?: string
  minggu_st0?: number
  minggu_st1?: number
  minggu_st2?: number
}

export interface SummaryAlertStatusRow {
  key: string
  nama: string
  n: number
  terverifikasi: number
  direspons: number
  discarded: number
  verif_belum_respons: number
  belum_verifikasi: number
  pct_verifikasi: string
  pct_direspons: string
}

export interface SummaryLabPeRow {
  key: string
  nama: string
  n: number
  diperiksa: number
  positif: number
  negatif: number
  tidak: number
  menunggu: number
  pct_diperiksa: string
  pct_positif: string
}

export interface SummaryLabEbsRow {
  key: string
  nama: string
  terverifikasi: number
  diperiksa: number
  tidak: number
  belum_isi: number
  kasus: number
  orang_periksa: number
  positif: number
  menunggu: number
  cek_laporan?: number
  cek_orang?: number
  pct_alert: string
  pct_kasus: string
  pct_positif: string
}

export interface SummaryCompletenessRow {
  key: string
  nama: string
  n: number
  ebs: number
  tgl_pe: number
  akhir: number
  lab: number
  status: number
  nik: number
  onset: number
}

export interface SummaryCfrRow {
  label: string
  konf: number
  total: number
  known: number
  meninggal: number
  unknown: number
  cfr: string
  ci: string | null
}

export interface SummaryCfrGroup {
  id: number | string
  nama: string
  rows: SummaryCfrRow[]
}

export interface SummaryCfrBlock {
  groups: SummaryCfrGroup[]
  cek_total?: number
  cek_items?: string[]
}

export interface SummaryNarRow {
  key: string
  nama: string
  n: number
  nik: number
  cocok: number
  perlu_update: number
  tanpa_nik: number
  tidak_di_nar: number
  sesuai: number
  nar_only: number
  pct_nik: string
  pct_cocok: string
}

export interface SummaryNarBlock {
  rows: SummaryNarRow[]
  total: {
    n: number
    nik: number
    cocok: number
    perlu_update: number
    nar_only: number
  }
  todo: Array<Record<string, any>>
  table_ready: number
  nar_only_available: boolean
  pct_nik: string
  pct_cocok: string
}

export interface ZoonosisSummaryResp {
  '8_18'?: SummaryDiseaseBlock
  '8_31'?: SummaryDiseaseBlock
  '11'?: SummaryDiseaseBlock
  '14'?: SummaryDiseaseBlock
  '26'?: SummaryDiseaseBlock
  _nar?: SummaryNarBlock
  _alert_status?: SummaryAlertStatusRow[]
  _lab?: SummaryLabPeRow[]
  _lab_ebs?: SummaryLabEbsRow[]
  _lengkap?: SummaryCompletenessRow[]
  _cfr?: SummaryCfrBlock
  _filter?: {
    tgl1?: string
    tgl2?: string
    [k: string]: any
  }
  [k: string]: any
}

export interface TimelinessMetric {
  label: string
  ok: number
  gagal: number
  belum?: number
  na: number
  pct: number
  mean: number | null
  mean_ok: number | null
  mean_gagal: number | null
}

export interface TimelinessResp {
  total?: {
    total_laporan: number
    t1?: TimelinessMetric
    t2?: TimelinessMetric
    t3?: TimelinessMetric
    c717?: {
      label: string
      ok: number
      gagal: number
      pct: number
    }
  }
  alert_status?: SummaryAlertStatusRow[]
  per_p?: Array<{
    key: string
    nama: string
    diag?: string
    total_laporan: number
    t1?: TimelinessMetric
    t2?: TimelinessMetric
    t3?: TimelinessMetric
    c717?: {
      label: string
      ok: number
      gagal: number
      pct: number
    }
  }>
  tgl1?: string
  tgl2?: string
  level?: number
  t3_mode?: string
  note?: string
  [k: string]: any
}

export interface CfrCaseRow {
  id: string
  no_pe: string
  tgl_laporan: string
  diagnosa_no: string | null
  status_kasus: string
  akhir_no: string | null
  tgl_meninggal: string | null
  unit: string | null
  kota: string | null
  minggu: string | null
  week_year: string | null
}

export interface CfrCasesResp {
  label: string
  rows: CfrCaseRow[]
}

export interface RabiesRiskResp {
  kpi: {
    total: string | number
    avg_inkubasi: string | number | null
    avg_onset_mat: string | number | null
    cuci_luka_ya: string | number
    var_d1: string | number
    var_d2: string | number
    var_d3: string | number
    var_d4: string | number
  }
  hpr: Array<{ hpr: string; n: string | number }>
  kondisi: Array<{ kondisi_hpr: string; n: string | number }>
  lokasi: Array<{ lokasi_gigitan: string; n: string | number }>
  trend: Array<{ bulan: string | number; n: string | number }>
}

export interface LeptoRiskResp {
  kpi: {
    total: string | number
    suspek: string | number
    konfirmasi: string | number
    meninggal: string | number
  }
  usia: Array<{ kat_usia: string; n: string | number }>
  kelamin: Array<{ kelamin: string; n: string | number }>
  pekerjaan: Array<{ pekerjaan: string; n: string | number }>
}

export class ZoonosisApiError extends Error {
  status: number
  upstreamStatus?: number
  maintenance?: boolean
  endpoint?: string

  constructor(
    message: string,
    opts: { status: number; upstreamStatus?: number; maintenance?: boolean; endpoint?: string },
  ) {
    super(message)
    this.status = opts.status
    this.upstreamStatus = opts.upstreamStatus
    this.maintenance = opts.maintenance
    this.endpoint = opts.endpoint
  }
}

export function toNum(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (typeof v === 'string') {
    const n = Number(v.replace(/,/g, '.').trim())
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

export function nf(v: unknown): string {
  return toNum(v).toLocaleString('id-ID')
}

export function qsFrom(params: Record<string, string | number | null | undefined>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) sp.set(k, String(v))
  }
  return sp.toString()
}

export async function zFetch<T>(path: string, signal?: AbortSignal): Promise<T> {
  const url = `${PUBLIC_BASE_PATH}/api/v1/zoonosis-new${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
    cache: 'no-store',
  })
  const text = await res.text()
  let parsed: any = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = null
  }
  if (!res.ok) {
    throw new ZoonosisApiError(
      parsed?.error || `HTTP ${res.status}`,
      {
        status: res.status,
        upstreamStatus: parsed?.upstream_status,
        maintenance: Boolean(parsed?.maintenance) || res.status === 503,
        endpoint: parsed?.endpoint || path,
      },
    )
  }
  if (parsed && typeof parsed === 'object' && parsed.success === false) {
    throw new ZoonosisApiError(parsed.error || 'Permintaan gagal', {
      status: res.status,
      upstreamStatus: parsed.upstream_status,
      maintenance: parsed.maintenance,
      endpoint: parsed.endpoint || path,
    })
  }
  return parsed as T
}

export const STATUS_CASE_LABELS: Record<string, { label: string; cls: string }> = {
  '0': { label: 'Suspek', cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  '1': { label: 'Probabel / Klinis', cls: 'border-sky-200 bg-sky-50 text-sky-800' },
  '2': { label: 'Konfirmasi', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  '3': { label: 'Discarded', cls: 'border-slate-200 bg-slate-100 text-slate-600' },
}

export const DIAGNOSA_LABELS: Record<string, string> = {
  '18': 'GHPR',
  '31': 'Rabies',
}
