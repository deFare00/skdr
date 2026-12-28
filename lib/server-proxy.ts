import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getUserRegionScope, type UserRegionScope } from '@/lib/region-scope'

export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'skdr_session'

export interface PreviewUser {
  id: string
  username: string
  full_name: string | null
  role: string
  role_name: string
  permissions: string[]
  must_change_password: boolean
  scope?: UserRegionScope | null
}

const PREVIEW_ACCOUNTS: Record<string, { passwords: string[]; user: PreviewUser }> = {
  admin: {
    passwords: [process.env.SKDR_PREVIEW_ADMIN_PASSWORD || 'Skdr@2026Admin', 'Skdr@2026Admin', 'user123!'],
    user: {
      id: '8c239bd4-6aef-4247-8ccf-fa80d9c79c4c',
      username: 'admin',
      full_name: 'Administrator',
      role: 'admin',
      role_name: 'Administrator',
      permissions: ['*'],
      must_change_password: false,
    },
  },
  petugas: {
    passwords: [process.env.SKDR_PREVIEW_PETUGAS_PASSWORD || 'Skdr@2026', 'Skdr@2026', 'user123!'],
    user: {
      id: '1e8f9a10-2c34-4a56-9b78-000000000002',
      username: 'petugas',
      full_name: 'Petugas Surveilans',
      role: 'petugas',
      role_name: 'Petugas Input',
      permissions: ['dashboard_limited', 'tatakelola', 'pe_input', 'master_data'],
      must_change_password: false,
    },
  },
  viewer: {
    passwords: [process.env.SKDR_PREVIEW_VIEWER_PASSWORD || 'Skdr@2026', 'Skdr@2026', 'user123!'],
    user: {
      id: '2f9a0b21-3d45-4b67-8c89-000000000003',
      username: 'viewer',
      full_name: 'Pengguna Dasbor',
      role: 'viewer',
      role_name: 'Pengguna Dasbor',
      permissions: ['dashboard_limited'],
      must_change_password: false,
      scope: null,
    },
  },
  provdki: {
    passwords: [process.env.SKDR_PREVIEW_PROVDKI_PASSWORD || 'user123!', 'user123!', 'user123'],
    user: {
      id: '31000000-0000-4000-8000-000000000011',
      username: 'provdki',
      full_name: 'Admin Provinsi DKI Jakarta',
      role: 'pengelola',
      role_name: 'Pengelola Data',
      permissions: ['dashboard_limited', 'tatakelola', 'pe_input', 'pe_verify', 'master_data', 'integrasi'],
      must_change_password: false,
      scope: getUserRegionScope('provdki'),
    },
  },
  kotajakartabarat: {
    passwords: [process.env.SKDR_PREVIEW_JAKBAR_PASSWORD || 'user123!', 'user123!', 'user123'],
    user: {
      id: '31730000-0000-4000-8000-000000000158',
      username: 'kotajakartabarat',
      full_name: 'Admin Kota Administrasi Jakarta Barat',
      role: 'pengelola',
      role_name: 'Pengelola Data',
      permissions: ['dashboard_limited', 'tatakelola', 'pe_input', 'pe_verify', 'master_data', 'integrasi'],
      must_change_password: false,
      scope: getUserRegionScope('kotajakartabarat'),
    },
  },
}

/** Returns explicit backend base URL when configured (local `.env`, `.env.yosua`, or Vercel env var). */
export function getRealBackendUrl(): string {
  const raw = (process.env.BACKEND_INTERNAL_URL || process.env.API_INTERNAL_URL || '').trim().replace(/\/$/, '')
  if (raw) return raw
  const port = (process.env.BACKEND_HOST_PORT || '').trim()
  return port ? `http://127.0.0.1:${port}` : ''
}

function resolveLocalFallbackUrl(primaryUrl: string): string | null {
  if (!primaryUrl.includes('skdr-backend-rust')) return null
  const port = (process.env.BACKEND_HOST_PORT || '8091').trim()
  return `http://127.0.0.1:${port}`
}

export async function fetchBackendSafe(
  upstreamPath: string,
  init: RequestInit,
  search = '',
  timeoutMs = 5000
): Promise<Response> {
  const primary = getRealBackendUrl()
  const targetUrl = `${primary}${upstreamPath}${search}`
  const runWithTimeout = async (url: string) => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      return await fetch(url, { ...init, signal: init.signal ?? ctrl.signal })
    } finally {
      clearTimeout(timer)
    }
  }
  try {
    return await runWithTimeout(targetUrl)
  } catch (err) {
    const fallbackBase = resolveLocalFallbackUrl(primary)
    if (fallbackBase) {
      return await runWithTimeout(`${fallbackBase}${upstreamPath}${search}`)
    }
    throw err
  }
}

function previewSecret(): string {
  return (
    process.env.PREVIEW_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    'skdr-satusehat-preview-hmac-key'
  )
}

function signPayload(payloadB64: string): string {
  return createHmac('sha256', previewSecret()).update(payloadB64).digest('base64url')
}

