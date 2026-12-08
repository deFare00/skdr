import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'

export type TriStateChoice = 'ya' | 'tidak' | '-'

export const TYPE_ALERT_OPTIONS = [
  { label: 'FixCase', value: 'FixCase' },
  { label: 'Mun', value: 'Mun' },
  { label: 'FixIncidence', value: 'FixIncidence' },
  { label: 'IncreaseCase', value: 'IncreaseCase' },
  { label: 'Mean', value: 'Mean' },
  { label: 'Poisson', value: 'Poisson' },
  { label: 'TimeSeries', value: 'TimeSeries' },
  { label: 'PropMorbidity', value: 'PropMorbidity' },
] as const

export type TypeAlertValue = (typeof TYPE_ALERT_OPTIONS)[number]['value'] | ''

export interface PenyakitParameterRow {
  id: string
  code: string
  kode_sms: string
  nama_penyakit: string
  title: string
  denominator: number
  sts_share: TriStateChoice
  urut: number
  aktif: boolean
  aktif_status: TriStateChoice
  type_alert: TypeAlertValue
  factor: string
  comptu: string
  min_val: string
  max_val: string
  is_total?: boolean
}

export type SortKey =
  | 'code'
  | 'kode_sms'
  | 'nama_penyakit'
  | 'title'
  | 'denominator'
  | 'urut'
  | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface IbsPenyakitApiRow {
  kode?: string
  urutan?: number
  kode_sms?: string
  nama?: string
  nama_asli?: string
  is_total?: boolean
}

export const DEFAULT_TITLE_BY_CODE: Record<string, string> = {
  '01AWD': 'Diare Akut',
  '12MAL': 'Malaria',
  '16SDF': 'Suspek Dengue',
  '04ARI': 'Pnemonia',
  '05BDR': 'Diare Berdarah/ Disentri',
  '21STF': 'Tifoid',
  '02JAD': 'Sindrom',
  '25CHK': 'Chikungunya',
  '09UNF': 'Demam Unknow',
  '11HAF': 'Flu Burung',
  '18MEA': 'Campak',
  '07DPR': 'Difteri',
  '13PTS': 'Pertusis',
  '03AFP': 'AFP',
  '08DBT': 'GHPR',
  '14ATX': 'Antraks',
  '26LPT': 'Leptospirosis',
  '15SCR': 'Kolera',
  '19MEN': 'Meningitis',
  '23STN': 'Tetanus Neo',
  '20STT': 'Tetanus',
  '24ILI': 'ILI',
  '27HFMD': 'HFMD',
  ISPA: 'ISPA',
  '19COV': 'COVID-19',
  TOTA: 'Total Kunjungan',
}

export const LEGACY_INACTIVE_SEED: PenyakitParameterRow = {
  id: '09UNF',
  code: '09UNF',
  kode_sms: '',
  nama_penyakit: 'Demam yang tidak diketahui asalnya',
  title: 'Demam Unknow',
  denominator: 100000,
  sts_share: '-',
  urut: 9,
  aktif: false,
  aktif_status: 'tidak',
  type_alert: '',
  factor: '',
  comptu: '',
  min_val: '',
  max_val: '',
}

