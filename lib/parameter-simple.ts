import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type SimpleParameterSortKey = 'data' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface SimpleParameterRow {
  id: string
  data: string
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
  created_by?: string
  created_at?: string
}

export interface SimpleParameterConfig {
  /** Unique slug e.g. 'universitas-fetp' */
  slug: string
  /** Console settings key e.g. 'parameter_umum_universitas_fetp' */
  settingsKey: string
  /** localStorage preview cache key */
  storageKey: string
  /** CSV download filename prefix */
  csvPrefix: string
  /** Base route path e.g. '/konfigurasi/parameter/umum/universitas-fetp' */
  basePath: string
  /** PageHeader eyebrow on list page */
  listEyebrow: string
  /** PageHeader title on list page */
  title: string
  /** PageHeader subtitle on list page */
  listSubtitle: string
  /** PageHeader eyebrow on form page */
  formEyebrow: string
  /** Section heading inside form card */
  formSectionTitle: string
  /** Section subtitle inside form card */
  formSectionSubtitle: string
  /** Input label (default: 'Data') */
  dataLabel?: string
  /** Input placeholder */
  dataPlaceholder: string
  /** Input helper text */
  dataHelperText: string
  /** Empty table message */
  emptyMessage?: string
  /** Default seed rows (can be empty []) */
  seed: SimpleParameterRow[]
}

export const UNIVERSITAS_FETP_CONFIG: SimpleParameterConfig = {
  slug: 'universitas-fetp',
  settingsKey: 'parameter_umum_universitas_fetp',
  storageKey: 'skdr_preview_parameter_universitas_fetp',
  csvPrefix: 'parameter-universitas-fetp-skdr',
  basePath: '/konfigurasi/parameter/umum/universitas-fetp',
  listEyebrow: 'Konfigurasi · Parameter Umum',
  title: 'Universitas FETP',
  listSubtitle:
    'Daftar master universitas penyelenggara Program FETP (Field Epidemiology Training Program) pada sistem SKDR.',
  formEyebrow: 'Konfigurasi · Parameter Umum · Universitas FETP',
  formSectionTitle: 'Universitas Penyelenggara Program FETP',
  formSectionSubtitle:
    'Tambahkan atau perbarui universitas penyelenggara Program FETP yang berstatus aktif di SKDR.',
  dataLabel: 'Data',
  dataPlaceholder: 'Contoh: Universitas Indonesia, Universitas Gadjah Mada',
  dataHelperText: 'Nama universitas penyelenggara Program FETP',
  emptyMessage: 'Tidak ada data di database.',
  seed: [],
}

export const PEMINATAN_FETP_CONFIG: SimpleParameterConfig = {
  slug: 'peminatan-fetp',
  settingsKey: 'parameter_umum_peminatan_fetp',
  storageKey: 'skdr_preview_parameter_peminatan_fetp',
  csvPrefix: 'parameter-peminatan-fetp-skdr',
  basePath: '/konfigurasi/parameter/umum/peminatan-fetp',
  listEyebrow: 'Konfigurasi · Parameter Umum',
  title: 'Peminatan FETP',
  listSubtitle:
    'Daftar master bidang peminatan Program FETP (Field Epidemiology Training Program) pada sistem SKDR.',
  formEyebrow: 'Konfigurasi · Parameter Umum · Peminatan FETP',
  formSectionTitle: 'Peminatan FETP',
  formSectionSubtitle:
    'Tambahkan atau perbarui bidang peminatan Program FETP yang berstatus aktif di SKDR.',
  dataLabel: 'Data',
  dataPlaceholder: 'Contoh: Epidemiologi Lapangan, Surveilans Penyakit Menular',
  dataHelperText: 'Nama bidang peminatan Program FETP',
  emptyMessage: 'Tidak ada data di database.',
  seed: [],
}

