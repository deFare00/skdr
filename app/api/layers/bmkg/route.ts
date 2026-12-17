import { NextResponse } from 'next/server'

export interface BmkgQuakePoint {
  id: string
  lat: number
  lng: number
  magnitude: number
  depth_km: string
  wilayah: string
  tanggal: string
  jam: string
  potensi: string
  dirasakan: string
  category: 'terkini' | 'dirasakan'
}

interface BmkgCachePayload {
  ok: true
  source: 'live' | 'fallback'
  fetched_at: string
  quakes: BmkgQuakePoint[]
}

const CACHE_TTL_MS = 5 * 60 * 1000
let cachedBmkg: { expiresAt: number; data: BmkgCachePayload } | null = null

function parseCoords(raw?: string): [number, number] | null {
  if (!raw || typeof raw !== 'string') return null
  const parts = raw.split(',').map((s) => Number(s.trim()))
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return null
  }
  return [parts[0], parts[1]]
}

function buildFallbackQuakes(): BmkgQuakePoint[] {
  const today = new Date().toISOString().slice(0, 10)
  return [
    {
      id: 'fb-bmkg-1',
      lat: -7.68,
      lng: 106.52,
      magnitude: 5.1,
      depth_km: '24 km',
      wilayah: '68 km BaratDaya KAB-SUKABUMI-JABAR',
      tanggal: today,
      jam: '08:14:22 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III Sukabumi, II-III Pelabuhan Ratu',
      category: 'dirasakan',
    },
    {
      id: 'fb-bmkg-2',
      lat: -1.42,
      lng: 120.41,
      magnitude: 5.4,
      depth_km: '15 km',
      wilayah: '44 km BaratLaut POSO-SULTENG',
      tanggal: today,
      jam: '05:42:10 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III-IV Poso, II Palu',
      category: 'terkini',
    },
    {
      id: 'fb-bmkg-3',
      lat: -8.94,
      lng: 116.21,
      magnitude: 4.8,
      depth_km: '18 km',
      wilayah: '32 km Selatan LOMBOK-TENGAH-NTB',
      tanggal: today,
      jam: '03:18:05 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III Mataram, II Kuta',
      category: 'dirasakan',
    },
    {
      id: 'fb-bmkg-4',
      lat: 1.65,
      lng: 126.92,
      magnitude: 5.6,
      depth_km: '42 km',
      wilayah: '96 km BaratLaut HALMAHERA-BARAT-MALUT',
      tanggal: today,
      jam: '01:09:41 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III Ternate, II Manado',
      category: 'terkini',
    },
    {
      id: 'fb-bmkg-5',
      lat: -2.41,
      lng: 138.88,
      magnitude: 5.2,
      depth_km: '30 km',
      wilayah: '58 km TimurLaut SARMI-PAPUA',
      tanggal: today,
      jam: '22:51:16 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III Sarmi',
      category: 'terkini',
    },
    {
      id: 'fb-bmkg-6',
      lat: 2.12,
      lng: 96.45,
      magnitude: 5.0,
      depth_km: '21 km',
      wilayah: '46 km Tenggara SIMEULUE-ACEH',
      tanggal: today,
      jam: '19:27:33 WIB',
      potensi: 'Tidak berpotensi tsunami',
      dirasakan: 'III Sinabang',
      category: 'terkini',
    },
  ]
}

async function fetchBmkgFeed(url: string): Promise<any[]> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SKDR-SATUSEHAT-MapLayer/1.0',
      },
      cache: 'no-store',
    })
    if (!res.ok) return []
    const json = await res.json()
    const list = json?.Infogempa?.gempa
    return Array.isArray(list) ? list : list ? [list] : []
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

export async function GET() {
  const now = Date.now()
  if (cachedBmkg && cachedBmkg.expiresAt > now) {
    return NextResponse.json(cachedBmkg.data)
  }

  const [terkiniRaw, dirasakanRaw] = await Promise.all([
    fetchBmkgFeed('https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json'),
    fetchBmkgFeed('https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json'),
  ])

  const seen = new Set<string>()
  const quakes: BmkgQuakePoint[] = []

  const ingest = (items: any[], category: 'terkini' | 'dirasakan') => {
    for (const item of items) {
      const coords = parseCoords(item?.Coordinates)
      if (!coords) continue
      const [lat, lng] = coords
      const mag = Number(item?.Magnitude || 0)
      if (!Number.isFinite(mag) || mag <= 0) continue
      const key = `${item?.DateTime || `${item?.Tanggal}-${item?.Jam}`}-${lat.toFixed(2)}-${lng.toFixed(2)}`
      if (seen.has(key)) continue
      seen.add(key)
      quakes.push({
        id: `bmkg-${quakes.length + 1}`,
        lat,
        lng,
        magnitude: mag,
        depth_km: String(item?.Kedalaman || '-'),
        wilayah: String(item?.Wilayah || 'Indonesia'),
        tanggal: String(item?.Tanggal || ''),
        jam: String(item?.Jam || ''),
        potensi: String(item?.Potensi || 'Pemantauan BMKG'),
        dirasakan: String(item?.Dirasakan || '-'),
        category,
      })
    }
  }

  ingest(terkiniRaw, 'terkini')
  ingest(dirasakanRaw, 'dirasakan')

  const isLive = quakes.length > 0
  const payload: BmkgCachePayload = {
    ok: true,
    source: isLive ? 'live' : 'fallback',
    fetched_at: new Date().toISOString(),
    quakes: isLive ? quakes.slice(0, 30) : buildFallbackQuakes(),
  }

  cachedBmkg = { expiresAt: now + CACHE_TTL_MS, data: payload }
  return NextResponse.json(payload)
}
