import type { UserRegionScope } from '@/lib/region-scope'
import { DKI_KABKOTA_META, JAKBAR_KECAMATAN_META } from '@/lib/region-scope'
import type {
  CfrCasesResp,
  CityOption,
  ClusterCurveResp,
  ClusterItem,
  DistrictOption,
  EbsSummaryResp,
  MapCountDict,
  MapCountListPoint,
  ReportingUnitOption,
  TimelinessResp,
  TrendRow,
  ZoonosisMetadata,
  ZoonosisSummaryResp,
} from '@/lib/zoonosis-new-api'

interface ZoonProvSeed {
  id: string
  kode: string
  nama: string
  lat: number
  lng: number
  ghpr: number
  rabies: number
  ai: number
  antraks: number
  lepto: number
}

const ZOON_PROVS: ZoonProvSeed[] = [
  { id: '1', kode: '11', nama: 'ACEH', lat: 4.6951, lng: 96.7494, ghpr: 188, rabies: 2, ai: 0, antraks: 0, lepto: 6 },
  { id: '2', kode: '51', nama: 'BALI', lat: -8.3405, lng: 115.092, ghpr: 8716, rabies: 14, ai: 1, antraks: 0, lepto: 18 },
  { id: '3', kode: '19', nama: 'BANGKA BELITUNG', lat: -2.7411, lng: 106.4406, ghpr: 35, rabies: 0, ai: 0, antraks: 0, lepto: 4 },
  { id: '4', kode: '36', nama: 'BANTEN', lat: -6.4058, lng: 106.064, ghpr: 311, rabies: 1, ai: 1, antraks: 0, lepto: 72 },
  { id: '5', kode: '17', nama: 'BENGKULU', lat: -3.7928, lng: 102.2608, ghpr: 51, rabies: 1, ai: 0, antraks: 0, lepto: 5 },
  { id: '6', kode: '75', nama: 'GORONTALO', lat: 0.6999, lng: 122.4467, ghpr: 235, rabies: 2, ai: 0, antraks: 1, lepto: 12 },
  { id: '7', kode: '31', nama: 'DKI JAKARTA', lat: -6.2088, lng: 106.8456, ghpr: 142, rabies: 0, ai: 1, antraks: 0, lepto: 94 },
  { id: '8', kode: '15', nama: 'JAMBI', lat: -1.6101, lng: 103.6131, ghpr: 107, rabies: 1, ai: 0, antraks: 0, lepto: 9 },
  { id: '9', kode: '32', nama: 'JAWA BARAT', lat: -6.9175, lng: 107.6191, ghpr: 1640, rabies: 4, ai: 2, antraks: 1, lepto: 182 },
  { id: '10', kode: '33', nama: 'JAWA TENGAH', lat: -7.151, lng: 110.1403, ghpr: 1185, rabies: 2, ai: 1, antraks: 4, lepto: 324 },
  { id: '11', kode: '35', nama: 'JAWA TIMUR', lat: -7.5361, lng: 112.2384, ghpr: 1490, rabies: 3, ai: 1, antraks: 3, lepto: 298 },
  { id: '12', kode: '34', nama: 'DI YOGYAKARTA', lat: -7.7956, lng: 110.3695, ghpr: 412, rabies: 0, ai: 0, antraks: 9, lepto: 168 },
  { id: '13', kode: '61', nama: 'KALIMANTAN BARAT', lat: -0.2788, lng: 111.4753, ghpr: 865, rabies: 4, ai: 0, antraks: 0, lepto: 14 },
  { id: '14', kode: '63', nama: 'KALIMANTAN SELATAN', lat: -3.0926, lng: 115.2838, ghpr: 218, rabies: 1, ai: 0, antraks: 0, lepto: 21 },
  { id: '15', kode: '62', nama: 'KALIMANTAN TENGAH', lat: -1.6815, lng: 113.3824, ghpr: 312, rabies: 2, ai: 0, antraks: 0, lepto: 11 },
  { id: '16', kode: '64', nama: 'KALIMANTAN TIMUR', lat: 0.5387, lng: 116.4194, ghpr: 446, rabies: 1, ai: 0, antraks: 0, lepto: 19 },
  { id: '17', kode: '65', nama: 'KALIMANTAN UTARA', lat: 3.0731, lng: 116.0414, ghpr: 94, rabies: 0, ai: 0, antraks: 0, lepto: 5 },
  { id: '18', kode: '21', nama: 'KEPULAUAN RIAU', lat: 3.9456, lng: 108.1429, ghpr: 82, rabies: 0, ai: 0, antraks: 0, lepto: 8 },
  { id: '19', kode: '18', nama: 'LAMPUNG', lat: -4.5586, lng: 105.4068, ghpr: 645, rabies: 2, ai: 0, antraks: 0, lepto: 34 },
  { id: '20', kode: '81', nama: 'MALUKU', lat: -3.2385, lng: 130.1453, ghpr: 386, rabies: 2, ai: 0, antraks: 0, lepto: 7 },
  { id: '21', kode: '82', nama: 'MALUKU UTARA', lat: 1.5709, lng: 127.8088, ghpr: 214, rabies: 1, ai: 0, antraks: 0, lepto: 4 },
  { id: '22', kode: '52', nama: 'NUSA TENGGARA BARAT', lat: -8.6529, lng: 117.3616, ghpr: 1290, rabies: 4, ai: 0, antraks: 1, lepto: 28 },
  { id: '23', kode: '53', nama: 'NUSA TENGGARA TIMUR', lat: -8.6574, lng: 121.0794, ghpr: 4210, rabies: 11, ai: 0, antraks: 2, lepto: 26 },
  { id: '24', kode: '91', nama: 'PAPUA', lat: -4.2699, lng: 138.0804, ghpr: 164, rabies: 0, ai: 0, antraks: 0, lepto: 11 },
  { id: '25', kode: '92', nama: 'PAPUA BARAT', lat: -1.3361, lng: 133.1747, ghpr: 88, rabies: 0, ai: 0, antraks: 0, lepto: 5 },
  { id: '26', kode: '14', nama: 'RIAU', lat: 0.2933, lng: 101.7068, ghpr: 520, rabies: 2, ai: 0, antraks: 0, lepto: 18 },
  { id: '27', kode: '76', nama: 'SULAWESI BARAT', lat: -2.8442, lng: 119.2321, ghpr: 318, rabies: 1, ai: 0, antraks: 0, lepto: 12 },
  { id: '28', kode: '73', nama: 'SULAWESI SELATAN', lat: -3.6688, lng: 119.9741, ghpr: 1945, rabies: 3, ai: 0, antraks: 3, lepto: 45 },
  { id: '29', kode: '72', nama: 'SULAWESI TENGAH', lat: -1.43, lng: 121.4456, ghpr: 678, rabies: 2, ai: 0, antraks: 0, lepto: 15 },
  { id: '30', kode: '74', nama: 'SULAWESI TENGGARA', lat: -4.1449, lng: 122.1746, ghpr: 540, rabies: 1, ai: 0, antraks: 0, lepto: 16 },
  { id: '31', kode: '71', nama: 'SULAWESI UTARA', lat: 0.6247, lng: 123.975, ghpr: 1820, rabies: 4, ai: 0, antraks: 0, lepto: 24 },
  { id: '32', kode: '13', nama: 'SUMATERA BARAT', lat: -0.7399, lng: 100.8, ghpr: 790, rabies: 2, ai: 0, antraks: 0, lepto: 22 },
  { id: '33', kode: '16', nama: 'SUMATERA SELATAN', lat: -3.3194, lng: 103.9144, ghpr: 468, rabies: 1, ai: 0, antraks: 0, lepto: 25 },
  { id: '34', kode: '12', nama: 'SUMATERA UTARA', lat: 2.1154, lng: 99.5451, ghpr: 1412, rabies: 4, ai: 0, antraks: 0, lepto: 32 },
]

