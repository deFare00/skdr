import { NextRequest } from 'next/server'
import {
  DKI_KABKOTA_META,
  JAKBAR_KECAMATAN_META,
  type UserRegionScope,
} from '@/lib/region-scope'

function round1(val: number): number {
  return Math.round(val * 10) / 10
}

function statusOf(pct: number): 'BAIK' | 'PERHATIAN' | 'RENDAH' {
  return pct >= 80 ? 'BAIK' : pct >= 60 ? 'PERHATIAN' : 'RENDAH'
}

function parseWeekNumber(label: string): number | null {
  const m = String(label || '').match(/M(\d{1,2})/i)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) && n >= 1 && n <= 53 ? n : null
}

async function fetchBackendJson(
  backendUrl: string,
  path: string,
  headers: Headers
): Promise<any | null> {
  try {
    const res = await fetch(`${backendUrl}${path}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json().catch(() => null)
  } catch {
    return null
  }
}

export async function buildScopedKinerjaFromBackend(
  req: NextRequest,
  scope: UserRegionScope,
  backendUrl: string,
  tahunInput?: number | null,
  mingguInput?: number | null
) {
  const headers = new Headers()
  for (const name of ['cookie', 'authorization', 'accept']) {
    const v = req.headers.get(name)
    if (v) headers.set(name, v)
  }

  const selTahun = tahunInput && tahunInput >= 2000 ? tahunInput : 2026
  const baseScopeQs = `sumber=ibs&prov=${scope.province_id}${
    scope.kabkota_id ? `&kab=${scope.kabkota_id}` : ''
  }`

  // 1. Discover available weeks in this year for the user's scope
  const allWeeksRes = await fetchBackendJson(
    backendUrl,
    `/api/v1/analisa/kinerja?${baseScopeQs}&sy=${selTahun}&sw=1&ey=${selTahun}&ew=53`,
    headers
  )
  const rawWeekList: number[] = Array.isArray(allWeeksRes?.ibs?.mingguan)
    ? allWeeksRes.ibs.mingguan
        .map((m: any) => parseWeekNumber(String(m?.label || '')))
        .filter((w: number | null): w is number => w !== null)
    : []

  const availableWeeks = Array.from(new Set(rawWeekList)).sort((a, b) => b - a)
  const latestScopedWeek = availableWeeks[0] ?? 47
  const selMinggu =
    mingguInput && mingguInput >= 1 && mingguInput <= 53 ? mingguInput : latestScopedWeek

  // 2. Fetch week-specific regional indicators + spatial unit points + master kab/kota in parallel
  const weekQs = `${baseScopeQs}&sy=${selTahun}&sw=${selMinggu}&ey=${selTahun}&ew=${selMinggu}`
  const yearQs = `${baseScopeQs}&sy=${selTahun}&sw=1&ey=${selTahun}&ew=53`

  const [kinerjaWeek, sinyalWeek, spasialWeek, spasialYear, kabkotaRes] = await Promise.all([
    fetchBackendJson(backendUrl, `/api/v1/analisa/kinerja?${weekQs}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/analisa/sinyal?${weekQs}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/analisa/spasial?${weekQs}`, headers),
    fetchBackendJson(backendUrl, `/api/v1/analisa/spasial?${yearQs}`, headers),
    fetchBackendJson(
      backendUrl,
      `/api/v1/master/kabkota?province_id=${scope.province_id}`,
      headers
    ),
  ])

  const kabMetaRows: { id: number; name: string; code?: string; latitude?: number; longitude?: number }[] =
    Array.isArray(kabkotaRes?.data) && kabkotaRes.data.length > 0
      ? kabkotaRes.data
      : DKI_KABKOTA_META

  const ibsWilayah: any[] = Array.isArray(kinerjaWeek?.ibs?.wilayah)
    ? kinerjaWeek.ibs.wilayah
    : []
  const sinyalWilayah: any[] = Array.isArray(sinyalWeek?.wilayah) ? sinyalWeek.wilayah : []
  const titikYear: any[][] = Array.isArray(spasialYear?.titik) ? spasialYear.titik : []
  const titikWeek: any[][] = Array.isArray(spasialWeek?.titik) ? spasialWeek.titik : []

  // Distinct kecamatans across year/week points for the scope
  const kecSet = new Set<string>()
  for (const pt of [...titikYear, ...titikWeek]) {
    const kec = String(pt?.[3] || '').trim()
    if (kec && kec !== '(Belum diisi)') kecSet.add(kec.toUpperCase())
  }

  // Coordinate lookup from real unit coordinates by kabkota_id / kecamatan
  const coordAccByKey = new Map<string, { latSum: number; lonSum: number; n: number }>()
  for (const pt of [...titikYear, ...titikWeek]) {
    const lat = Number(pt?.[5])
    const lon = Number(pt?.[6])
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) continue
    const key =
      scope.level === 'kabkota'
        ? String(pt?.[3] || '').trim().toLowerCase()
        : String(pt?.[2] || '').trim()
    if (!key) continue
    const prev = coordAccByKey.get(key) || { latSum: 0, lonSum: 0, n: 0 }
    prev.latSum += lat
    prev.lonSum += lon
    prev.n += 1
    coordAccByKey.set(key, prev)
  }

  // Index sinyal and kinerja maps
  const sinyalByKey = new Map<string, any>()
  for (const row of sinyalWilayah) {
    const k = String(row?.key || row?.label || '').trim()
    if (k) sinyalByKey.set(k.toLowerCase(), row)
  }
  const ibsByKey = new Map<string, any>()
  for (const row of ibsWilayah) {
    const k = String(row?.key || row?.label || '').trim()
    if (k) ibsByKey.set(k.toLowerCase(), row)
  }

  const regionEntries: {
    key: string
    name: string
    code: string
    lat: number
    lon: number
    belum: number
    sudah: number
    totalAlert: number
    verifPct: number
    melapor: number
    tepat: number
    unitTotal: number
    kelPct: number
    ketPct: number
  }[] = []

  if (scope.level === 'provinsi') {
    for (const kab of kabMetaRows) {
      const idKey = String(kab.id)
      const sRow = sinyalByKey.get(idKey.toLowerCase()) || sinyalByKey.get(kab.name.toLowerCase())
      const iRow = ibsByKey.get(idKey.toLowerCase()) || ibsByKey.get(kab.name.toLowerCase())

      const totalAlert = Number(sRow?.alert ?? 0)
      const sudah = Number(sRow?.terverifikasi ?? 0)
      const belum = Math.max(0, totalAlert - sudah)
      const verifPct = totalAlert > 0 ? round1((sudah * 100) / totalAlert) : 0

      const unitTotal = Number(iRow?.unit ?? 0)
      const melapor = Number(iRow?.diterima ?? 0)
      const tepat = Number(iRow?.tepat ?? 0)
      const kelPct = Number(iRow?.kelengkapan_pct ?? (unitTotal > 0 ? round1((melapor * 100) / unitTotal) : 0))
      const ketPct = Number(iRow?.ketepatan_pct ?? (unitTotal > 0 ? round1((tepat * 100) / unitTotal) : 0))

      const fallbackMeta = DKI_KABKOTA_META.find((m) => m.id === kab.id || m.name === kab.name)
      const acc = coordAccByKey.get(idKey)
      const lat =
        Number(kab.latitude) ||
        (acc && acc.n > 0 ? acc.latSum / acc.n : fallbackMeta?.latitude ?? -6.18)
      const lon =
        Number(kab.longitude) ||
        (acc && acc.n > 0 ? acc.lonSum / acc.n : fallbackMeta?.longitude ?? 106.84)

      regionEntries.push({
        key: idKey,
        name: kab.name,
        code: kab.code || fallbackMeta?.code || idKey,
        lat,
        lon,
        belum,
        sudah,
        totalAlert,
        verifPct,
        melapor,
        tepat,
        unitTotal,
        kelPct,
        ketPct,
      })
    }
  } else {
    // Kota/Kabupaten level: aggregate by Kecamatan inside Kab/Kota
    const allKecNames = new Set<string>(JAKBAR_KECAMATAN_META.map((k) => k.name))
    for (const row of ibsWilayah) {
      const nm = String(row?.label || row?.key || '').trim()
      if (nm && nm !== '(Belum diisi)' && nm !== '(Tidak diketahui)') allKecNames.add(nm)
    }
    for (const row of sinyalWilayah) {
      const nm = String(row?.label || row?.key || '').trim()
      if (nm && nm !== '(Belum diisi)' && nm !== '(Tidak diketahui)') allKecNames.add(nm)
    }

    const sortedKecs = Array.from(allKecNames).sort((a, b) => a.localeCompare(b, 'id'))
    for (const kecName of sortedKecs) {
      const kLow = kecName.toLowerCase()
      const sRow = sinyalByKey.get(kLow)
      const iRow = ibsByKey.get(kLow)

      const totalAlert = Number(sRow?.alert ?? 0)
      const sudah = Number(sRow?.terverifikasi ?? 0)
      const belum = Math.max(0, totalAlert - sudah)
      const verifPct = totalAlert > 0 ? round1((sudah * 100) / totalAlert) : 0

      const unitTotal = Number(iRow?.unit ?? 0)
      const melapor = Number(iRow?.diterima ?? 0)
      const tepat = Number(iRow?.tepat ?? 0)
      const kelPct = Number(iRow?.kelengkapan_pct ?? (unitTotal > 0 ? round1((melapor * 100) / unitTotal) : 0))
      const ketPct = Number(iRow?.ketepatan_pct ?? (unitTotal > 0 ? round1((tepat * 100) / unitTotal) : 0))

      const fallbackKec = JAKBAR_KECAMATAN_META.find(
        (k) => k.name.toLowerCase() === kLow
      )
      const acc = coordAccByKey.get(kLow)
      const lat = acc && acc.n > 0 ? acc.latSum / acc.n : fallbackKec?.latitude ?? scope.mapCenter[1]
      const lon = acc && acc.n > 0 ? acc.lonSum / acc.n : fallbackKec?.longitude ?? scope.mapCenter[0]

      regionEntries.push({
        key: kecName,
        name: kecName,
        code: kecName.slice(0, 6).toUpperCase(),
        lat,
        lon,
        belum,
        sudah,
        totalAlert,
        verifPct,
        melapor,
        tepat,
        unitTotal,
        kelPct,
        ketPct,
      })
    }
  }

  const totalAlert = regionEntries.reduce((a, r) => a + r.totalAlert, 0)
  const totalSudah = regionEntries.reduce((a, r) => a + r.sudah, 0)
  const totalBelum = regionEntries.reduce((a, r) => a + r.belum, 0)
  const verifRate = totalAlert > 0 ? round1((totalSudah * 100) / totalAlert) : 0

  const unitTotalAll = Number(kinerjaWeek?.ibs?.total?.unit ?? regionEntries.reduce((a, r) => a + r.unitTotal, 0))
  const lapMingguVal = Number(kinerjaWeek?.ibs?.total?.diterima ?? regionEntries.reduce((a, r) => a + r.melapor, 0))
  const kabCount = scope.level === 'kabkota' ? 1 : kabMetaRows.length
  const kecCount = kecSet.size || (scope.level === 'kabkota' ? JAKBAR_KECAMATAN_META.length : regionEntries.length)

  return {
    success: true,
    scope,
    meta: {
      tahun: selTahun,
      minggu: selMinggu,
      label_minggu: `Minggu ${selMinggu} - ${selTahun}`,
      target_persentase: 80.0,
      daftar_minggu: availableWeeks.length > 0 ? availableWeeks : [selMinggu],
    },
    kpi: {
      provinsi: {
        key: 'provinsi',
        label: 'PROVINSI',
        nilai: 1,
        satuan: 'provinsi',
        sub: scope.province_name,
        delta: scope.level === 'provinsi' ? 'Wilayah Akun' : 'DKI Jakarta',
        tone: 'teal',
      },
      kabkota: {
        key: 'kabkota',
        label: 'KAB/KOTA',
        nilai: kabCount,
        satuan: 'kab/kota',
        sub:
          scope.level === 'kabkota'
            ? scope.kabkota_name || 'Jakarta Barat'
            : `${kabCount} Kab/Kota di ${scope.province_name}`,
        delta: scope.level === 'kabkota' ? 'Wilayah Akun' : 'Cakupan Provinsi',
        tone: 'blue',
      },
      kecamatan: {
        key: 'kecamatan',
        label: 'KECAMATAN',
        nilai: kecCount,
        satuan: 'kecamatan',
        sub: `${kecCount} Kecamatan Terlapor`,
        delta: scope.label,
        tone: 'purple',
      },
      unit_pelapor: {
        key: 'unit_pelapor',
        label: 'UNIT PELAPOR',
        nilai: unitTotalAll,
        satuan: 'fasyankes',
        sub: `${unitTotalAll} Fasyankes di ${scope.label}`,
        delta: `${lapMingguVal} melapor M-${selMinggu}`,
        tone: 'amber',
      },
      alert: {
        key: 'alert',
        label: 'ALERT',
        nilai: totalAlert,
        satuan: 'sinyal alert',
        sub: `${verifRate.toFixed(1)}% Terverifikasi`,
        detail: `${totalSudah} dari ${totalAlert} alert terverifikasi`,
        terverifikasi: totalSudah,
        belum_verifikasi: totalBelum,
        tone: 'rose',
      },
      lap_minggu: {
        key: 'lap_minggu',
        label: 'LAPORAN MINGGU',
        nilai: lapMingguVal,
        satuan: 'laporan',
        sub: `Laporan Masuk Minggu ke-${selMinggu}`,
        delta: `${lapMingguVal} unit pelapor`,
        unit_melapor: lapMingguVal,
        total_laporan_ibs: lapMingguVal,
        tone: 'cyan',
      },
    },
    charts: {
      peringatan_dini: regionEntries.map((r) => ({
        provinsi: r.name,
        kode: r.code,
        belum_verifikasi: r.belum,
        sudah_verifikasi: r.sudah,
        total: r.totalAlert,
        verif_pct: r.verifPct,
      })),
      peta_verifikasi: regionEntries.map((r) => ({
        provinsi: r.name,
        kode: r.code,
        latitude: r.lat,
        longitude: r.lon,
        total_alert: r.totalAlert,
        terverifikasi: r.sudah,
        belum_verifikasi: r.belum,
        verif_pct: r.verifPct,
      })),
      kelengkapan: regionEntries.map((r) => ({
        provinsi: r.name,
        kode: r.code,
        kelengkapan_pct: r.kelPct,
        unit_melapor: r.melapor,
        unit_total: r.unitTotal,
        target: 80.0,
        status: statusOf(r.kelPct),
      })),
      ketepatan: regionEntries.map((r) => ({
        provinsi: r.name,
        kode: r.code,
        ketepatan_pct: r.ketPct,
        unit_tepat: r.tepat,
        unit_total: r.unitTotal,
        target: 80.0,
        status: statusOf(r.ketPct),
      })),
    },
  }
}
