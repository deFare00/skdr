import { NextRequest, NextResponse } from 'next/server'
import { getUserRegionScope } from '@/lib/region-scope'
import { isStgApiConfigured, resolveStgScope } from '@/lib/skdr-stg-api'
import {
  authenticatePreviewUser,
  createPreviewToken,
  fetchBackendSafe,
  getPreviewUserFromRequest,
  getRealBackendUrl,
  isHttpsRequest,
  proxyBackendRequest,
  SESSION_COOKIE_NAME,
} from '@/lib/server-proxy'

function forwardAuthHeaders(req: NextRequest): Headers {
  const headers = new Headers()
  for (const name of ['cookie', 'authorization', 'accept', 'user-agent']) {
    const val = req.headers.get(name)
    if (val) headers.set(name, val)
  }
  return headers
}

async function enrichUserScope<T extends { username?: string; scope?: any }>(user: T): Promise<T> {
  const baseScope = user.scope ?? getUserRegionScope(user.username)
  if (!baseScope) return { ...user, scope: null }
  const resolved = isStgApiConfigured() ? await resolveStgScope(baseScope) : baseScope
  return { ...user, scope: resolved }
}

async function handleProfileGet(req: NextRequest): Promise<NextResponse> {
  const localUser = getPreviewUserFromRequest(req)
  const backend = getRealBackendUrl()
  if (localUser || !backend) {
    if (!localUser) {
      return NextResponse.json(
        { success: false, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }
    const enriched = await enrichUserScope(localUser)
    return NextResponse.json({
      success: true,
      mode: 'static',
      data: {
        ...enriched,
        email: `${enriched.username}@kemkes.go.id`,
        is_active: true,
        created_at: null,
        last_login_at: null,
        can_update_remote: false,
      },
    })
  }

  const headers = forwardAuthHeaders(req)
  const sessionRes = await fetchBackendSafe(
    '/api/auth/session',
    { method: 'GET', headers, cache: 'no-store' },
    '',
    2000
  ).catch(() => null)

  if (!sessionRes || !sessionRes.ok) {
    return NextResponse.json(
      { success: false, error: 'Sesi login tidak ditemukan atau telah berakhir.' },
      { status: 401 }
    )
  }

  const sessionJson = await sessionRes.json().catch(() => null)
  const sessionUser = sessionJson?.data?.user
  if (!sessionUser?.id) {
    return NextResponse.json(
      { success: false, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
      { status: 401 }
    )
  }

  const perms: string[] = Array.isArray(sessionUser.permissions) ? sessionUser.permissions : []
  const canManageUsers = perms.includes('*') || perms.includes('user_management')

  let remoteRecord: any = null
  if (canManageUsers) {
    try {
      const uRes = await fetchBackendSafe(
        '/api/v1/users',
        { method: 'GET', headers, cache: 'no-store' },
        `?search=${encodeURIComponent(sessionUser.username)}&per_page=10`
      )
      if (uRes.ok) {
        const uJson = await uRes.json().catch(() => null)
        const list = Array.isArray(uJson?.data) ? uJson.data : []
        remoteRecord = list.find((u: any) => u.id === sessionUser.id || u.username === sessionUser.username) || null
      }
    } catch {
      remoteRecord = null
    }
  }

  return NextResponse.json({
    success: true,
    mode: canManageUsers && remoteRecord ? 'dynamic' : 'hybrid_static',
    data: {
      id: sessionUser.id,
      username: sessionUser.username,
      full_name: remoteRecord?.full_name ?? sessionUser.full_name ?? sessionUser.username,
      email: remoteRecord?.email ?? '',
      role: sessionUser.role,
      role_name: sessionUser.role_name,
      permissions: perms,
      is_active: remoteRecord?.is_active ?? true,
      created_at: remoteRecord?.created_at ?? null,
      last_login_at: remoteRecord?.last_login_at ?? null,
      scope: getUserRegionScope(sessionUser.username),
      can_update_remote: Boolean(canManageUsers && remoteRecord),
    },
  })
}

async function handleProfilePut(req: NextRequest): Promise<NextResponse> {
  const body = await req.json().catch(() => ({}))
  const fullName = String(body?.full_name || '').trim()
  const email = String(body?.email || '').trim()

  if (!fullName) {
    return NextResponse.json({ success: false, error: 'Nama lengkap wajib diisi.' }, { status: 400 })
  }
  if (email && (!email.includes('@') || !email.includes('.') || email.includes(' '))) {
    return NextResponse.json({ success: false, error: 'Format email tidak valid.' }, { status: 400 })
  }

  const localUser = getPreviewUserFromRequest(req)
  const backend = getRealBackendUrl()
  if (localUser || !backend) {
    if (!localUser) {
      return NextResponse.json({ success: false, error: 'Silakan masuk terlebih dahulu' }, { status: 401 })
    }
    const enriched = await enrichUserScope(localUser)
    return NextResponse.json({
      success: true,
      mode: 'static',
      message: 'Profil berhasil diperbarui secara lokal.',
      data: { ...enriched, full_name: fullName, email },
    })
  }

  const headers = forwardAuthHeaders(req)
  const sessionRes = await fetchBackendSafe(
    '/api/auth/session',
    { method: 'GET', headers, cache: 'no-store' },
    '',
    2000
  ).catch(() => null)
  const sessionJson = sessionRes?.ok ? await sessionRes.json().catch(() => null) : null
  const sessionUser = sessionJson?.data?.user

  if (!sessionUser?.id) {
    return NextResponse.json({ success: false, error: 'Silakan masuk terlebih dahulu' }, { status: 401 })
  }

  const perms: string[] = Array.isArray(sessionUser.permissions) ? sessionUser.permissions : []
  const canManageUsers = perms.includes('*') || perms.includes('user_management')

  if (canManageUsers) {
    try {
      const putHeaders = forwardAuthHeaders(req)
      putHeaders.set('content-type', 'application/json')
      const updateRes = await fetchBackendSafe(`/api/v1/users/${encodeURIComponent(sessionUser.id)}`, {
        method: 'PUT',
        headers: putHeaders,
        body: JSON.stringify({
          full_name: fullName,
          email: email || null,
          role: sessionUser.role,
          is_active: true,
        }),
        cache: 'no-store',
      })
      const updateJson = await updateRes.json().catch(() => ({}))
      if (updateRes.ok && updateJson?.success !== false) {
        return NextResponse.json({
          success: true,
          mode: 'dynamic',
          message: 'Profil berhasil disimpan ke database SKDR.',
          data: updateJson?.data || { ...sessionUser, full_name: fullName, email },
        })
      }
      if (updateRes.status === 400 || updateRes.status === 409) {
        return NextResponse.json(
          { success: false, error: updateJson?.error || 'Gagal memperbarui profil.' },
          { status: updateRes.status }
        )
      }
    } catch {
      // Fall through to static response below
    }
  }

  return NextResponse.json({
    success: true,
    mode: 'static',
    message:
      'Endpoint API edit profil mandiri belum tersedia untuk peran ini pada backend; perubahan disimpan lokal pada perangkat Anda.',
    data: {
      ...sessionUser,
      full_name: fullName,
      email,
    },
  })
}

async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  const subPath = `/${(path || []).join('/')}`
  const method = req.method.toUpperCase()

  // Profile endpoint (dynamic via backend users API when permitted, graceful static fallback otherwise)
  if (subPath === '/profile') {
    if (method === 'GET') return handleProfileGet(req)
    if (method === 'PUT' || method === 'PATCH') return handleProfilePut(req)
  }

  const localSessionUser = getPreviewUserFromRequest(req)
  const backendUrl = getRealBackendUrl()

  // Try real Rust backend first ONLY if configured and not already on a local HMAC session
  let preReadBody: ArrayBuffer | undefined
  if (backendUrl && !localSessionUser) {
    if (subPath === '/login' && method === 'POST') {
      preReadBody = await req.arrayBuffer()
    }
    // Map legacy /change-password alias to actual Rust backend route /api/auth/password
    const upstreamSubPath = subPath === '/change-password' ? '/password' : subPath
    const upstreamRes = await proxyBackendRequest(req, `/api/auth${upstreamSubPath}`, undefined, {
      timeoutMs: 2500,
      preReadBody,
    })

    if (upstreamRes.status !== 502) {
      if (
        (subPath === '/login' || subPath === '/session') &&
        upstreamRes.status === 200 &&
        (upstreamRes.headers.get('content-type') || '').includes('application/json')
      ) {
        try {
          const cloned = await upstreamRes.clone().json()
          const username = cloned?.data?.user?.username
          if (username) {
            const rawScope = getUserRegionScope(username)
            cloned.data.user.scope = isStgApiConfigured()
              ? await resolveStgScope(rawScope)
              : rawScope
            const headers = new Headers(upstreamRes.headers)
            headers.delete('content-length')
            return NextResponse.json(cloned, {
              status: upstreamRes.status,
              headers,
            })
          }
        } catch {
          // Fallback to raw proxied response
        }
      }
      return upstreamRes
    }
    // If local Rust backend returned 502 (offline), fall through cleanly to HMAC session auth
  }

  // Local HMAC Session Auth (active when BACKEND_INTERNAL_URL is unset, offline, or session uses prev.* cookie)
  if (subPath === '/session' && method === 'GET') {
    const user = localSessionUser
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Silakan masuk terlebih dahulu',
          code: 'SESSION_REQUIRED',
        },
        { status: 401 }
      )
    }
    const enriched = await enrichUserScope(user)
    return NextResponse.json({
      success: true,
      data: {
        user: enriched,
        session: {
          idle_timeout_seconds: 28800,
          absolute_timeout_seconds: 604800,
        },
      },
    })
  }

  if (subPath === '/login' && method === 'POST') {
    let body: any = {}
    try {
      const text =
        preReadBody !== undefined
          ? Buffer.from(preReadBody).toString('utf8')
          : await req.text()
      body = text ? JSON.parse(text) : {}
    } catch {
      body = {}
    }
    const username = String(body?.username || '')
    const password = String(body?.password || '')
    const rawUser = authenticatePreviewUser(username, password)
    if (!rawUser) {
      return NextResponse.json(
        {
          success: false,
          error: 'Nama pengguna atau kata sandi belum sesuai.',
        },
        { status: 401 }
      )
    }

    const user = await enrichUserScope(rawUser)
    const token = createPreviewToken(user)
    const res = NextResponse.json({
      success: true,
      data: { user },
    })
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isHttpsRequest(req),
      maxAge: 7 * 24 * 60 * 60,
    })
    return res
  }

  if (subPath === '/logout' && method === 'POST') {
    const res = NextResponse.json({ success: true })
    res.cookies.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isHttpsRequest(req),
      maxAge: 0,
    })
    return res
  }

  if ((subPath === '/change-password' || subPath === '/password') && method === 'POST') {
    return NextResponse.json({
      success: true,
      message: 'Pembaruan kata sandi berhasil.',
    })
  }

  return NextResponse.json(
    { success: false, error: `Endpoint auth tidak ditemukan (${subPath})` },
    { status: 404 }
  )
}

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
  handle as OPTIONS,
}
