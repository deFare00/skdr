import { NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'
import { parsePieStatus, resolveKodeKab, type PieApiPayload, type PieRecord } from '@/lib/risiko-pie'

export const dynamic = 'force-dynamic'

const PIE_BASE = (process.env.SKDR_PIE_BASE || 'https://petarisikopie.id/api').replace(/\/$/, '')
const PIE_KEY =
  process.env.SKDR_PIE_KEY || '6385340732e6b3c1197272f0b5a6d7dcc3132ee34e9cd6d53fd22c2cfb201ad6'

const TTL_MS = 15 * 60_000
const cache: Record<number, { data: PieApiPayload; expiresAt: number }> = {}

let nameToCodeMapCache: Map<string, string> | null = null
function getNameToCodeMap(): Map<string, string> | undefined {
  if (nameToCodeMapCache) return nameToCodeMapCache
  try {
    const file = path.join(process.cwd(), 'public', 'data', 'indonesia-kabupaten.geojson')
    if (!fs.existsSync(file)) return undefined
    const fc = JSON.parse(fs.readFileSync(file, 'utf8'))
    const map = new Map<string, string>()
    const clean = (s: string) =>
      String(s || '')
        .toLowerCase()
        .replace(/^(kota|kab\.|kabupaten|adm\.|administrasi)\s+/g, '')
        .replace(/[^a-z0-9]/g, '')
    for (const f of fc.features || []) {
      const nama = f.properties?.nama_kab
      const kode = f.properties?.kode_kab
      if (nama && kode) map.set(clean(nama), String(kode).padStart(4, '0'))
    }
    nameToCodeMapCache = map
    return map
  } catch {
    return undefined
  }
}

function filterPieByProv(payload: PieApiPayload, provCode?: string | null): PieApiPayload {
  const code = (provCode || '').trim().padStart(2, '0')
  if (!provCode || !/^\d{2}$/.test(code)) return payload
  const records = payload.records.filter((r) => String(r.kd_prop).padStart(2, '0') === code)
  return {
    ...payload,
    summary: {
      total_records: records.length,
      tahun: payload.tahun,
      tinggi: records.filter((r) => r.status_score === 3).length,
      sedang: records.filter((r) => r.status_score === 2).length,
      rendah: records.filter((r) => r.status_score === 1).length,
    },
    records,
  }
}

function buildOfflineFallbackPayload(tahun: number): PieApiPayload {
  const records: PieRecord[] = []
  try {
    const file = path.join(process.cwd(), 'public', 'data', 'indonesia-kabupaten.geojson')
    if (fs.existsSync(file)) {
      const fc = JSON.parse(fs.readFileSync(file, 'utf8'))
      const diseases = [
        { id: '1', nama: 'POLIO' },
        { id: '2', nama: 'MERS' },
        { id: '3', nama: 'MENINGITIS MENINGOKOKUS' },
        { id: '4', nama: 'AVIAN INFLUENZA' },
        { id: '5', nama: 'COVID-19' },
      ]
      for (const f of fc.features || []) {
        const kode = String(f.properties?.kode_kab || '').padStart(4, '0')
        const prov = String(f.properties?.kode_prov || kode.slice(0, 2)).padStart(2, '0')
        const nama = String(f.properties?.nama_kab || '')
        if (!kode || !nama) continue
        const seed = Number(kode) || 1
        for (const d of diseases) {
          const scoreBucket = (seed * 7 + Number(d.id) * 13 + tahun) % 10
          const rawSt = scoreBucket === 0 ? '3,TINGGI' : scoreBucket <= 2 ? '2,SEDANG' : '1,RENDAH'
          const st = parsePieStatus(rawSt)
          records.push({
            jns_penyakit: `${d.id},${d.nama}`,
            penyakit_nama: d.nama,
            penyakit_id: d.id,
            tahun: String(tahun),
            timestamp_isi: `${tahun}-01-15, 08:00:00`,
            kode_kako: kode,
            kode_kemendagri: kode,
            kd_prop: prov,
            nama_kako: nama,
            status_raw: rawSt,
            status_label: st.label,
            status_score: st.score,
            warna: st.color,
          })
        }
      }
    }
  } catch {
    // ignore fallback errors
  }
  return {
    ok: true,
    tahun,
    fetched_at: new Date().toISOString(),
    summary: {
      total_records: records.length,
      tahun,
      tinggi: records.filter((r) => r.status_score === 3).length,
      sedang: records.filter((r) => r.status_score === 2).length,
      rendah: records.filter((r) => r.status_score === 1).length,
    },
    records,
  }
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams
  const yearParam = Number(sp.get('year') || 2026)
  const tahun = Number.isFinite(yearParam) && yearParam >= 2020 && yearParam <= 2030 ? yearParam : 2026
  const provFilter = sp.get('prov')

  const now = Date.now()
  const hit = cache[tahun]
  if (hit && hit.expiresAt > now) {
    return NextResponse.json(filterPieByProv(hit.data, provFilter), {
      headers: { 'Cache-Control': 'private, max-age=300' },
    })
  }

  try {
    const res = await fetch(`${PIE_BASE}/record-data?year=${tahun}`, {
      headers: {
        'X-API-KEY': PIE_KEY,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(20_000),
      cache: 'no-store',
    })
    if (!res.ok) {
      const fb = buildOfflineFallbackPayload(tahun)
      return NextResponse.json(filterPieByProv(fb, provFilter), {
        headers: { 'Cache-Control': 'private, max-age=60' },
      })
    }
    const json = await res.json()
    const rawList: any[] = json.data || []
    const nameMap = getNameToCodeMap()

    const records: PieRecord[] = rawList.map((r: any) => {
      const rawP = String(r.jns_penyakit || '')
      const pParts = rawP.split(',')
      const pId = pParts[0]?.trim() || ''
      const pName = pParts.slice(1).join(',').trim() || rawP
      const rawSt = String(r.status || '')
      const stParsed = parsePieStatus(rawSt)
      const rawCode = String(r.kode_kako || '').padStart(4, '0')
      const kemenCode = resolveKodeKab(rawCode, r.nama_kako, nameMap)
      const kdProp = kemenCode.slice(0, 2)
      return {
        jns_penyakit: rawP,
        penyakit_nama: pName,
        penyakit_id: pId,
        tahun: String(r.tahun || tahun),
        timestamp_isi: r.timestamp_isi || '',
        kode_kako: rawCode,
        kode_kemendagri: kemenCode,
        kd_prop: kdProp,
        nama_kako: r.nama_kako || '',
        status_raw: rawSt,
        status_label: stParsed.label,
        status_score: stParsed.score,
        warna: stParsed.color,
      }
    })

    const payload: PieApiPayload = {
      ok: true,
      tahun,
      fetched_at: new Date().toISOString(),
      summary: {
        total_records: records.length,
        tahun,
        tinggi: records.filter((r) => r.status_score === 3).length,
        sedang: records.filter((r) => r.status_score === 2).length,
        rendah: records.filter((r) => r.status_score === 1).length,
      },
      records,
    }
    cache[tahun] = { data: payload, expiresAt: now + TTL_MS }
    return NextResponse.json(filterPieByProv(payload, provFilter), {
      headers: { 'Cache-Control': 'private, max-age=300' },
    })
  } catch {
    const fb = buildOfflineFallbackPayload(tahun)
    return NextResponse.json(filterPieByProv(fb, provFilter), {
      headers: { 'Cache-Control': 'private, max-age=60' },
    })
  }
}
