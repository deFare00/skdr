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
  getPreviewKecamatan,
  getPreviewKinerjaPayload,
  getPreviewMbgGiziPayload,
  getPreviewMbgKeracunanPayload,
  getPreviewProvinces,
  getPreviewSettingsPayload,
  getPreviewUnits,
} from '@/lib/preview-data'
import {
  addLocalLampiran,
  checkLocalDupEbs,
  checkLocalDupIbs,
  checkLocalDupIndividu,
  computeResponAwal,
  createLocalEbs,
  createLocalIbs,
  createLocalIndividu,
  deleteLocalEbs,
  deleteLocalIbs,
  deleteLocalIndividu,
  deleteLocalLampiran,
  getLocalEbs,
  getLocalIbs,
  getLocalIndividu,
  getLocalLampiranFile,
  getLocalOpsiPayload,
  getLocalPrefill,
  listLocalEbs,
  listLocalIbs,
  listLocalIndividu,
  submitLocalEbs,
  submitLocalIbs,
  submitLocalIndividu,
  syncLocalIndividuToIbs,
  updateLocalEbs,
  updateLocalIbs,
  updateLocalIndividu,
  updateLocalLampiran,
} from '@/lib/laporan/local-store'
import {
  addLocalKpHarian,
  addLocalKpLampiran,
  closeLocalKp,
  createLocalKp,
  createLocalSekolah,
  createLocalSlhs,
  deleteLocalKp,
  deleteLocalKpHarian,
  deleteLocalKpLampiran,
  deleteLocalSekolah,
  deleteLocalSlhs,
  getLocalKp,
  getLocalKpLampiranFile,
  getLocalKpPrefill,
  getLocalSlhs,
  listLocalKp,
  listLocalSekolah,
  listLocalSlhs,
  listLocalSppg,
  lookupLocalSppgRef,
  reopenLocalKp,
  submitLocalKp,
  updateLocalKp,
  updateLocalSekolah,
  updateLocalSlhs,
  updateLocalSppg,
} from '@/lib/program-mbg/local-store'
import { EBS_LAMPIRAN_LIMITS, EBS_OPSI, EBS_PENYAKIT_LIST, findEbsSop } from '@/lib/laporan/ebs-reference'
import { fetchStgJson, getStgApiBaseUrl } from '@/lib/skdr-stg-api'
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
  buildStgBerandaPayload,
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

    if (subPath === '/beranda/overview') {
      const payload = await buildStgBerandaPayload(auth.scope)
      return NextResponse.json(payload)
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
    const isEbsListGet = subPath === '/laporan/ebs' && method === 'GET'
    const isNonDefaultSort =
      (req.nextUrl.searchParams.get('sort_by') || 'updated_at') !== 'updated_at' ||
      (req.nextUrl.searchParams.get('sort_dir') || 'desc') !== 'desc'
    const hasExtendedEbsFilter =
      isEbsListGet &&
      (isNonDefaultSort ||
        [
          'ada_kematian',
          'klb',
          'tgl_dari',
          'tgl_sampai',
          'tahun',
          'bulan',
          'jenis_unit',
          'provinsi_id',
          'kabkota_id',
          'kecamatan',
          'unit',
          'penyakit_rumor',
          'penyakit_terverifikasi',
          'status_kejadian',
        ].some((k) => {
          const val = req.nextUrl.searchParams.get(k)
          return Boolean(val && val.trim() !== '')
        }))

    let overrideSearch: string | undefined = scope
      ? scopedParams.toString()
        ? `?${scopedParams.toString()}`
        : ''
      : undefined

    if (isEbsListGet && hasExtendedEbsFilter) {
      const up = new URLSearchParams(scopedParams)
      const accelSearch =
        up.get('search') ||
        up.get('penyakit_rumor') ||
        up.get('penyakit_terverifikasi') ||
        up.get('unit') ||
        ''
      if (accelSearch) up.set('search', accelSearch)
      up.set('page', '1')
      up.set('per_page', '100')
      overrideSearch = `?${up.toString()}`
    }

    const upstreamRes = await proxyBackendRequest(req, `/api/v1${subPath}`, overrideSearch, {
      timeoutMs: 4000,
    })

    if (upstreamRes.status !== 502) {
      // Enrich /laporan-ref/opsi with complete 76 diseases (+ SOP), 32 sumber informasi, 44 hasil lab
      if (subPath === '/laporan-ref/opsi' && method === 'GET' && upstreamRes.status === 200) {
        try {
          const j = await upstreamRes.clone().json()
          if (j?.data) {
            const mergedOpsi: Record<string, { value: string; label: string }[]> = { ...(j.data.opsi || {}) }
            for (const [grp, officialList] of Object.entries(EBS_OPSI)) {
              const existing = Array.isArray(mergedOpsi[grp]) ? mergedOpsi[grp] : []
              const seen = new Set(existing.map((o: any) => String(o.value || '').toLowerCase()))
              const combined = [...existing]
              for (const item of officialList) {
                if (!seen.has(item.value.toLowerCase())) {
                  combined.push(item)
                  seen.add(item.value.toLowerCase())
                }
              }
              mergedOpsi[grp] = combined
            }
            const upPenyakit = Array.isArray(j.data.penyakit) ? j.data.penyakit : []
            const seenP = new Set<string>()
            const mergedPenyakit = upPenyakit.map((p: any) => {
              const key = String(p.value || '').toLowerCase()
              seenP.add(key)
              const matched = findEbsSop(p.value || p.label)
              return {
                ...p,
                sop: p.sop || matched?.sop,
              }
            })
            for (const item of EBS_PENYAKIT_LIST) {
              if (!seenP.has(item.value.toLowerCase())) {
                mergedPenyakit.push(item)
                seenP.add(item.value.toLowerCase())
              }
            }
            j.data.opsi = mergedOpsi
            j.data.penyakit = mergedPenyakit
            if (!j.data.lampiran) j.data.lampiran = EBS_LAMPIRAN_LIMITS
            const headers = new Headers(upstreamRes.headers)
            headers.delete('content-length')
            return NextResponse.json(j, { status: upstreamRes.status, headers })
          }
        } catch {
          // Fallback to raw upstream response
        }
      }

      // Enrich GET /laporan/ebs with extended filters + real 7-component Respon Awal & domisili details
      if (isEbsListGet && upstreamRes.status === 200) {
        try {
          const j = await upstreamRes.clone().json()
          if (Array.isArray(j?.data)) {
            const sp = req.nextUrl.searchParams
            let rows: any[] = j.data
            const adaKematian = sp.get('ada_kematian') === '1' || sp.get('ada_kematian') === 'true'
            const klbF = sp.get('klb') || ''
            const tglDari = sp.get('tgl_dari') || ''
            const tglSampai = sp.get('tgl_sampai') || ''
            const tahunF = sp.get('tahun') || ''
            const bulanF = sp.get('bulan') || ''
            const jenisUnitF = sp.get('jenis_unit') || ''
            const penyakitRumorF = (sp.get('penyakit_rumor') || '').toLowerCase()
            const penyakitVerifF = (sp.get('penyakit_terverifikasi') || '').toLowerCase()
            const statusKejadianF = (sp.get('status_kejadian') || '').toLowerCase()
            const unitF = (sp.get('unit') || '').trim().toLowerCase()
            const sortBy = sp.get('sort_by') || ''
            const sortDir = sp.get('sort_dir') === 'asc' ? 1 : -1

            if (hasExtendedEbsFilter) {
              rows = rows.filter((r: any) => {
                if (adaKematian && !(Number(r.kematian) > 0)) return false
                if (klbF && String(r.klb || '') !== klbF) return false
                const tgl = String(r.tgl_laporan || '')
                if (tglDari && tgl && tgl < tglDari) return false
                if (tglSampai && tgl && tgl > tglSampai) return false
                if (tahunF && tgl && !tgl.startsWith(tahunF)) return false
                if (bulanF && tgl && tgl.slice(5, 7) !== bulanF.padStart(2, '0')) return false
                if (jenisUnitF && String(r.jenis_unit || '').toLowerCase() !== jenisUnitF.toLowerCase()) return false
                if (penyakitRumorF && String(r.penyakit || '').toLowerCase() !== penyakitRumorF) return false
                if (penyakitVerifF && String(r.penyakit_terverifikasi || '').toLowerCase() !== penyakitVerifF) return false
                if (statusKejadianF && String(r.status_kejadian || '').toLowerCase() !== statusKejadianF) return false
                if (unitF && !String(r.unit || '').toLowerCase().includes(unitF)) return false
                return true
              })
              if (sortBy) {
                rows = [...rows].sort((a, b) => {
                  const va = a[sortBy] ?? ''
                  const vb = b[sortBy] ?? ''
                  if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir
                  return String(va).localeCompare(String(vb), 'id') * sortDir
                })
              }
              const reqPage = Math.max(1, Number(sp.get('page') || 1))
              const reqPerPage = Math.min(100, Math.max(1, Number(sp.get('per_page') || 20)))
              const filteredTotal = rows.length
              rows = rows.slice((reqPage - 1) * reqPerPage, reqPage * reqPerPage)
              j.total = filteredTotal
              j.total_pages = Math.max(1, Math.ceil(filteredTotal / reqPerPage))
            }

            // Enrich up to 25 visible rows with detail JSONB (Respon Awal 7 komponen, tgl_onset, domisili, update_count)
            if (rows.length > 0 && rows.length <= 25) {
              const cookie = req.headers.get('cookie')
              const authHeader = req.headers.get('authorization')
              const detailHeaders: Record<string, string> = { Accept: 'application/json' }
              if (cookie) detailHeaders.cookie = cookie
              if (authHeader) detailHeaders.authorization = authHeader

              const enriched = await Promise.all(
                rows.map(async (r: any) => {
                  if (r.respon_awal) return r
                  try {
                    const ctrl = new AbortController()
                    const tm = setTimeout(() => ctrl.abort(), 1500)
                    const dRes = await fetch(`${backendUrl}/api/v1/laporan/ebs/${r.id}`, {
                      headers: detailHeaders,
                      cache: 'no-store',
                      signal: ctrl.signal,
                    })
                    clearTimeout(tm)
                    if (!dRes.ok) return r
                    const dj = await dRes.json().catch(() => null)
                    const d = dj?.data?.data || {}
                    const evs = Array.isArray(dj?.data?.events) ? dj.data.events : []
                    const updates = evs.filter((e: any) => e.event === 'diubah').length
                    return {
                      ...r,
                      no_pe: r.no_pe || d.no_pe || null,
                      tgl_onset: r.tgl_onset || d.tgl_onset || null,
                      provinsi: r.provinsi || d.provinsi_nama || null,
                      kecamatan: r.kecamatan || d.kecamatan_nama || d.kecamatan || null,
                      dom_provinsi: r.dom_provinsi || d.dom_provinsi_nama || (d.dom_sama ? d.provinsi_nama : null) || null,
                      dom_kabkota: r.dom_kabkota || d.dom_kabkota_nama || (d.dom_sama ? r.kabkota : null) || null,
                      dom_kecamatan: r.dom_kecamatan || d.dom_kecamatan_nama || d.dom_kecamatan || (d.dom_sama ? d.kecamatan_nama || d.kecamatan : null) || null,
                      dom_alamat: r.dom_alamat || d.dom_alamat || null,
                      respon_awal: computeResponAwal(d),
                      update_count: typeof r.update_count === 'number' ? r.update_count : updates,
                    }
                  } catch {
                    return r
                  }
                }),
              )
              rows = enriched
            }

            j.data = rows
            const headers = new Headers(upstreamRes.headers)
            headers.delete('content-length')
            return NextResponse.json(j, { status: upstreamRes.status, headers })
          }
        } catch {
          // Fallback to raw upstream response
        }
      }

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
    const opsiPayload = getLocalOpsiPayload()
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: {
        ...opsiPayload,
        ibs_penyakit: FALLBACK_IBS_SEED,
      },
    })
  }

  if (subPath === '/beranda/overview') {
    const ebsS = getPreviewAnalisaSpasial(new URLSearchParams({ sumber: 'ebs', sy: '2026', sw: '34', ey: '2026', ew: '41' }), scope)
    const ibsS = getPreviewAnalisaSpasial(new URLSearchParams({ sumber: 'ibs', sy: '2026', sw: '34', ey: '2026', ew: '41' }), scope)
    const mbgK = getPreviewMbgKeracunanPayload(scope, new URLSearchParams())
    const provs = getPreviewProvinces()
    const disList = getPreviewDiseases()
    return NextResponse.json({
      success: true,
      preview_mode: true,
      meta: {
        tahun: 2026,
        latestWeek: 41,
        sw: 34,
        periodStartIso: '2026-10-18',
        periodEndIso: '2026-10-24',
        rangeLabel: 'M34–M41 2026',
        dataPer: new Date().toISOString(),
        scope,
      },
      release: {
        ebsAlerts: Number(ebsS.ringkasan?.alert || 0),
        ebsLaporan: Number(ebsS.ringkasan?.laporan || 0),
        ebsCurve: (ebsS.ringkasan?.kurva || []).map((k: any) => Number(k?.alert || 0)),
        ibsCases: Number(ibsS.ringkasan?.kasus || 0),
        ibsAlerts: Number(ibsS.ringkasan?.alert || 0),
        ibsLaporan: Number(ibsS.ringkasan?.laporan || 0),
        ibsCurve: (ibsS.ringkasan?.kurva || []).map((k: any) => Number(k?.kasus || 0)),
        zoonosisCases: 31545,
        ebsProvinces: ebsS.wilayah?.length || 38,
        ibsProvinces: ibsS.wilayah?.length || 38,
        totalProvinces: scope ? (scope.level === 'kabkota' ? 1 : 6) : provs.length,
        provCurve: (ebsS.ringkasan?.kurva || []).map(() => ebsS.wilayah?.length || 38),
        diseasesMonitored: disList.length,
        diseasesWithReports: disList.length,
        latestReports: (ibsS.wilayah || []).slice(0, 6).map((w: any) => ({
          key: `p-${w.id}`,
          label: w.nama,
          source: 'ibs',
          sourceLabel: 'IBS',
          meta: `${Number(w.alert || 0).toLocaleString('id-ID')} alert · M41`,
          href: '/dashboard-skdr/ibs',
        })),
      },
      situation: {
        ebsWeekReports: Number(ebsS.ringkasan?.laporan || 0),
        ibsWeekAlerts: Number(ibsS.ringkasan?.alert || 0),
        ibsWeekCases: Number(ibsS.ringkasan?.kasus || 0),
        provincesReviewed: ibsS.wilayah?.length || 38,
        ebsDeteksiPct: 90.3,
        mbgEvents: Number(mbgK.data?.kpis?.total_kejadian || 0),
        mbgCases: Number(mbgK.data?.kpis?.total_kasus || 0),
        ghprCases: 30619,
        zoonosisCases: 31545,
      },
      topProvinces: (ibsS.wilayah || []).slice(0, 6).map((w: any) => ({
        id: w.id,
        code: w.code,
        name: w.nama,
        ebsCases: Math.round(Number(w.kasus || 0) * 0.08),
        ibsCases: Number(w.kasus || 0),
        ebsAlerts: Math.round(Number(w.alert || 0) * 0.25),
        ibsAlerts: Number(w.alert || 0),
        ebsDeaths: 0,
        ibsDeaths: Number(w.kematian || 0),
        ebsReports: 0,
        ibsReports: Number(w.laporan || 0),
        unitCount: Number(w.unit || 0),
      })),
      topDiseases: disList.slice(0, 8).map((d) => ({
        code: d.code,
        name: d.name,
        category: d.category || 'Surveilans IBS SKDR',
        cases: 0,
        alerts: 0,
        reports: 0,
        href: '/dashboard-skdr/ibs',
      })),
      searchCatalog: {
        provinces: provs.map((p) => ({ id: p.id, code: p.code, name: p.name })),
        diseases: disList.map((d) => ({ code: d.code, name: d.name, category: d.category || 'Surveilans IBS SKDR' })),
      },
    })
  }

  if (subPath === '/laporan-ref/kecamatan') {
    const kid = req.nextUrl.searchParams.get('kabkota_id') || ''
    if (stgConfigured && kid) {
      try {
        const stgRes = await fetchStgJson(
          `${getStgApiBaseUrl()}/api/v1/analisa/opsi?kab=${encodeURIComponent(kid)}`,
          { ttlMs: 300_000, timeoutMs: 8000 }
        )
        const kecArr = stgRes?.data?.kecamatan || stgRes?.data?.data?.kecamatan
        if (stgRes.ok && Array.isArray(kecArr) && kecArr.length > 0) {
          return NextResponse.json({
            success: true,
            data: kecArr.map((k: any) => ({
              value: String(k.value ?? k.kode ?? k.name ?? k.label ?? k),
              label: String(k.label ?? k.name ?? k.value ?? k),
            })),
          })
        }
      } catch {
        // fallback below
      }
    }
    const list = getPreviewKecamatan(kid)
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: list.map((k) => ({ value: k.value, label: k.label })),
    })
  }

  if (subPath === '/laporan-ref/unit') {
    const jenis = req.nextUrl.searchParams.get('jenis') || ''
    const kid = req.nextUrl.searchParams.get('kabkota_id') || ''
    const pid = req.nextUrl.searchParams.get('province_id') || ''
    const kec = req.nextUrl.searchParams.get('kecamatan') || ''
    let units: { value: string; label: string; hint?: string }[] = []

    if (stgConfigured && (kid || pid)) {
      try {
        const qs = new URLSearchParams()
        if (pid) qs.set('province_id', pid)
        if (kid) qs.set('kabkota_id', kid)
        if (kec) qs.set('kecamatan', kec)
        const stgRes = await fetchStgJson(
          `${getStgApiBaseUrl()}/api/v1/filters/units?${qs.toString()}`,
          { ttlMs: 300_000, timeoutMs: 8000 }
        )
        const arr = stgRes?.data?.data || stgRes?.data
        if (stgRes.ok && Array.isArray(arr)) {
          units = arr.map((u: any) => ({
            value: String(u.code ?? u.value ?? u.name ?? u.label ?? ''),
            label: String(u.label ?? u.name ?? u.value ?? ''),
            hint: u.kind || u.kabkota || undefined,
          }))
        }
      } catch {
        // fallback below
      }
    }

    if (units.length === 0) {
      units = getPreviewUnits(pid, kid, kec).map((u) => ({
        value: u.value,
        label: u.label,
        hint: u.kind,
      }))
    }

    if (jenis) {
      const lowerJenis = jenis.toLowerCase()
      const filtered = units.filter((u) => {
        const text = `${u.label} ${u.hint || ''}`.toLowerCase()
        if (lowerJenis === 'puskesmas') return text.includes('pkm') || text.includes('puskesmas')
        if (lowerJenis === 'rumah sakit') return text.includes('rs') || text.includes('rumah sakit')
        if (lowerJenis === 'klinik') return text.includes('klinik')
        if (lowerJenis === 'laboratorium') return text.includes('lab') || text.includes('bblk') || text.includes('btkl')
        return true
      })
      if (filtered.length > 0) {
        units = filtered
      } else if (lowerJenis.includes('dinas kesehatan kabupaten')) {
        units = [{ value: `DINKES-KAB-${kid || '00'}`, label: `Dinas Kesehatan Kab/Kota`, hint: 'Dinas Kesehatan Kabupaten/Kota' }]
      } else if (lowerJenis.includes('dinas kesehatan provinsi')) {
        units = [{ value: `DINKES-PROV-${pid || '00'}`, label: `Dinas Kesehatan Provinsi`, hint: 'Dinas Kesehatan Provinsi' }]
      } else if (lowerJenis === 'bkk') {
        units = [{ value: `BKK-${pid || '00'}`, label: `BKK Kelas I Wilayah`, hint: 'Balai Kekarantinaan Kesehatan' }]
      } else if (lowerJenis === 'pheoc') {
        units = [{ value: 'PHEOC-KEMKES', label: 'PHEOC Kementerian Kesehatan RI', hint: 'PHEOC Pusat' }]
      } else if (lowerJenis === 'laboratorium') {
        units = [
          { value: `LABKESDA-${kid || '00'}`, label: 'Labkesda Kab/Kota', hint: 'Laboratorium' },
          { value: `BBLK-${pid || '00'}`, label: 'BBLK / BBTKLPP Rujukan', hint: 'Laboratorium' },
        ]
      }
    }

    return NextResponse.json({ success: true, data: units })
  }

  if (subPath === '/laporan-ref/prefill') {
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    const jenis = req.nextUrl.searchParams.get('jenis') || 'ebs'
    return NextResponse.json({ success: true, preview_mode: true, data: getLocalPrefill(actor, jenis) })
  }

  if (subPath === '/laporan-ref/duplikat/ebs') {
    const penyakit = req.nextUrl.searchParams.get('penyakit') || ''
    const kab = Number(req.nextUrl.searchParams.get('kabkota_id') || 0)
    const tgl = req.nextUrl.searchParams.get('tgl') || ''
    const exclude = Number(req.nextUrl.searchParams.get('exclude') || 0)
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: checkLocalDupEbs(penyakit, kab, tgl, exclude),
    })
  }

  if (subPath === '/laporan-ref/duplikat/ibs') {
    const ukey = req.nextUrl.searchParams.get('unit_key') || ''
    const tahun = Number(req.nextUrl.searchParams.get('tahun') || 0)
    const exclude = Number(req.nextUrl.searchParams.get('exclude') || 0)
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: checkLocalDupIbs(ukey, tahun, exclude),
    })
  }

  if (subPath === '/laporan-ref/duplikat/individu') {
    const ukey = req.nextUrl.searchParams.get('unit_key') || ''
    const nama = req.nextUrl.searchParams.get('nama') || undefined
    const tgl = req.nextUrl.searchParams.get('tgl') || undefined
    const tahun = Number(req.nextUrl.searchParams.get('tahun') || 0) || undefined
    const minggu = Number(req.nextUrl.searchParams.get('minggu') || 0) || undefined
    const excludeId = Number(req.nextUrl.searchParams.get('exclude') || 0)
    return NextResponse.json({
      success: true,
      preview_mode: true,
      data: checkLocalDupIndividu(ukey, { nama, tgl, tahun, minggu, excludeId }),
    })
  }

  if (subPath === '/laporan/ibs') {
    if (method === 'GET') {
      return NextResponse.json({ success: true, preview_mode: true, ...listLocalIbs(req.nextUrl.searchParams) })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
      const rec = createLocalIbs(body?.data || {}, actor)
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }

  const ibsSubmitMatch = subPath.match(/^\/laporan\/ibs\/(\d+)\/kirim$/)
  if (ibsSubmitMatch && method === 'POST') {
    const recId = Number(ibsSubmitMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    const res = submitLocalIbs(recId, actor)
    if (!res.rec) return NextResponse.json({ success: false, error: res.error }, { status: 404 })
    if (!res.ok) return NextResponse.json({ success: false, error: res.error, data: res.rec }, { status: 422 })
    return NextResponse.json({ success: true, preview_mode: true, data: res.rec })
  }

  const ibsItemMatch = subPath.match(/^\/laporan\/ibs\/(\d+)$/)
  if (ibsItemMatch) {
    const recId = Number(ibsItemMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    if (method === 'GET') {
      const rec = getLocalIbs(recId)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan IBS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'PUT') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalIbs(recId, body?.data || {}, actor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan IBS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalIbs(recId, actor)
      if (!ok) return NextResponse.json({ success: false, error: 'Laporan IBS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }

  if (subPath === '/laporan/individu/sync' && method === 'POST') {
    const body = await req.json().catch(() => ({}))
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    const res = syncLocalIndividuToIbs(
      {
        unit: body?.unit || undefined,
        tahun: body?.tahun ? Number(body.tahun) : undefined,
        minggu: body?.minggu ? Number(body.minggu) : undefined,
        dryRun: Boolean(body?.dry_run),
      },
      actor,
    )
    return NextResponse.json({ success: true, preview_mode: true, data: res })
  }

  if (subPath === '/laporan/individu') {
    if (method === 'GET') {
      return NextResponse.json({ success: true, preview_mode: true, ...listLocalIndividu(req.nextUrl.searchParams) })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
      const rec = createLocalIndividu(body?.data || {}, actor)
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }

  const indSubmitMatch = subPath.match(/^\/laporan\/individu\/(\d+)\/kirim$/)
  if (indSubmitMatch && method === 'POST') {
    const recId = Number(indSubmitMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    const res = submitLocalIndividu(recId, actor)
    if (!res.rec) return NextResponse.json({ success: false, error: res.error }, { status: 404 })
    if (!res.ok) return NextResponse.json({ success: false, error: res.error, data: res.rec }, { status: 422 })
    return NextResponse.json({ success: true, preview_mode: true, data: res.rec })
  }

  const indItemMatch = subPath.match(/^\/laporan\/individu\/(\d+)$/)
  if (indItemMatch) {
    const recId = Number(indItemMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    if (method === 'GET') {
      const rec = getLocalIndividu(recId)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan Individu tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'PUT') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalIndividu(recId, body?.data || {}, actor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan Individu tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalIndividu(recId, actor)
      if (!ok) return NextResponse.json({ success: false, error: 'Laporan Individu tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }

  if (subPath === '/laporan/ebs') {
    if (method === 'GET') {
      return NextResponse.json({ success: true, preview_mode: true, ...listLocalEbs(req.nextUrl.searchParams) })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
      const rec = createLocalEbs(body?.data || {}, actor)
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }

  const ebsLampiranMatch = subPath.match(/^\/laporan\/ebs\/(\d+)\/lampiran(?:\/(\d+))?$/)
  if (ebsLampiranMatch) {
    const recId = Number(ebsLampiranMatch[1])
    const lid = ebsLampiranMatch[2] ? Number(ebsLampiranMatch[2]) : null
    if (method === 'POST' && !lid) {
      const nama = req.nextUrl.searchParams.get('nama') || 'lampiran'
      const judul = req.nextUrl.searchParams.get('judul')
      const tipe = req.headers.get('content-type') || 'application/octet-stream'
      const buf = Buffer.from(await req.arrayBuffer())
      if (buf.byteLength > 5 * 1024 * 1024) {
        return NextResponse.json({ success: false, error: 'Ukuran file melebihi 5 MB' }, { status: 413 })
      }
      const item = addLocalLampiran(recId, nama, judul, tipe, buf)
      if (!item) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: item }, { status: 201 })
    }
    if (method === 'GET' && lid) {
      const item = getLocalLampiranFile(recId, lid)
      if (!item) return NextResponse.json({ success: false, error: 'Lampiran tidak ditemukan' }, { status: 404 })
      const bin = Buffer.from(item.content_b64 || '', 'base64')
      return new NextResponse(bin, {
        status: 200,
        headers: {
          'content-type': item.tipe || 'application/octet-stream',
          'content-disposition': `inline; filename="${item.nama_file.replace(/"/g, '')}"`,
        },
      })
    }
    if ((method === 'PATCH' || method === 'PUT') && lid) {
      const body = await req.json().catch(() => ({}))
      const nextList = updateLocalLampiran(recId, lid, body || {})
      if (!nextList) return NextResponse.json({ success: false, error: 'Lampiran tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: nextList })
    }
    if (method === 'DELETE' && lid) {
      const ok = deleteLocalLampiran(recId, lid)
      if (!ok) return NextResponse.json({ success: false, error: 'Lampiran tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }

  const ebsSubmitMatch = subPath.match(/^\/laporan\/ebs\/(\d+)\/kirim$/)
  if (ebsSubmitMatch && method === 'POST') {
    const recId = Number(ebsSubmitMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    const res = submitLocalEbs(recId, actor)
    if (!res.rec) return NextResponse.json({ success: false, error: res.error }, { status: 404 })
    if (!res.ok) return NextResponse.json({ success: false, error: res.error, data: res.rec }, { status: 422 })
    return NextResponse.json({ success: true, preview_mode: true, data: res.rec })
  }

  const ebsItemMatch = subPath.match(/^\/laporan\/ebs\/(\d+)$/)
  if (ebsItemMatch) {
    const recId = Number(ebsItemMatch[1])
    const actor = previewUser?.full_name || previewUser?.username || 'Petugas'
    if (method === 'GET') {
      const rec = getLocalEbs(recId)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({
        success: true,
        preview_mode: true,
        data: { ...rec, lampiran: rec.lampiran.map((l) => ({ ...l, content_b64: undefined })) },
      })
    }
    if (method === 'PUT') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalEbs(recId, body?.data || {}, actor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalEbs(recId, actor)
      if (!ok) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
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

  // ── Program MBG Standalone / Preview CRUD (Keracunan Pangan, LAB SLHS, SPPG, Sekolah) ──
  const mbgActor = previewUser?.full_name || previewUser?.username || 'Administrator'

  if (subPath === '/keracunan-mbg-ref/prefill' && method === 'GET') {
    return NextResponse.json({ success: true, preview_mode: true, data: getLocalKpPrefill(mbgActor) })
  }
  if (subPath === '/keracunan-mbg-ref/sppg' && method === 'GET') {
    const q = scopedParams.get('q') || ''
    const kab = scopedParams.get('kabkota_id')
    return NextResponse.json({ success: true, preview_mode: true, data: lookupLocalSppgRef(q, kab) })
  }
  if (subPath === '/keracunan-mbg/export' && method === 'GET') {
    const all = listLocalKp(new URLSearchParams({ ...Object.fromEntries(scopedParams), page: '1', per_page: '1000' }))
    const esc = (v: unknown) => {
      const s = String(v ?? '')
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const header = ['No MBG', 'Tgl Pelaporan', 'Tgl Kejadian', 'Petugas Pelapor', 'Provinsi', 'Kab/Kota', 'Kecamatan', 'Desa', 'Sekolah', 'SPPG', 'Yayasan', 'Kasus', 'Meninggal', 'Attack Rate (%)', 'Status Lab', 'Status']
    const lines = [
      header.map(esc).join(','),
      ...all.data.map((r) => [r.no_laporan, r.tgl_lapor || '', r.tgl_kejadian || '', r.pelapor_nama || '', r.provinsi || '', r.kabkota || '', r.kecamatan || '', r.desa || '', r.sekolah || '', r.nama_sppg || '', r.yayasan_sppg || '', r.kasus ?? 0, r.meninggal ?? 0, r.ar ?? '', r.lab_status, r.status].map(esc).join(',')),
    ]
    return new NextResponse('\uFEFF' + lines.join('\r\n'), {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="keracunan-pangan-mbg-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  }
  if (subPath === '/keracunan-mbg') {
    if (method === 'GET') {
      const res = listLocalKp(scopedParams)
      return NextResponse.json({ success: true, preview_mode: true, ...res })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const rec = createLocalKp(body?.data || {}, mbgActor)
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }
  const kpLampMatch = subPath.match(/^\/keracunan-mbg\/(\d+)\/lampiran(?:\/(\d+))?$/)
  if (kpLampMatch) {
    const recId = Number(kpLampMatch[1])
    const lid = kpLampMatch[2] ? Number(kpLampMatch[2]) : null
    if (method === 'POST' && !lid) {
      const kategori = (req.nextUrl.searchParams.get('kategori') || 'umum') as 'umum' | 'lab' | 'gejala'
      const nama = req.nextUrl.searchParams.get('nama') || 'lampiran.bin'
      const judul = req.nextUrl.searchParams.get('judul') || nama
      const tipe = req.headers.get('content-type') || 'application/octet-stream'
      const buf = Buffer.from(await req.arrayBuffer())
      const item = addLocalKpLampiran(recId, kategori, nama, judul, tipe, buf.length, buf.toString('base64'))
      if (!item) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: item }, { status: 201 })
    }
    if (method === 'GET' && lid) {
      const f = getLocalKpLampiranFile(recId, lid)
      if (!f) return NextResponse.json({ success: false, error: 'Lampiran tidak ditemukan' }, { status: 404 })
      return new NextResponse(Buffer.from(f.content_b64, 'base64'), {
        status: 200,
        headers: { 'content-type': f.tipe, 'content-disposition': `inline; filename="${f.nama_file.replace(/"/g, '')}"` },
      })
    }
    if (method === 'DELETE' && lid) {
      const ok = deleteLocalKpLampiran(recId, lid)
      if (!ok) return NextResponse.json({ success: false, error: 'Lampiran tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }
  const kpHarianMatch = subPath.match(/^\/keracunan-mbg\/(\d+)\/harian(?:\/(\d+))?$/)
  if (kpHarianMatch) {
    const recId = Number(kpHarianMatch[1])
    const uid = kpHarianMatch[2] ? Number(kpHarianMatch[2]) : null
    if (method === 'POST' && !uid) {
      const body = await req.json().catch(() => ({}))
      const rec = addLocalKpHarian(recId, body, mbgActor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec, warnings: [] })
    }
    if (method === 'DELETE' && uid) {
      const rec = deleteLocalKpHarian(recId, uid, mbgActor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
  }
  const kpActionMatch = subPath.match(/^\/keracunan-mbg\/(\d+)\/(kirim|tutup|buka)$/)
  if (kpActionMatch && method === 'POST') {
    const recId = Number(kpActionMatch[1])
    const act = kpActionMatch[2]
    if (act === 'kirim') {
      const res = submitLocalKp(recId, mbgActor)
      if (!res.rec) return NextResponse.json({ success: false, error: res.error }, { status: 404 })
      if (!res.ok) return NextResponse.json({ success: false, error: res.error, data: res.rec }, { status: 422 })
      return NextResponse.json({ success: true, preview_mode: true, data: res.rec })
    }
    if (act === 'tutup') {
      const body = await req.json().catch(() => ({}))
      const rec = closeLocalKp(recId, String(body?.kesimpulan || ''), body?.penyebab || null, mbgActor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    const rec = reopenLocalKp(recId, mbgActor)
    if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
    return NextResponse.json({ success: true, preview_mode: true, data: rec })
  }
  const kpItemMatch = subPath.match(/^\/keracunan-mbg\/(\d+)$/)
  if (kpItemMatch) {
    const recId = Number(kpItemMatch[1])
    if (method === 'GET') {
      const rec = getLocalKp(recId)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'PUT') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalKp(recId, body?.data || {}, mbgActor)
      if (!rec) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalKp(recId, mbgActor)
      if (!ok) return NextResponse.json({ success: false, error: 'Laporan tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }

  // Pemeriksaan LAB SLHS
  if (subPath === '/program-mbg/slhs') {
    if (method === 'GET') {
      const res = listLocalSlhs(scopedParams)
      return NextResponse.json({ success: true, preview_mode: true, ...res })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const rec = createLocalSlhs(body?.data || body || {}, mbgActor, Boolean(body?.submit))
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }
  const slhsItemMatch = subPath.match(/^\/program-mbg\/slhs\/(\d+)$/)
  if (slhsItemMatch) {
    const recId = Number(slhsItemMatch[1])
    if (method === 'GET') {
      const rec = getLocalSlhs(recId)
      if (!rec) return NextResponse.json({ success: false, error: 'Pemeriksaan SLHS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'PUT') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalSlhs(recId, body?.data || body || {}, body?.submit)
      if (!rec) return NextResponse.json({ success: false, error: 'Pemeriksaan SLHS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalSlhs(recId)
      if (!ok) return NextResponse.json({ success: false, error: 'Pemeriksaan SLHS tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
  }

  // SPPG
  if (subPath === '/program-mbg/sppg' && method === 'GET') {
    const res = listLocalSppg(scopedParams)
    return NextResponse.json({ success: true, preview_mode: true, ...res })
  }
  const sppgItemMatch = subPath.match(/^\/program-mbg\/sppg\/(\d+)$/)
  if (sppgItemMatch && (method === 'PUT' || method === 'PATCH')) {
    const recId = Number(sppgItemMatch[1])
    const body = await req.json().catch(() => ({}))
    const rec = updateLocalSppg(recId, body || {})
    if (!rec) return NextResponse.json({ success: false, error: 'SPPG tidak ditemukan' }, { status: 404 })
    return NextResponse.json({ success: true, preview_mode: true, data: rec })
  }

  // Sekolah
  if (subPath === '/program-mbg/sekolah') {
    if (method === 'GET') {
      const res = listLocalSekolah(scopedParams)
      return NextResponse.json({ success: true, preview_mode: true, ...res })
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({}))
      const rec = createLocalSekolah(body || {}, mbgActor)
      return NextResponse.json({ success: true, preview_mode: true, data: rec }, { status: 201 })
    }
  }
  const sekolahItemMatch = subPath.match(/^\/program-mbg\/sekolah\/(\d+)$/)
  if (sekolahItemMatch) {
    const recId = Number(sekolahItemMatch[1])
    if (method === 'PUT' || method === 'PATCH') {
      const body = await req.json().catch(() => ({}))
      const rec = updateLocalSekolah(recId, body || {})
      if (!rec) return NextResponse.json({ success: false, error: 'Sekolah tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true, data: rec })
    }
    if (method === 'DELETE') {
      const ok = deleteLocalSekolah(recId)
      if (!ok) return NextResponse.json({ success: false, error: 'Sekolah tidak ditemukan' }, { status: 404 })
      return NextResponse.json({ success: true, preview_mode: true })
    }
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
