import { NextRequest, NextResponse } from 'next/server'
import {
  authenticatePreviewUser,
  createPreviewToken,
  getPreviewUserFromRequest,
  getRealBackendUrl,
  isHttpsRequest,
  proxyBackendRequest,
  SESSION_COOKIE_NAME,
} from '@/lib/server-proxy'

async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  const subPath = `/${(path || []).join('/')}`

  if (getRealBackendUrl()) {
    return proxyBackendRequest(req, `/api/auth${subPath}`)
  }

  // Standalone Vercel Preview Auth Mode (active ONLY when BACKEND_INTERNAL_URL is unset)
  const method = req.method.toUpperCase()

  if (subPath === '/session' && method === 'GET') {
    const user = getPreviewUserFromRequest(req)
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          preview_mode: true,
          error: 'Silakan masuk terlebih dahulu',
          code: 'SESSION_REQUIRED',
        },
        { status: 401 }
      )
    }
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: {
        user,
        session: {
          idle_timeout_seconds: 28800,
          absolute_timeout_seconds: 604800,
        },
      },
    })
  }

  if (subPath === '/login' && method === 'POST') {
    const body = await req.json().catch(() => ({}))
    const username = String(body?.username || '')
    const password = String(body?.password || '')
    const user = authenticatePreviewUser(username, password)
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          preview_mode: true,
          error:
            'Nama pengguna atau kata sandi belum sesuai (Mode Preview: gunakan akun demo admin / Skdr@2026Admin).',
        },
        { status: 401 }
      )
    }

    const token = createPreviewToken(user)
    const res = NextResponse.json({
      success: true,
      preview_mode: true,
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
    const res = NextResponse.json({ success: true, preview_mode: true })
    res.cookies.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isHttpsRequest(req),
      maxAge: 0,
    })
    return res
  }

  if (subPath === '/change-password' && method === 'POST') {
    return NextResponse.json({
      success: true,
      preview_mode: true,
      message: 'Mode Preview: simulasi pembaruan kata sandi berhasil.',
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
