import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { formatTriStateLabel, normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export type WarnaGrafikSortKey = 'warna' | 'aktif'
export type SortDir = 'asc' | 'desc'

export interface WarnaGrafikRow {
  id: string
  warna: string // Normalized 6-digit hex, e.g. '#CDD629'
  r: number
  g: number
  b: number
  aktif: boolean
  aktif_status: TriStateChoice
  urut: number
  created_by?: string
  created_at?: string
}

export function clampByte(val: number): number {
  if (!Number.isFinite(val)) return 0
  return Math.max(0, Math.min(255, Math.round(val)))
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function parseHexToRgb(raw: string): { hex: string; r: number; g: number; b: number } | null {
  const cleaned = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16)
    const g = parseInt(cleaned[1] + cleaned[1], 16)
    const b = parseInt(cleaned[2] + cleaned[2], 16)
    return { hex: rgbToHex(r, g, b), r, g, b }
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    return { hex: rgbToHex(r, g, b), r, g, b }
  }
  return null
}

export function formatRgbLabel(r: number, g: number, b: number): string {
  return `rgb(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)})`
}

// 8 default Depkes/Kemenkes chart colors matching SKDR master reference
export const DEFAULT_WARNA_GRAFIK_SEED: WarnaGrafikRow[] = [
  { id: '#CDD629', warna: '#CDD629', r: 205, g: 214, b: 41, aktif: true, aktif_status: 'ya', urut: 1 },
  { id: '#60BDD0', warna: '#60BDD0', r: 96, g: 189, b: 208, aktif: true, aktif_status: 'ya', urut: 2 },
  { id: '#00B2AD', warna: '#00B2AD', r: 0, g: 178, b: 173, aktif: true, aktif_status: 'ya', urut: 3 },
  { id: '#2676B4', warna: '#2676B4', r: 38, g: 118, b: 180, aktif: true, aktif_status: 'ya', urut: 4 },
  { id: '#74CF8C', warna: '#74CF8C', r: 116, g: 207, b: 140, aktif: true, aktif_status: 'ya', urut: 5 },
  { id: '#686669', warna: '#686669', r: 104, g: 102, b: 105, aktif: false, aktif_status: 'tidak', urut: 6 },
  { id: '#8E8E8E', warna: '#8E8E8E', r: 142, g: 142, b: 142, aktif: false, aktif_status: 'tidak', urut: 7 },
  { id: '#D88F2B', warna: '#D88F2B', r: 216, g: 143, b: 43, aktif: true, aktif_status: 'ya', urut: 8 },
]

export function buildSeedWarnaGrafikRows(): WarnaGrafikRow[] {
  return DEFAULT_WARNA_GRAFIK_SEED.map((item) => ({ ...item }))
}

export function sortWarnaGrafikRows(
  rows: WarnaGrafikRow[],
  key?: WarnaGrafikSortKey | null,
  dir: SortDir = 'asc'
): WarnaGrafikRow[] {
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
      cmp = String(a.warna).localeCompare(String(b.warna), 'id')
    }
    if (cmp !== 0) return cmp * mult
    return a.urut - b.urut
  })
}

export function normalizePersistedWarnaGrafikRows(raw: unknown): WarnaGrafikRow[] | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const parsedHex = parseHexToRgb(String(r.warna || ''))
        const rNum = Number.isFinite(Number(r.r)) ? clampByte(Number(r.r)) : parsedHex?.r ?? 0
        const gNum = Number.isFinite(Number(r.g)) ? clampByte(Number(r.g)) : parsedHex?.g ?? 178
        const bNum = Number.isFinite(Number(r.b)) ? clampByte(Number(r.b)) : parsedHex?.b ?? 173
        const warna = parsedHex ? parsedHex.hex : rgbToHex(rNum, gNum, bNum)
        const aktifChoice =
          r.aktif_status !== undefined
            ? normalizeTriState(r.aktif_status, r.aktif ? 'ya' : 'tidak')
            : r.aktif
            ? 'ya'
            : 'tidak'
        const urut = Number(r.urut)
        return {
          id: String(r.id || warna),
          warna,
          r: parsedHex ? parsedHex.r : rNum,
          g: parsedHex ? parsedHex.g : gNum,
          b: parsedHex ? parsedHex.b : bNum,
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

export function exportWarnaGrafikRowsToCsv(rows: WarnaGrafikRow[]) {
  const headers = ['Warna (Hex)', 'R', 'G', 'B', 'RGB', 'Aktif']
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      [
        esc(row.warna),
        row.r,
        row.g,
        row.b,
        esc(formatRgbLabel(row.r, row.g, row.b)),
        esc(formatTriStateLabel(row.aktif_status)),
      ].join(',')
    ),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `parameter-warna-grafik-skdr-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_warna_grafik_2'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadWarnaGrafikRows(forceReset = false): Promise<WarnaGrafikRow[]> {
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
      const localParsed = normalizePersistedWarnaGrafikRows(localRaw)
      if (localParsed) return localParsed
    } catch {}
  }

  const persisted = !forceReset
    ? normalizePersistedWarnaGrafikRows(
        settingsJson?.data?.config_data?.parameter_umum_warna_grafik_2
      )
    : null

  const result = persisted ?? buildSeedWarnaGrafikRows()

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(result))
    } catch {}
  }

  return result
}

export async function saveWarnaGrafikRows(rows: WarnaGrafikRow[]): Promise<void> {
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
    body: JSON.stringify({ parameter_umum_warna_grafik_2: JSON.stringify(rows) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Perubahan parameter Warna Grafik Dashboard belum berhasil disimpan ke server.'
    )
  }
}