export const FALLBACK_IBS_SEED: IbsPenyakitApiRow[] = [
  { kode: '01AWD', urutan: 1, kode_sms: 'A', nama: 'Diare Akut', nama_asli: 'Diare Akut' },
  { kode: '12MAL', urutan: 2, kode_sms: 'B', nama: 'Malaria Konfirmasi', nama_asli: 'Malaria Konfirmasi' },
  { kode: '16SDF', urutan: 3, kode_sms: 'C', nama: 'Suspek Dengue', nama_asli: 'Suspek Dengue' },
  { kode: '04ARI', urutan: 4, kode_sms: 'D', nama: 'Pneumonia', nama_asli: 'Pnemonia' },
  { kode: '05BDR', urutan: 5, kode_sms: 'E', nama: 'Diare Berdarah/Disentri', nama_asli: 'Diare Berdarah/ Disentri' },
  { kode: '21STF', urutan: 6, kode_sms: 'F', nama: 'Suspek Demam Tifoid', nama_asli: 'Suspek Demam Tifoid' },
  { kode: '02JAD', urutan: 7, kode_sms: 'G', nama: 'Sindrom Jaundice Akut', nama_asli: 'Sindrom Jaundice Akut' },
  { kode: '25CHK', urutan: 8, kode_sms: 'H', nama: 'Suspek Chikungunya', nama_asli: 'Suspek Chikungunya' },
  { kode: '11HAF', urutan: 9, kode_sms: 'J', nama: 'Suspek Flu Burung pada Manusia', nama_asli: 'Suspek Flu Burung Pada Manusia' },
  { kode: '18MEA', urutan: 10, kode_sms: 'K', nama: 'Suspek Campak', nama_asli: 'Suspek Campak' },
  { kode: '07DPR', urutan: 11, kode_sms: 'L', nama: 'Kasus Observasi Difteri', nama_asli: 'Kasus Observasi Difteri' },
  { kode: '13PTS', urutan: 12, kode_sms: 'M', nama: 'Suspek Pertusis', nama_asli: 'Suspek Pertusis' },
  { kode: '03AFP', urutan: 13, kode_sms: 'N', nama: 'Acute Flaccid Paralysis (AFP)', nama_asli: 'Acute Flacid Paralysis (AFP)' },
  { kode: '08DBT', urutan: 14, kode_sms: 'P', nama: 'Gigitan Hewan Penular Rabies', nama_asli: 'Gigitan Hewan Penular Rabies' },
  { kode: '14ATX', urutan: 15, kode_sms: 'Q', nama: 'Suspek Antraks', nama_asli: 'Suspek Antrax' },
  { kode: '26LPT', urutan: 16, kode_sms: 'R', nama: 'Suspek Leptospirosis', nama_asli: 'Suspek Leptospirosis' },
  { kode: '15SCR', urutan: 17, kode_sms: 'S', nama: 'Suspek Kolera', nama_asli: 'Suspek Kolera' },
  { kode: '19MEN', urutan: 18, kode_sms: 'U', nama: 'Suspek Meningitis/Ensefalitis', nama_asli: 'Suspek Meningitis/Encephalitis' },
  { kode: '23STN', urutan: 19, kode_sms: 'V', nama: 'Suspek Tetanus Neonatorum', nama_asli: 'Suspek Tetanus Neonatorum' },
  { kode: '20STT', urutan: 20, kode_sms: 'W', nama: 'Suspek Tetanus', nama_asli: 'Suspek Tetanus' },
  { kode: '24ILI', urutan: 21, kode_sms: 'Y', nama: 'ILI (Penyakit Serupa Influenza)', nama_asli: 'ILI (Penyakit Serupa Influenza)' },
  { kode: '27HFMD', urutan: 22, kode_sms: 'Z', nama: 'Suspek HFMD', nama_asli: 'Suspek HFMD' },
  { kode: 'ISPA', urutan: 23, kode_sms: 'AA', nama: 'ISPA', nama_asli: 'ISPA' },
  { kode: '19COV', urutan: 24, kode_sms: 'AC', nama: 'COVID-19 Konfirmasi', nama_asli: 'Covid-19 Konfirmasi' },
  { kode: 'TOTA', urutan: 25, kode_sms: 'X', nama: 'Total Kunjungan', nama_asli: 'Total Kunjungan', is_total: true },
]

export function normalizeTriState(val: unknown, fallback: TriStateChoice): TriStateChoice {
  const s = String(val ?? '').trim().toLowerCase()
  if (s === 'ya' || s === 'true' || s === '1') return 'ya'
  if (s === 'tidak' || s === 'false' || s === '0') return 'tidak'
  if (s === '-') return '-'
  return fallback
}

export function formatTriStateLabel(choice: TriStateChoice): string {
  if (choice === 'ya') return 'Ya'
  if (choice === 'tidak') return 'Tidak'
  return '-'
}

export function sortPenyakitRows(
  rows: PenyakitParameterRow[],
  key: SortKey,
  dir: SortDir
): PenyakitParameterRow[] {
  const mult = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    let cmp = 0
    if (key === 'urut' || key === 'denominator') {
      cmp = a[key] - b[key]
    } else if (key === 'aktif') {
      cmp = a.aktif_status.localeCompare(b.aktif_status, 'id')
    } else {
      cmp = String(a[key]).localeCompare(String(b[key]), 'id')
    }
    if (cmp !== 0) return cmp * mult
    const codeCmp = a.code.localeCompare(b.code, 'id')
    return codeCmp !== 0 ? codeCmp : a.urut - b.urut
  })
}

export function buildSeedPenyakitRows(ibsList?: IbsPenyakitApiRow[] | null): PenyakitParameterRow[] {
  const source = Array.isArray(ibsList) && ibsList.length > 0 ? ibsList : FALLBACK_IBS_SEED
  const mapped: PenyakitParameterRow[] = source.map((item, idx) => {
    const code = String(item.kode || `P${idx + 1}`).trim().toUpperCase()
    const nama = String(item.nama_asli || item.nama || code).trim()
    return {
      id: code,
      code,
      kode_sms: String(item.kode_sms || '').trim(),
      nama_penyakit: nama,
      title: DEFAULT_TITLE_BY_CODE[code] || String(item.nama || nama).trim(),
      denominator: 100000,
      sts_share: '-',
      urut: Number.isFinite(Number(item.urutan)) ? Number(item.urutan) : idx + 1,
      aktif: true,
      aktif_status: 'ya',
      type_alert: '',
      factor: '',
      comptu: '',
      min_val: '',
      max_val: '',
      is_total: Boolean(item.is_total),
    }
  })

  if (!mapped.some((r) => r.code === LEGACY_INACTIVE_SEED.code)) {
    mapped.push({ ...LEGACY_INACTIVE_SEED })
  }

  return sortPenyakitRows(mapped, 'urut', 'asc')
}

