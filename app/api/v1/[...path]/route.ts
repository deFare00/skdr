import { NextRequest, NextResponse } from 'next/server'
import { FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'
import {
  getPreviewAnalisaDaftar,
  getPreviewAnalisaOpsi,
  getPreviewAnalisaPivot,
  getPreviewDiseases,
  getPreviewKabkota,
  getPreviewKinerjaPayload,
  getPreviewMbgKeracunanPayload,
  getPreviewProvinces,
  getPreviewSettingsPayload,
  getPreviewUnits,
} from '@/lib/preview-data'
import {
  getPreviewUserFromRequest,
  getRealBackendUrl,
  proxyBackendRequest,
} from '@/lib/server-proxy'

async function handle(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params
  const subPath = `/${(path || []).join('/')}`

  if (getRealBackendUrl()) {
    return proxyBackendRequest(req, `/api/v1${subPath}`)
  }

  // Standalone Vercel Preview Mode (active ONLY when BACKEND_INTERNAL_URL is unset)
  const method = req.method.toUpperCase()
  const isPublicEndpoint = subPath === '/console/settings' && method === 'GET'

  if (!isPublicEndpoint) {
    const user = getPreviewUserFromRequest(req)
    if (!user) {
      return NextResponse.json(
        { success: false, preview_mode: true, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }
  }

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
    const tahun = Number(req.nextUrl.searchParams.get('tahun')) || 2026
    const minggu = Number(req.nextUrl.searchParams.get('minggu')) || 48
    return NextResponse.json(getPreviewKinerjaPayload(tahun, minggu))
  }

  if (subPath === '/dasbor/mbg/keracunan') {
    return NextResponse.json(getPreviewMbgKeracunanPayload())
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
    const list = getPreviewProvinces()
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
      total: list.length,
      total_pages: 1,
    })
  }

  if (subPath === '/master/kabkota' || subPath === '/admin/master/kabkota') {
    const list = getPreviewKabkota(req.nextUrl.searchParams.get('province_id'))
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
      req.nextUrl.searchParams.get('province_id'),
      req.nextUrl.searchParams.get('kabkota_id'),
      req.nextUrl.searchParams.get('kecamatan')
    )
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list,
    })
  }

  if (subPath === '/analisa/opsi') {
    return NextResponse.json(getPreviewAnalisaOpsi(req.nextUrl.searchParams.get('kab')))
  }

  if (subPath === '/analisa/pivot') {
    return NextResponse.json(getPreviewAnalisaPivot(req.nextUrl.searchParams))
  }

  if (subPath === '/analisa/daftar') {
    return NextResponse.json(getPreviewAnalisaDaftar(req.nextUrl.searchParams))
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
