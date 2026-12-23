export interface LocalProfileOverrides {
  full_name?: string
  email?: string
  nip?: string
  phone?: string
  jabatan?: string
  instansi?: string
  alamat?: string
  updated_at?: string
}

export const PROFILE_UPDATED_EVENT = 'skdr:profile-updated'

function storageKey(userId: string): string {
  return `skdr_profile_v1_${userId}`
}

export function loadLocalProfile(userId?: string | null): LocalProfileOverrides {
  if (!userId || typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(storageKey(userId))
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as LocalProfileOverrides) : {}
  } catch {
    return {}
  }
}

export function saveLocalProfile(userId: string, data: LocalProfileOverrides): void {
  if (!userId || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      storageKey(userId),
      JSON.stringify({ ...data, updated_at: new Date().toISOString() })
    )
    window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT))
  } catch {
    // Ignore storage quota / private mode errors
  }
}
