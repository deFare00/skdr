import { NextResponse } from 'next/server'
import { INDONESIA_PROVINCE_CENTROIDS } from '@/lib/indonesia-provinces-centroids'

export interface MeteoLayerPoint {
  code: string
  provinsi: string
  lat: number
  lng: number
  temperature_c: number
  humidity_pct: number
  precipitation_mm: number
  wind_speed_kmh: number
  weather_code: number
  weather_label: string
  pm2_5: number
  us_aqi: number
  aqi_category: string
}

interface MeteoCachePayload {
  ok: true
  fetched_at: string
  weather_source: 'live' | 'fallback'
  aqi_source: 'live' | 'fallback'
  points: MeteoLayerPoint[]
}

const CACHE_TTL_MS = 10 * 60 * 1000
let cachedPayload: { expiresAt: number; data: MeteoCachePayload } | null = null

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Cerah'
  if (code <= 3) return 'Berawan'
  if (code === 45 || code === 48) return 'Berkabut'
  if (code >= 51 && code <= 57) return 'Gerimis'
  if (code >= 61 && code <= 67) return 'Hujan'
  if (code >= 80 && code <= 82) return 'Hujan Lebat'
  if (code >= 95) return 'Hujan Petir'
  return 'Berawan'
}

function describeAqi(aqi: number): string {
  if (aqi <= 50) return 'Baik'
  if (aqi <= 100) return 'Sedang'
  if (aqi <= 150) return 'Tidak Sehat (Sensitif)'
  if (aqi <= 200) return 'Tidak Sehat'
  return 'Sangat Tidak Sehat'
}

function buildFallbackPoints(): MeteoLayerPoint[] {
  return INDONESIA_PROVINCE_CENTROIDS.map((p, idx) => {
    const seed = (Number(p.code) * 17 + idx * 13) % 100
    const temp = Number((26.2 + (seed % 7) * 0.8).toFixed(1))
    const hum = 68 + (seed % 23)
    const precip = Number((((seed * 3) % 19) * 0.9).toFixed(1))
    const wind = Number((6.4 + (seed % 14) * 1.1).toFixed(1))
    const wCode = precip >= 10 ? 95 : precip >= 5 ? 80 : precip >= 1.5 ? 61 : 2
    const urbanBoost = ['31', '32', '35', '36', '12', '14', '61', '62'].includes(p.code) ? 28 : 8
    const pm25 = Number((9 + urbanBoost * 0.7 + (seed % 16) * 0.9).toFixed(1))
    const aqi = Math.round(Math.min(185, 22 + pm25 * 2.15))
    return {
      code: p.code,
      provinsi: p.name,
      lat: p.lat,
      lng: p.lng,
      temperature_c: temp,
      humidity_pct: hum,
      precipitation_mm: precip,
      wind_speed_kmh: wind,
      weather_code: wCode,
      weather_label: describeWeatherCode(wCode),
      pm2_5: pm25,
      us_aqi: aqi,
      aqi_category: describeAqi(aqi),
    }
  })
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 5500): Promise<any | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function GET() {
  const now = Date.now()
  if (cachedPayload && cachedPayload.expiresAt > now) {
    return NextResponse.json(cachedPayload.data)
  }

  const lats = INDONESIA_PROVINCE_CENTROIDS.map((p) => p.lat.toFixed(4)).join(',')
  const lngs = INDONESIA_PROVINCE_CENTROIDS.map((p) => p.lng.toFixed(4)).join(',')

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=Asia%2FJakarta`

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lngs}` +
    `&current=pm2_5,us_aqi&timezone=Asia%2FJakarta`

  const [weatherJson, aqiJson] = await Promise.all([
    fetchJsonWithTimeout(weatherUrl),
    fetchJsonWithTimeout(aqiUrl),
  ])

  const fallback = buildFallbackPoints()
  const weatherArr = Array.isArray(weatherJson) ? weatherJson : null
  const aqiArr = Array.isArray(aqiJson) ? aqiJson : null

  const weatherSource: 'live' | 'fallback' =
    weatherArr && weatherArr.length === INDONESIA_PROVINCE_CENTROIDS.length ? 'live' : 'fallback'
  const aqiSource: 'live' | 'fallback' =
    aqiArr && aqiArr.length === INDONESIA_PROVINCE_CENTROIDS.length ? 'live' : 'fallback'

  const points: MeteoLayerPoint[] = INDONESIA_PROVINCE_CENTROIDS.map((p, idx) => {
    const fb = fallback[idx]
    const wCur = weatherSource === 'live' ? weatherArr?.[idx]?.current : null
    const aCur = aqiSource === 'live' ? aqiArr?.[idx]?.current : null

    const temperature_c =
      wCur && typeof wCur.temperature_2m === 'number'
        ? Number(wCur.temperature_2m.toFixed(1))
        : fb.temperature_c
    const humidity_pct =
      wCur && typeof wCur.relative_humidity_2m === 'number'
        ? Math.round(wCur.relative_humidity_2m)
        : fb.humidity_pct
    const precipitation_mm =
      wCur && typeof wCur.precipitation === 'number'
        ? Number(wCur.precipitation.toFixed(1))
        : fb.precipitation_mm
    const wind_speed_kmh =
      wCur && typeof wCur.wind_speed_10m === 'number'
        ? Number(wCur.wind_speed_10m.toFixed(1))
        : fb.wind_speed_kmh
    const weather_code =
      wCur && typeof wCur.weather_code === 'number' ? Number(wCur.weather_code) : fb.weather_code

    const pm2_5 =
      aCur && typeof aCur.pm2_5 === 'number' ? Number(aCur.pm2_5.toFixed(1)) : fb.pm2_5
    const us_aqi =
      aCur && typeof aCur.us_aqi === 'number' ? Math.round(aCur.us_aqi) : fb.us_aqi

    return {
      code: p.code,
      provinsi: p.name,
      lat: p.lat,
      lng: p.lng,
      temperature_c,
      humidity_pct,
      precipitation_mm,
      wind_speed_kmh,
      weather_code,
      weather_label: describeWeatherCode(weather_code),
      pm2_5,
      us_aqi,
      aqi_category: describeAqi(us_aqi),
    }
  })

  const payload: MeteoCachePayload = {
    ok: true,
    fetched_at: new Date().toISOString(),
    weather_source: weatherSource,
    aqi_source: aqiSource,
    points,
  }

  cachedPayload = { expiresAt: now + CACHE_TTL_MS, data: payload }
  return NextResponse.json(payload)
}
