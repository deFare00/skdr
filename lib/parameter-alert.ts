import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { notifyUnauthorized } from '@/lib/skdr-auth'
import { normalizeTriState, type TriStateChoice } from '@/lib/parameter-penyakit'

export const JENIS_UNIT_PELAPOR_OPTIONS = [
  { label: 'Puskesmas', value: 'Puskesmas' },
  { label: 'Rumah Sakit', value: 'Rumah Sakit' },
  { label: 'Klinik', value: 'Klinik' },
  { label: 'Laboratorium', value: 'Laboratorium' },
  { label: 'Balai Kekarantinaan Kesehatan (BKK)', value: 'BKK' },
  { label: 'Dinas Kesehatan', value: 'Dinas Kesehatan' },
] as const

export interface ParameterAlertScope {
  jenis_unit: string
  provinsi_id: string
  provinsi_name: string
  kabkota_id: string
  kabkota_name: string
  kecamatan_id: string
  kecamatan_name: string
  unit_pelapor: string
}

export interface ParameterAlertRule extends ParameterAlertScope {
  id: string
  penyakit_code: string
  penyakit_name: string
  kode_sms: string
  type_alert: string
  params: Record<string, string>
  aktif_status: TriStateChoice
  updated_at: string
}

export function buildParameterAlertRuleId(
  scope: Pick<
    ParameterAlertScope,
    'jenis_unit' | 'provinsi_id' | 'kabkota_id' | 'kecamatan_id' | 'unit_pelapor'
  >,
  penyakitCode: string
): string {
  return [
    scope.jenis_unit || 'ALL',
    scope.provinsi_id || 'ALL',
    scope.kabkota_id || 'ALL',
    scope.kecamatan_id || 'ALL',
    scope.unit_pelapor || 'ALL',
    penyakitCode.trim().toUpperCase(),
  ].join('::')
}

export function formatParameterAlertScopeLabel(scope: ParameterAlertScope): string {
  const parts: string[] = []
  if (scope.jenis_unit) parts.push(scope.jenis_unit)
  if (scope.unit_pelapor) {
    parts.push(scope.unit_pelapor)
  } else if (scope.kecamatan_name) {
    parts.push(`Kec. ${scope.kecamatan_name}`)
  } else if (scope.kabkota_name) {
    parts.push(scope.kabkota_name)
  } else if (scope.provinsi_name) {
    parts.push(scope.provinsi_name)
  } else {
    parts.push('Nasional (Semua Wilayah)')
  }
  return parts.join(' · ')
}

export function normalizePersistedParameterAlertRules(raw: unknown): ParameterAlertRule[] {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const penyakitCode = String(r.penyakit_code || '').trim()
        const scope: ParameterAlertScope = {
          jenis_unit: String(r.jenis_unit || '').trim(),
          provinsi_id: String(r.provinsi_id || '').trim(),
          provinsi_name: String(r.provinsi_name || '').trim(),
          kabkota_id: String(r.kabkota_id || '').trim(),
          kabkota_name: String(r.kabkota_name || '').trim(),
          kecamatan_id: String(r.kecamatan_id || '').trim(),
          kecamatan_name: String(r.kecamatan_name || '').trim(),
          unit_pelapor: String(r.unit_pelapor || '').trim(),
        }
        const rawParams =
          r.params && typeof r.params === 'object' && !Array.isArray(r.params)
            ? (r.params as Record<string, unknown>)
            : {}
        const cleanParams: Record<string, string> = {}
        for (const [k, v] of Object.entries(rawParams)) {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            cleanParams[k] = String(v).trim()
          }
        }
        return {
          ...scope,
          id: String(r.id || buildParameterAlertRuleId(scope, penyakitCode || `RULE${idx + 1}`)),
          penyakit_code: penyakitCode,
          penyakit_name: String(r.penyakit_name || penyakitCode).trim(),
          kode_sms: String(r.kode_sms || '').trim(),
          type_alert: String(r.type_alert || '').trim(),
          params: cleanParams,
          aktif_status: normalizeTriState(r.aktif_status, 'ya'),
          updated_at: String(r.updated_at || new Date().toISOString()),
        }
      })
      .filter((r) => Boolean(r.penyakit_code))
  } catch {
    return []
  }
}

const PREVIEW_STORAGE_KEY = 'skdr_preview_parameter_alert_rules'
const PREVIEW_FLAG_KEY = 'skdr_preview_mode_active'

export async function loadParameterAlertRules(): Promise<ParameterAlertRule[]> {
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

  if (isPreview && typeof window !== 'undefined') {
    try {
      const localRaw = window.localStorage.getItem(PREVIEW_STORAGE_KEY)
      if (localRaw) {
        return normalizePersistedParameterAlertRules(localRaw)
      }
    } catch {}
  }

  const persisted = normalizePersistedParameterAlertRules(
    settingsJson?.data?.config_data?.parameter_umum_parameter_alert
  )

  if (isPreview && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(persisted))
    } catch {}
  }

  return persisted
}

export async function saveParameterAlertRules(rules: ParameterAlertRule[]): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      if (window.localStorage.getItem(PREVIEW_FLAG_KEY) === '1') {
        window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(rules))
      }
    } catch {}
  }

  const res = await fetch(`${PUBLIC_BASE_PATH}/api/v1/console/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parameter_umum_parameter_alert: JSON.stringify(rules) }),
  })
  if (res.status === 401) notifyUnauthorized()
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(
      json.error || 'Konfigurasi Parameter Alert belum berhasil disimpan ke server.'
    )
  }
}
