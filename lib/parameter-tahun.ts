import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type TahunSortKey = 'tahun' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface TahunParameterRow {
  id: string
  tahun: string
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
}

// 16 default epidemiological reporting years (2012–2027) matching SKDR master reference
export const DEFAULT_TAHUN_SEED: TahunParameterRow[] = Array.from({ length: 16 }, (_, idx) => {
  const year = String(2012 + idx)
  return {
    id: year,
    tahun: year,
    aktif: true,
    aktif_status: 'ya',
    urut: idx + 1,
  }
})

export function buildSeedTahunRows(): TahunParameterRow[] {
  return DEFAULT_TAHUN_SEED.map((item) => ({ ...item }))
}

export function sortTahunRows(
  rows: TahunParameterRow[],
  key?: TahunSortKey | null,
  dir: SortDir = 'asc'
): TahunParameterRow[] {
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
      const nA = Number(a.tahun)
      const nB = Number(b.tahun)
      if (Number.isFinite(nA) && Number.isFinite(nB)) {
        cmp = nA - nB
      } else {
        cmp = String(a.tahun).localeCompare(String(b.tahun), 'id')
      }
    }
    if (cmp !== 0) return cmp * mult
    return a.urut - b.urut
  })
}

export function normalizePersistedTahunRows(raw: unknown): TahunParameterRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const tahun = String(r.tahun || r.id || String(2012 + idx)).trim()
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'
        const urut = Number(r.urut)
        return {
          id: String(r.id || tahun),
          tahun,
          aktif: aktifChoice === 'ya',
          aktif_status: aktifChoice,
          urut: Number.isFinite(urut) && urut > 0 ? urut : idx + 1,
        }
      })
  } catch {
    return null
  }
}

export function exportTahunRowsToCsv(rows: TahunParameterRow[]) {
  const headers = ['Tahun', 'Aktif']
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((r) => [esc(r.tahun), esc(formatTriStateLabel(r.aktif_status))].join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `parameter-tahun-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_tahun'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadTahunParameterRows(forceReset = false): Promise<TahunParameterRow[]> {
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
      const localParsed = normalizePersistedTahunRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedTahunRows(settingsJson?.data?.config_data?.parameter_umum_tahun)
    : null

  const result = persisted ?? buildSeedTahunRows()

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveTahunParameterRows(rows: TahunParameterRow[]): Promise<void> {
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
    body: JSON.stringify({ parameter_umum_tahun: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(json.error || 'Perubahan parameter Tahun belum berhasil disimpan ke server.')
  }
}
