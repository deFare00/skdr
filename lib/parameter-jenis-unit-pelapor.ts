import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type JenisUnitPelaporSortKey = 'data' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface JenisUnitPelaporRow {
  id: string
  data: string
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
}

// 8 default reporting unit types matching SKDR master reference
export const DEFAULT_JENIS_UNIT_PELAPOR_SEED: JenisUnitPelaporRow[] = [
  { id: 'Rumah Sakit', data: 'Rumah Sakit', aktif: true, aktif_status: 'ya', urut: 1 },
  { id: 'Puskesmas', data: 'Puskesmas', aktif: true, aktif_status: 'ya', urut: 2 },
  { id: 'PHEOC', data: 'PHEOC', aktif: true, aktif_status: 'ya', urut: 3 },
  { id: 'Laboratorium', data: 'Laboratorium', aktif: true, aktif_status: 'ya', urut: 4 },
  { id: 'BKK', data: 'BKK', aktif: true, aktif_status: 'ya', urut: 5 },
  { id: 'Klinik', data: 'Klinik', aktif: true, aktif_status: 'ya', urut: 6 },
  {
    id: 'Dinas Kesehatan Provinsi',
    data: 'Dinas Kesehatan Provinsi',
    aktif: true,
    aktif_status: 'ya',
    urut: 7,
  },
  {
    id: 'Dinas Kesehatan Kabupaten',
    data: 'Dinas Kesehatan Kabupaten',
    aktif: true,
    aktif_status: 'ya',
    urut: 8,
  },
]

export function buildSeedJenisUnitPelaporRows(): JenisUnitPelaporRow[] {
  return DEFAULT_JENIS_UNIT_PELAPOR_SEED.map((item) => ({ ...item }))
}

export function sortJenisUnitPelaporRows(
  rows: JenisUnitPelaporRow[],
  key?: JenisUnitPelaporSortKey | null,
  dir: SortDir = 'asc'
): JenisUnitPelaporRow[] {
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

export function normalizePersistedJenisUnitPelaporRows(
  raw: unknown
): JenisUnitPelaporRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const dataVal = String(r.data || r.nama || r.id || `Unit ${idx + 1}`).trim()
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
        }
      })
  } catch {
    return null
  }
}

export function toJenisUnitSelectOptions(
  rows: JenisUnitPelaporRow[],
  currentValue?: string | null
): { label: string; value: string }[] {
  const active = rows.filter((r) => r.aktif_status === 'ya')
  const opts = active.map((r) => ({ value: r.data, label: r.data }))
  const cur = String(currentValue || '').trim()
  if (cur && !opts.some((o) => o.value.toLowerCase() === cur.toLowerCase())) {
    opts.push({ value: cur, label: cur })
  }
  return opts
}

export function exportJenisUnitPelaporRowsToCsv(rows: JenisUnitPelaporRow[]) {
  const headers = ['Data', 'Aktif']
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
  link.download = `parameter-jenis-unit-pelapor-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_jenis_unit_pelapor'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadJenisUnitPelaporRows(
  forceReset = false
): Promise<JenisUnitPelaporRow[]> {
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
      const localRaw = window.localStorage.getItem(PREVIEW_STORAGE_KEY)
      const localParsed = normalizePersistedJenisUnitPelaporRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedJenisUnitPelaporRows(
        settingsJson?.data?.config_data?.parameter_umum_jenis_unit_pelapor
      )
    : null

  const result = persisted ?? buildSeedJenisUnitPelaporRows()

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveJenisUnitPelaporRows(rows: JenisUnitPelaporRow[]): Promise<void> {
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
    body: JSON.stringify({ parameter_umum_jenis_unit_pelapor: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Perubahan parameter Jenis Unit Pelapor belum berhasil disimpan ke server.'
    )
  }
}
