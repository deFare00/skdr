import { NextRequest, NextResponse } from 'next/server'
import { getEpiWeekDateRange, getMmwrEpiWeek, getWeeksInYear } from '@/lib/epi-week'
import {
  getPreviewEbs717DetailRows,
  getPreviewEbs717Payload,
  type PreviewEbs717Row,
} from '@/lib/preview-data'
import {
  getPreviewUserFromRequest,
  getRealBackendUrl,
  resolveRequestAuth,
  resolveRequestUserScope,
} from '@/lib/server-proxy'
import { isStgApiConfigured, proxyStgEbs717 } from '@/lib/skdr-stg-api'

function resolveMonthWeekSpan(year: number, month: number): { sw: number; ew: number } {
  const safeMonth = Math.max(1, Math.min(12, month))
  const firstDay = new Date(Date.UTC(year, safeMonth - 1, 1))
  const lastDay = new Date(Date.UTC(year, safeMonth, 0))
  const s = getMmwrEpiWeek(firstDay)
  const e = getMmwrEpiWeek(lastDay)
  const maxW = getWeeksInYear(year)
  const sw = s.year === year ? s.week : 1
  const ew = e.year === year ? Math.min(maxW, e.week) : maxW
  return { sw: Math.min(sw, ew), ew: Math.max(sw, ew) }
}

function buildBackendHeaders(req: NextRequest): Headers {
  const headers = new Headers()
  for (const name of ['cookie', 'authorization', 'accept', 'user-agent']) {
    const val = req.headers.get(name)
    if (val) headers.set(name, val)
  }
  return headers
}