function resolveScopeProvId(scope?: UserRegionScope | null): string | null {
  if (!scope?.province_name) return null
  const needle = scope.province_name.toLowerCase().replace(/^provinsi\s+/, '')
  const found = ZOON_PROVS.find(
    (p) =>
      p.nama.toLowerCase().includes(needle) ||
      needle.includes(p.nama.toLowerCase().replace(/^dki\s+/, '')),
  )
  return found ? found.id : null
}

function dateRatio(tgl1?: string | null, tgl2?: string | null): number {
  const from = tgl1 && /^\d{4}-\d{2}-\d{2}$/.test(tgl1) ? tgl1 : '2026-01-01'
  const to = tgl2 && /^\d{4}-\d{2}-\d{2}$/.test(tgl2) ? tgl2 : '2026-12-31'
  const d0 = new Date(`${from}T00:00:00Z`).getTime()
  const d1 = new Date(`${to}T00:00:00Z`).getTime()
  if (Number.isNaN(d0) || Number.isNaN(d1) || d1 < d0) return 1
  const days = Math.max(1, Math.round((d1 - d0) / 86400000) + 1)
  return Math.min(1, Math.max(0.08, days / 365))
}

function getPreviewCitiesForProv(idProp: string): CityOption[] {
  if (idProp === '7') {
    return DKI_KABKOTA_META.map((k) => ({ id: String(k.id), kota: k.name }))
  }
  const p = ZOON_PROVS.find((x) => x.id === idProp)
  const base = Number(idProp) * 10 || 100
  const nm = p?.nama || `PROVINSI ${idProp}`
  if (idProp === '2') {
    return [
      { id: '24', kota: 'KAB. BADUNG' },
      { id: '25', kota: 'KAB. BANGLI' },
      { id: '26', kota: 'KAB. BULELENG' },
      { id: '27', kota: 'KOTA DENPASAR' },
    ]
  }
  if (idProp === '12') {
    return [
      { id: '121', kota: 'KAB. GUNUNGKIDUL' },
      { id: '122', kota: 'KAB. SLEMAN' },
      { id: '123', kota: 'KAB. BANTUL' },
      { id: '124', kota: 'KOTA YOGYAKARTA' },
    ]
  }
  return [
    { id: String(base + 1), kota: `KOTA ${nm} PUSAT` },
    { id: String(base + 2), kota: `KAB. ${nm} UTARA` },
    { id: String(base + 3), kota: `KAB. ${nm} SELATAN` },
  ]
}

