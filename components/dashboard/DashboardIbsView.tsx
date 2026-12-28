'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Filter,
  LineChart as LineChartIcon,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import IbsDiseaseTrendGrid from '@/components/dashboard/IbsDiseaseTrendGrid'
import IbsKpiCards from '@/components/dashboard/IbsKpiCards'
import IbsMapSection from '@/components/dashboard/IbsMapSection'
import { ErrorState, SkeletonChart } from '@/components/ui/Skeleton'
import {
  SatusehatEmpty,
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCalendar,
  TtdkCard,
  TtdkPopover,
  TtdkRadio,
  TtdkSelectbox,
  TtdkText,
} from '@/components/ui/Satusehat'
import { getMmwrEpiWeek, getWeeksInYear } from '@/lib/epi-week'
import { FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'
import { peFetch } from '@/lib/pe-api'
import { useAuth } from '@/lib/skdr-auth'
import type { SpasialResp } from '@/lib/spasial-api'
import {
  RECHARTS_AXIS_TICK,
  RECHARTS_GRID_STROKE,
  RECHARTS_TOOLTIP_STYLE,
  SATUSEHAT_SEMANTIC,
  resolveSatusehatChartHex,
} from '@/lib/satusehat-theme'

export type KelompokValue = '-' | 'Pemerintah' | 'TNI' | 'Polri' | 'Swasta'
export type ModeTahunValue = 'perbandingan' | 'periode'
export type TipeGrafikValue = 'line' | 'column' | 'bar'
export type DataLabelValue = 'ya' | 'tidak'

export interface IbsFilterState {
  penyakit: string[]
  kelompok: KelompokValue
  provinsi: string
  kabkota: string
  kecamatan: string
  unit: string
  sy: number
  ey: number
  sw: number
  ew: number
  modeTahun: ModeTahunValue
  tipeGrafik: TipeGrafikValue
  showDataLabel: DataLabelValue
}

interface SelectOpt {
  label: string
  value: string
  code?: string
  latitude?: number | null
  longitude?: number | null
}

interface DiseaseMeta {
  code: string
  name: string
  aliases: string[]
}

interface RawTrendPoint {
  year: number
  week: number
  diseaseKey: string
  diseaseName: string
  kasus: number
  kematian: number
  laporan: number
}

interface ChartSeriesDef {
  dataKey: string
  name: string
  color: string
  totalKasus: number
}

interface DistribusiRow {
  key: string
  label: string
  kasus: number
  kematian: number
  laporan: number
  rank: number
  isTop3: boolean
}

const KELOMPOK_OPTIONS: SelectOpt[] = [
  { label: '-', value: '-' },
  { label: 'Pemerintah', value: 'Pemerintah' },
  { label: 'TNI', value: 'TNI' },
  { label: 'Polri', value: 'Polri' },
  { label: 'Swasta', value: 'Swasta' },
]

const MASTER_DISEASE_ALIASES: Record<string, string[]> = {
  '01AWD': ['diare akut', 'd46', 'k01awd', '01awd'],
  '12MAL': ['malaria konfirmasi', 'malaria', 'd34', 'k12mal', '12mal'],
  '16SDF': ['suspek dengue', 'demam berdarah', 'd20', 'k16sdf', '16sdf'],
  '04ARI': ['pneumonia', 'pnemonia', 'd50', 'k04ari', '04ari'],
  '05BDR': ['diare berdarah/disentri', 'diare berdarah / disentri', 'd53', 'k05bdr', '05bdr'],
  '21STF': ['suspek demam tifoid', 'tifus', 'd42', 'k21stf', '21stf'],
  '02JAD': ['sindrom jaundice akut', 'd54', 'k02jad', '02jad'],
  '25CHK': ['suspek chikungunya', 'chikungunya', 'd19', 'k25chk', '25chk'],
  '11HAF': ['suspek flu burung pada manusia', 'flu burung', 'd27', 'k11haf', '11haf'],
  '18MEA': ['suspek campak', 'campak', 'd18', 'k18mea', '18mea'],
  '07DPR': ['kasus observasi difteri', 'difteri', 'd24', 'k07dpr', '07dpr'],
  '13PTS': ['suspek pertusis', 'pertusis', 'd39', 'k13pts', '13pts'],
  '03AFP': ['acute flaccid paralysis (afp)', 'polio', 'd40', 'k03afp', '03afp'],
  '08DBT': ['gigitan hewan penular rabies', 'rabies', 'd41', 'k08dbt', '08dbt'],
  '14ATX': ['suspek antraks', 'antraks', 'd15', 'k14atx', '14atx'],
  '26LPT': ['suspek leptospirosis', 'leptospirosis', 'd32', 'k26lpt', '26lpt'],
  '15SCR': ['suspek kolera', 'kolera', 'd61', 'k15scr', '15scr'],
  '19MEN': ['suspek meningitis/ensefalitis', 'meningitis / ensefalitis', 'd58', 'k19men', '19men'],
  '23STN': ['suspek tetanus neonatorum', 'tetanus neonatorum', 'd57', 'k23stn', '23stn'],
  '20STT': ['suspek tetanus', 'tetanus', 'd56', 'k20stt', '20stt'],
  '24ILI': ['ili (penyakit serupa influenza)', 'penyakit serupa influenza (ili)', 'd48', 'k24ili', '24ili'],
  '27HFMD': ['suspek hfmd', 'flu singapura', 'd28', 'k27hfmd', '27hfmd'],
  ISPA: ['ispa', 'd51', 'kispa'],
  '19COV': ['covid-19 konfirmasi', 'covid-19', 'd16', 'k19cov', '19cov'],
}

const DEFAULT_FILTER: IbsFilterState = {
  penyakit: ['01AWD'],
  kelompok: '-',
  provinsi: '',
  kabkota: '',
  kecamatan: '',
  unit: '',
  sy: 2026,
  ey: 2026,
  sw: 34,
  ew: 41,
  modeTahun: 'periode',
  tipeGrafik: 'line',
  showDataLabel: 'ya',
}

function normText(s: string | null | undefined): string {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function formatDiseaseTitleList(names: string[]): string {
  if (names.length === 0) return 'Semua Penyakit IBS'
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} dan ${names[1]}`
  return `${names.slice(0, -1).join(', ')}, dan ${names[names.length - 1]}`
}

function parseEpiYearWeek(mingguLabel: string, wsKey?: string): { year: number; week: number } | null {
  if (wsKey && /^\d{4}-\d{2}-\d{2}/.test(wsKey)) {
    const parsed = getMmwrEpiWeek(wsKey.slice(0, 10))
    if (parsed.year >= 2000 && parsed.week >= 1 && parsed.week <= 53) {
      return parsed
    }
  }
  const mShort = mingguLabel.match(/^M(\d{1,2})\/(\d{2,4})$/i)
  if (mShort) {
    const rawYear = Number(mShort[2])
    return {
      year: rawYear < 100 ? 2000 + rawYear : rawYear,
      week: Number(mShort[1]),
    }
  }
  const mFull = mingguLabel.match(/^(\d{4})-M(\d{1,2})$/i)
  if (mFull) {
    return {
      year: Number(mFull[1]),
      week: Number(mFull[2]),
    }
  }
  return null
}

function buildWeekSlots(sy: number, sw: number, ey: number, ew: number): { year: number; week: number; key: string; label: string }[] {
  const startY = Math.min(sy, ey)
  const endY = Math.max(sy, ey)
  const slots: { year: number; week: number; key: string; label: string }[] = []
  for (let y = startY; y <= endY; y += 1) {
    const maxWeeks = getWeeksInYear(y)
    const wFrom = y === startY ? Math.max(1, Math.min(maxWeeks, startY === endY ? Math.min(sw, ew) : sw)) : 1
    const wTo = y === endY ? Math.max(1, Math.min(maxWeeks, startY === endY ? Math.max(sw, ew) : ew)) : maxWeeks
    for (let w = wFrom; w <= wTo; w += 1) {
      slots.push({
        year: y,
        week: w,
        key: `${y}-${w}`,
        label: `${y}-M${w}`,
      })
    }
  }
  return slots
}

export default function DashboardIbsView() {
  const { user } = useAuth()
  const scope = user?.scope || null
  const lockedProvId = scope?.province_id ? String(scope.province_id) : ''
  const lockedKabId = scope?.kabkota_id ? String(scope.kabkota_id) : ''

  const [draft, setDraft] = useState<IbsFilterState>(() => ({
    ...DEFAULT_FILTER,
    provinsi: lockedProvId,
    kabkota: lockedKabId,
  }))
  const [applied, setApplied] = useState<IbsFilterState | null>(null)
  const [penyakitTouched, setPenyakitTouched] = useState(false)
  const [appliedPenyakitTouched, setAppliedPenyakitTouched] = useState(false)

  const [provinces, setProvinces] = useState<SelectOpt[]>([])
  const [kabkotaList, setKabkotaList] = useState<SelectOpt[]>([])
  const [kecamatanList, setKecamatanList] = useState<SelectOpt[]>([])
  const [unitList, setUnitList] = useState<SelectOpt[]>([])
  const [extraDiseases, setExtraDiseases] = useState<DiseaseMeta[]>([])

  useEffect(() => {
    if (!lockedProvId && !lockedKabId) return
    setDraft((prev) => ({
      ...prev,
      provinsi: lockedProvId || prev.provinsi,
      kabkota: lockedKabId || (lockedProvId && prev.provinsi !== lockedProvId ? '' : prev.kabkota),
      kecamatan: lockedKabId && prev.kabkota !== lockedKabId ? '' : prev.kecamatan,
      unit: lockedKabId && prev.kabkota !== lockedKabId ? '' : prev.unit,
    }))
  }, [lockedProvId, lockedKabId])

  const [geoLoading, setGeoLoading] = useState({ prov: false, kab: false, kec: false, unit: false })
  const [yearStartPopOpen, setYearStartPopOpen] = useState(false)
  const [yearEndPopOpen, setYearEndPopOpen] = useState(false)

  // Compact & collapsible Filter UX (default open; advanced filters collapsed until requested)
  const [filterOpen, setFilterOpen] = useState(true)
  const [showMoreFilters, setShowMoreFilters] = useState(false)

  // Live IBS Spasial data powering KPI Cards (with previous-period trend sparklines) & Map Layer
  const [spasialData, setSpasialData] = useState<SpasialResp | null>(null)
  const [spasialLoading, setSpasialLoading] = useState(true)
  const [mapDrillProvCode, setMapDrillProvCode] = useState<string>(() =>
    scope?.province_code ? scope.province_code.padStart(2, '0') : ''
  )
  const [mapDrillKabCode, setMapDrillKabCode] = useState<string>(() =>
    scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : ''
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [validationMsg, setValidationMsg] = useState<string | null>(null)
  const [rawPoints, setRawPoints] = useState<RawTrendPoint[]>([])
  const [rawDistRows, setRawDistRows] = useState<Omit<DistribusiRow, 'rank' | 'isTop3'>[]>([])

  const diseaseCatalog = useMemo<DiseaseMeta[]>(() => {
    const base: DiseaseMeta[] = FALLBACK_IBS_SEED.filter((d) => !d.is_total && d.kode).map((d) => {
      const code = String(d.kode).trim()
      const name = String(d.nama || d.nama_asli || code).trim()
      const aliases = Array.from(
        new Set([
          normText(code),
          normText(name),
          normText(d.nama_asli),
          ...(MASTER_DISEASE_ALIASES[code] || []),
        ].filter(Boolean))
      )
      return { code, name, aliases }
    })
    const known = new Set(base.map((b) => b.code))
    for (const ex of extraDiseases) {
      if (!known.has(ex.code)) {
        base.push(ex)
        known.add(ex.code)
      }
    }
    return base
  }, [extraDiseases])

  const diseaseOptions = useMemo<SelectOpt[]>(
    () => diseaseCatalog.map((d) => ({ value: d.code, label: d.name })),
    [diseaseCatalog]
  )

  const yearOptions = useMemo<SelectOpt[]>(() => {
    const cur = new Date().getFullYear()
    const years: SelectOpt[] = []
    for (let y = 2020; y <= Math.max(2026, cur); y += 1) {
      years.push({ label: String(y), value: String(y) })
    }
    return years
  }, [])

  const yearEndOptions = useMemo<SelectOpt[]>(
    () => yearOptions.filter((y) => Number(y.value) >= draft.sy),
    [yearOptions, draft.sy]
  )

  const weekStartOptions = useMemo<SelectOpt[]>(() => {
    const maxW = getWeeksInYear(draft.sy)
    return Array.from({ length: maxW }, (_, i) => ({
      label: `Minggu ${i + 1}`,
      value: String(i + 1),
    }))
  }, [draft.sy])

  const weekEndOptions = useMemo<SelectOpt[]>(() => {
    const maxW = getWeeksInYear(draft.ey)
    const minW = draft.sy === draft.ey ? draft.sw : 1
    return Array.from({ length: maxW }, (_, i) => i + 1)
      .filter((w) => w >= minW)
      .map((w) => ({
        label: `Minggu ${w}`,
        value: String(w),
      }))
  }, [draft.sy, draft.ey, draft.sw])

  // Load initial Provinces & disease options from /api/v1/master/provinces and /api/v1/analisa/opsi
  useEffect(() => {
    let active = true
    setGeoLoading((s) => ({ ...s, prov: true }))
    Promise.allSettled([
      peFetch<{ data: { id: number; name: string }[] }>('/api/v1/master/provinces'),
      peFetch<{ penyakit?: { value: string; label?: string }[] }>('/api/v1/analisa/opsi?sumber=ibs'),
    ])
      .then(([provRes, opsiRes]) => {
        if (!active) return
        if (provRes.status === 'fulfilled' && Array.isArray(provRes.value?.data)) {
          setProvinces(
            provRes.value.data.map(
              (p: {
                id: number
                code?: string | null
                name: string
                latitude?: number | null
                longitude?: number | null
              }) => ({
                value: String(p.id),
                code: p.code ? String(p.code).replace(/\D/g, '').padStart(2, '0') : undefined,
                label: p.name,
                latitude: typeof p.latitude === 'number' ? p.latitude : null,
                longitude: typeof p.longitude === 'number' ? p.longitude : null,
              })
            )
          )
        }
        if (opsiRes.status === 'fulfilled' && Array.isArray(opsiRes.value?.penyakit)) {
          const extras: DiseaseMeta[] = []
          for (const item of opsiRes.value.penyakit) {
            const label = String(item.label || item.value || '').trim()
            const val = String(item.value || '').trim()
            if (!val || !label) continue
            const matched = FALLBACK_IBS_SEED.some(
              (seed) =>
                !seed.is_total &&
                (normText(seed.nama) === normText(label) ||
                  (MASTER_DISEASE_ALIASES[String(seed.kode)] || []).includes(normText(val)) ||
                  (MASTER_DISEASE_ALIASES[String(seed.kode)] || []).includes(normText(label)))
            )
            if (!matched) {
              extras.push({
                code: val,
                name: label,
                aliases: [normText(val), normText(label)],
              })
            }
          }
          if (extras.length > 0) setExtraDiseases(extras)
        }
      })
      .finally(() => {
        if (active) setGeoLoading((s) => ({ ...s, prov: false }))
      })
    return () => {
      active = false
    }
  }, [])

  // Cascade Kab/Kota when Provinsi changes
  useEffect(() => {
    let active = true
    if (!draft.provinsi) {
      setKabkotaList([])
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, kab: true }))
    peFetch<{ data: { id: number; name: string }[] }>(
      `/api/v1/master/kabkota?province_id=${encodeURIComponent(draft.provinsi)}`
    )
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.data) ? res.data : []
        setKabkotaList(
          rows.map(
            (k: {
              id: number
              code?: string | null
              kemendagri_code?: string | null
              name: string
              latitude?: number | null
              longitude?: number | null
            }) => ({
              value: String(k.id),
              code: (k.code || k.kemendagri_code)
                ? String(k.code || k.kemendagri_code).replace(/\D/g, '').padStart(4, '0')
                : undefined,
              label: k.name,
              latitude: typeof k.latitude === 'number' ? k.latitude : null,
              longitude: typeof k.longitude === 'number' ? k.longitude : null,
            })
          )
        )
      })
      .catch(() => {
        if (active) setKabkotaList([])
      })
      .finally(() => {
        if (active) setGeoLoading((s) => ({ ...s, kab: false }))
      })
    return () => {
      active = false
    }
  }, [draft.provinsi])

  // Cascade Kecamatan when Kab/Kota changes
  useEffect(() => {
    let active = true
    if (!draft.kabkota) {
      setKecamatanList([])
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, kec: true }))
    peFetch<{ kecamatan?: { value: string; label: string }[] }>(
      `/api/v1/analisa/opsi?sumber=ibs&prov=${encodeURIComponent(draft.provinsi)}&kab=${encodeURIComponent(draft.kabkota)}&sy=${draft.sy}&sw=1&ey=${draft.ey}&ew=53`
    )
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.kecamatan) ? res.kecamatan : []
        setKecamatanList(
          rows
            .filter((r) => Boolean(r.value))
            .map((r) => ({ value: r.value, label: r.label || r.value }))
        )
      })
      .catch(() => {
        if (active) setKecamatanList([])
      })
      .finally(() => {
        if (active) setGeoLoading((s) => ({ ...s, kec: false }))
      })
    return () => {
      active = false
    }
  }, [draft.provinsi, draft.kabkota, draft.sy, draft.ey])

  // Cascade Unit Pelapor when Provinsi / Kab/Kota / Kecamatan / Kelompok changes
  useEffect(() => {
    let active = true
    if (!draft.provinsi && !draft.kabkota && !draft.kecamatan) {
      setUnitList([])
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, unit: true }))
    const load = async () => {
      try {
        if (draft.kecamatan) {
          const qs = new URLSearchParams({
            sumber: 'ibs',
            sy: String(draft.sy),
            sw: '1',
            ey: String(draft.ey),
            ew: '53',
            baris: 'wilayah',
            kolom: 'none',
          })
          if (draft.provinsi) qs.set('prov', draft.provinsi)
          if (draft.kabkota) qs.set('kab', draft.kabkota)
          qs.set('kec', draft.kecamatan)
          if (draft.kelompok !== '-') qs.set('kelompok', draft.kelompok)
          const piv = await peFetch<{ data?: (string | number)[][] }>(
            `/api/v1/analisa/pivot?${qs.toString()}`
          )
          if (!active) return
          const seen = new Set<string>()
          const opts: SelectOpt[] = []
          for (const row of piv?.data || []) {
            const label = String(row[0] || '').trim()
            if (!label || label === '(Tidak diketahui)' || label === '(Belum diisi)') continue
            if (!seen.has(label)) {
              seen.add(label)
              opts.push({ value: label, label })
            }
          }
          opts.sort((a, b) => a.label.localeCompare(b.label, 'id'))
          setUnitList(opts)
          return
        }

        const qs = new URLSearchParams()
        if (draft.provinsi) qs.set('province_id', draft.provinsi)
        if (draft.kabkota) qs.set('kabkota_id', draft.kabkota)
        const res = await peFetch<{ data?: { value: string; label: string }[] }>(
          `/api/v1/filters/units?${qs.toString()}`
        )
        if (!active) return
        const seen = new Set<string>()
        const opts: SelectOpt[] = []
        for (const item of res?.data || []) {
          const label = String(item.label || item.value || '').trim()
          if (!label || label === '(Tidak diketahui)' || label === '(Belum diisi)') continue
          if (!seen.has(label)) {
            seen.add(label)
            opts.push({ value: label, label })
          }
        }
        setUnitList(opts)
      } catch {
        if (active) setUnitList([])
      } finally {
        if (active) setGeoLoading((s) => ({ ...s, unit: false }))
      }
    }
    load()
    return () => {
      active = false
    }
  }, [draft.provinsi, draft.kabkota, draft.kecamatan, draft.kelompok, draft.sy, draft.ey])

  const matchDiseaseCode = useCallback(
    (rawKey: string, rawName: string): string => {
      const k = normText(rawKey)
      const n = normText(rawName)
      for (const meta of diseaseCatalog) {
        if (meta.aliases.includes(k) || meta.aliases.includes(n)) {
          return meta.code
        }
      }
      return rawName || rawKey
    },
    [diseaseCatalog]
  )

  const executeQuery = useCallback(
    async (target: IbsFilterState) => {
      setLoading(true)
      setError(null)
      try {
        const sy = Math.min(target.sy, target.ey)
        const ey = Math.max(target.sy, target.ey)
        const sw = sy === ey ? Math.min(target.sw, target.ew) : target.sw
        const ew = sy === ey ? Math.max(target.sw, target.ew) : target.ew

        const common = new URLSearchParams({
          sumber: 'ibs',
          sy: String(sy),
          sw: String(sw),
          ey: String(ey),
          ew: String(ew),
        })
        if (target.provinsi) common.set('prov', target.provinsi)
        if (target.kabkota) common.set('kab', target.kabkota)
        if (target.kecamatan) common.set('kec', target.kecamatan)
        if (target.kelompok !== '-') common.set('kelompok', target.kelompok)
        if (target.penyakit.length > 0) common.set('penyakit', target.penyakit.join(','))

        const parsed: RawTrendPoint[] = []
        const distParsed: Omit<DistribusiRow, 'rank' | 'isTop3'>[] = []

        if (target.unit) {
          common.set('jenis', 'agregat')
          common.set('per', '10000')
          common.set('q', target.unit)
          const res = await peFetch<{
            data?: {
              minggu?: string
              unit?: string
              penyakit?: string
              kasus?: number
              kematian?: number
            }[]
          }>(`/api/v1/analisa/daftar?${common.toString()}`)
          const targetUnitNorm = normText(target.unit)
          const perDiseaseMap = new Map<string, { label: string; kasus: number; kematian: number; laporan: number }>()
          for (const row of res?.data || []) {
            if (normText(row.unit) !== targetUnitNorm) continue
            const yw = parseEpiYearWeek(String(row.minggu || ''))
            if (!yw) continue
            const rawName = String(row.penyakit || '').trim()
            const code = matchDiseaseCode(rawName, rawName)
            const ks = Number(row.kasus || 0)
            const km = Number(row.kematian || 0)
            parsed.push({
              year: yw.year,
              week: yw.week,
              diseaseKey: code,
              diseaseName: rawName || code,
              kasus: ks,
              kematian: km,
              laporan: 1,
            })
            const dName = diseaseCatalog.find((d) => d.code === code)?.name || rawName || code
            const cur = perDiseaseMap.get(code) || { label: dName, kasus: 0, kematian: 0, laporan: 0 }
            cur.kasus += ks
            cur.kematian += km
            cur.laporan += 1
            perDiseaseMap.set(code, cur)
          }
          for (const [k, v] of perDiseaseMap.entries()) {
            distParsed.push({ key: k, ...v })
          }
        } else {
          const trendQs = new URLSearchParams(common)
          trendQs.set('baris', 'periode')
          trendQs.set('kolom', 'penyakit')
          trendQs.set('periode', 'minggu')

          const distQs = new URLSearchParams(common)
          distQs.set('baris', 'wilayah')
          distQs.set('kolom', 'none')

          const [trendRes, distRes] = await Promise.all([
            peFetch<{ data?: (string | number)[][] }>(`/api/v1/analisa/pivot?${trendQs.toString()}`),
            peFetch<{ data?: (string | number)[][] }>(`/api/v1/analisa/pivot?${distQs.toString()}`),
          ])

          for (const row of trendRes?.data || []) {
            const label = String(row[0] || '')
            const key = String(row[1] || '')
            const pLabel = String(row[2] || '').trim()
            const pKey = String(row[3] || '').trim()
            const yw = parseEpiYearWeek(label, key)
            if (!yw) continue
            const code = matchDiseaseCode(pKey, pLabel)
            parsed.push({
              year: yw.year,
              week: yw.week,
              diseaseKey: code,
              diseaseName: pLabel || code,
              laporan: Number(row[4] || 0),
              kasus: Number(row[5] || 0),
              kematian: Number(row[6] || 0),
            })
          }

          for (const row of distRes?.data || []) {
            const wLabel = String(row[0] || '').trim()
            const wKey = String(row[1] || '').trim()
            if (!wLabel || wLabel === '(Tidak diketahui)' || wLabel === '(Belum diisi)') continue
            distParsed.push({
              key: wKey || wLabel,
              label: wLabel,
              laporan: Number(row[4] || 0),
              kasus: Number(row[5] || 0),
              kematian: Number(row[6] || 0),
            })
          }
        }

        setRawPoints(parsed)
        setRawDistRows(distParsed)
      } catch (err: any) {
        setError(err?.message || 'Gagal memuat tren dan distribusi data IBS.')
      } finally {
        setLoading(false)
      }
    },
    [matchDiseaseCode, diseaseCatalog]
  )

  const handleApply = () => {
    if (draft.penyakit.length === 0) {
      setValidationMsg('Pilih minimal satu penyakit untuk menampilkan grafik tren IBS.')
      return
    }
    setValidationMsg(null)
    const normalized: IbsFilterState = {
      ...draft,
      provinsi: lockedProvId || draft.provinsi,
      kabkota: lockedKabId || draft.kabkota,
      sy: Math.min(draft.sy, draft.ey),
      ey: Math.max(draft.sy, draft.ey),
      sw: draft.sy === draft.ey ? Math.min(draft.sw, draft.ew) : draft.sw,
      ew: draft.sy === draft.ey ? Math.max(draft.sw, draft.ew) : draft.ew,
    }
    setDraft(normalized)
    setApplied(normalized)
    setAppliedPenyakitTouched(penyakitTouched)

    // Sync map drilldown state with applied filter province/kabkota
    const matchedProv = provinces.find((p) => p.value === normalized.provinsi)
    const matchedKab = kabkotaList.find((k) => k.value === normalized.kabkota)
    setMapDrillProvCode(
      matchedProv?.code ||
        (scope?.province_code ? scope.province_code.padStart(2, '0') : '')
    )
    setMapDrillKabCode(
      matchedKab?.code ||
        (scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : '')
    )

    executeQuery(normalized)
  }

  const handleReset = () => {
    setValidationMsg(null)
    setDraft({
      ...DEFAULT_FILTER,
      provinsi: lockedProvId,
      kabkota: lockedKabId,
    })
    setPenyakitTouched(false)
    setAppliedPenyakitTouched(false)
    if (!lockedProvId) setKabkotaList([])
    if (!lockedKabId) setKecamatanList([])
    setUnitList([])
    setApplied(null)
    setRawPoints([])
    setRawDistRows([])
    setError(null)
    setMapDrillProvCode(scope?.province_code ? scope.province_code.padStart(2, '0') : '')
    setMapDrillKabCode(
      scope?.kemendagri_code ? scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0') : ''
    )
  }

  // Sync account-locked region scope to map drilldown
  useEffect(() => {
    if (scope?.province_code) {
      setMapDrillProvCode(scope.province_code.padStart(2, '0'))
    }
    if (scope?.kemendagri_code) {
      setMapDrillKabCode(scope.kemendagri_code.replace(/\D/g, '').padStart(4, '0'))
    }
  }, [scope?.province_code, scope?.kemendagri_code])

  // Load live IBS Spasial data for KPI Cards (with previous-period trend sparklines) & Map Layer
  const activeFilterForOverview = applied || {
    ...DEFAULT_FILTER,
    provinsi: lockedProvId,
    kabkota: lockedKabId,
  }

  const effectiveMapProvId = useMemo(() => {
    if (lockedProvId) return lockedProvId
    if (mapDrillProvCode) {
      const match = provinces.find((p) => p.code === mapDrillProvCode)
      if (match) return match.value
    }
    return activeFilterForOverview.provinsi || ''
  }, [lockedProvId, mapDrillProvCode, provinces, activeFilterForOverview.provinsi])

  const effectiveMapProvName = useMemo(() => {
    if (scope?.province_name && mapDrillProvCode === scope.province_code?.padStart(2, '0')) {
      return scope.province_name
    }
    if (mapDrillProvCode) {
      const match = provinces.find((p) => p.code === mapDrillProvCode)
      if (match) return match.label
    }
    if (effectiveMapProvId) {
      const match = provinces.find((p) => p.value === effectiveMapProvId)
      if (match) return match.label
    }
    return ''
  }, [scope?.province_name, scope?.province_code, mapDrillProvCode, provinces, effectiveMapProvId])

  useEffect(() => {
    let alive = true
    setSpasialLoading(true)
    const sy = Math.min(activeFilterForOverview.sy, activeFilterForOverview.ey)
    const ey = Math.max(activeFilterForOverview.sy, activeFilterForOverview.ey)
    const sw = sy === ey ? Math.min(activeFilterForOverview.sw, activeFilterForOverview.ew) : activeFilterForOverview.sw
    const ew = sy === ey ? Math.max(activeFilterForOverview.sw, activeFilterForOverview.ew) : activeFilterForOverview.ew

    const qs = new URLSearchParams({
      sumber: 'ibs',
      sy: String(sy),
      sw: String(sw),
      ey: String(ey),
      ew: String(ew),
    })
    if (effectiveMapProvId) qs.set('prov', effectiveMapProvId)
    if (activeFilterForOverview.kabkota) qs.set('kab', activeFilterForOverview.kabkota)
    if (activeFilterForOverview.kecamatan) qs.set('kec', activeFilterForOverview.kecamatan)
    if (activeFilterForOverview.kelompok !== '-') qs.set('kelompok', activeFilterForOverview.kelompok)
    if (applied && activeFilterForOverview.penyakit.length > 0) {
      qs.set('penyakit', activeFilterForOverview.penyakit.join(','))
    }

    peFetch<SpasialResp>(`/api/v1/analisa/spasial?${qs.toString()}`)
      .then((res) => {
        if (alive) setSpasialData(res || null)
      })
      .catch(() => {
        if (alive) setSpasialData(null)
      })
      .finally(() => {
        if (alive) setSpasialLoading(false)
      })

    return () => {
      alive = false
    }
  }, [
    applied,
    activeFilterForOverview.sy,
    activeFilterForOverview.ey,
    activeFilterForOverview.sw,
    activeFilterForOverview.ew,
    activeFilterForOverview.kabkota,
    activeFilterForOverview.kecamatan,
    activeFilterForOverview.kelompok,
    activeFilterForOverview.penyakit,
    effectiveMapProvId,
  ])

  const handleMapSelectProvCode = useCallback(
    (code: string) => {
      if (lockedProvId) return
      const padded = code ? code.padStart(2, '0') : ''
      setMapDrillProvCode(padded)
      setMapDrillKabCode('')
    },
    [lockedProvId]
  )

  const handleMapSelectKabCode = useCallback(
    (code: string) => {
      if (lockedKabId) return
      setMapDrillKabCode(code ? code.padStart(4, '0') : '')
    },
    [lockedKabId]
  )

  const handleMapResetNational = useCallback(() => {
    if (lockedProvId) return
    setMapDrillProvCode('')
    setMapDrillKabCode('')
  }, [lockedProvId])

  const activeAdvancedCount = useMemo(() => {
    let n = 0
    if (draft.kelompok !== '-') n += 1
    if (draft.kabkota && !lockedKabId) n += 1
    if (draft.kecamatan) n += 1
    if (draft.unit) n += 1
    if (draft.modeTahun !== DEFAULT_FILTER.modeTahun) n += 1
    if (draft.tipeGrafik !== DEFAULT_FILTER.tipeGrafik) n += 1
    if (draft.showDataLabel !== DEFAULT_FILTER.showDataLabel) n += 1
    return n
  }, [draft, lockedKabId])

  const overviewPeriodLabel = useMemo(() => {
    const sy = Math.min(activeFilterForOverview.sy, activeFilterForOverview.ey)
    const ey = Math.max(activeFilterForOverview.sy, activeFilterForOverview.ey)
    const sw = sy === ey ? Math.min(activeFilterForOverview.sw, activeFilterForOverview.ew) : activeFilterForOverview.sw
    const ew = sy === ey ? Math.max(activeFilterForOverview.sw, activeFilterForOverview.ew) : activeFilterForOverview.ew
    return sy === ey ? `M${sw}–M${ew} ${sy}` : `M${sw}/${sy}–M${ew}/${ey}`
  }, [activeFilterForOverview.sy, activeFilterForOverview.ey, activeFilterForOverview.sw, activeFilterForOverview.ew])

  const overviewDiseaseLabel = useMemo(() => {
    if (!applied) return 'Semua Penyakit IBS'
    const names = applied.penyakit.map(
      (code) => diseaseCatalog.find((d) => d.code === code)?.name || code
    )
    return formatDiseaseTitleList(names)
  }, [applied, diseaseCatalog])

  const overviewRegionLabel = useMemo(() => {
    if (scope?.kabkota_name) return `${scope.kabkota_name} (${scope.province_name})`
    if (effectiveMapProvName) return `Provinsi ${effectiveMapProvName}`
    return 'Nasional (38 Provinsi)'
  }, [scope?.kabkota_name, scope?.province_name, effectiveMapProvName])

  // Keep Tipe Grafik, Data Label, & Mode Tahun synchronized on already-applied view for smooth interactive inspection
  const activeModeTahun = applied ? draft.modeTahun : DEFAULT_FILTER.modeTahun
  const activeTipeGrafik = applied ? draft.tipeGrafik : DEFAULT_FILTER.tipeGrafik
  const activeShowLabel = applied ? draft.showDataLabel : DEFAULT_FILTER.showDataLabel

  const chartModel = useMemo(() => {
    if (!applied) return null
    const selectedCodes = applied.penyakit
    const sy = Math.min(applied.sy, applied.ey)
    const ey = Math.max(applied.sy, applied.ey)
    const sw = sy === ey ? Math.min(applied.sw, applied.ew) : applied.sw
    const ew = sy === ey ? Math.max(applied.sw, applied.ew) : applied.ew

    // Bucket sums indexed cleanly by diseaseCode + year + week
    const lookup = new Map<string, number>()
    let totalKasusAll = 0
    let totalKematianAll = 0
    let totalLaporanAll = 0

    for (const pt of rawPoints) {
      if (selectedCodes.length > 0 && !selectedCodes.includes(pt.diseaseKey)) continue
      const bKey = `${pt.diseaseKey}|${pt.year}|${pt.week}`
      lookup.set(bKey, (lookup.get(bKey) || 0) + pt.kasus)
      totalKasusAll += pt.kasus
      totalKematianAll += pt.kematian
      totalLaporanAll += pt.laporan
    }

    const resolveName = (code: string) =>
      diseaseCatalog.find((d) => d.code === code)?.name || code

    const years: number[] = []
    for (let y = sy; y <= ey; y += 1) years.push(y)

    const seriesDefs: ChartSeriesDef[] = []
    const rows: Record<string, string | number>[] = []

    if (activeModeTahun === 'perbandingan') {
      const wStart = sy === ey ? sw : 1
      const maxYearWeeks = Math.max(...years.map((y) => getWeeksInYear(y)))
      const wEnd = sy === ey ? ew : Math.min(maxYearWeeks, Math.max(sw, ew))

      let idx = 0
      for (const code of selectedCodes) {
        const dName = resolveName(code)
        for (const y of years) {
          const dataKey = `s_${code}_${y}`
          const sName = selectedCodes.length === 1 ? `Tahun ${y}` : `${dName} (${y})`
          let sTotal = 0
          for (let w = wStart; w <= wEnd; w += 1) {
            sTotal += lookup.get(`${code}|${y}|${w}`) || 0
          }
          seriesDefs.push({
            dataKey,
            name: sName,
            color: resolveSatusehatChartHex(idx),
            totalKasus: sTotal,
          })
          idx += 1
        }
      }

      for (let w = wStart; w <= wEnd; w += 1) {
        const row: Record<string, string | number> = {
          label: `M${w}`,
        }
        for (const code of selectedCodes) {
          for (const y of years) {
            row[`s_${code}_${y}`] = lookup.get(`${code}|${y}|${w}`) || 0
          }
        }
        rows.push(row)
      }
    } else {
      const slots = buildWeekSlots(sy, sw, ey, ew)
      selectedCodes.forEach((code, idx) => {
        const dName = resolveName(code)
        const dataKey = `s_${code}`
        let sTotal = 0
        for (const sl of slots) {
          sTotal += lookup.get(`${code}|${sl.year}|${sl.week}`) || 0
        }
        seriesDefs.push({
          dataKey,
          name: dName,
          color: resolveSatusehatChartHex(idx),
          totalKasus: sTotal,
        })
      })

      for (const sl of slots) {
        const row: Record<string, string | number> = {
          label: sl.label,
        }
        for (const code of selectedCodes) {
          row[`s_${code}`] = lookup.get(`${code}|${sl.year}|${sl.week}`) || 0
        }
        rows.push(row)
      }
    }

    const provName = provinces.find((p) => p.value === applied.provinsi)?.label || ''
    const kabName = kabkotaList.find((k) => k.value === applied.kabkota)?.label || ''
    const kecName = kecamatanList.find((k) => k.value === applied.kecamatan)?.label || applied.kecamatan
    const unitName = unitList.find((u) => u.value === applied.unit)?.label || applied.unit

    const regionParts = [provName, kabName, kecName, unitName].filter(Boolean)
    const regionTitle = regionParts.length > 0 ? regionParts.join(' - ') : 'Nasional (Semua Wilayah)'
    const diseaseTitle = formatDiseaseTitleList(selectedCodes.map(resolveName))
    const chartTitle = `Tren ${diseaseTitle} di Daerah ${regionTitle} pada Tahun ${sy} s.d ${ey} & minggu ${sw} s.d ${ew}`

    const distSorted: DistribusiRow[] = [...rawDistRows]
      .sort((a, b) => b.kasus - a.kasus || a.label.localeCompare(b.label, 'id'))
      .map((item, idx) => ({
        ...item,
        rank: idx + 1,
        isTop3: idx < 3 && item.kasus > 0,
      }))
    const distTotalKasus = distSorted.reduce((acc, r) => acc + r.kasus, 0)
    const distLevelLabel = applied.unit
      ? `Penyakit pada ${unitName}`
      : applied.kecamatan
      ? `Unit Pelapor di ${kecName}`
      : applied.kabkota
      ? `Kecamatan di ${kabName}`
      : applied.provinsi
      ? `Kab/Kota di ${provName}`
      : 'Provinsi (Nasional)'
    const distTitle = `Distribusi 3 Besar kasus ${diseaseTitle}${
      regionParts.length > 0 ? ` di Daerah ${regionTitle}` : ''
    } pada Tahun ${sy} Minggu ${sw} - ${sy} s.d Minggu ${ew} - ${ey}`

    return {
      chartTitle,
      seriesDefs,
      rows,
      totalKasusAll,
      totalKematianAll,
      totalLaporanAll,
      regionTitle,
      distTitle,
      distLevelLabel,
      distRows: distSorted,
      distTotalKasus,
      distTop3: distSorted.filter((r) => r.isTop3),
    }
  }, [
    applied,
    activeModeTahun,
    rawPoints,
    rawDistRows,
    diseaseCatalog,
    provinces,
    kabkotaList,
    kecamatanList,
    unitList,
  ])

  const showLabels = activeShowLabel === 'ya'
  const rotateXAxis = (chartModel?.rows.length || 0) > 16

  return (
    <div className="space-y-6" data-testid="dashboard-ibs-view">
      {/* Filter Card — Compact & Collapsible (Default Terbuka) — SATUSEHAT Design System */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        size="sm"
        className="bg-white"
        headerBorder={filterOpen}
        bodyStyle={filterOpen ? { padding: '14px 16px' } : { display: 'none' }}
        data-testid="ibs-filter-card"
        title={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  Filter Dashboard IBS
                </TtdkText>
                {!filterOpen && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                      {overviewPeriodLabel}
                    </TtdkBadge>
                    <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                      {draft.penyakit.length} penyakit
                    </TtdkBadge>
                    {activeAdvancedCount > 0 && (
                      <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                        +{activeAdvancedCount} filter lanjutan
                      </TtdkBadge>
                    )}
                  </div>
                )}
              </div>
              <p className="truncate text-xs font-normal text-[#62686f]">
                Filter ringkas penyakit, wilayah, dan rentang minggu epidemiologi IBS.
              </p>
            </div>
          </div>
        }
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={() => setFilterOpen((v) => !v)}
              aria-expanded={filterOpen}
              iconLeft={
                filterOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
              data-testid="ibs-toggle-filter-btn"
            >
              {filterOpen ? 'Sembunyikan Filter' : 'Buka Filter'}
            </TtdkButton>
            {filterOpen && (
              <>
                <TtdkButton
                  type="button"
                  variant="neutral"
                  appearance="outline"
                  size="sm"
                  rounded="md"
                  onClick={handleReset}
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                  data-testid="ibs-reset-btn"
                >
                  Reset
                </TtdkButton>
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="solid"
                  size="sm"
                  rounded="md"
                  loading={loading}
                  onClick={handleApply}
                  iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                  data-testid="ibs-apply-btn"
                >
                  Proses
                </TtdkButton>
              </>
            )}
          </div>
        }
      >
        {filterOpen && (
          <div className="space-y-3.5" data-testid="ibs-filter-body">
            {validationMsg && (
              <TtdkAlert variant="warning" appearance="soft" title="Filter belum lengkap">
                {validationMsg}
              </TtdkAlert>
            )}

            {/* Compact Primary Row: 4 Core Inputs Only */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <TtdkSelectbox
                  label="Penyakit"
                  multiple
                  searchable
                  clearable
                  block
                  size="sm"
                  rounded="md"
                  placeholder="Pilih penyakit IBS..."
                  searchPlaceholder="Cari nama penyakit..."
                  applyText="Terapkan"
                  resetText="Kosongkan"
                  options={diseaseOptions}
                  value={draft.penyakit}
                  onChange={(vals: any) => {
                    const arr = Array.isArray(vals) ? vals.map(String) : []
                    setDraft((prev) => ({ ...prev, penyakit: arr }))
                    setPenyakitTouched(true)
                    if (arr.length > 0) setValidationMsg(null)
                  }}
                />
              </div>

              <div>
                <TtdkSelectbox
                  label="Provinsi"
                  searchable
                  clearable={!lockedProvId}
                  disabled={Boolean(lockedProvId)}
                  block
                  size="sm"
                  rounded="md"
                  loading={geoLoading.prov}
                  placeholder="Semua Provinsi"
                  searchPlaceholder="Cari provinsi..."
                  options={
                    lockedProvId && !provinces.some((p) => p.value === lockedProvId) && scope?.province_name
                      ? [{ value: lockedProvId, code: scope.province_code, label: scope.province_name }, ...provinces]
                      : provinces
                  }
                  value={draft.provinsi}
                  onChange={(val: any) => {
                    if (lockedProvId) return
                    const nextProv = String(val || '')
                    setDraft((prev) => ({
                      ...prev,
                      provinsi: nextProv,
                      kabkota: '',
                      kecamatan: '',
                      unit: '',
                    }))
                  }}
                />
              </div>

              {/* Compact Tahun (Date Range Year) */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Rentang Tahun
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="flex min-w-0 flex-1 items-center gap-1">
                    <div className="min-w-0 flex-1">
                      <TtdkSelectbox
                        size="sm"
                        rounded="md"
                        block
                        aria-label="Tahun Awal"
                        options={yearOptions}
                        value={String(draft.sy)}
                        onChange={(v: any) => {
                          const sy = Number(v) || 2026
                          setDraft((prev) => {
                            const ey = Math.max(prev.ey, sy)
                            const maxEw = getWeeksInYear(ey)
                            return { ...prev, sy, ey, ew: Math.min(prev.ew, maxEw) }
                          })
                        }}
                      />
                    </div>
                    <TtdkPopover
                      open={yearStartPopOpen}
                      onOpenChange={setYearStartPopOpen}
                      arrow
                      content={{ side: 'bottom', align: 'start', sideOffset: 6 }}
                      panel={
                        <div className="p-2">
                          <TtdkCalendar
                            viewMode="year"
                            year={draft.sy}
                            onYearChange={(_m, y) => {
                              setDraft((prev) => ({
                                ...prev,
                                sy: y,
                                ey: Math.max(prev.ey, y),
                              }))
                              setYearStartPopOpen(false)
                            }}
                          />
                        </div>
                      }
                    >
                      <TtdkButton
                        type="button"
                        variant="neutral"
                        appearance="outline"
                        size="sm"
                        rounded="md"
                        aria-label="Kalender Tahun Awal"
                        title="Pilih Tahun Awal"
                        style={{ width: '36px', minWidth: '36px', height: '36px', padding: 0 }}
                      >
                        <CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />
                      </TtdkButton>
                    </TtdkPopover>
                  </div>

                  <span className="shrink-0 text-[11px] font-semibold text-[#62686f]">s.d.</span>

                  <div className="flex min-w-0 flex-1 items-center gap-1">
                    <div className="min-w-0 flex-1">
                      <TtdkSelectbox
                        size="sm"
                        rounded="md"
                        block
                        aria-label="Tahun Akhir"
                        options={yearEndOptions}
                        value={String(draft.ey)}
                        onChange={(v: any) => {
                          const ey = Math.max(draft.sy, Number(v) || draft.sy)
                          setDraft((prev) => ({
                            ...prev,
                            ey,
                            ew: prev.sy === ey ? Math.max(prev.sw, prev.ew) : prev.ew,
                          }))
                        }}
                      />
                    </div>
                    <TtdkPopover
                      open={yearEndPopOpen}
                      onOpenChange={setYearEndPopOpen}
                      arrow
                      content={{ side: 'bottom', align: 'end', sideOffset: 6 }}
                      panel={
                        <div className="p-2">
                          <TtdkCalendar
                            viewMode="year"
                            year={draft.ey}
                            onYearChange={(_m, y) => {
                              const ey = Math.max(draft.sy, y)
                              setDraft((prev) => ({
                                ...prev,
                                ey,
                                ew: prev.sy === ey ? Math.max(prev.sw, prev.ew) : prev.ew,
                              }))
                              setYearEndPopOpen(false)
                            }}
                          />
                        </div>
                      }
                    >
                      <TtdkButton
                        type="button"
                        variant="neutral"
                        appearance="outline"
                        size="sm"
                        rounded="md"
                        aria-label="Kalender Tahun Akhir"
                        title="Pilih Tahun Akhir"
                        style={{ width: '36px', minWidth: '36px', height: '36px', padding: 0 }}
                      >
                        <CalendarIcon className="h-3.5 w-3.5 text-[#62686f]" aria-hidden="true" />
                      </TtdkButton>
                    </TtdkPopover>
                  </div>
                </div>
              </div>

              {/* Compact Minggu (Date Range Week) */}
              <div className="space-y-1">
                <label className="block text-[12px] font-semibold text-[#141313]">
                  Rentang Minggu Epidemiologi
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="min-w-0 flex-1">
                    <TtdkSelectbox
                      searchable
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Minggu Awal"
                      searchPlaceholder="Cari minggu..."
                      options={weekStartOptions}
                      value={String(draft.sw)}
                      onChange={(v: any) => {
                        const sw = Number(v) || 1
                        setDraft((prev) => ({
                          ...prev,
                          sw,
                          ew: prev.sy === prev.ey ? Math.max(prev.ew, sw) : prev.ew,
                        }))
                      }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-[#62686f]">s.d.</span>
                  <div className="min-w-0 flex-1">
                    <TtdkSelectbox
                      searchable
                      size="sm"
                      rounded="md"
                      block
                      aria-label="Minggu Akhir"
                      searchPlaceholder="Cari minggu..."
                      options={weekEndOptions}
                      value={String(draft.ew)}
                      onChange={(v: any) => {
                        const ew = Number(v) || draft.ew
                        setDraft((prev) => ({
                          ...prev,
                          ew: prev.sy === prev.ey ? Math.max(prev.sw, ew) : ew,
                        }))
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Filter Disclosure Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f1f2f3] pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <TtdkButton
                  type="button"
                  variant="primary"
                  appearance="ghost"
                  size="sm"
                  rounded="md"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  aria-expanded={showMoreFilters}
                  iconLeft={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
                  iconRight={
                    showMoreFilters ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )
                  }
                  data-testid="ibs-more-filters-btn"
                >
                  {showMoreFilters ? 'Sembunyikan Filter Lanjutan' : 'Tampilkan Filter Lanjutan'}
                </TtdkButton>
                {activeAdvancedCount > 0 && (
                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                    {activeAdvancedCount} filter lanjutan aktif
                  </TtdkBadge>
                )}
              </div>

              <span className="text-[11px] text-[#62686f]">
                {showMoreFilters
                  ? 'Atur kelompok fasyankes, detail wilayah, unit pelapor, serta preferensi grafik.'
                  : 'Butuh filter lebih detail? Klik untuk membuka Kelompok, Kab/Kota, Kecamatan, Unit Pelapor & Opsi Grafik.'}
              </span>
            </div>

            {/* Collapsible Advanced Filters Section */}
            {showMoreFilters && (
              <div
                className="space-y-3.5 rounded-xl border border-[#e4e5e7] bg-[#f7f8f9] p-3.5"
                data-testid="ibs-advanced-filters"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <TtdkSelectbox
                      label="Kelompok"
                      size="sm"
                      rounded="md"
                      block
                      options={KELOMPOK_OPTIONS}
                      value={draft.kelompok}
                      onChange={(val: any) => {
                        const nextKel = (String(val || '-') as KelompokValue) || '-'
                        setDraft((prev) => ({
                          ...prev,
                          kelompok: KELOMPOK_OPTIONS.some((o) => o.value === nextKel) ? nextKel : '-',
                        }))
                      }}
                    />
                  </div>

                  <div>
                    <TtdkSelectbox
                      label="Kab/Kota"
                      searchable
                      clearable={!lockedKabId}
                      block
                      size="sm"
                      rounded="md"
                      loading={geoLoading.kab}
                      disabled={!draft.provinsi || Boolean(lockedKabId)}
                      placeholder={draft.provinsi ? 'Semua Kab/Kota' : 'Pilih Provinsi dahulu'}
                      searchPlaceholder="Cari kab/kota..."
                      options={
                        lockedKabId && !kabkotaList.some((k) => k.value === lockedKabId) && scope?.kabkota_name
                          ? [{ value: lockedKabId, code: scope.kemendagri_code?.replace(/\D/g, ''), label: scope.kabkota_name }, ...kabkotaList]
                          : kabkotaList
                      }
                      value={draft.kabkota}
                      onChange={(val: any) => {
                        if (lockedKabId) return
                        const nextKab = String(val || '')
                        setDraft((prev) => ({
                          ...prev,
                          kabkota: nextKab,
                          kecamatan: '',
                          unit: '',
                        }))
                      }}
                    />
                  </div>

                  <div>
                    <TtdkSelectbox
                      label="Kecamatan"
                      searchable
                      clearable
                      block
                      size="sm"
                      rounded="md"
                      loading={geoLoading.kec}
                      disabled={!draft.kabkota}
                      placeholder={draft.kabkota ? 'Semua Kecamatan' : 'Pilih Kab/Kota dahulu'}
                      searchPlaceholder="Cari kecamatan..."
                      options={kecamatanList}
                      value={draft.kecamatan}
                      onChange={(val: any) => {
                        const nextKec = String(val || '')
                        setDraft((prev) => ({
                          ...prev,
                          kecamatan: nextKec,
                          unit: '',
                        }))
                      }}
                    />
                  </div>

                  <div>
                    <TtdkSelectbox
                      label="Unit Pelapor"
                      searchable
                      clearable
                      block
                      size="sm"
                      rounded="md"
                      loading={geoLoading.unit}
                      disabled={!draft.provinsi && !draft.kabkota && !draft.kecamatan}
                      placeholder={
                        draft.provinsi || draft.kabkota || draft.kecamatan
                          ? 'Semua Unit Pelapor'
                          : 'Pilih wilayah dahulu'
                      }
                      searchPlaceholder="Cari unit pelapor..."
                      options={unitList}
                      value={draft.unit}
                      onChange={(val: any) => {
                        setDraft((prev) => ({ ...prev, unit: String(val || '') }))
                      }}
                    />
                  </div>
                </div>

                {/* Radio Groups — Mode Tahun, Tipe Grafik, Tampilkan Data Label */}
                <div className="grid grid-cols-1 gap-3.5 border-t border-[#e4e5e7] pt-3 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-[#141313]">Mode Periode Tahun</div>
                    <div className="flex flex-wrap items-center gap-4">
                      <TtdkRadio
                        name="ibs-mode-tahun"
                        value="perbandingan"
                        label="Perbandingan Tahun"
                        size="sm"
                        variant="primary"
                        checked={draft.modeTahun === 'perbandingan'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, modeTahun: 'perbandingan' }))
                        }}
                      />
                      <TtdkRadio
                        name="ibs-mode-tahun"
                        value="periode"
                        label="Periode"
                        size="sm"
                        variant="primary"
                        checked={draft.modeTahun === 'periode'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, modeTahun: 'periode' }))
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-[#141313]">Tipe Grafik</div>
                    <div className="flex flex-wrap items-center gap-4">
                      <TtdkRadio
                        name="ibs-tipe-grafik"
                        value="line"
                        label="Line"
                        size="sm"
                        variant="primary"
                        checked={draft.tipeGrafik === 'line'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, tipeGrafik: 'line' }))
                        }}
                      />
                      <TtdkRadio
                        name="ibs-tipe-grafik"
                        value="column"
                        label="Column"
                        size="sm"
                        variant="primary"
                        checked={draft.tipeGrafik === 'column'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, tipeGrafik: 'column' }))
                        }}
                      />
                      <TtdkRadio
                        name="ibs-tipe-grafik"
                        value="bar"
                        label="Bar"
                        size="sm"
                        variant="primary"
                        checked={draft.tipeGrafik === 'bar'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, tipeGrafik: 'bar' }))
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-[#141313]">Tampilkan Data Label</div>
                    <div className="flex flex-wrap items-center gap-4">
                      <TtdkRadio
                        name="ibs-data-label"
                        value="ya"
                        label="Ya"
                        size="sm"
                        variant="primary"
                        checked={draft.showDataLabel === 'ya'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, showDataLabel: 'ya' }))
                        }}
                      />
                      <TtdkRadio
                        name="ibs-data-label"
                        value="tidak"
                        label="Tidak"
                        size="sm"
                        variant="primary"
                        checked={draft.showDataLabel === 'tidak'}
                        onChange={(checked) => {
                          if (checked) setDraft((prev) => ({ ...prev, showDataLabel: 'tidak' }))
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </TtdkCard>

      {/* Bagian 2: KPI Cards IBS dengan Indikator Kenaikan / Penurunan & Sparkline */}
      <IbsKpiCards
        spasialData={spasialData}
        loading={spasialLoading}
        periodLabel={overviewPeriodLabel}
        regionLabel={overviewRegionLabel}
      />

      {/* Bagian 3: Peta Sebaran & Pengaturan Layer IBS (Sama dengan Dashboard SKDR & Pemetaan Risiko) */}
      <IbsMapSection
        spasialData={spasialData}
        loading={spasialLoading}
        selectedProvCode={mapDrillProvCode}
        selectedKabCode={mapDrillKabCode}
        selectedProvName={effectiveMapProvName}
        lockedProv={Boolean(lockedProvId)}
        periodLabel={overviewPeriodLabel}
        diseaseSummaryLabel={overviewDiseaseLabel}
        onSelectProvinceCode={handleMapSelectProvCode}
        onSelectKabkotaCode={handleMapSelectKabCode}
        onResetNational={handleMapResetNational}
      />

      {/* Hasil Visualisasi Tren & Distribusi IBS */}
      {!applied ? (
        <div className="space-y-6" data-testid="ibs-before-apply">
          <TtdkCard variant="bordered" rounded="md" size="sm" className="bg-[#f8fbfb] border-[#d6eeee]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                  <Activity className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
                    Siap Menampilkan Grafik Perbandingan Tren &amp; Distribusi 3 Besar
                  </TtdkText>
                  <p className="text-xs text-[#62686f]">
                    Atur filter penyakit, kelompok, wilayah, serta rentang tahun &amp; minggu di atas lalu klik <strong>Proses</strong>.
                  </p>
                </div>
              </div>
              <TtdkButton
                type="button"
                variant="primary"
                appearance="solid"
                size="sm"
                rounded="md"
                onClick={handleApply}
                iconLeft={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Proses Filter Sekarang
              </TtdkButton>
            </div>
          </TtdkCard>

          <IbsDiseaseTrendGrid
            filter={{
              ...DEFAULT_FILTER,
              provinsi: lockedProvId,
              kabkota: lockedKabId,
            }}
            filterApplied={false}
            penyakitTouched={false}
            scope={scope}
            provinces={provinces}
            kabkotaList={kabkotaList}
            diseaseCatalog={diseaseCatalog}
            matchDiseaseCode={matchDiseaseCode}
            parseEpiYearWeek={parseEpiYearWeek}
            normText={normText}
          />
        </div>
      ) : (
        <div className="space-y-6">
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          data-testid="ibs-tren-card"
          title={
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
                {activeTipeGrafik === 'line' ? (
                  <LineChartIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
                  {chartModel?.chartTitle || 'Tren Kasus IBS'}
                </TtdkText>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#62686f]">
                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                    <CheckCircle2 className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Total Kasus: {(chartModel?.totalKasusAll ?? 0).toLocaleString('id-ID')}
                  </TtdkBadge>
                  <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                    Mode: {activeModeTahun === 'perbandingan' ? 'Perbandingan Tahun' : 'Periode'}
                  </TtdkBadge>
                  <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                    Grafik: {activeTipeGrafik === 'line' ? 'Line' : activeTipeGrafik === 'column' ? 'Column' : 'Bar'}
                  </TtdkBadge>
                  {applied.kelompok !== '-' && (
                    <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                      Kelompok: {applied.kelompok}
                    </TtdkBadge>
                  )}
                </div>
              </div>
            </div>
          }
        >
          {loading ? (
            <SkeletonChart />
          ) : error ? (
            <ErrorState message={error} onRetry={handleApply} />
          ) : !chartModel || chartModel.rows.length === 0 ? (
            <SatusehatEmpty
              icon={<BarChart3 className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
              title="Tidak ada minggu pada rentang yang dipilih"
              description="Sesuaikan kembali rentang tahun dan minggu pada filter di atas, lalu tekan Proses."
            />
          ) : (
            <div className="space-y-4">
              {activeTipeGrafik === 'bar' ? (
                <div
                  className="w-full overflow-y-auto"
                  style={{ maxHeight: 560 }}
                >
                  <div
                    style={{
                      height: Math.max(400, chartModel.rows.length * 26 + 60),
                      width: '100%',
                    }}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartModel.rows}
                        layout="vertical"
                        margin={{ top: 12, right: 36, left: 16, bottom: 16 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={RECHARTS_AXIS_TICK}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={84}
                          tick={RECHARTS_AXIS_TICK}
                        />
                        <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                        {chartModel.seriesDefs.map((series) => (
                          <Bar
                            key={series.dataKey}
                            dataKey={series.dataKey}
                            name={series.name}
                            fill={series.color}
                            radius={[0, 4, 4, 0]}
                            barSize={Math.max(10, Math.min(22, Math.floor(24 / chartModel.seriesDefs.length)))}
                          >
                            {showLabels && (
                              <LabelList
                                dataKey={series.dataKey}
                                position="right"
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  fill: SATUSEHAT_SEMANTIC.textPrimary,
                                }}
                              />
                            )}
                          </Bar>
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : activeTipeGrafik === 'column' ? (
                <div className="h-[440px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartModel.rows}
                      margin={{
                        top: 24,
                        right: 20,
                        left: 4,
                        bottom: rotateXAxis ? 68 : 24,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                      <XAxis
                        dataKey="label"
                        interval={0}
                        angle={rotateXAxis ? -90 : 0}
                        textAnchor={rotateXAxis ? 'end' : 'middle'}
                        height={rotateXAxis ? 74 : 32}
                        tick={{ fontSize: 10, fill: '#62686f' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={RECHARTS_AXIS_TICK}
                      />
                      <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                      {chartModel.seriesDefs.map((series) => (
                        <Bar
                          key={series.dataKey}
                          dataKey={series.dataKey}
                          name={series.name}
                          fill={series.color}
                          radius={[4, 4, 0, 0]}
                          maxBarSize={32}
                        >
                          {showLabels && (
                            <LabelList
                              dataKey={series.dataKey}
                              position="top"
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                fill: SATUSEHAT_SEMANTIC.textPrimary,
                              }}
                            />
                          )}
                        </Bar>
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[440px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartModel.rows}
                      margin={{
                        top: 24,
                        right: 20,
                        left: 4,
                        bottom: rotateXAxis ? 68 : 24,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                      <XAxis
                        dataKey="label"
                        interval={0}
                        angle={rotateXAxis ? -90 : 0}
                        textAnchor={rotateXAxis ? 'end' : 'middle'}
                        height={rotateXAxis ? 74 : 32}
                        tick={{ fontSize: 10, fill: '#62686f' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={RECHARTS_AXIS_TICK}
                      />
                      <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                      {chartModel.seriesDefs.map((series) => (
                        <Line
                          key={series.dataKey}
                          type="monotone"
                          dataKey={series.dataKey}
                          name={series.name}
                          stroke={series.color}
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: series.color, strokeWidth: 0 }}
                          activeDot={{ r: 5 }}
                        >
                          {showLabels && (
                            <LabelList
                              dataKey={series.dataKey}
                              position="top"
                              offset={6}
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                fill: SATUSEHAT_SEMANTIC.textPrimary,
                              }}
                            />
                          )}
                        </Line>
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Compact Per-Series Breakdown Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e5e7] pt-3 text-xs text-[#62686f]">
                <div className="flex flex-wrap items-center gap-3">
                  {chartModel.seriesDefs.map((s) => (
                    <span key={s.dataKey} className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-semibold text-[#141313]">{s.name}:</span>
                      <span className="tabular-nums">{s.totalKasus.toLocaleString('id-ID')} kasus</span>
                    </span>
                  ))}
                </div>
                <span className="text-[11px] text-[#62686f]">
                  Sumber: Laporan Agregat IBS (SKDR)
                </span>
              </div>
            </div>
          )}
        </TtdkCard>

        {/* Chart 2: Distribusi 3 Besar */}
        <TtdkCard
          variant="bordered"
          rounded="md"
          size="md"
          className="bg-white"
          headerBorder
          data-testid="ibs-distribusi-card"
          title={
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f4f8d4] text-[#0d6b67]">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
                  {chartModel?.distTitle || 'Distribusi Kasus IBS'}
                </TtdkText>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#62686f]">
                  <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                    <CheckCircle2 className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Total Distribusi: {(chartModel?.distTotalKasus ?? 0).toLocaleString('id-ID')} kasus
                  </TtdkBadge>
                  <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                    Agregasi: {chartModel?.distLevelLabel}
                  </TtdkBadge>
                  {chartModel && chartModel.distTop3.length > 0 && (
                    <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                      3 Besar: {chartModel.distTop3.map((r) => r.label).join(', ')}
                    </TtdkBadge>
                  )}
                </div>
              </div>
            </div>
          }
        >
          {loading ? (
            <SkeletonChart />
          ) : error ? (
            <ErrorState message={error} onRetry={handleApply} />
          ) : !chartModel || chartModel.distRows.length === 0 ? (
            <SatusehatEmpty
              icon={<BarChart3 className="h-5 w-5 text-[#62686f]" aria-hidden="true" />}
              title="Belum ada data distribusi pada filter terpilih"
              description="Sesuaikan kembali pilihan penyakit, wilayah, atau rentang minggu di atas lalu tekan Proses."
            />
          ) : (
            <div className="space-y-4">
              <div
                style={{
                  height: Math.max(280, chartModel.distRows.length * 26 + 56),
                  width: '100%',
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartModel.distRows}
                    layout="vertical"
                    margin={{ top: 10, right: 68, left: 12, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={RECHARTS_GRID_STROKE} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={RECHARTS_AXIS_TICK}
                      tickFormatter={(v) => Number(v || 0).toLocaleString('id-ID')}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={190}
                      interval={0}
                      tick={{ fontSize: 10, fill: '#62686f' }}
                    />
                    <Tooltip
                      contentStyle={RECHARTS_TOOLTIP_STYLE}
                      formatter={(val: unknown) => [
                        `${Number(val ?? 0).toLocaleString('id-ID')} kasus`,
                        'Jumlah Kasus',
                      ]}
                      labelFormatter={(label) => {
                        const row = chartModel.distRows.find((r) => r.label === String(label))
                        return row ? `#${row.rank} · ${row.label}${row.isTop3 ? ' (3 Besar)' : ''}` : String(label)
                      }}
                    />
                    <Bar
                      dataKey="kasus"
                      name="Jumlah Kasus"
                      radius={[0, 4, 4, 0]}
                      barSize={16}
                    >
                      {chartModel.distRows.map((entry) => (
                        <Cell
                          key={`dist-${entry.key}`}
                          fill={entry.isTop3 ? '#cbd81e' : '#c9cbc8'}
                        />
                      ))}
                      {showLabels && (
                        <LabelList
                          dataKey="kasus"
                          position="right"
                          formatter={(val: unknown) => Number(val ?? 0).toLocaleString('id-ID')}
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            fill: SATUSEHAT_SEMANTIC.textPrimary,
                          }}
                        />
                      )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e5e7] pt-3 text-xs text-[#62686f]">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-4 rounded-[3px] bg-[#cbd81e]" />
                    <span className="font-semibold text-[#141313]">3 Besar Kasus Tertinggi</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-4 rounded-[3px] bg-[#c9cbc8]" />
                    <span>Wilayah Lainnya</span>
                  </span>
                </div>
                <span className="text-[11px] text-[#62686f]">
                  Menampilkan {chartModel.distRows.length} {chartModel.distLevelLabel.toLowerCase()} · Diurutkan dari kasus tertinggi
                </span>
              </div>
            </div>
          )}
        </TtdkCard>

        <IbsDiseaseTrendGrid
          filter={applied}
          filterApplied={true}
          penyakitTouched={appliedPenyakitTouched}
          scope={scope}
          provinces={provinces}
          kabkotaList={kabkotaList}
          diseaseCatalog={diseaseCatalog}
          matchDiseaseCode={matchDiseaseCode}
          parseEpiYearWeek={parseEpiYearWeek}
          normText={normText}
        />
        </div>
      )}
    </div>
  )
}