async function fetchBackendJson(
  backendUrl: string,
  pathAndQuery: string,
  headers: Headers
): Promise<{ ok: boolean; status: number; json: any }> {
  try {
    const res = await fetch(`${backendUrl}${pathAndQuery}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    })
    const json = await res.json().catch(() => null)
    return { ok: res.ok, status: res.status, json }
  } catch {
    return { ok: false, status: 502, json: null }
  }
}

function normName(s?: string | null): string {
  return String(s || '')
    .toUpperCase()
    .replace(/^PROVINSI\s+/i, '')
    .replace(/^DI\s+/i, 'DI ')
    .replace(/^DKI\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams

  // Live SKDR Staging API (`/api/ebs-717`)
  if (isStgApiConfigured()) {
    const auth = await resolveRequestAuth(req)
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }
    return await proxyStgEbs717(sp, auth.scope)
  }

  const backendUrl = getRealBackendUrl()

  if (!backendUrl) {
    const previewUser = getPreviewUserFromRequest(req)
    if (!previewUser) {
      return NextResponse.json(
        { success: false, preview_mode: true, error: 'Silakan masuk terlebih dahulu', code: 'SESSION_REQUIRED' },
        { status: 401 }
      )
    }
  }

  const scope = await resolveRequestUserScope(req)
  const mode = (sp.get('mode') || 'minggu').toLowerCase()
  const tgl1Param = (sp.get('tgl1') || '').trim()
  const tgl2Param = (sp.get('tgl2') || '').trim()
  const hasValidDateRange =
    /^\d{4}-\d{2}-\d{2}$/.test(tgl1Param) && /^\d{4}-\d{2}-\d{2}$/.test(tgl2Param)
  const safeTgl1 = hasValidDateRange ? (tgl1Param <= tgl2Param ? tgl1Param : tgl2Param) : ''
  const safeTgl2 = hasValidDateRange ? (tgl1Param <= tgl2Param ? tgl2Param : tgl1Param) : ''

  const tahun = Math.max(
    2020,
    Math.min(
      2030,
      mode === 'tanggal' && safeTgl2
        ? Number(safeTgl2.slice(0, 4)) || 2026
        : Number(sp.get('tahun')) || 2026,
    ),
  )
  const maxWeeks = getWeeksInYear(tahun)
  const mingguRaw = sp.get('minggu') || (backendUrl ? 'auto' : scope ? '47' : '49')
  const mingguAkhirRaw = Number(sp.get('minggu_akhir')) || 0
  const bulan = Number(sp.get('bulan')) || 4
  const t3Mode = (['pe', 'respon_pertama', 'lab'].includes(sp.get('t3_mode') || '')
    ? sp.get('t3_mode')
    : 'pe') as 'pe' | 'respon_pertama' | 'lab'
  const penyakit = (sp.get('penyakit') || '').trim()
  const sumber = sp.get('sumber') === 'form_ebs_zoonosis' ? 'form_ebs_zoonosis' : 'semua_ebs'

  const effectiveProv = scope?.province_id ? String(scope.province_id) : (sp.get('prov') || '').trim()
  const effectiveKab = scope?.kabkota_id ? String(scope.kabkota_id) : (sp.get('kab') || '').trim()
  const level = scope?.kabkota_id
    ? 'kabkota'
    : scope?.province_id
    ? 'provinsi'
    : (['nasional', 'provinsi', 'kabkota'].includes(sp.get('level') || '')
        ? (sp.get('level') as 'nasional' | 'provinsi' | 'kabkota')
        : 'nasional')

  // Detail modal branch (region drill-down)
  const detailKey = (sp.get('detail_key') || '').trim()
  const detailLabel = (sp.get('detail_label') || '').trim()

  // Preview Mode path (Vercel / standalone preview without Rust backend)
  if (!backendUrl) {
    if (detailKey || detailLabel) {
      return NextResponse.json({
        success: true,
        preview_mode: true,
        detail: {
          wilayah: detailLabel || detailKey,
          total: 12,
          rows: getPreviewEbs717DetailRows(detailLabel || detailKey, penyakit),
        },
      })
    }
    const payload = getPreviewEbs717Payload(sp, scope)
    let swPreview =
      mode === 'tahun'
        ? 1
        : mode === 'bulan'
        ? resolveMonthWeekSpan(tahun, bulan).sw
        : Number(mingguRaw) || (scope ? 47 : 49)
    let ewPreview =
      mode === 'tahun'
        ? maxWeeks
        : mode === 'bulan'
        ? resolveMonthWeekSpan(tahun, bulan).ew
        : mode === 'rentang'
        ? Math.max(swPreview, mingguAkhirRaw || swPreview)
        : swPreview

    let tgl1Preview = getEpiWeekDateRange(tahun, swPreview).startIso
    let tgl2Preview = getEpiWeekDateRange(tahun, ewPreview).endIso

    if (mode === 'tanggal' && safeTgl1 && safeTgl2) {
      const sEpi = getMmwrEpiWeek(safeTgl1)
      const eEpi = getMmwrEpiWeek(safeTgl2)
      swPreview = sEpi.week
      ewPreview = eEpi.week
      tgl1Preview = safeTgl1
      tgl2Preview = safeTgl2
    }

    return NextResponse.json({
      ...payload,
      period: {
        tahun,
        sw: swPreview,
        ew: ewPreview,
        tgl1: tgl1Preview,
        tgl2: tgl2Preview,
        resolvedMinggu: ewPreview,
        availableWeeks: Array.from({ length: maxWeeks }, (_, i) => i + 1),
      },
      appliedLevel: level,
      appliedProv: effectiveProv,
      appliedKab: effectiveKab,
    })
  }

  const headers = buildBackendHeaders(req)

  // Determine available weeks & auto-pick latest non-empty week in real Postgres
  let availableWeeks: number[] = []
  let resolvedMinggu = mingguRaw === 'auto' ? 12 : Math.max(1, Math.min(maxWeeks, Number(mingguRaw) || 12))

  const weekPivotQs = new URLSearchParams({
    sumber: 'ebs',
    sy: String(tahun),
    sw: '1',
    ey: String(tahun),
    ew: String(maxWeeks),
    baris: 'periode',
    kolom: 'none',
    periode: 'minggu',
  })
  if (effectiveProv) weekPivotQs.set('prov', effectiveProv)
  if (effectiveKab) weekPivotQs.set('kab', effectiveKab)

  const wkPivotRes = await fetchBackendJson(
    backendUrl,
    `/api/v1/analisa/pivot?${weekPivotQs.toString()}`,
    headers
  )
  if (wkPivotRes.status === 401) {
    return NextResponse.json({ success: false, error: 'Silakan masuk terlebih dahulu' }, { status: 401 })
  }

  if (wkPivotRes.ok && Array.isArray(wkPivotRes.json?.data)) {
    const countsByWeek: { week: number; count: number }[] = []
    for (const row of wkPivotRes.json.data) {
      const lbl = String(row[0] || '')
      const m = lbl.match(/M(\d{1,2})/i)
      const w = m ? Number(m[1]) : 0
      const cnt = Number(row[4] || 0)
      if (w >= 1 && w <= maxWeeks && cnt > 0) {
        countsByWeek.push({ week: w, count: cnt })
      }
    }
    countsByWeek.sort((a, b) => a.week - b.week)
    availableWeeks = countsByWeek.map((x) => x.week)
    if (mingguRaw === 'auto' && countsByWeek.length > 0) {
      const dense = countsByWeek.filter((x) => x.count >= 5)
      resolvedMinggu = (dense.length > 0 ? dense[dense.length - 1] : countsByWeek[countsByWeek.length - 1]).week
    }
  }

  let sy = tahun
  let ey = tahun
  let sw = resolvedMinggu
  let ew = resolvedMinggu
  let tgl1 = ''
  let tgl2 = ''

  if (mode === 'tanggal' && safeTgl1 && safeTgl2) {
    const sEpi = getMmwrEpiWeek(safeTgl1)
    const eEpi = getMmwrEpiWeek(safeTgl2)
    sy = sEpi.year
    sw = sEpi.week
    ey = eEpi.year
    ew = eEpi.week
    tgl1 = safeTgl1
    tgl2 = safeTgl2
  } else {
    if (mode === 'rentang') {
      const mEnd = mingguAkhirRaw > 0 ? Math.min(maxWeeks, mingguAkhirRaw) : resolvedMinggu
      sw = Math.min(resolvedMinggu, mEnd)
      ew = Math.max(resolvedMinggu, mEnd)
    } else if (mode === 'bulan') {
      const span = resolveMonthWeekSpan(tahun, bulan)
      sw = span.sw
      ew = span.ew
    } else if (mode === 'tahun') {
      sw = 1
      ew = maxWeeks
    }
    tgl1 = getEpiWeekDateRange(tahun, sw).startIso
    tgl2 = getEpiWeekDateRange(tahun, ew).endIso
  }

  // Drill-down detail endpoint for clicked region row
  if (detailKey || detailLabel) {
    const dQs = new URLSearchParams({
      sumber: 'ebs',
      sy: String(sy),
      sw: String(sw),
      ey: String(ey),
      ew: String(ew),
      per: '100',
    })
    if (penyakit) dQs.set('penyakit', penyakit)
    if (level === 'kabkota' || effectiveKab) {
      if (effectiveProv) dQs.set('prov', effectiveProv)
      if (effectiveKab) dQs.set('kab', effectiveKab)
      if (detailKey) dQs.set('q', detailKey)
    } else if (level === 'provinsi' || effectiveProv) {
      if (effectiveProv) dQs.set('prov', effectiveProv)
      if (detailKey) dQs.set('kab', detailKey)
    } else if (detailKey) {
      dQs.set('prov', detailKey)
    }

    const dRes = await fetchBackendJson(backendUrl, `/api/v1/analisa/daftar?${dQs.toString()}`, headers)
    if (!dRes.ok) {
      return NextResponse.json(
        { success: false, error: dRes.json?.error || 'Gagal memuat detail laporan EBS wilayah.' },
        { status: dRes.status || 502 }
      )
    }
    return NextResponse.json({
      success: true,
      detail: {
        wilayah: detailLabel || detailKey,
        total: Number(dRes.json?.total || 0),
        rows: Array.isArray(dRes.json?.data) ? dRes.json.data : [],
      },
    })
  }

  // Build shared Analisa query params
  const baseAnalisa = new URLSearchParams({
    sumber: 'ebs',
    sy: String(sy),
    sw: String(sw),
    ey: String(ey),
    ew: String(ew),
  })
  if (effectiveProv) baseAnalisa.set('prov', effectiveProv)
  if (effectiveKab) baseAnalisa.set('kab', effectiveKab)
  if (penyakit) baseAnalisa.set('penyakit', penyakit)

  const pivotResponQs = new URLSearchParams(baseAnalisa)
  pivotResponQs.set('baris', 'wilayah')
  pivotResponQs.set('kolom', 'respon')

  const pivotStatusQs = new URLSearchParams(baseAnalisa)
  pivotStatusQs.set('baris', 'wilayah')
  pivotStatusQs.set('kolom', 'status_rumor')

  // Map province ID -> Zoonosis API id_prop cleanly via metadata + provinces lookup
  const [kinerjaRes, pivotResponRes, pivotStatusRes, zMetaRes, provListRes] = await Promise.all([
    fetchBackendJson(backendUrl, `/api/v1/analisa/kinerja?${baseAnalisa.toString()}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/analisa/pivot?${pivotResponQs.toString()}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/analisa/pivot?${pivotStatusQs.toString()}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/zoonosis-new/metadata`, headers),
    effectiveProv
      ? fetchBackendJson(backendUrl, `/api/v1/master/provinces`, headers)
      : Promise.resolve({ ok: true, status: 200, json: null }),
  ])

  let zPropId = '0'
  if (effectiveProv && zMetaRes.ok && Array.isArray(zMetaRes.json?.list_prop)) {
    const provRows = Array.isArray(provListRes.json?.data) ? provListRes.json.data : []
    const matchedProv = provRows.find((p: any) => String(p?.id) === effectiveProv)
    const targetName = normName(matchedProv?.name || scope?.province_name || '')
    const foundZ = zMetaRes.json.list_prop.find(
      (zp: any) => normName(zp?.propinsi) === targetName
    )
    if (foundZ?.id) zPropId = String(foundZ.id)
  }

  const zTimelinessQs = new URLSearchParams({
    tgl1,
    tgl2,
    id_prop: zPropId,
    id_kota: '0',
    id_pusk: '0',
    id_penyakit: '0',
    diagnosa_no: '0',
    t3_mode: t3Mode,
  })
  const zTimeRes = await fetchBackendJson(
    backendUrl,
    `/api/v1/zoonosis-new/timeliness?${zTimelinessQs.toString()}`,
    headers
  )

  const zTime = zTimeRes.ok ? zTimeRes.json : null

  if (sumber === 'form_ebs_zoonosis' && zTime?.total) {
    const tot = zTime.total
    const toKpi = (m: any) => ({
      ok: Number(m?.ok ?? 0),
      gagal: Number(m?.gagal ?? 0),
      na: Number(m?.na ?? 0),
      belum: m?.belum !== undefined ? Number(m.belum) : undefined,
      pct: typeof m?.pct === 'number' ? Number(m.pct.toFixed(1)) : null,
      meanAll: typeof m?.mean === 'number' ? Number(m.mean.toFixed(1)) : null,
      meanOk: typeof m?.mean_ok === 'number' ? Number(m.mean_ok.toFixed(1)) : null,
      meanGagal: typeof m?.mean_gagal === 'number' ? Number(m.mean_gagal.toFixed(1)) : null,
    })

    const perP = Array.isArray(zTime.per_p) ? zTime.per_p : []
    const zRows: PreviewEbs717Row[] = perP.map((item: any) => ({
      key: String(item.key || item.nama),
      wilayah: String(item.nama || item.key || '—'),
      totalLaporan: Number(item.total_laporan ?? 0),
      pctDeteksi: typeof item.t1?.pct === 'number' ? Number(item.t1.pct.toFixed(1)) : null,
      pctNotifikasi: typeof item.t2?.pct === 'number' ? Number(item.t2.pct.toFixed(1)) : null,
      pctRespon: typeof item.t3?.pct === 'number' ? Number(item.t3.pct.toFixed(1)) : null,
      pctLengkap: typeof item.c717?.pct === 'number' ? Number(item.c717.pct.toFixed(1)) : null,
      t1Mean: typeof item.t1?.mean === 'number' ? Number(item.t1.mean.toFixed(1)) : null,
      t2Mean: typeof item.t2?.mean === 'number' ? Number(item.t2.mean.toFixed(1)) : null,
      t3Mean: typeof item.t3?.mean === 'number' ? Number(item.t3.mean.toFixed(1)) : null,
      responCepatCount: Number(item.t3?.ok ?? 0),
      responLambatCount: Number(item.t3?.gagal ?? 0),
      belumResponCount: Number(item.t3?.belum ?? 0),
      discardedCount: 0,
    }))

    return NextResponse.json({
      success: true,
      preview_mode: false,
      chartKind: 'duration',
      sourceLabel: 'Form EBS Baru · WHO 7-1-7 Zoonosis (ewarn_view_form_ebs_new)',
      sourceNote: zTime.note || null,
      levelLabel: 'Penyakit Zoonosis',
      totalLaporan: Number(tot.total_laporan ?? 0),
      kpis: {
        deteksi: toKpi(tot.t1),
        notifikasi: toKpi(tot.t2),
        respons: toKpi(tot.t3),
        lengkap: {
          ok: Number(tot.c717?.ok ?? 0),
          gagal: Number(tot.c717?.gagal ?? 0),
          na: Number(tot.t1?.na ?? 0),
          pct: typeof tot.c717?.pct === 'number' ? Number(tot.c717.pct.toFixed(1)) : null,
          meanAll: null,
          meanOk: null,
          meanGagal: null,
        },
      },
      rows: zRows,
      zoonosis717: zTime,
      period: { tahun, sw, ew, tgl1, tgl2, resolvedMinggu, availableWeeks },
      appliedLevel: level,
      appliedProv: effectiveProv,
      appliedKab: effectiveKab,
    })
  }

  // Primary mode: All EBS SKDR from local Postgres (`/api/v1/analisa/kinerja` + `pivot`)
  const ebsData = kinerjaRes.json?.ebs || {}
  const totalLaporan = Number(ebsData?.total?.laporan ?? 0)
  const t717Arr: any[] = Array.isArray(ebsData?.t717) ? ebsData.t717 : []
  const t1Raw = t717Arr.find((x) => x.key === 'deteksi') || {}
  const t2Raw = t717Arr.find((x) => x.key === 'notifikasi') || {}
  const t3Raw = t717Arr.find((x) => x.key === 'respons') || {}

  // Build per-region maps from pivot respon & status_rumor
  const respByKey = new Map<string, { cepat: number; lambat: number; belum: number; label: string }>()
  for (const row of Array.isArray(pivotResponRes.json?.data) ? pivotResponRes.json.data : []) {
    const rLabel = String(row[0] || '').trim()
    const rKey = String(row[1] || rLabel).trim()
    const cKey = String(row[3] || row[2] || '').trim()
    const lap = Number(row[4] || 0)
    const entry = respByKey.get(rKey) || { cepat: 0, lambat: 0, belum: 0, label: rLabel }
    if (cKey === '≤ 24 jam') entry.cepat += lap
    else if (cKey === '> 24 jam') entry.lambat += lap
    else entry.belum += lap
    respByKey.set(rKey, entry)
  }

  const discByKey = new Map<string, number>()
  let totalDiscarded = 0
  for (const row of Array.isArray(pivotStatusRes.json?.data) ? pivotStatusRes.json.data : []) {
    const rKey = String(row[1] || row[0] || '').trim()
    const statusVal = String(row[3] || row[2] || '').trim()
    const lap = Number(row[4] || 0)
    if (statusVal.toLowerCase() === 'discarded') {
      discByKey.set(rKey, (discByKey.get(rKey) || 0) + lap)
      totalDiscarded += lap
    }
  }

  const t1Den = Number(t1Raw.penyebut ?? 0)
  const t1Ok = Number(t1Raw.memenuhi ?? 0)
  const t2Den = Number(t2Raw.penyebut ?? 0)
  const t2Ok = Number(t2Raw.memenuhi ?? 0)
  const t3Den = Number(t3Raw.penyebut ?? 0)
  const t3Ok = Number(t3Raw.memenuhi ?? 0)

  const globalNotifPct = typeof t2Raw.pct === 'number' ? t2Raw.pct : null
  const regionWilayahList: any[] = Array.isArray(ebsData?.wilayah) ? ebsData.wilayah : []

  const rows: PreviewEbs717Row[] = regionWilayahList.map((w) => {
    const key = String(w.key || w.label)
    const resp = respByKey.get(key) || { cepat: 0, lambat: 0, belum: 0, label: String(w.label || key) }
    const total = Number(w.laporan || resp.cepat + resp.lambat + resp.belum)
    const disc = discByKey.get(key) || 0
    const nonDisc = Math.max(0, total - disc)
    const respondedDen = resp.cepat + resp.lambat
    const pctRespon = respondedDen > 0 ? Number(((resp.cepat / respondedDen) * 100).toFixed(1)) : null
    const pctNotifikasi =
      nonDisc > 0 && globalNotifPct === 100
        ? 100
        : nonDisc > 0 && globalNotifPct !== null
        ? globalNotifPct
        : null

    return {
      key,
      wilayah: String(w.label || resp.label || key),
      totalLaporan: total,
      pctDeteksi: t1Den > 0 && typeof t1Raw.pct === 'number' ? Number(t1Raw.pct.toFixed(1)) : null,
      pctNotifikasi,
      pctRespon,
      pctLengkap: null,
      t1Mean: null,
      t2Mean: null,
      t3Mean: null,
      responCepatCount: resp.cepat,
      responLambatCount: resp.lambat,
      belumResponCount: Math.max(0, total - respondedDen),
      discardedCount: disc,
    }
  })

  const levelLabel =
    level === 'kabkota' || effectiveKab
      ? 'Kecamatan & Unit Pelapor'
      : level === 'provinsi' || effectiveProv
      ? 'Kab/Kota'
      : 'Provinsi'

  return NextResponse.json({
    success: true,
    preview_mode: false,
    chartKind: 'respon_share',
    sourceLabel: 'Laporan EBS SKDR (analisa_ebs_fakta)',
    sourceNote:
      t1Den === 0 && totalLaporan > 0
        ? 'Feed impor EBS lokal belum menyertakan tanggal mulai gejala (Deteksi T1 = N/A). Gunakan sumber Form EBS Baru (WHO 7-1-7 Zoonosis) untuk evaluasi T1–T3 lengkap.'
        : null,
    levelLabel,
    totalLaporan,
    kpis: {
      deteksi: {
        ok: t1Ok,
        gagal: Math.max(0, t1Den - t1Ok),
        na: Math.max(0, totalLaporan - t1Den),
        pct: t1Den > 0 && typeof t1Raw.pct === 'number' ? Number(t1Raw.pct.toFixed(1)) : null,
        meanAll: null,
        meanOk: null,
        meanGagal: null,
        medianDays: null,
      },
      notifikasi: {
        ok: t2Ok,
        gagal: Math.max(0, t2Den - t2Ok),
        na: totalDiscarded,
        pct: globalNotifPct !== null ? Number(globalNotifPct.toFixed(1)) : null,
        meanAll: typeof t2Raw.median_hari === 'number' ? Number(t2Raw.median_hari.toFixed(1)) : null,
        meanOk: null,
        meanGagal: null,
        medianDays: typeof t2Raw.median_hari === 'number' ? Number(t2Raw.median_hari.toFixed(1)) : null,
      },
      respons: {
        ok: t3Ok,
        gagal: Math.max(0, t3Den - t3Ok),
        na: 0,
        belum: Math.max(0, totalLaporan - t3Den),
        pct: typeof t3Raw.pct === 'number' ? Number(t3Raw.pct.toFixed(1)) : null,
        meanAll: typeof t3Raw.median_hari === 'number' ? Number(t3Raw.median_hari.toFixed(1)) : null,
        meanOk: null,
        meanGagal: null,
        medianDays: typeof t3Raw.median_hari === 'number' ? Number(t3Raw.median_hari.toFixed(1)) : null,
      },
      lengkap: {
        ok: t1Den > 0 ? Math.min(t1Ok, t2Ok, t3Ok) : 0,
        gagal: t1Den > 0 ? Math.max(0, t1Den - Math.min(t1Ok, t2Ok, t3Ok)) : 0,
        na: Math.max(0, totalLaporan - t1Den),
        pct: null,
        meanAll: null,
        meanOk: null,
        meanGagal: null,
      },
    },
    rows,
    zoonosis717: zTime,
    period: { tahun, sw, ew, tgl1, tgl2, resolvedMinggu, availableWeeks },
    appliedLevel: level,
    appliedProv: effectiveProv,
    appliedKab: effectiveKab,
  })
}