export function normalizePersistedPenyakitRows(raw: unknown): PenyakitParameterRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const code = String(r.code || `ROW_${idx + 1}`).trim().toUpperCase()
        const nama = String(r.nama_penyakit || r.title || code).trim()
        const denom = Number(r.denominator)
        const urut = Number(r.urut)
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'

        return {
          id: String(r.id || code),
          code,
          kode_sms: String(r.kode_sms ?? '').trim(),
          nama_penyakit: nama,
          title: String(r.title || nama).trim(),
          denominator: Number.isFinite(denom) && denom > 0 ? denom : 100000,
          sts_share: normalizeTriState(r.sts_share, '-'),
          urut: Number.isFinite(urut) ? urut : idx + 1,
          aktif: aktifChoice === 'ya',
          aktif_status: aktifChoice,
          type_alert: (String(r.type_alert ?? '').trim() as TypeAlertValue) || '',
          factor: String(r.factor ?? '').trim(),
          comptu: String(r.comptu ?? '').trim(),
          min_val: String(r.min_val ?? '').trim(),
          max_val: String(r.max_val ?? '').trim(),
          is_total: Boolean(r.is_total),
        }
      })
  } catch {
    return null
  }
}

export function formatDenominator(value: number): string {
  const num = Number.isFinite(value) ? value : 100000
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

export function exportPenyakitRowsToCsv(rows: PenyakitParameterRow[]) {
  const headers = [
    'Code',
    'Kode Sms',
    'Nama Penyakit',
    'Title',
    'Denominator',
    'Sts Share',
    'Urut',
    'Aktif',
    'Type Alert',
    'Factor',
    'Comptu',
    'Min',
    'Max',
  ]
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        esc(r.code),
        esc(r.kode_sms),
        esc(r.nama_penyakit),
        esc(r.title),
        esc(formatDenominator(r.denominator)),
        esc(formatTriStateLabel(r.sts_share)),
        esc(r.urut),
        esc(formatTriStateLabel(r.aktif_status)),
        esc(r.type_alert),
        esc(r.factor),
        esc(r.comptu),
        esc(r.min_val),
        esc(r.max_val),
      ].join(',')
    ),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `parameter-penyakit-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_penyakit'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadPenyakitParameterRows(forceResetFromIbs = false): Promise<PenyakitParameterRow[]> {
  const [settingsRes, opsiRes] = await Promise.all([
    fetch(`${PUBLIC_BASE_PATH}/api/v1/console/settings?_t=${Date.now()}`, { cache: 'no-store' }),
    fetch(`${PUBLIC_BASE_PATH}/api/v1/laporan-ref/opsi`, { cache: 'no-store' }).catch(() => null),
  ])

  if (settingsRes.status === 401) notifyUnauthorized()
  const settingsJson = await settingsRes.json().catch(() => ({}))
  const opsiJson = opsiRes ? await opsiRes.json().catch(() => ({})) : {}

  const isPreview = Boolean(settingsJson?.data?.preview_mode)
  if (typeof window !== 'undefined') {
    try {
      if (isPreview) window.localStorage.setItem(PREVIEW_FLAG_KEY, '1')
      else window.localStorage.removeItem(PREVIEW_FLAG_KEY)
    } catch {}
  }

  if (isPreview && !forceResetFromIbs && typeof window !== 'undefined') {
    try {
      const localRaw = window.localStorage.getItem(PREVIEW_STORAGE_KEY)
      const localParsed = normalizePersistedPenyakitRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceResetFromIbs
    ? normalizePersistedPenyakitRows(settingsJson?.data?.config_data?.parameter_umum_penyakit)
    : null

  const result = persisted ?? buildSeedPenyakitRows(opsiJson?.data?.ibs_penyakit)

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function savePenyakitParameterRows(rows: PenyakitParameterRow[]): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      if (window.localStorage.getItem(PREVIEW_FLAG_KEY) === '1') {
        window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(rows))
      }
    } catch {}
  }

  const res = await fetch(`${PUBLIC_BASE_PATH}/api/v1/console/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parameter_umum_penyakit: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Perubahan parameter penyakit belum berhasil disimpan ke server.'
    )
  }
}
