import { NextRequest, NextResponse } from 'next/server'
import { FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'
import {
  getPreviewAnalisaDaftar,
  getPreviewAnalisaOpsi,
  getPreviewAnalisaPivot,
  getPreviewAnalisaSpasial,
  getPreviewDiseases,
  getPreviewEbsDashPayload,
  getPreviewIbsDashPayload,
  getPreviewKabkota,
  getPreviewKinerjaPayload,
  getPreviewMbgGiziPayload,
  getPreviewMbgKeracunanPayload,
  getPreviewProvinces,
  getPreviewSettingsPayload,
  getPreviewUnits,
} from '@/lib/preview-data'
import { getPreviewZoonosisNewPayload } from '@/lib/preview-zoonosis'
import {
  getPreviewUserFromRequest,
  getRealBackendUrl,
  proxyBackendRequest,
  resolveRequestAuth,
  resolveRequestUserScope,
} from '@/lib/server-proxy'
import { getUserRegionScope, type UserRegionScope } from '@/lib/region-scope'
import { buildScopedKinerjaFromBackend } from '@/lib/scoped-kinerja'
import {
  buildStgKinerjaPayload,
  isStgApiConfigured,
  isStgV1HandledPath,
  proxyStgV1,
} from '@/lib/skdr-stg-api'

function buildScopedSearchParams(
  req: NextRequest,
  subPath: string,
  scope: UserRegionScope | null
): URLSearchParams {
  const params = new URLSearchParams(req.nextUrl.searchParams)
  if (!scope) return params

  if (
    subPath.startsWith('/dasbor/mbg/') ||
    subPath.startsWith('/dasbor/ebs-ibs/') ||
    subPath === '/filters/units' ||
    subPath === '/master/kabkota' ||
    subPath === '/admin/master/kabkota'
  ) {
    params.set('province_id', String(scope.province_id))
    if (scope.kabkota_id) params.set('kabkota_id', String(scope.kabkota_id))
  }

  if (subPath.startsWith('/analisa/')) {
    params.set('prov', String(scope.province_id))
    if (scope.kabkota_id) params.set('kab', String(scope.kabkota_id))
  }

  return params
}

async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  const subPath = `/${(path || []).join('/')}`
  const method = req.method.toUpperCase()
  const backendUrl = getRealBackendUrl()
  const stgConfigured = isStgApiConfigured()

  // Live SKDR Staging API integration (Dashboard SKDR, IBS, EBS, MBG, Zoonosis)
  if (stgConfigured && method === 'GET' && isStgV1HandledPath(subPath)) {
    const auth = await resolveRequestAuth(req)
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }

    if (subPath === '/dasbor/skdr/kinerja') {
      const tRaw = req.nextUrl.searchParams.get('tahun')
      const mRaw = req.nextUrl.searchParams.get('minggu')
      const payload = await buildStgKinerjaPayload(
        tRaw ? Number(tRaw) : null,
        mRaw ? Number(mRaw) : null,
        auth.scope
      )
      return NextResponse.json(payload)
    }

    return await proxyStgV1(subPath, req.nextUrl.searchParams, auth.scope)
  }

  const localUser = getPreviewUserFromRequest(req)

  if (backendUrl && !localUser) {
    const scope = method === 'GET' ? await resolveRequestUserScope(req) : null

    if (scope && subPath === '/dasbor/skdr/kinerja') {
      const tRaw = req.nextUrl.searchParams.get('tahun')
      const mRaw = req.nextUrl.searchParams.get('minggu')
      const payload = await buildScopedKinerjaFromBackend(
        req,
        scope,
        backendUrl,
        tRaw ? Number(tRaw) : null,
        mRaw ? Number(mRaw) : null
      )
      return NextResponse.json(payload)
    }

    const scopedParams = buildScopedSearchParams(req, subPath, scope)
    const qsStr = scopedParams.toString()
    const overrideSearch = scope ? (qsStr ? `?${qsStr}` : '') : undefined

    const upstreamRes = await proxyBackendRequest(req, `/api/v1${subPath}`, overrideSearch, {
      timeoutMs: 3000,
    })

    if (upstreamRes.status !== 502) {
      if (
        scope &&
        upstreamRes.status === 200 &&
        (subPath === '/master/provinces' ||
          subPath === '/admin/master/provinces' ||
          ((subPath === '/master/kabkota' || subPath === '/admin/master/kabkota') &&
            Boolean(scope.kabkota_id)))
      ) {
        try {
          const j = await upstreamRes.clone().json()
          if (Array.isArray(j?.data)) {
            if (subPath.endsWith('/provinces')) {
              j.data = j.data.filter((p: any) => Number(p?.id) === scope.province_id)
            } else if (scope.kabkota_id) {
              j.data = j.data.filter((k: any) => Number(k?.id) === scope.kabkota_id)
            }
            if (typeof j.total === 'number') j.total = j.data.length
            const headers = new Headers(upstreamRes.headers)
            headers.delete('content-length')
            return NextResponse.json(j, { status: upstreamRes.status, headers })
          }
        } catch {
          // Fallback to raw response
        }
      }

      return upstreamRes
    }
    // If local Rust backend is offline (502), gracefully fall through for non-dashboard auxiliary routes
  }

  // Standalone / Fallback Mode (non-dashboard auxiliary routes or when no backend is active)
  const isPublicEndpoint = subPath === '/console/settings' && method === 'GET'

  let previewUser = localUser
  if (!isPublicEndpoint) {
    if (!previewUser) {
      return NextResponse.json(
        { success: false, preview_mode: true, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }
  }
  const scope = previewUser?.scope ?? getUserRegionScope(previewUser?.username)
  const scopedParams = buildScopedSearchParams(req, subPath, scope)

  if (subPath === '/console/settings') {
    if (method === 'GET') {
      return NextResponse.json(getPreviewSettingsPayload())
    }
    if (method === 'PUT') {
      return NextResponse.json({
        success: true,
        preview_mode: true,
        message: 'Perubahan tersimpan pada mode preview browser.',
      })
    }
  }

  if (subPath === '/laporan-ref/opsi') {
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: {
        opsi: {},
        penyakit: [],
        ibs_penyakit: FALLBACK_IBS_SEED,
        today: new Date().toISOString().slice(0, 10),
      },
    })
  }

  if (subPath === '/dasbor/skdr/kinerja') {
    const tRaw = scopedParams.get('tahun')
    const mRaw = scopedParams.get('minggu')
    const tahun = tRaw ? Number(tRaw) : 2026
    const minggu = mRaw ? Number(mRaw) : scope ? 47 : 48
    return NextResponse.json(getPreviewKinerjaPayload(tahun, minggu, scope))
  }

  if (subPath === '/dasbor/mbg/keracunan') {
    return NextResponse.json(getPreviewMbgKeracunanPayload(scope, scopedParams))
  }

  if (subPath === '/dasbor/mbg/pengawasan-gizi') {
    return NextResponse.json(getPreviewMbgGiziPayload(scope, scopedParams))
  }

  if (subPath === '/dasbor/ebs-ibs/ebs') {
    return NextResponse.json(getPreviewEbsDashPayload(scopedParams, scope))
  }

  if (subPath === '/dasbor/ebs-ibs/ibs') {
    return NextResponse.json(getPreviewIbsDashPayload(scopedParams, scope))
  }

  if (subPath.startsWith('/zoonosis-new/')) {
    return NextResponse.json(getPreviewZoonosisNewPayload(subPath, scopedParams, scope))
  }

  if (subPath === '/master/diseases' || subPath === '/admin/master/diseases') {
    const list = getPreviewDiseases()
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
      total: list.length,
      total_pages: 1,
    })
  }

  if (subPath === '/master/provinces' || subPath === '/admin/master/provinces') {
    const allProvs = getPreviewProvinces()
    const list = scope ? allProvs.filter((p) => p.id === scope.province_id) : allProvs
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
      total: list.length,
      total_pages: 1,
    })
  }

  if (subPath === '/master/kabkota' || subPath === '/admin/master/kabkota') {
    const rawList = getPreviewKabkota(scopedParams.get('province_id'))
    const list = scope?.kabkota_id
      ? rawList.filter((k) => k.id === scope.kabkota_id)
      : rawList
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
      total: list.length,
      total_pages: 1,
    })
  }

  if (subPath === '/filters/units') {
    const list = getPreviewUnits(
      scopedParams.get('province_id'),
      scopedParams.get('kabkota_id'),
      scopedParams.get('kecamatan')
    )
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
    })
  }

  if (subPath === '/analisa/opsi') {
    return NextResponse.json(getPreviewAnalisaOpsi(scopedParams.get('kab'), scopedParams.get('sumber')))
  }

  if (subPath === '/analisa/pivot') {
    return NextResponse.json(getPreviewAnalisaPivot(scopedParams))
  }

  if (subPath === '/analisa/daftar') {
    return NextResponse.json(getPreviewAnalisaDaftar(scopedParams))
  }

  if (subPath === '/analisa/spasial') {
    return NextResponse.json(getPreviewAnalisaSpasial(scopedParams, scope))
  }

  if (subPath === '/master/disease-categories') {
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: [
        { code: 'pd3i', name: 'PD3I' },
        { code: 'tular-vektor', name: 'Tular Vektor' },
        { code: 'menular-langsung', name: 'Menular Langsung' },
        { code: 'tular-makanan-air', name: 'Tular Makanan & Air' },
        { code: 'pie', name: 'PIE' },
      ],
    })
  }

  if (subPath === '/pe/forms') {
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: ['lepto', 'rabies', 'antraks', 'ai'],
    })
  }

  if (method === 'GET') {
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: [],
      total: 0,
      total_pages: 1,
    })
  }

  return NextResponse.json({
    success: true,
    preview_mode: true,
    message: 'Mode Preview: permintaan diproses lokal pada sesi preview.',
  })
}

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
  handle as OPTIONS,
}
