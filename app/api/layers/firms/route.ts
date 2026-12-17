import { NextRequest, NextResponse } from 'next/server'
import { getRealBackendUrl } from '@/lib/server-proxy'

export interface FirmsHotspotPoint {
  id: string
  lat: number
  lng: number
  brightness: number
  frp: number
  confidence: 'high' | 'nominal' | 'low'
  satellite: string
  acq_date: string
  acq_time: string
  region: string
}

interface FirmsCachePayload {
  ok: true
  source: 'live' | 'fallback'
  fetched_at: string
  hotspots: FirmsHotspotPoint[]
}

const CACHE_TTL_MS = 10 * 60 * 1000
let cachedFirms: { expiresAt: number; data: FirmsCachePayload } | null = null

function buildFallbackHotspots(): FirmsHotspotPoint[] {
  const today = new Date().toISOString().slice(0, 10)
  return [
    { id: 'firms-1', lat: 1.44, lng: 101.62, brightness: 342.4, frp: 38.6, confidence: 'high', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '06:12 UTC', region: 'Bengkalis, Riau' },
    { id: 'firms-2', lat: 0.72, lng: 102.28, brightness: 336.1, frp: 29.4, confidence: 'high', satellite: 'VIIRS NOAA-20', acq_date: today, acq_time: '06:15 UTC', region: 'Pelalawan, Riau' },
    { id: 'firms-3', lat: -1.32, lng: 103.85, brightness: 328.9, frp: 21.8, confidence: 'nominal', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '05:48 UTC', region: 'Tanjung Jabung Timur, Jambi' },
    { id: 'firms-4', lat: -3.18, lng: 105.12, brightness: 348.7, frp: 45.2, confidence: 'high', satellite: 'VIIRS NOAA-20', acq_date: today, acq_time: '05:52 UTC', region: 'Ogan Komering Ilir, Sumsel' },
    { id: 'firms-5', lat: -0.45, lng: 109.78, brightness: 334.2, frp: 26.9, confidence: 'high', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '05:10 UTC', region: 'Kubu Raya, Kalimantan Barat' },
    { id: 'firms-6', lat: -1.85, lng: 110.65, brightness: 325.4, frp: 18.4, confidence: 'nominal', satellite: 'MODIS Aqua', acq_date: today, acq_time: '05:22 UTC', region: 'Ketapang, Kalimantan Barat' },
    { id: 'firms-7', lat: -2.42, lng: 114.12, brightness: 344.8, frp: 41.3, confidence: 'high', satellite: 'VIIRS NOAA-20', acq_date: today, acq_time: '05:05 UTC', region: 'Pulang Pisau, Kalimantan Tengah' },
    { id: 'firms-8', lat: -2.86, lng: 114.68, brightness: 331.6, frp: 24.1, confidence: 'nominal', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '04:55 UTC', region: 'Kapuas, Kalimantan Tengah' },
    { id: 'firms-9', lat: -3.44, lng: 115.22, brightness: 329.0, frp: 19.7, confidence: 'nominal', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '04:41 UTC', region: 'Banjar, Kalimantan Selatan' },
    { id: 'firms-10', lat: 0.68, lng: 117.15, brightness: 337.5, frp: 31.0, confidence: 'high', satellite: 'VIIRS NOAA-20', acq_date: today, acq_time: '04:30 UTC', region: 'Kutai Timur, Kalimantan Timur' },
    { id: 'firms-11', lat: -9.58, lng: 120.14, brightness: 332.1, frp: 23.5, confidence: 'nominal', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '04:15 UTC', region: 'Sumba Timur, NTT' },
    { id: 'firms-12', lat: -8.12, lng: 117.75, brightness: 326.8, frp: 16.9, confidence: 'nominal', satellite: 'MODIS Terra', acq_date: today, acq_time: '03:58 UTC', region: 'Sumbawa, NTB' },
    { id: 'firms-13', lat: -7.88, lng: 139.62, brightness: 339.2, frp: 33.4, confidence: 'high', satellite: 'VIIRS NOAA-20', acq_date: today, acq_time: '03:40 UTC', region: 'Merauke, Papua Selatan' },
    { id: 'firms-14', lat: -4.18, lng: 121.85, brightness: 323.5, frp: 14.8, confidence: 'low', satellite: 'VIIRS SNPP', acq_date: today, acq_time: '04:22 UTC', region: 'Konawe Selatan, Sultra' },
  ]
}

