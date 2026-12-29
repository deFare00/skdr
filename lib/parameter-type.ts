import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type ParameterTypeSortKey = 'alert_parameter' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface AlertParameterTypeRow {
  id: string
  alert_parameter: string
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
}

export const DEFAULT_PARAMETER_TYPE_SEED: AlertParameterTypeRow[] = [
  { id: 'CompTu', alert_parameter: 'CompTu', aktif: true, aktif_status: 'ya', urut: 1 },
  { id: 'Factor', alert_parameter: 'Factor', aktif: true, aktif_status: 'ya', urut: 2 },
  { id: 'Max', alert_parameter: 'Max', aktif: true, aktif_status: 'ya', urut: 3 },
  { id: 'Min', alert_parameter: 'Min', aktif: true, aktif_status: 'ya', urut: 4 },
  { id: 'NumTu', alert_parameter: 'NumTu', aktif: true, aktif_status: 'ya', urut: 5 },
  { id: 'NumYears', alert_parameter: 'NumYears', aktif: true, aktif_status: 'ya', urut: 6 },
  { id: 'Percent', alert_parameter: 'Percent', aktif: true, aktif_status: 'ya', urut: 7 },
  { id: 'Probab', alert_parameter: 'Probab', aktif: true, aktif_status: 'ya', urut: 8 },
  { id: 'Smooth', alert_parameter: 'Smooth', aktif: true, aktif_status: 'ya', urut: 9 },
]

export function buildSeedParameterTypeRows(): AlertParameterTypeRow[] {
  return DEFAULT_PARAMETER_TYPE_SEED.map((item) => ({ ...item }))
}

export function sortParameterTypeRows(
  rows: AlertParameterTypeRow[],
  key?: ParameterTypeSortKey | null,
  dir: SortDir = 'asc'
): AlertParameterTypeRow[] {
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
      cmp = String(a.alert_parameter).localeCompare(String(b.alert_parameter), 'id')
    }
    if (cmp !== 0) return cmp * mult
    return a.urut - b.urut
  })
}

export function normalizePersistedParameterTypeRows(raw: unknown): AlertParameterTypeRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const alertParameter = String(
          r.alert_parameter || r.parameter_type || r.id || `Param${idx + 1}`
        ).trim()
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'
        const urut = Number(r.urut)
        return {
          id: String(r.id || alertParameter),
          alert_parameter: alertParameter,
          aktif: aktifChoice === 'ya',
          aktif_status: aktifChoice,
          urut: Number.isFinite(urut) && urut > 0 ? urut : idx + 1,
        }
      })
  } catch {
    return null
  }
}

export function exportParameterTypeRowsToCsv(rows: AlertParameterTypeRow[]) {
  const headers = ['Alert Parameter', 'Aktif']
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((r) => [esc(r.alert_parameter), esc(formatTriStateLabel(r.aktif_status))].join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `parameter-type-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_type'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadParameterTypeRows(
  forceReset = false
): Promise<AlertParameterTypeRow[]> {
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
      const localParsed = normalizePersistedParameterTypeRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedParameterTypeRows(
        settingsJson?.data?.config_data?.parameter_umum_parameter_type
      )
    : null

  const result = persisted ?? buildSeedParameterTypeRows()

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveParameterTypeRows(rows: AlertParameterTypeRow[]): Promise<void> {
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
    body: JSON.stringify({ parameter_umum_parameter_type: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Perubahan Alert Parameter Type belum berhasil disimpan ke server.'
    )
  }
}
