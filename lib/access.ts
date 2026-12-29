// PR 029: route access rules (shared by middleware.ts, AuthGuard and AppShell). Pure functions, no React.
// Backend enforces the same split on the API (services/backend-rust/src/auth.rs `classify`).
export type Area = 'home' | 'dashboard' | 'tatakelola' | 'bare'
export type Need = { kind: 'public' } | { kind: 'login' } | { kind: 'perm'; perm: string }

const under = (p: string, prefix: string) => p === prefix || p.startsWith(`${prefix}/`)

const DASHBOARD_PREFIXES = [
  '/dashboard',
  '/dashboard-skdr',
  '/main-dashboard',
  '/dasbor',
  '/penyakit',
  '/tv',
  '/dokumentasi',
  '/laboratorium',
  '/klaster',
  '/menu',
  '/infografis',
  '/bantuan',
  '/situasi-khusus',
  '/media-monitoring',
  '/skrining',
  '/tgc',
  '/profil',
]

const TATAKELOLA_PREFIXES = [
  '/tatakelola',
  '/konfigurasi',
  '/pe',
  '/ebs',
  '/ibs',
  '/integrasi',
  '/master',
  '/pengawasan-gizi',
  '/keracunan-mbg',
  '/program-mbg',
  '/whatsapp-gateway',
]

export const LIMITED_PREFIXES = ['/dashboard/spasial', '/dashboard/matriks-analisa']

export function routeArea(pathname: string): Area {
  const p = pathname || '/'
  if (p === '/login') return 'bare'
  if (p === '/' || p === '/beranda') return 'home'
  if (TATAKELOLA_PREFIXES.some((x) => under(p, x))) return 'tatakelola'
  if (DASHBOARD_PREFIXES.some((x) => under(p, x))) return 'dashboard'
  return 'home'
}

export const PUBLIC_LANDING_ROUTES = ['/', '/tentang', '/fitur', '/panduan', '/publikasi', '/kontak']

export function isPublicLandingRoute(pathname: string): boolean {
  const p = pathname || '/'
  return PUBLIC_LANDING_ROUTES.includes(p)
}

export function routeNeed(pathname: string): Need {
  const p = pathname || '/'
  if (isPublicLandingRoute(p) || p === '/login') return { kind: 'public' }
  if (LIMITED_PREFIXES.some((x) => under(p, x))) return { kind: 'perm', perm: 'dashboard_limited' }
  if (['/tatakelola/pengguna', '/tatakelola/peran', '/tatakelola/log-akses'].some((x) => under(p, x))) {
    return { kind: 'perm', perm: 'user_management' }
  }
  if (under(p, '/master') || under(p, '/konfigurasi/wilayah')) return { kind: 'perm', perm: 'master_data' }
  if (under(p, '/konfigurasi')) return { kind: 'perm', perm: 'tatakelola' }
  if (under(p, '/ebs/laporan') || under(p, '/ibs')) return { kind: 'perm', perm: 'tatakelola' }
  if (under(p, '/ebs/alert-hewan')) return { kind: 'login' }
  if (under(p, '/ebs') || under(p, '/integrasi') || under(p, '/whatsapp-gateway')) return { kind: 'perm', perm: 'integrasi' }
  if (TATAKELOLA_PREFIXES.some((x) => under(p, x))) return { kind: 'perm', perm: 'tatakelola' }
  return { kind: 'login' }
}

export function hasPerm(permissions: string[] | undefined | null, perm?: string): boolean {
  if (!perm) return true
  const list = permissions || []
  return list.includes('*') || list.includes(perm)
}

/** Only allow same-app relative redirects after login (no open redirect; never redirect to /menu). */
export function safeRedirect(raw: string | null | undefined, fallback = '/beranda'): string {
  if (
    !raw ||
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.startsWith('/\\') ||
    raw.startsWith('/login') ||
    raw === '/menu' ||
    raw.startsWith('/menu/')
  ) {
    return fallback
  }
  return raw
}