export function createPreviewToken(user: PreviewUser): string {
  const payload = {
    user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  return `prev.${encoded}.${signPayload(encoded)}`
}

export function verifyPreviewToken(token?: string | null): PreviewUser | null {
  if (!token || !token.startsWith('prev.')) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [, encoded, sig] = parts
  const expected = signPayload(encoded)
  const a = Buffer.from(sig, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
    if (!parsed?.user || (parsed.exp && Date.now() > parsed.exp)) return null
    return parsed.user as PreviewUser
  } catch {
    return null
  }
}

export function authenticatePreviewUser(username: string, password: string): PreviewUser | null {
  const entry = PREVIEW_ACCOUNTS[username.trim().toLowerCase()]
  if (!entry) return null
  if (!entry.passwords.includes(password)) return null
  return entry.user
}

export function getPreviewUserFromRequest(req: NextRequest): PreviewUser | null {
  const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value
  return verifyPreviewToken(cookieVal)
}

export async function resolveRequestAuth(
  req: NextRequest
): Promise<{ authenticated: boolean; isLocalSession: boolean; scope: UserRegionScope | null }> {
  const previewUser = getPreviewUserFromRequest(req)
  if (previewUser) {
    return {
      authenticated: true,
      isLocalSession: true,
      scope: previewUser.scope ?? getUserRegionScope(previewUser.username),
    }
  }

  const backendUrl = getRealBackendUrl()
  if (!backendUrl) {
    return { authenticated: false, isLocalSession: false, scope: null }
  }

  const cookie = req.headers.get('cookie')
  const authHeader = req.headers.get('authorization')
  if (!cookie && !authHeader) {
    return { authenticated: false, isLocalSession: false, scope: null }
  }

  try {
    const headers = new Headers()
    if (cookie) headers.set('cookie', cookie)
    if (authHeader) headers.set('authorization', authHeader)
    const res = await fetchBackendSafe(
      '/api/auth/session',
      {
        method: 'GET',
        headers,
        cache: 'no-store',
      },
      '',
      2000
    )
    if (!res.ok) return { authenticated: false, isLocalSession: false, scope: null }
    const j = await res.json().catch(() => null)
    const username = j?.data?.user?.username
    return {
      authenticated: Boolean(username),
      isLocalSession: false,
      scope: getUserRegionScope(username),
    }
  } catch {
    return { authenticated: false, isLocalSession: false, scope: null }
  }
}

export async function resolveRequestUserScope(req: NextRequest): Promise<UserRegionScope | null> {
  const { scope } = await resolveRequestAuth(req)
  return scope
}

export function isHttpsRequest(req: NextRequest): boolean {
  const xfProto = req.headers.get('x-forwarded-proto') || ''
  return xfProto.split(',')[0].trim() === 'https' || req.nextUrl.protocol === 'https:'
}

/** Proxies request transparently to the configured Rust backend, preserving cookies and headers. */
export async function proxyBackendRequest(
  req: NextRequest,
  upstreamPath: string,
  overrideSearch?: string,
  opts?: { timeoutMs?: number; preReadBody?: ArrayBuffer }
): Promise<NextResponse> {
  const search = overrideSearch !== undefined ? overrideSearch : req.nextUrl.search

  const headers = new Headers()
  for (const name of ['cookie', 'authorization', 'content-type', 'accept', 'user-agent', 'x-forwarded-for']) {
    const val = req.headers.get(name)
    if (val) headers.set(name, val)
  }

  const method = req.method.toUpperCase()
  const body =
    opts?.preReadBody !== undefined
      ? opts.preReadBody
      : method === 'GET' || method === 'HEAD'
      ? undefined
      : await req.arrayBuffer()

  try {
    const upstream = await fetchBackendSafe(
      upstreamPath,
      {
        method,
        headers,
        body: body && body.byteLength > 0 ? body : undefined,
        redirect: 'manual',
        cache: 'no-store',
      },
      search,
      opts?.timeoutMs ?? 8000
    )

    const outHeaders = new Headers()
    const ct = upstream.headers.get('content-type')
    if (ct) outHeaders.set('content-type', ct)
    const cc = upstream.headers.get('cache-control')
    if (cc) outHeaders.set('cache-control', cc)
    const loc = upstream.headers.get('location')
    if (loc) outHeaders.set('location', loc)

    const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie
    if (typeof getSetCookie === 'function') {
      for (const c of getSetCookie.call(upstream.headers)) {
        outHeaders.append('set-cookie', c)
      }
    } else {
      const sc = upstream.headers.get('set-cookie')
      if (sc) outHeaders.set('set-cookie', sc)
    }

    const resBody = await upstream.arrayBuffer()
    return new NextResponse(resBody, {
      status: upstream.status,
      headers: outHeaders,
    })
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Layanan backend SKDR belum dapat dijangkau. Periksa koneksi BACKEND_INTERNAL_URL.',
      },
      { status: 502 }
    )
  }
}
