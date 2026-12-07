import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)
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
        if (uWind && vWind) return NextResponse.json([uWind, vWind])
      }
    }
  } catch {}
  return NextResponse.json({ error: 'gfs_unavailable' }, { status: 503 })
}
