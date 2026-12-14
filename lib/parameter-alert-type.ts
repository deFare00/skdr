import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type AlertTypeSortKey = 'alert_type' | 'title' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface AlertTypeParameterRow {
  id: string
  alert_type: string
  title: string
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
}

export const DEFAULT_ALERT_TYPE_SEED: AlertTypeParameterRow[] = [
  { id: 'FixCase', alert_type: 'FixCase', title: 'Kasus', aktif: true, aktif_status: 'ya', urut: 1 },
  { id: 'Mun', alert_type: 'Mun', title: 'Gt', aktif: true, aktif_status: 'ya', urut: 2 },
  { id: 'FixIncidence', alert_type: 'FixIncidence', title: 'Insidensi', aktif: true, aktif_status: 'ya', urut: 3 },
  { id: 'IncreaseCase', alert_type: 'IncreaseCase', title: 'Peningkatan Kas', aktif: true, aktif_status: 'ya', urut: 4 },
  { id: 'Mean', alert_type: 'Mean', title: 'Mean', aktif: true, aktif_status: 'ya', urut: 5 },
  { id: 'Poisson', alert_type: 'Poisson', title: 'Poisson', aktif: true, aktif_status: 'ya', urut: 6 },
  { id: 'Binomial', alert_type: 'Binomial', title: 'Binomial', aktif: false, aktif_status: 'tidak', urut: 7 },
  { id: 'TimeSeries', alert_type: 'TimeSeries', title: 'TimeSeries', aktif: true, aktif_status: 'ya', urut: 8 },
  { id: 'CFR', alert_type: 'CFR', title: 'CFR', aktif: false, aktif_status: 'tidak', urut: 9 },
  { id: 'FixDeath', alert_type: 'FixDeath', title: 'Kematian', aktif: false, aktif_status: 'tidak', urut: 10 },
  { id: 'PropMorbidity', alert_type: 'PropMorbidity', title: 'Proporsi Morbiditas', aktif: true, aktif_status: 'ya', urut: 11 },
]

export function buildSeedAlertTypeRows(): AlertTypeParameterRow[] {
  return DEFAULT_ALERT_TYPE_SEED.map((item) => ({ ...item }))
}

export function sortAlertTypeRows(
  rows: AlertTypeParameterRow[],
  key?: AlertTypeSortKey | null,
  dir: SortDir = 'asc'
): AlertTypeParameterRow[] {
  if (!key) {
    return [...rows].sort((a, b) => a.urut - b.urut)
  }
  const mult = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    let cmp = 0
    if (key === 'aktif') {
      cmp = formatTriStateLabel(a.aktif_status).localeCompare(formatTriStateLabel(b.aktif_status), 'id')
    } else {
      cmp = String(a[key]).localeCompare(String(b[key]), 'id')
    }
    if (cmp !== 0) return cmp * mult
    return a.urut - b.urut
  })
}

export function normalizePersistedAlertTypeRows(raw: unknown): AlertTypeParameterRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const alertType = String(r.alert_type || r.id || `Alert${idx + 1}`).trim()
        const title = String(r.title || alertType).trim()
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'
        const urut = Number(r.urut)
        return {
          id: String(r.id || alertType),
          alert_type: alertType,
          title,
          aktif: aktifChoice === 'ya',
          aktif_status: aktifChoice,
          urut: Number.isFinite(urut) && urut > 0 ? urut : idx + 1,
        }
      })
  } catch {
    return null
  }
}

export function toTypeAlertSelectOptions(
  rows: AlertTypeParameterRow[],
  currentValue?: string | null
): { label: string; value: string }[] {
  const active = rows.filter((r) => r.aktif_status === 'ya')
  const opts = active.map((r) => ({
    value: r.alert_type,
    label:
      r.title && r.title.toLowerCase() !== r.alert_type.toLowerCase()
        ? `${r.alert_type} (${r.title})`
        : r.alert_type,
  }))
  const cur = String(currentValue || '').trim()
  if (cur && !opts.some((o) => o.value.toLowerCase() === cur.toLowerCase())) {
    const existing = rows.find((r) => r.alert_type.toLowerCase() === cur.toLowerCase())
    opts.push({
      value: existing ? existing.alert_type : cur,
      label: existing ? `${existing.alert_type} (${existing.title} · Nonaktif)` : cur,
    })
  }
  return opts
}

export function exportAlertTypeRowsToCsv(rows: AlertTypeParameterRow[]) {
  const headers = ['Alert Type', 'Title', 'Aktif']
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [esc(r.alert_type), esc(r.title), esc(formatTriStateLabel(r.aktif_status))].join(',')
    ),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `parameter-alert-type-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_alert_type'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadAlertTypeParameterRows(
  forceReset = false
): Promise<AlertTypeParameterRow[]> {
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
      const localParsed = normalizePersistedAlertTypeRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedAlertTypeRows(settingsJson?.data?.config_data?.parameter_umum_alert_type)
    : null

  const result = persisted ?? buildSeedAlertTypeRows()

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveAlertTypeParameterRows(
  rows: AlertTypeParameterRow[]
): Promise<void> {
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
    body: JSON.stringify({ parameter_umum_alert_type: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Perubahan parameter Alert Type belum berhasil disimpan ke server.'
    )
  }
}
