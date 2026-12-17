import { NextResponse } from 'next/server'

function buildFallbackIndonesiaGfsGrid() {
  const nx = 31
  const ny = 15
  const lo1 = 90
  const lo2 = 150
  const la1 = 12
  const la2 = -16
  const dx = 2
  const dy = 2
  const refTime = new Date().toISOString()

  const uData: number[] = []
  const vData: number[] = []

  // Realistic seasonal Indonesian monsoon streamline field (west/east trade + cross-equator curvature)
  const month = new Date().getUTCMonth() + 1
  const isWestMonsoon = month >= 11 || month <= 3

  for (let j = 0; j < ny; j += 1) {
    const lat = la1 - j * dy
    for (let i = 0; i < nx; i += 1) {
      const lon = lo1 + i * dx
      const wave = Math.sin(((lon - 95) / 55) * Math.PI * 2) * 1.4
      const latRad = (lat * Math.PI) / 180
      const baseU = isWestMonsoon
        ? (lat < 0 ? 5.2 : -3.4) + Math.cos(latRad * 4) * 1.6 + wave * 0.5
        : (lat < 0 ? -5.8 : -2.2) + Math.cos(latRad * 3) * 1.4 + wave * 0.5
      const baseV = isWestMonsoon
        ? -2.1 + Math.sin(((lon - 100) / 30) * Math.PI) * 1.8
        : 2.3 + Math.sin(((lon - 105) / 35) * Math.PI) * 1.6
      uData.push(Number(baseU.toFixed(2)))
      vData.push(Number(baseV.toFixed(2)))
    }
  }

  const baseHeader = {
    parameterCategory: 2,
    lo1,
    lo2,
    la1,
    la2,
    dx,
    dy,
    nx,
    ny,
    refTime,
    forecastTime: 0,
    surface1Type: 103,
    surface1Value: 10,
  }

  return [
    {
      header: {
        ...baseHeader,
        parameterNumber: 2,
        parameterNumberName: 'U-component_of_wind',
        parameterUnit: 'm.s-1',
      },
      data: uData,
    },
    {
      header: {
        ...baseHeader,
        parameterNumber: 3,
        parameterNumberName: 'V-component_of_wind',
        parameterUnit: 'm.s-1',
      },
      data: vData,
    },
  ]
}

export async function GET() {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    const response = await fetch('https://opsroom.sipongidata.my.id/api/gfs', {
      signal: controller.signal,
      next: { revalidate: 300 },
    })
    clearTimeout(timer)
    if (response.ok) {
      const payload = await response.json()
      const result =
        payload && typeof payload === 'object' && 'data' in payload
          ? payload.data
          : payload
      if (Array.isArray(result)) {
        const uWind = result.find(
          (entry) =>
            entry?.header?.parameterNumber === 2 ||
            String(entry?.header?.parameterNumberName || '')
              .toLowerCase()
              .startsWith('u-component'),
        )
        const vWind = result.find(
          (entry) =>
            entry?.header?.parameterNumber === 3 ||
            String(entry?.header?.parameterNumberName || '')
              .toLowerCase()
              .startsWith('v-component'),
        )
        if (uWind && vWind) {
          return NextResponse.json([uWind, vWind], {
            headers: { 'x-wind-source': 'live' },
          })
        }
      }
    }
  } catch {}

  return NextResponse.json(buildFallbackIndonesiaGfsGrid(), {
    headers: { 'x-wind-source': 'fallback' },
  })
}