export const CRITERIA_ALERT_CONFIG: SimpleParameterConfig = {
  slug: 'criteria-alert',
  settingsKey: 'parameter_umum_criteria_alert',
  storageKey: 'skdr_preview_parameter_criteria_alert',
  csvPrefix: 'parameter-criteria-alert-skdr',
  basePath: '/konfigurasi/parameter/umum/criteria-alert',
  listEyebrow: 'Konfigurasi · Parameter Umum',
  title: 'Criteria Alert',
  listSubtitle:
    'Daftar master kriteria peringatan dini (Criteria Alert) sebagai acuan evaluasi sinyal KLB pada sistem SKDR.',
  formEyebrow: 'Konfigurasi · Parameter Umum · Criteria Alert',
  formSectionTitle: 'Criteria Alert',
  formSectionSubtitle:
    'Tambahkan atau perbarui kriteria peringatan dini yang berstatus aktif pada sistem SKDR.',
  dataLabel: 'Data',
  dataPlaceholder: 'Contoh: Kenaikan Kasus 2x Lipat, KLB Terkonfirmasi Lab',
  dataHelperText: 'Nama kriteria evaluasi peringatan dini (Criteria Alert)',
  emptyMessage: 'Tidak ada data di database.',
  seed: [],
}

export const JENIS_PEKERJAAN_CONFIG: SimpleParameterConfig = {
  slug: 'jenis-pekerjaan',
  settingsKey: 'parameter_ibs_jenis_pekerjaan',
  storageKey: 'skdr_preview_parameter_jenis_pekerjaan',
  csvPrefix: 'parameter-jenis-pekerjaan-skdr',
  basePath: '/konfigurasi/parameter/ibs/jenis-pekerjaan',
  listEyebrow: 'Konfigurasi · Parameter IBS',
  title: 'Jenis Pekerjaan',
  listSubtitle:
    'Daftar master klasifikasi jenis pekerjaan pasien yang digunakan pada formulir individu IBS dan penyelidikan epidemiologi SKDR.',
  formEyebrow: 'Konfigurasi · Parameter IBS · Jenis Pekerjaan',
  formSectionTitle: 'Data Jenis Pekerjaan',
  formSectionSubtitle:
    'Tambahkan atau perbarui jenis pekerjaan yang berstatus aktif sebagai pilihan pada formulir IBS.',
  dataLabel: 'Data',
  dataPlaceholder: 'Contoh: Pelajar, Petani, Dokter hewan',
  dataHelperText: 'Nama klasifikasi jenis pekerjaan pasien pada SKDR IBS',
  emptyMessage: 'Tidak ada data di database.',
  seed: [
    { id: 'Pelajar', data: 'Pelajar', aktif: true, aktif_status: 'ya', urut: 1 },
    { id: 'Mahasiswa', data: 'Mahasiswa', aktif: true, aktif_status: 'ya', urut: 2 },
    { id: 'Karyawan', data: 'Karyawan', aktif: true, aktif_status: 'ya', urut: 3 },
    { id: 'Wiraswasta', data: 'Wiraswasta', aktif: true, aktif_status: 'ya', urut: 4 },
    { id: 'Tidak bekerja', data: 'Tidak bekerja', aktif: true, aktif_status: 'ya', urut: 5 },
    { id: 'Lain-lain', data: 'Lain-lain', aktif: true, aktif_status: 'ya', urut: 6 },
    { id: 'Pekerja Peternakan', data: 'Pekerja Peternakan', aktif: true, aktif_status: 'ya', urut: 7 },
    { id: 'Petani', data: 'Petani', aktif: true, aktif_status: 'ya', urut: 8 },
    {
      id: 'Pekerja tempat pemotongan hewan',
      data: 'Pekerja tempat pemotongan hewan',
      aktif: true,
      aktif_status: 'ya',
      urut: 9,
    },
    { id: 'Dokter hewan', data: 'Dokter hewan', aktif: true, aktif_status: 'ya', urut: 10 },
    {
      id: 'Pekerja pabrik makanan ternak',
      data: 'Pekerja pabrik makanan ternak',
      aktif: true,
      aktif_status: 'ya',
      urut: 11,
    },
    {
      id: 'Pekerja pabrik pupuk',
      data: 'Pekerja pabrik pupuk',
      aktif: true,
      aktif_status: 'ya',
      urut: 12,
    },
    {
      id: 'Pekerja Pabrik Tekstil',
      data: 'Pekerja Pabrik Tekstil',
      aktif: true,
      aktif_status: 'ya',
      urut: 13,
    },
    { id: 'Swasta', data: 'Swasta', aktif: true, aktif_status: 'ya', urut: 14 },
  ],
}