function parseCsvHotspots(csvText: string): FirmsHotspotPoint[] {
  const lines = csvText.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const idxLat = headers.indexOf('latitude')
  const idxLng = headers.indexOf('longitude')
  const idxBright = headers.findIndex((h) => h === 'bright_ti4' || h === 'brightness')
  const idxFrp = headers.indexOf('frp')
  const idxConf = headers.indexOf('confidence')
  const idxSat = headers.indexOf('satellite')
  const idxDate = headers.indexOf('acq_date')
  const idxTime = headers.indexOf('acq_time')
  if (idxLat < 0 || idxLng < 0) return []

  const out: FirmsHotspotPoint[] = []
  for (let i = 1; i < lines.length && out.length < 160; i += 1) {
    const cols = lines[i].split(',')
    const lat = Number(cols[idxLat])
    const lng = Number(cols[idxLng])
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
    const rawConf = String(cols[idxConf] || '').toLowerCase()
    const confidence: 'high' | 'nominal' | 'low' =
      rawConf === 'h' || rawConf === 'high' || Number(rawConf) >= 80
        ? 'high'
        : rawConf === 'l' || rawConf === 'low' || (Number.isFinite(Number(rawConf)) && Number(rawConf) < 40)
        ? 'low'
        : 'nominal'
    out.push({
      id: `firms-live-${i}`,
      lat,
      lng,
      brightness: Number(cols[idxBright] || 330),
      frp: Number(cols[idxFrp] || 15),
      confidence,
      satellite: String(cols[idxSat] || 'VIIRS SNPP'),
      acq_date: String(cols[idxDate] || new Date().toISOString().slice(0, 10)),
      acq_time: String(cols[idxTime] || '0000'),
      region: `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
    })
  }
  return out
}

export async function GET(req: NextRequest) {
  const now = Date.now()
  if (cachedFirms && cachedFirms.expiresAt > now) {
    return NextResponse.json(cachedFirms.data)
  }

  let livePoints: FirmsHotspotPoint[] = []

  // 1. Try direct NASA FIRMS API if MAP_KEY is configured in environment
  const firmsKey = (process.env.NASA_FIRMS_MAP_KEY || '').trim()
  if (firmsKey) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 5000)
      const res = await fetch(
        `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(firmsKey)}/VIIRS_SNPP_NRT/94,-12,142,7/1`,
        { signal: ctrl.signal, cache: 'no-store' },
      )
      clearTimeout(t)
      if (res.ok) {
        livePoints = parseCsvHotspots(await res.text())
      }
    } catch {}
  }

  // 2. Try local Rust backend FIRMS integration endpoint if available
  if (livePoints.length === 0) {
    const backend = getRealBackendUrl()
    if (backend) {
      try {
        const ctrl = new AbortController()
        const t = setTimeout(() => ctrl.abort(), 3000)
        const res = await fetch(`${backend}/api/v1/integrasi/firms/hotspots`, {
          signal: ctrl.signal,
          headers: { cookie: req.headers.get('cookie') || '' },
          cache: 'no-store',
        })
        clearTimeout(t)
        if (res.ok) {
          const json = await res.json()
          const rows = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : []
          livePoints = rows
            .filter((r: any) => Number.isFinite(Number(r?.lat ?? r?.latitude)) && Number.isFinite(Number(r?.lng ?? r?.longitude)))
            .slice(0, 160)
            .map((r: any, idx: number) => ({
              id: `firms-be-${idx}`,
              lat: Number(r.lat ?? r.latitude),
              lng: Number(r.lng ?? r.longitude),
              brightness: Number(r.brightness ?? r.bright_ti4 ?? 330),
              frp: Number(r.frp ?? 18),
              confidence: String(r.confidence || '').toLowerCase().startsWith('h') ? 'high' : 'nominal',
              satellite: String(r.satellite || 'VIIRS SNPP'),
              acq_date: String(r.acq_date || new Date().toISOString().slice(0, 10)),
              acq_time: String(r.acq_time || ''),
              region: String(r.region || r.wilayah || `${Number(r.lat ?? r.latitude).toFixed(2)}, ${Number(r.lng ?? r.longitude).toFixed(2)}`),
            }))
        }
      } catch {}
    }
  }

  // 3. Try NASA EONET public open wildfires API strictly filtered to Indonesian territory
  if (livePoints.length === 0) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 4500)
      const res = await fetch(
        'https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&bbox=95,6.2,141,-11.0&limit=50&status=open',
        { signal: ctrl.signal, cache: 'no-store' },
      )
      clearTimeout(t)
      if (res.ok) {
        const json = await res.json()
        const events = Array.isArray(json?.events) ? json.events : []
        livePoints = events
          .map((ev: any, idx: number) => {
            const title = String(ev?.title || 'Titik Api Indonesia')
            if (/\b(australia|papua new guinea|malaysia|philippines|timor-leste)\b/i.test(title)) {
              return null
            }
            const geom = Array.isArray(ev?.geometry) ? ev.geometry[ev.geometry.length - 1] : null
            const coords = Array.isArray(geom?.coordinates) ? geom.coordinates : null
            if (!coords || coords.length < 2) return null
            const lng = Number(coords[0])
            const lat = Number(coords[1])
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
            // Exclude Northern Territory / Queensland Australia corners inside rectangular bbox
            if (lat < -11.0 || lat > 6.2 || lng < 95.0 || lng > 141.0) return null
            if (lat < -9.5 && lng > 127.5 && lng < 139.0) return null
            const dt = String(geom?.date || new Date().toISOString())
            return {
              id: `eonet-${ev.id || idx}`,
              lat,
              lng,
              brightness: 338,
              frp: 30,
              confidence: 'high' as const,
              satellite: 'NASA EONET / FIRMS',
              acq_date: dt.slice(0, 10),
              acq_time: `${dt.slice(11, 16)} UTC`,
              region: title,
            }
          })
          .filter(Boolean) as FirmsHotspotPoint[]
      }
    } catch {}
  }

  const isLive = livePoints.length > 0
  const payload: FirmsCachePayload = {
    ok: true,
    source: isLive ? 'live' : 'fallback',
    fetched_at: new Date().toISOString(),
    hotspots: isLive ? livePoints : buildFallbackHotspots(),
  }

  cachedFirms = { expiresAt: now + CACHE_TTL_MS, data: payload }
  return NextResponse.json(payload)
}