const PREVIEW_CLUSTERS: ClusterItem[] = [
  {
    id: '7',
    no_cluster: 'CLU-GHPR-2026-0001',
    nama_cluster: 'KLB GHPR Badung Selatan',
    id_penyakit: '8',
    nama_penyakit: 'GHPR / Rabies',
    id_prop: '2',
    id_kota: '24',
    kota: 'KAB. BADUNG',
    propinsi: 'BALI',
    status_cluster: 1,
    jumlah_terpapar: 186,
    tgl_mulai: '2026-02-14',
    tgl_selesai: null,
    tgl_pajanan_cluster: '2026-02-11',
    sumber_paparan: 'Anjing liar tidak tervaksinasi',
    lokasi_paparan: 'Kec. Kuta Selatan',
    lat: -8.7965,
    lng: 115.1767,
    kasus: 34,
    konfirmasi: 4,
    meninggal: 2,
    meninggal_semua: 2,
    kasus_terakhir: '2026-11-18',
    status_label: 'Aktif',
    ar: '18.3%',
    cfr: '5.9%',
  },
  {
    id: '8',
    no_cluster: 'CLU-ANT-2026-0002',
    nama_cluster: 'Klaster Antraks Gunungkidul',
    id_penyakit: '14',
    nama_penyakit: 'Antraks',
    id_prop: '12',
    id_kota: '121',
    kota: 'KAB. GUNUNGKIDUL',
    propinsi: 'DI YOGYAKARTA',
    status_cluster: 1,
    jumlah_terpapar: 92,
    tgl_mulai: '2026-04-06',
    tgl_selesai: null,
    tgl_pajanan_cluster: '2026-04-02',
    sumber_paparan: 'Pemotongan ternak sapi sakit (mbrandu)',
    lokasi_paparan: 'Kec. Semanu',
    lat: -7.9912,
    lng: 110.6485,
    kasus: 14,
    konfirmasi: 5,
    meninggal: 1,
    meninggal_semua: 1,
    kasus_terakhir: '2026-05-19',
    status_label: 'Pemantauan',
    ar: '15.2%',
    cfr: '7.1%',
  },
  {
    id: '9',
    no_cluster: 'CLU-LEP-2026-0003',
    nama_cluster: 'Klaster Leptospirosis Pascabanjir Jakarta Barat',
    id_penyakit: '26',
    nama_penyakit: 'Leptospirosis',
    id_prop: '7',
    id_kota: '158',
    kota: 'Kota Administrasi Jakarta Barat',
    propinsi: 'DKI JAKARTA',
    status_cluster: 1,
    jumlah_terpapar: 245,
    tgl_mulai: '2026-03-10',
    tgl_selesai: null,
    tgl_pajanan_cluster: '2026-03-04',
    sumber_paparan: 'Genangan banjir dan sanitasi lingkungan',
    lokasi_paparan: 'Kec. Cengkareng & Kalideres',
    lat: -6.1538,
    lng: 106.7279,
    kasus: 26,
    konfirmasi: 12,
    meninggal: 2,
    meninggal_semua: 2,
    kasus_terakhir: '2026-10-22',
    status_label: 'Aktif',
    ar: '10.6%',
    cfr: '7.7%',
  },
  {
    id: '10',
    no_cluster: 'CLU-LEP-2026-0004',
    nama_cluster: 'Klaster Leptospirosis Semarang Utara',
    id_penyakit: '26',
    nama_penyakit: 'Leptospirosis',
    id_prop: '10',
    id_kota: '101',
    kota: 'KOTA SEMARANG',
    propinsi: 'JAWA TENGAH',
    status_cluster: 2,
    jumlah_terpapar: 310,
    tgl_mulai: '2026-01-22',
    tgl_selesai: '2026-04-30',
    tgl_pajanan_cluster: '2026-01-18',
    sumber_paparan: 'Banjir rob kawasan pesisir',
    lokasi_paparan: 'Kec. Semarang Utara',
    lat: -6.9577,
    lng: 110.4158,
    kasus: 41,
    konfirmasi: 19,
    meninggal: 4,
    meninggal_semua: 4,
    kasus_terakhir: '2026-04-18',
    status_label: 'Selesai',
    ar: '13.2%',
    cfr: '9.8%',
  },
  {
    id: '11',
    no_cluster: 'CLU-RAB-2026-0005',
    nama_cluster: 'KLB Rabies Timor Tengah Selatan',
    id_penyakit: '8',
    nama_penyakit: 'GHPR / Rabies',
    id_prop: '23',
    id_kota: '231',
    kota: 'KAB. TIMOR TENGAH SELATAN',
    propinsi: 'NUSA TENGGARA TIMUR',
    status_cluster: 1,
    jumlah_terpapar: 152,
    tgl_mulai: '2026-05-05',
    tgl_selesai: null,
    tgl_pajanan_cluster: '2026-05-01',
    sumber_paparan: 'Gigitan HPR positif rabies',
    lokasi_paparan: 'Kec. Amanuban Barat',
    lat: -9.8655,
    lng: 124.2833,
    kasus: 29,
    konfirmasi: 7,
    meninggal: 5,
    meninggal_semua: 5,
    kasus_terakhir: '2026-11-29',
    status_label: 'Aktif',
    ar: '19.1%',
    cfr: '17.2%',
  },
]

function pctFmt(part: number, whole: number): string {
  if (!whole || whole <= 0) return '0,0%'
  return `${((part / whole) * 100).toFixed(1).replace('.', ',')}%`
}