export function buildSeedSimpleParameterRows(config: SimpleParameterConfig): SimpleParameterRow[] {
  return config.seed.map((item) => ({ ...item }))
}

export function sortSimpleParameterRows(
  rows: SimpleParameterRow[],
  key?: SimpleParameterSortKey | null,
  dir: SortDir = 'asc'
): SimpleParameterRow[] {
  if (!key) {
    return [...rows].sort((a, b) => a.urut - b.urut)
  }
  const mult = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    let cmp = 0
    if (key === 'aktif') {
      cmp = formatTriStateLabel(a.aktif_status).localeCompare(
        formatTriStateLabel(b.aktif_status),
        'id'
      )
    } else {
      cmp = String(a.data).localeCompare(String(b.data), 'id')
    }
    if (cmp !== 0) return cmp * mult
    return a.urut - b.urut
  })
}

export function normalizePersistedSimpleParameterRows(raw: unknown): SimpleParameterRow[] | null {
  try {
    if (raw === undefined || raw === null || raw === '') return null
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed)) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const dataVal = String(r.data || r.nama || r.id || `Data ${idx + 1}`).trim()
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'
        const urut = Number(r.urut)
        return {
          id: String(r.id || dataVal),
          data: dataVal,
          aktif: aktifChoice === 'ya',
          aktif_status: aktifChoice,
          urut: Number.isFinite(urut) && urut > 0 ? urut : idx + 1,
          created_by: r.created_by ? String(r.created_by) : undefined,
          created_at: r.created_at ? String(r.created_at) : undefined,
        }
      })
  } catch {
    return null
  }
}

export function exportSimpleParameterRowsToCsv(
  config: SimpleParameterConfig,
  rows: SimpleParameterRow[]
) {
  const headers = [config.dataLabel || 'Data', 'Aktif']
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((r) => [esc(r.data), esc(formatTriStateLabel(r.aktif_status))].join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${config.csvPrefix}-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadSimpleParameterRows(
  config: SimpleParameterConfig,
  forceReset = false
): Promise<SimpleParameterRow[]> {
  const settingsRes = await fetch(
    `${PUBLIC_BASE_PATH}/api/v1/console/settings?_t=${Date.now()}`,
    { cache: 'no-store' }
  )

  if (settingsRes.status === 401) notifyUnauthorized()
  const settingsJson = await settingsRes.json().catch(() => ({}))
  const isPreview = Boolean(settingsJson?.data?.preview_mode)

  if (typeof window !== 'undefined') {
    try {
      if (isPreview) window.localStorage.setItem(PREVIEW_FLAG_KEY, '1')
      else window.localStorage.removeItem(PREVIEW_FLAG_KEY)
    } catch {}
  }

  if (isPreview && !forceReset && typeof window !== 'undefined') {
    try {
      const localRaw = window.localStorage.getItem(config.storageKey)
      const localParsed = normalizePersistedSimpleParameterRows(localRaw)
      if (localParsed !== null) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedSimpleParameterRows(settingsJson?.data?.config_data?.[config.settingsKey])
    : null

  const result = persisted !== null ? persisted : buildSeedSimpleParameterRows(config)

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(config.storageKey, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveSimpleParameterRows(
  config: SimpleParameterConfig,
  rows: SimpleParameterRow[]
): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      if (window.localStorage.getItem(PREVIEW_FLAG_KEY) === '1') {
        window.localStorage.setItem(config.storageKey, JSON.stringify(rows))
      }
    } catch {}
  }

  const res = await fetch(`${PUBLIC_BASE_PATH}/api/v1/console/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [config.settingsKey]: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || `Perubahan parameter ${config.title} belum berhasil disimpan ke server.`
    )
  }
}