export function getPreviewZoonosisNewPayload(
  subPath: string,
  params: URLSearchParams,
  scope?: UserRegionScope | null,
): unknown {
  const scopeProvId = resolveScopeProvId(scope)
  const reqProp = params.get('id_prop')
  const effProp = scopeProvId || (reqProp && reqProp !== '0' ? reqProp : '')
  const reqKota = params.get('id_kota')
  const effKota = scope?.kabkota_id
    ? String(scope.kabkota_id)
    : reqKota && reqKota !== '0'
    ? reqKota
    : ''
  const tgl1 = params.get('tgl1') || '2026-01-01'
  const tgl2 = params.get('tgl2') || '2026-12-31'
  const ratio = dateRatio(tgl1, tgl2) * (effKota ? 0.28 : 1)

  if (subPath === '/zoonosis-new/metadata') {
    const visibleProvs = scopeProvId
      ? ZOON_PROVS.filter((p) => p.id === scopeProvId)
      : ZOON_PROVS
    const meta: ZoonosisMetadata = {
      penyakit: {
        '8': { nama: 'GHPR / Rabies', singkat: 'GHPR', warna: 'danger', sheet: 'GHPR' },
        '11': { nama: 'Avian Influenza / Flu Burung', singkat: 'Flu Burung', warna: 'warning', sheet: 'AI' },
        '14': { nama: 'Antraks', singkat: 'Antraks', warna: 'secondary', sheet: 'ANTRAKS' },
        '26': { nama: 'Leptospirosis', singkat: 'Lepto', warna: 'info', sheet: 'LEPTO' },
      },
      list_prop: visibleProvs.map((p) => ({ id: p.id, propinsi: p.nama })),
      minggu_aktif: '49',
      tahun_aktif: '2026',
      minggu_list: Array.from({ length: 49 }, (_, i) => ({
        week: String(i + 1),
        week_year: '2026',
        tgl1: `2026-${String(Math.min(12, Math.floor(i / 4) + 1)).padStart(2, '0')}-01`,
        tgl2: `2026-${String(Math.min(12, Math.floor(i / 4) + 1)).padStart(2, '0')}-07`,
      })),
      level: scope?.level === 'kabkota' ? 2 : scope?.level === 'provinsi' ? 1 : 0,
      akun_wil: {
        kel_place: scope?.level === 'kabkota' ? 2 : scope?.level === 'provinsi' ? 1 : 0,
        id_prop: scopeProvId ? Number(scopeProvId) : 0,
        id_kota: scope?.kabkota_id || 0,
        id_kecamatan: 0,
        id_puskesmas: 0,
      },
    }
    return meta
  }

  if (subPath.startsWith('/zoonosis-new/cities/')) {
    const pid = subPath.split('/').pop() || effProp
    const list = getPreviewCitiesForProv(pid)
    return scope?.kabkota_id ? list.filter((c) => c.id === String(scope.kabkota_id)) : list
  }

  if (subPath.startsWith('/zoonosis-new/districts/')) {
    const kid = subPath.split('/').pop() || effKota
    if (kid === '158') {
      return JAKBAR_KECAMATAN_META.map((k, idx): DistrictOption => ({
        id: String(1580 + idx + 1),
        distrik: k.name,
      }))
    }
    return [
      { id: `${kid}1`, distrik: 'Kecamatan Pusat' },
      { id: `${kid}2`, distrik: 'Kecamatan Utara' },
      { id: `${kid}3`, distrik: 'Kecamatan Selatan' },
    ]
  }

  if (subPath.startsWith('/zoonosis-new/reporting-units/')) {
    const did = subPath.split('/').pop() || '1'
    const res: ReportingUnitOption[] = [
      { id: `${did}01`, puskesmas: 'Puskesmas Induk I' },
      { id: `${did}02`, puskesmas: 'Puskesmas Induk II' },
      { id: `${did}03`, puskesmas: 'RSUD Wilayah' },
    ]
    return res
  }

  const provSet = effProp ? ZOON_PROVS.filter((p) => p.id === effProp) : ZOON_PROVS
  const sumField = (fn: (p: ZoonProvSeed) => number) =>
    Math.round(provSet.reduce((acc, p) => acc + fn(p), 0) * ratio)

  const nGhpr = sumField((p) => p.ghpr)
  const nRabies = sumField((p) => p.rabies)
  const nAi = sumField((p) => p.ai)
  const nAntraks = sumField((p) => p.antraks)
  const nLepto = sumField((p) => p.lepto)

  if (subPath === '/zoonosis-new/summary') {
    const rabMgl = Math.max(0, Math.round(nRabies * 0.42))
    const ghprMgl = Math.max(0, Math.round(nGhpr * 0.0016))
    const antKonf = Math.max(0, Math.round(nAntraks * 0.36))
    const antMgl = Math.max(0, Math.round(antKonf * 0.14))
    const lepKonf = Math.max(0, Math.round(nLepto * 0.48))
    const lepMgl = Math.max(0, Math.round(lepKonf * 0.095))
    const lepLab = Math.max(0, Math.round(nLepto * 0.68))
    const antLab = Math.max(0, Math.round(nAntraks * 0.72))
    const aiLab = Math.max(0, Math.round(nAi * 0.85))

    const summary: ZoonosisSummaryResp = {
      '8_18': {
        total: nGhpr,
        ebs_linked: Math.max(0, nGhpr - 4),
        ebs_none: Math.min(4, nGhpr),
        konfirmasi: 0,
        meninggal: 0,
        meninggal_semua: ghprMgl,
        cfr_d: Math.round(nGhpr * 0.002),
        cfr_n: ghprMgl,
        akhir_unknown: Math.max(0, nGhpr - Math.round(nGhpr * 0.002)),
        st0: Math.max(0, nGhpr - 1),
        st1: Math.min(1, nGhpr),
        st2: 0,
        ghpr: nGhpr,
        rabies: 0,
        diperiksa_lab: 0,
        cfr: '-',
        cfr_pct: null,
        info: { nama: 'GHPR (Gigitan HPR)', singkat: 'GHPR', warna: 'danger' },
        ebs: {
          alert: Math.round(nGhpr * 0.98),
          terverifikasi: Math.round(nGhpr * 0.95),
          dalam_lingkup: Math.round(nGhpr * 0.97),
          investigasi: Math.round(nGhpr * 0.31),
          kasus: Math.round(nGhpr * 1.18),
          kematian: Math.max(0, Math.round(ghprMgl * 0.75)),
        },
        minggu_ini: Math.max(1, Math.round(nGhpr / 52)),
        minggu_no: '49',
      },
      '8_31': {
        total: nRabies,
        ebs_linked: nRabies,
        ebs_none: 0,
        konfirmasi: Math.round(nRabies * 0.38),
        meninggal: rabMgl,
        meninggal_semua: rabMgl,
        cfr_d: Math.max(rabMgl, Math.round(nRabies * 0.45)),
        cfr_n: rabMgl,
        akhir_unknown: Math.max(0, nRabies - Math.round(nRabies * 0.45)),
        st0: Math.round(nRabies * 0.35),
        st1: Math.round(nRabies * 0.27),
        st2: Math.round(nRabies * 0.38),
        ghpr: 0,
        rabies: nRabies,
        diperiksa_lab: Math.round(nRabies * 0.22),
        cfr: nRabies > 0 ? pctFmt(rabMgl, Math.max(1, Math.round(nRabies * 0.45))) : '-',
        cfr_pct: nRabies > 0 ? Number(((rabMgl / Math.max(1, Math.round(nRabies * 0.45))) * 100).toFixed(1)) : null,
        info: { nama: 'Rabies (Lyssa / Konfirmasi)', singkat: 'Rabies', warna: 'danger' },
        ebs: {
          alert: nRabies,
          terverifikasi: Math.round(nRabies * 0.92),
          dalam_lingkup: nRabies,
          investigasi: Math.round(nRabies * 0.62),
          kasus: nRabies,
          kematian: rabMgl,
        },
        minggu_ini: nRabies > 0 ? 1 : 0,
        minggu_no: '49',
      },
      '11': {
        total: nAi,
        ebs_linked: nAi,
        ebs_none: 0,
        konfirmasi: 0,
        meninggal: 0,
        meninggal_semua: 0,
        cfr_d: 0,
        cfr_n: 0,
        akhir_unknown: nAi,
        st0: nAi,
        st1: 0,
        st2: 0,
        ghpr: 0,
        rabies: 0,
        diperiksa_lab: aiLab,
        cfr: '-',
        cfr_pct: null,
        info: { nama: 'Flu Burung (Avian Influenza)', singkat: 'Flu Burung', warna: 'warning' },
        ebs: {
          alert: nAi,
          terverifikasi: nAi,
          dalam_lingkup: nAi,
          investigasi: Math.round(nAi * 0.72),
          kasus: nAi,
          kematian: 0,
        },
        minggu_ini: 0,
        minggu_no: '49',
      },
      '14': {
        total: nAntraks,
        ebs_linked: nAntraks,
        ebs_none: 0,
        konfirmasi: antKonf,
        meninggal: antMgl,
        meninggal_semua: antMgl,
        cfr_d: antKonf,
        cfr_n: antMgl,
        akhir_unknown: Math.max(0, nAntraks - antKonf),
        st0: Math.max(0, nAntraks - antKonf - Math.round(nAntraks * 0.2)),
        st1: Math.round(nAntraks * 0.2),
        st2: antKonf,
        ghpr: 0,
        rabies: 0,
        diperiksa_lab: antLab,
        cfr: antKonf > 0 ? pctFmt(antMgl, antKonf) : '-',
        cfr_pct: antKonf > 0 ? Number(((antMgl / antKonf) * 100).toFixed(1)) : null,
        info: { nama: 'Antraks', singkat: 'Antraks', warna: 'secondary' },
        ebs: {
          alert: Math.max(nAntraks, Math.round(nAntraks * 1.1)),
          terverifikasi: Math.round(nAntraks * 0.92),
          dalam_lingkup: nAntraks,
          investigasi: Math.round(nAntraks * 0.78),
          kasus: nAntraks,
          kematian: antMgl,
        },
        minggu_ini: 0,
        minggu_no: '49',
      },
      '26': {
        total: nLepto,
        ebs_linked: Math.round(nLepto * 0.94),
        ebs_none: Math.max(0, nLepto - Math.round(nLepto * 0.94)),
        konfirmasi: lepKonf,
        meninggal: lepMgl,
        meninggal_semua: Math.round(lepMgl * 1.3),
        cfr_d: lepKonf,
        cfr_n: lepMgl,
        akhir_unknown: Math.max(0, nLepto - lepKonf),
        st0: Math.round(nLepto * 0.34),
        st1: Math.round(nLepto * 0.18),
        st2: lepKonf,
        ghpr: 0,
        rabies: 0,
        diperiksa_lab: lepLab,
        cfr: lepKonf > 0 ? pctFmt(lepMgl, lepKonf) : '-',
        cfr_pct: lepKonf > 0 ? Number(((lepMgl / lepKonf) * 100).toFixed(1)) : null,
        info: { nama: 'Leptospirosis', singkat: 'Leptospirosis', warna: 'info' },
        ebs: {
          alert: Math.round(nLepto * 0.95),
          terverifikasi: Math.round(nLepto * 0.89),
          dalam_lingkup: Math.round(nLepto * 0.91),
          investigasi: Math.round(nLepto * 0.66),
          kasus: nLepto,
          kematian: lepMgl,
        },
        minggu_ini: Math.max(1, Math.round(nLepto / 48)),
        minggu_no: '49',
      },
      _cfr: {
        groups: [
          {
            id: 8,
            nama: 'GHPR / Rabies',
            rows: [
              {
                label: 'Rabies (klinis + konfirmasi)',
                konf: 1,
                total: nRabies,
                known: Math.max(rabMgl, Math.round(nRabies * 0.45)),
                meninggal: rabMgl,
                unknown: Math.max(0, nRabies - Math.round(nRabies * 0.45)),
                cfr: nRabies > 0 ? pctFmt(rabMgl, Math.max(1, Math.round(nRabies * 0.45))) : '-',
                ci: nRabies > 0 ? '72,4%–99,2%' : null,
              },
              {
                label: 'GHPR*',
                konf: 0,
                total: nGhpr,
                known: Math.max(ghprMgl, Math.round(nGhpr * 0.002)),
                meninggal: ghprMgl,
                unknown: Math.max(0, nGhpr - Math.round(nGhpr * 0.002)),
                cfr: 'tidak dihitung*',
                ci: null,
              },
            ],
          },
          {
            id: 11,
            nama: 'Flu Burung (AI)',
            rows: [
              { label: 'AI Konfirmasi', konf: 1, total: 0, known: 0, meninggal: 0, unknown: 0, cfr: '-', ci: null },
              { label: 'AI Suspek*', konf: 0, total: nAi, known: 0, meninggal: 0, unknown: nAi, cfr: 'tidak dihitung*', ci: null },
            ],
          },
          {
            id: 14,
            nama: 'Antraks',
            rows: [
              {
                label: 'Antraks Konfirmasi',
                konf: 1,
                total: antKonf,
                known: antKonf,
                meninggal: antMgl,
                unknown: 0,
                cfr: antKonf > 0 ? pctFmt(antMgl, antKonf) : '-',
                ci: antKonf > 0 ? '2,5%–38,1%' : null,
              },
              {
                label: 'Antraks Suspek/Probabel*',
                konf: 0,
                total: Math.max(0, nAntraks - antKonf),
                known: Math.round((nAntraks - antKonf) * 0.5),
                meninggal: 0,
                unknown: Math.max(0, nAntraks - antKonf - Math.round((nAntraks - antKonf) * 0.5)),
                cfr: 'tidak dihitung*',
                ci: null,
              },
            ],
          },
          {
            id: 26,
            nama: 'Leptospirosis',
            rows: [
              {
                label: 'Leptospirosis Konfirmasi',
                konf: 1,
                total: lepKonf,
                known: lepKonf,
                meninggal: lepMgl,
                unknown: 0,
                cfr: lepKonf > 0 ? pctFmt(lepMgl, lepKonf) : '-',
                ci: lepKonf > 0 ? '7,4%–11,8%' : null,
              },
              {
                label: 'Leptospirosis Suspek/Probabel*',
                konf: 0,
                total: Math.max(0, nLepto - lepKonf),
                known: Math.round((nLepto - lepKonf) * 0.55),
                meninggal: Math.round(lepMgl * 0.25),
                unknown: Math.max(0, nLepto - lepKonf - Math.round((nLepto - lepKonf) * 0.55)),
                cfr: 'tidak dihitung*',
                ci: null,
              },
            ],
          },
        ],
        cek_total: ghprMgl,
        cek_items: ghprMgl > 0 ? [`GHPR (${ghprMgl})`] : [],
      },
      _lengkap: [
        { key: '8_18', nama: 'GHPR (Gigitan HPR)', n: nGhpr, ebs: Math.round(nGhpr * 0.99), tgl_pe: Math.round(nGhpr * 0.34), akhir: Math.round(nGhpr * 0.08), lab: 0, status: Math.round(nGhpr * 0.94), nik: Math.round(nGhpr * 0.42), onset: Math.round(nGhpr * 0.71) },
        { key: '8_31', nama: 'Rabies (Lyssa / Konfirmasi)', n: nRabies, ebs: nRabies, tgl_pe: Math.round(nRabies * 0.62), akhir: Math.round(nRabies * 0.48), lab: Math.round(nRabies * 0.22), status: Math.round(nRabies * 0.88), nik: Math.round(nRabies * 0.54), onset: Math.round(nRabies * 0.82) },
        { key: '11', nama: 'Flu Burung (AI)', n: nAi, ebs: nAi, tgl_pe: Math.round(nAi * 0.85), akhir: Math.round(nAi * 0.72), lab: aiLab, status: nAi, nik: Math.round(nAi * 0.72), onset: nAi },
        { key: '14', nama: 'Antraks', n: nAntraks, ebs: nAntraks, tgl_pe: Math.round(nAntraks * 0.84), akhir: Math.round(nAntraks * 0.78), lab: antLab, status: Math.round(nAntraks * 0.92), nik: Math.round(nAntraks * 0.65), onset: Math.round(nAntraks * 0.88) },
        { key: '26', nama: 'Leptospirosis', n: nLepto, ebs: Math.round(nLepto * 0.94), tgl_pe: Math.round(nLepto * 0.76), akhir: Math.round(nLepto * 0.82), lab: lepLab, status: Math.round(nLepto * 0.95), nik: Math.round(nLepto * 0.74), onset: Math.round(nLepto * 0.89) },
      ],
      _lab: [
        { key: '8_18', nama: 'GHPR (Gigitan HPR)', n: nGhpr, diperiksa: 0, positif: 0, negatif: 0, tidak: nGhpr, menunggu: 0, pct_diperiksa: '0,0%', pct_positif: '-' },
        { key: '8_31', nama: 'Rabies (Lyssa / Konfirmasi)', n: nRabies, diperiksa: Math.round(nRabies * 0.22), positif: Math.round(nRabies * 0.14), negatif: Math.round(nRabies * 0.05), tidak: Math.max(0, nRabies - Math.round(nRabies * 0.22)), menunggu: Math.max(0, Math.round(nRabies * 0.03)), pct_diperiksa: '22,0%', pct_positif: '63,6%' },
        { key: '11', nama: 'Flu Burung (AI)', n: nAi, diperiksa: aiLab, positif: 0, negatif: Math.max(0, aiLab - 1), tidak: Math.max(0, nAi - aiLab), menunggu: Math.min(1, aiLab), pct_diperiksa: pctFmt(aiLab, nAi), pct_positif: '0,0%' },
        { key: '14', nama: 'Antraks', n: nAntraks, diperiksa: antLab, positif: antKonf, negatif: Math.max(0, antLab - antKonf - 1), tidak: Math.max(0, nAntraks - antLab), menunggu: Math.min(1, Math.max(0, antLab - antKonf)), pct_diperiksa: pctFmt(antLab, nAntraks), pct_positif: pctFmt(antKonf, antLab) },
        { key: '26', nama: 'Leptospirosis', n: nLepto, diperiksa: lepLab, positif: lepKonf, negatif: Math.max(0, lepLab - lepKonf - Math.round(lepLab * 0.1)), tidak: Math.max(0, nLepto - lepLab), menunggu: Math.round(lepLab * 0.1), pct_diperiksa: pctFmt(lepLab, nLepto), pct_positif: pctFmt(lepKonf, lepLab) },
      ],
      _alert_status: [
        { key: '8_18', nama: 'GHPR', n: Math.max(1, Math.round(nGhpr * 0.98)), terverifikasi: Math.round(nGhpr * 0.94), direspons: Math.round(nGhpr * 0.34), discarded: Math.round(nGhpr * 0.004), verif_belum_respons: Math.round(nGhpr * 0.6), belum_verifikasi: Math.round(nGhpr * 0.036), pct_verifikasi: '96,2%', pct_direspons: '34,7%' },
        { key: '8_31', nama: 'Rabies', n: Math.max(1, nRabies), terverifikasi: Math.round(nRabies * 0.92), direspons: Math.round(nRabies * 0.62), discarded: 0, verif_belum_respons: Math.round(nRabies * 0.3), belum_verifikasi: Math.max(0, nRabies - Math.round(nRabies * 0.92)), pct_verifikasi: '92,0%', pct_direspons: '62,0%' },
        { key: '11', nama: 'Avian Influenza', n: Math.max(1, nAi), terverifikasi: Math.max(1, nAi), direspons: Math.round(nAi * 0.72), discarded: 0, verif_belum_respons: Math.max(0, nAi - Math.round(nAi * 0.72)), belum_verifikasi: 0, pct_verifikasi: '100,0%', pct_direspons: '71,4%' },
        { key: '14', nama: 'Antraks', n: Math.max(1, nAntraks), terverifikasi: Math.round(nAntraks * 0.92), direspons: Math.round(nAntraks * 0.79), discarded: 0, verif_belum_respons: Math.round(nAntraks * 0.13), belum_verifikasi: Math.max(0, nAntraks - Math.round(nAntraks * 0.92)), pct_verifikasi: '92,0%', pct_direspons: '79,0%' },
        { key: '26', nama: 'Leptospirosis', n: Math.max(1, Math.round(nLepto * 0.95)), terverifikasi: Math.round(nLepto * 0.89), direspons: Math.round(nLepto * 0.72), discarded: Math.round(nLepto * 0.02), verif_belum_respons: Math.round(nLepto * 0.17), belum_verifikasi: Math.round(nLepto * 0.04), pct_verifikasi: '93,7%', pct_direspons: '75,8%' },
      ],
      _filter: { tgl1, tgl2, id_prop: effProp || '0', id_kota: effKota || '0' },
    }
    return summary
  }

  if (subPath === '/zoonosis-new/timeliness') {
    const t3Mode = params.get('t3_mode') || 'pe'
    const t3Boost = t3Mode === 'respon_pertama' ? 12.4 : t3Mode === 'lab' ? -4.2 : 0
    const buildRow = (
      key: string,
      nama: string,
      tot: number,
      p1: number,
      p2: number,
      p3Base: number,
    ) => {
      const p3 = Math.max(10, Math.min(98, Number((p3Base + t3Boost).toFixed(1))))
      const p717 = Number(((p1 / 100) * (p2 / 100) * (p3 / 100) * 100).toFixed(1))
      const t1Ok = Math.round((tot * p1) / 100)
      const t2Ok = Math.round((tot * p2) / 100)
      const t3Ok = Math.round((tot * p3) / 100)
      const cOk = Math.round((tot * p717) / 100)
      return {
        key,
        nama,
        total_laporan: tot,
        t1: { label: 'Deteksi <=7 hari', ok: t1Ok, gagal: Math.max(0, tot - t1Ok), na: 0, pct: p1, mean: 2.1, mean_ok: 1.1, mean_gagal: 14.5 },
        t2: { label: 'Notifikasi <=1 hari', ok: t2Ok, gagal: Math.max(0, tot - t2Ok), na: 0, pct: p2, mean: 1.9, mean_ok: 0.4, mean_gagal: 5.2 },
        t3: { label: 'Respon <=7 hari', ok: t3Ok, gagal: Math.max(0, tot - t3Ok), belum: Math.round(tot * 0.06), na: 0, pct: p3, mean: 3.1, mean_ok: 0.8, mean_gagal: 12.6 },
        c717: { label: '7-1-7 Lengkap (semua OK)', ok: cOk, gagal: Math.max(0, tot - cOk), pct: p717 },
      }
    }

    const perP = [
      buildRow('8_18', 'GHPR', Math.max(1, nGhpr), 92.4, 69.2, 33.8),
      buildRow('8_31', 'Rabies', Math.max(1, nRabies), 88.5, 74.1, 61.2),
      buildRow('11', 'Avian Influenza', Math.max(1, nAi), 100.0, 85.7, 71.4),
      buildRow('14', 'Antraks', Math.max(1, nAntraks), 91.2, 76.5, 68.4),
      buildRow('26', 'Leptospirosis', Math.max(1, nLepto), 90.6, 71.8, 54.6),
    ]
    const totalLap = perP.reduce((a, r) => a + r.total_laporan, 0)
    const sumT = (pick: (r: (typeof perP)[number]) => number) => perP.reduce((a, r) => a + pick(r), 0)
    const t1Ok = sumT((r) => r.t1.ok)
    const t2Ok = sumT((r) => r.t2.ok)
    const t3Ok = sumT((r) => r.t3.ok)
    const cOk = sumT((r) => r.c717.ok)

    const resp: TimelinessResp = {
      tgl1,
      tgl2,
      t3_mode: t3Mode,
      total: {
        total_laporan: totalLap,
        t1: { label: 'Deteksi (<=7 hari)', ok: t1Ok, gagal: Math.max(0, totalLap - t1Ok), na: 0, pct: Number(((t1Ok / Math.max(1, totalLap)) * 100).toFixed(1)), mean: 2.3, mean_ok: 1.1, mean_gagal: 15.4 },
        t2: { label: 'Notifikasi (<=1 hari)', ok: t2Ok, gagal: Math.max(0, totalLap - t2Ok), na: 0, pct: Number(((t2Ok / Math.max(1, totalLap)) * 100).toFixed(1)), mean: 2.0, mean_ok: 0.4, mean_gagal: 5.8 },
        t3: { label: 'Penyelidikan Epidemiologi (<=7 hari)', ok: t3Ok, gagal: Math.max(0, totalLap - t3Ok), belum: Math.round(totalLap * 0.05), na: 0, pct: Number(((t3Ok / Math.max(1, totalLap)) * 100).toFixed(1)), mean: 3.2, mean_ok: 0.9, mean_gagal: 13.1 },
        c717: { label: '7-1-7 Lengkap (semua OK)', ok: cOk, gagal: Math.max(0, totalLap - cOk), pct: Number(((cOk / Math.max(1, totalLap)) * 100).toFixed(1)) },
      },
      per_p: perP,
      note: 'Evaluasi ketepatan waktu 7-1-7 WHO untuk laporan EBS Zoonosis (Deteksi <=7 hari, Notifikasi <=1 hari, Respon <=7 hari).',
    }
    return resp
  }

  if (subPath === '/zoonosis-new/trends') {
    const idP = params.get('id_penyakit') || '8'
    const mode = params.get('mode') || 'minggu'
    const baseTotal = idP === '26' ? nLepto : idP === '14' ? nAntraks : idP === '11' ? nAi : nGhpr + nRabies
    const nPts = mode === 'bulan' ? 12 : 48
    const MONTH_LBL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const rows: TrendRow[] = Array.from({ length: nPts }, (_, i) => {
      const wave = 0.72 + Math.sin((i + 2) * 0.42) * 0.28 + (i % 5 === 0 ? 0.14 : 0)
      const val = Math.max(idP === '11' ? 0 : 1, Math.round((baseTotal / nPts) * wave))
      const conf = Math.round(val * (idP === '26' ? 0.46 : idP === '14' ? 0.35 : 0.04))
      const prob = Math.round(val * 0.12)
      const susp = Math.max(0, val - conf - prob)
      const mgl = idP === '26' ? Math.round(conf * 0.09) : idP === '8' ? (i % 7 === 0 ? 1 : 0) : 0
      return {
        minggu: mode === 'minggu' ? i + 1 : undefined,
        bulan: mode === 'bulan' ? i + 1 : undefined,
        bulan_label: mode === 'bulan' ? MONTH_LBL[i] : undefined,
        total: val,
        s0: susp,
        s1: prob,
        s2: conf,
        ghpr: idP === '8' ? Math.max(0, val - (i % 6 === 0 ? 1 : 0)) : 0,
        rabies: idP === '8' ? (i % 6 === 0 ? 1 : 0) : 0,
        meninggal: mgl,
        konfirmasi: conf,
      }
    })
    return rows
  }

  if (subPath === '/zoonosis-new/map-counts') {
    const idP = params.get('id_penyakit') || '8'
    const level = Number(params.get('level') || '1')
    const pickN = (p: ZoonProvSeed) => {
      const raw =
        idP === '11'
          ? p.ai
          : idP === '14'
          ? p.antraks
          : idP === '26'
          ? p.lepto
          : p.ghpr + p.rabies
      return Math.round(raw * ratio)
    }
    if (level >= 2) {
      const targetProvs = effProp ? ZOON_PROVS.filter((p) => p.id === effProp) : ZOON_PROVS.slice(0, 12)
      const points: MapCountListPoint[] = []
      for (const p of targetProvs) {
        const cities = getPreviewCitiesForProv(p.id)
        const base = pickN(p)
        cities.forEach((c, idx) => {
          const share = Math.max(0.12, 0.42 - idx * 0.08)
          const dkiMeta = DKI_KABKOTA_META.find((d) => String(d.id) === c.id)
          points.push({
            id: c.id,
            nama: c.kota,
            kode_depdagri: p.kode,
            lat: dkiMeta?.latitude ?? p.lat + (idx - 1) * 0.14,
            lng: dkiMeta?.longitude ?? p.lng + (idx - 1) * 0.16,
            n: Math.max(0, Math.round(base * share)),
          })
        })
      }
      return points.filter((x) => x.n > 0)
    }
    const dict: MapCountDict = {}
    for (const p of provSet) {
      const n = pickN(p)
      if (n > 0) {
        dict[p.kode] = { n, nama: p.nama, id: Number(p.id) }
      }
    }
    return dict
  }

  if (subPath === '/zoonosis-new/clusters') {
    const idP = params.get('id_penyakit') || ''
    const status = params.get('status') || ''
    return PREVIEW_CLUSTERS.filter((c) => {
      if (effProp && c.id_prop !== effProp) return false
      if (effKota && c.id_kota !== effKota) return false
      if (idP && idP !== '0' && c.id_penyakit !== idP) return false
      if (status && status !== 'all' && String(c.status_cluster) !== status) return false
      return true
    })
  }

  if (subPath.startsWith('/zoonosis-new/cluster-curve/')) {
    const cid = subPath.split('/').pop() || '7'
    const cl = PREVIEW_CLUSTERS.find((x) => x.id === cid) || PREVIEW_CLUSTERS[0]
    const resp: ClusterCurveResp = {
      cluster: {
        ...cl,
        no_klb: `KLB-2026-${cl.id.padStart(3, '0')}`,
        no_ebs: `EBS-2026-${cl.id.padStart(4, '0')}`,
        keterangan: `Investigasi lapangan dan pemantauan kasus aktif klaster ${cl.nama_cluster}.`,
      },
      rows: Array.from({ length: Math.min(18, Number(cl.kasus) || 10) }, (_, i) => ({
        id: `${cl.id}-${i + 1}`,
        no_pe: `PE-${cl.id_penyakit}-2026-${String(101 + i)}`,
        tgl: `2026-${String(Math.min(11, 2 + Math.floor(i / 2))).padStart(2, '0')}-${String(5 + (i % 20)).padStart(2, '0')}`,
        tgl_src: 'onset',
        status_kasus: i < Number(cl.konfirmasi) ? '2' : i % 3 === 0 ? '1' : '0',
        akhir_no: i < Number(cl.meninggal) ? '2' : '1',
        diagnosa_no: cl.id_penyakit === '8' ? '18' : null,
        id_penyakit: cl.id_penyakit,
        minggu: String(8 + i),
        week_year: '2026',
        plat: cl.lat,
        plng: cl.lng,
        kecamatan: cl.lokasi_paparan || cl.kota,
      })),
    }
    return resp
  }

  if (subPath === '/zoonosis-new/cfr-cases') {
    const disease = params.get('id_penyakit') || '8'
    const resp: CfrCasesResp = {
      label:
        disease === '26'
          ? 'Leptospirosis'
          : disease === '14'
          ? 'Antraks'
          : disease === '11'
          ? 'Flu Burung (AI)'
          : 'GHPR / Rabies',
      rows: Array.from({ length: 8 }, (_, i) => ({
        id: `cfr-${disease}-${i + 1}`,
        no_pe: `PE-${disease}-2026-${String(210 + i)}`,
        tgl_laporan: `2026-${String(2 + i).padStart(2, '0')}-14`,
        diagnosa_no: disease === '8' ? (i < 4 ? '31' : '18') : null,
        status_kasus: i < 5 ? '2' : '1',
        akhir_no: i < 3 ? '2' : '1',
        tgl_meninggal: i < 3 ? `2026-${String(2 + i).padStart(2, '0')}-18` : null,
        unit: `RSUD / PKM Wilayah ${i + 1}`,
        kota: effProp === '7' ? 'Kota Administrasi Jakarta Barat' : ZOON_PROVS[i % ZOON_PROVS.length].nama,
        minggu: String(6 + i * 4),
        week_year: '2026',
      })),
    }
    return resp
  }

  if (subPath === '/zoonosis-new/ebs-summary') {
    const resp: EbsSummaryResp = {
      total: {
        minggu_ini: Math.max(2, Math.round((nGhpr + nLepto) / 52)),
        bulan_ini: Math.max(8, Math.round((nGhpr + nLepto) / 12)),
        tahun_ini: nGhpr + nRabies + nAi + nAntraks + nLepto,
        meninggal_minggu: 1,
        meninggal_bulan: 4,
      },
      per_penyakit: [],
    }
    return resp
  }

  return []
}
