import { DEFAULT_NAVIGATION_CONFIG } from '@/lib/menu'
import { getWeeksInYear } from '@/lib/epi-week'
import { DEFAULT_ALERT_TYPE_SEED } from '@/lib/parameter-alert-type'
import { buildSeedPenyakitRows, FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'
import {
  DKI_KABKOTA_META,
  JAKBAR_KECAMATAN_META,
  type UserRegionScope,
} from '@/lib/region-scope'

interface PreviewProvSeed {
  kode: string
  provinsi: string
  latitude: number
  longitude: number
  belum: number
  sudah: number
  kelengkapan: number
  ketepatan: number
  unitTotal: number
}

const PREVIEW_PROVINCES: PreviewProvSeed[] = [
  { kode: '11', provinsi: 'ACEH', latitude: 4.6951, longitude: 96.7494, belum: 42, sudah: 124, kelengkapan: 60.0, ketepatan: 60.0, unitTotal: 365 },
  { kode: '12', provinsi: 'SUMUT', latitude: 2.1154, longitude: 99.5451, belum: 196, sudah: 245, kelengkapan: 44.4, ketepatan: 44.3, unitTotal: 615 },
  { kode: '13', provinsi: 'SUMBAR', latitude: -0.7399, longitude: 100.8, belum: 48, sudah: 198, kelengkapan: 59.9, ketepatan: 59.9, unitTotal: 280 },
  { kode: '14', provinsi: 'RIAU', latitude: 0.2933, longitude: 101.7068, belum: 52, sudah: 168, kelengkapan: 58.6, ketepatan: 58.6, unitTotal: 238 },
  { kode: '15', provinsi: 'JAMBI', latitude: -1.6101, longitude: 103.6131, belum: 51, sudah: 62, kelengkapan: 45.8, ketepatan: 45.3, unitTotal: 207 },
  { kode: '16', provinsi: 'SUMSEL', latitude: -3.3194, longitude: 103.9144, belum: 36, sudah: 221, kelengkapan: 87.6, ketepatan: 87.6, unitTotal: 348 },
  { kode: '17', provinsi: 'BENGKULU', latitude: -3.7928, longitude: 102.2608, belum: 19, sudah: 52, kelengkapan: 31.2, ketepatan: 31.2, unitTotal: 179 },
  { kode: '18', provinsi: 'LAMPUNG', latitude: -4.5586, longitude: 105.4068, belum: 31, sudah: 102, kelengkapan: 51.9, ketepatan: 51.9, unitTotal: 312 },
  { kode: '19', provinsi: 'BABEL', latitude: -2.7411, longitude: 106.4406, belum: 14, sudah: 48, kelengkapan: 55.1, ketepatan: 55.1, unitTotal: 64 },
  { kode: '21', provinsi: 'KEPRI', latitude: 3.9456, longitude: 108.1429, belum: 16, sudah: 78, kelengkapan: 65.9, ketepatan: 65.9, unitTotal: 94 },
  { kode: '31', provinsi: 'JAKARTA', latitude: -6.2088, longitude: 106.8456, belum: 191, sudah: 120, kelengkapan: 60.3, ketepatan: 60.3, unitTotal: 340 },
  { kode: '32', provinsi: 'JABAR', latitude: -6.9175, longitude: 107.6191, belum: 149, sudah: 804, kelengkapan: 50.3, ketepatan: 50.0, unitTotal: 1106 },
  { kode: '33', provinsi: 'JATENG', latitude: -7.151, longitude: 110.1403, belum: 232, sudah: 594, kelengkapan: 58.3, ketepatan: 58.3, unitTotal: 880 },
  { kode: '34', provinsi: 'YOGYAKARTA', latitude: -7.7956, longitude: 110.3695, belum: 12, sudah: 101, kelengkapan: 46.2, ketepatan: 46.2, unitTotal: 121 },
  { kode: '35', provinsi: 'JATIM', latitude: -7.5361, longitude: 112.2384, belum: 124, sudah: 506, kelengkapan: 46.0, ketepatan: 46.0, unitTotal: 972 },
  { kode: '36', provinsi: 'BANTEN', latitude: -6.4058, longitude: 106.064, belum: 32, sudah: 205, kelengkapan: 46.2, ketepatan: 46.2, unitTotal: 252 },
  { kode: '51', provinsi: 'BALI', latitude: -8.3405, longitude: 115.092, belum: 18, sudah: 216, kelengkapan: 76.0, ketepatan: 76.0, unitTotal: 120 },
  { kode: '52', provinsi: 'NTB', latitude: -8.6529, longitude: 117.3616, belum: 22, sudah: 206, kelengkapan: 75.2, ketepatan: 75.2, unitTotal: 175 },
  { kode: '53', provinsi: 'NTT', latitude: -8.6574, longitude: 121.0794, belum: 29, sudah: 156, kelengkapan: 50.8, ketepatan: 50.8, unitTotal: 432 },
  { kode: '61', provinsi: 'KALBAR', latitude: -0.2788, longitude: 111.4753, belum: 25, sudah: 150, kelengkapan: 50.2, ketepatan: 50.2, unitTotal: 248 },
  { kode: '62', provinsi: 'KALTENG', latitude: -1.6815, longitude: 113.3824, belum: 12, sudah: 58, kelengkapan: 34.5, ketepatan: 34.5, unitTotal: 204 },
  { kode: '63', provinsi: 'KALSEL', latitude: -3.0926, longitude: 115.2838, belum: 14, sudah: 112, kelengkapan: 42.0, ketepatan: 42.0, unitTotal: 240 },
  { kode: '64', provinsi: 'KALTIM', latitude: 0.5387, longitude: 116.4194, belum: 21, sudah: 186, kelengkapan: 51.6, ketepatan: 51.6, unitTotal: 188 },
  { kode: '65', provinsi: 'KALTARA', latitude: 3.0731, longitude: 116.0414, belum: 6, sudah: 48, kelengkapan: 72.0, ketepatan: 72.0, unitTotal: 58 },
  { kode: '71', provinsi: 'SULUT', latitude: 0.6247, longitude: 123.975, belum: 32, sudah: 82, kelengkapan: 58.8, ketepatan: 58.8, unitTotal: 198 },
  { kode: '72', provinsi: 'SULTENG', latitude: -1.43, longitude: 121.4456, belum: 18, sudah: 54, kelengkapan: 30.3, ketepatan: 28.8, unitTotal: 215 },
  { kode: '73', provinsi: 'SULSEL', latitude: -3.6688, longitude: 119.9741, belum: 41, sudah: 250, kelengkapan: 44.1, ketepatan: 44.1, unitTotal: 472 },
  { kode: '74', provinsi: 'SULTRA', latitude: -4.1449, longitude: 122.1746, belum: 19, sudah: 77, kelengkapan: 45.9, ketepatan: 45.9, unitTotal: 306 },
  { kode: '75', provinsi: 'GORONTALO', latitude: 0.6999, longitude: 122.4467, belum: 11, sudah: 65, kelengkapan: 42.1, ketepatan: 42.1, unitTotal: 95 },
  { kode: '76', provinsi: 'SULBAR', latitude: -2.8442, longitude: 119.2321, belum: 8, sudah: 82, kelengkapan: 80.9, ketepatan: 80.9, unitTotal: 98 },
  { kode: '81', provinsi: 'MALUKU', latitude: -3.2385, longitude: 130.1453, belum: 14, sudah: 42, kelengkapan: 23.2, ketepatan: 23.2, unitTotal: 224 },
  { kode: '82', provinsi: 'MALUT', latitude: 1.5709, longitude: 127.8088, belum: 11, sudah: 39, kelengkapan: 39.2, ketepatan: 39.2, unitTotal: 148 },
  { kode: '91', provinsi: 'PAPUA', latitude: -4.2699, longitude: 138.0804, belum: 24, sudah: 45, kelengkapan: 27.0, ketepatan: 27.0, unitTotal: 122 },
  { kode: '92', provinsi: 'PAPUA BARAT', latitude: -1.3361, longitude: 133.1747, belum: 10, sudah: 22, kelengkapan: 14.1, ketepatan: 14.1, unitTotal: 78 },
  { kode: '93', provinsi: 'PAPUA SELATAN', latitude: -7.7, longitude: 139.6, belum: 5, sudah: 18, kelengkapan: 15.8, ketepatan: 15.8, unitTotal: 82 },
  { kode: '94', provinsi: 'PAPUA TENGAH', latitude: -3.9, longitude: 136.3, belum: 9, sudah: 34, kelengkapan: 17.2, ketepatan: 17.2, unitTotal: 110 },
  { kode: '95', provinsi: 'PAPUA PEGUNUNGAN', latitude: -4.1, longitude: 139.3, belum: 6, sudah: 14, kelengkapan: 1.4, ketepatan: 1.4, unitTotal: 144 },
  { kode: '96', provinsi: 'PAPUA BARAT DAYA', latitude: -1.1, longitude: 132.2, belum: 8, sudah: 21, kelengkapan: 22.6, ketepatan: 21.6, unitTotal: 96 },
]

export function getPreviewSettingsPayload() {
  return {
    success: true,
    data: {
      preview_mode: true,
      config_data: {
        app_name: 'SKDR INDONESIA',
        app_tagline: 'Sistem Kewaspadaan Dini dan Respons',
        sidebar_logo_url: '',
        login_logo_url: '',
        favicon_url: '',
        footer_text: 'SKDR Indonesia',
        ticker_text: '',
        navigation_menu: DEFAULT_NAVIGATION_CONFIG,
        parameter_umum_penyakit: JSON.stringify(buildSeedPenyakitRows(FALLBACK_IBS_SEED)),
        parameter_umum_alert_type: JSON.stringify(DEFAULT_ALERT_TYPE_SEED),
      },
      updated_at: null,
      updated_by: null,
    },
  }
}

export function getPreviewKinerjaPayload(
  tahun = 2026,
  minggu = 48,
  scope?: UserRegionScope | null
) {
  const statusOf = (pct: number): 'BAIK' | 'PERHATIAN' | 'RENDAH' =>
    pct >= 80 ? 'BAIK' : pct >= 50 ? 'PERHATIAN' : 'RENDAH'

  if (scope?.level === 'provinsi') {
    const selMinggu = minggu === 48 ? 47 : minggu
    const dkiRows = [
      { meta: DKI_KABKOTA_META[0], belum: 0, sudah: 6, kel: 75.0, ket: 75.0, unit: 8 },
      { meta: DKI_KABKOTA_META[1], belum: 0, sudah: 97, kel: 59.8, ket: 59.8, unit: 97 },
      { meta: DKI_KABKOTA_META[2], belum: 0, sudah: 58, kel: 61.7, ket: 61.7, unit: 94 },
      { meta: DKI_KABKOTA_META[3], belum: 24, sudah: 117, kel: 64.9, ket: 62.5, unit: 114 },
      { meta: DKI_KABKOTA_META[4], belum: 2, sudah: 141, kel: 66.2, ket: 65.4, unit: 112 },
      { meta: DKI_KABKOTA_META[5], belum: 0, sudah: 78, kel: 63.6, ket: 63.6, unit: 66 },
    ]
    const totalBelum = dkiRows.reduce((a, r) => a + r.belum, 0)
    const totalSudah = dkiRows.reduce((a, r) => a + r.sudah, 0)
    const totalUnit = dkiRows.reduce((a, r) => a + r.unit, 0)
    const totalMelapor = dkiRows.reduce((a, r) => a + Math.round((r.kel / 100) * r.unit), 0)
    return {
      success: true,
      preview_mode: true,
      scope,
      meta: {
        tahun,
        minggu: selMinggu,
        label_minggu: `Minggu ke-${selMinggu} - ${tahun}`,
        target_persentase: 80,
        daftar_minggu: [47, 46, 45, 44, 43, 42, 41, 40, 39, 38],
      },
      kpi: {
        provinsi: { key: 'provinsi', label: 'PROVINSI', nilai: 1, satuan: 'Provinsi', sub: 'DKI Jakarta' },
        kabkota: { key: 'kabkota', label: 'KAB/KOTA', nilai: 6, satuan: 'Kab/Kota', sub: '6 Kab/Kota di DKI Jakarta' },
        kecamatan: { key: 'kecamatan', label: 'KECAMATAN', nilai: 44, satuan: 'Kecamatan', sub: '44 Kecamatan DKI Jakarta' },
        unit_pelapor: { key: 'unit_pelapor', label: 'UNIT PELAPOR', nilai: totalUnit, satuan: 'Fasyankes', sub: `Fasyankes di DKI Jakarta` },
        alert: {
          key: 'alert',
          label: 'ALERT',
          nilai: totalBelum + totalSudah,
          satuan: 'Sinyal',
          sub: `${totalSudah} terverifikasi`,
          terverifikasi: totalSudah,
          belum_verifikasi: totalBelum,
        },
        lap_minggu: { key: 'lap_minggu', label: 'LAP. MINGGU', nilai: totalMelapor, satuan: 'Laporan', sub: `Minggu ${selMinggu} / ${tahun}` },
      },
      charts: {
        peringatan_dini: dkiRows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.code,
          belum_verifikasi: r.belum,
          sudah_verifikasi: r.sudah,
          total: r.belum + r.sudah,
          verif_pct: Math.round((r.sudah / Math.max(1, r.belum + r.sudah)) * 1000) / 10,
        })),
        peta_verifikasi: dkiRows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.code,
          latitude: r.meta.latitude,
          longitude: r.meta.longitude,
          total_alert: r.belum + r.sudah,
          terverifikasi: r.sudah,
          belum_verifikasi: r.belum,
          verif_pct: Math.round((r.sudah / Math.max(1, r.belum + r.sudah)) * 1000) / 10,
        })),
        kelengkapan: dkiRows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.code,
          kelengkapan_pct: r.kel,
          unit_melapor: Math.round((r.kel / 100) * r.unit),
          unit_total: r.unit,
          target: 80,
          status: statusOf(r.kel),
        })),
        ketepatan: dkiRows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.code,
          ketepatan_pct: r.ket,
          unit_tepat: Math.round((r.ket / 100) * r.unit),
          unit_total: r.unit,
          target: 80,
          status: statusOf(r.ket),
        })),
      },
    }
  }

  if (scope?.level === 'kabkota') {
    const selMinggu = minggu === 48 ? 47 : minggu
    const kecSeeds = [
      { idx: 0, belum: 0, sudah: 13, kel: 66.7, ket: 66.7, unit: 12 },
      { idx: 1, belum: 0, sudah: 10, kel: 69.2, ket: 69.2, unit: 13 },
      { idx: 2, belum: 0, sudah: 26, kel: 77.8, ket: 77.8, unit: 18 },
      { idx: 3, belum: 0, sudah: 9, kel: 38.5, ket: 38.5, unit: 13 },
      { idx: 4, belum: 0, sudah: 9, kel: 70.0, ket: 70.0, unit: 10 },
      { idx: 5, belum: 0, sudah: 19, kel: 64.3, ket: 64.3, unit: 14 },
      { idx: 6, belum: 0, sudah: 4, kel: 33.3, ket: 33.3, unit: 6 },
      { idx: 7, belum: 0, sudah: 7, kel: 36.4, ket: 36.4, unit: 11 },
    ]
    const rows = kecSeeds.map((s) => ({ meta: JAKBAR_KECAMATAN_META[s.idx], ...s }))
    const totalBelum = rows.reduce((a, r) => a + r.belum, 0)
    const totalSudah = rows.reduce((a, r) => a + r.sudah, 0)
    const totalUnit = rows.reduce((a, r) => a + r.unit, 0)
    const totalMelapor = rows.reduce((a, r) => a + Math.round((r.kel / 100) * r.unit), 0)
    return {
      success: true,
      preview_mode: true,
      scope,
      meta: {
        tahun,
        minggu: selMinggu,
        label_minggu: `Minggu ke-${selMinggu} - ${tahun}`,
        target_persentase: 80,
        daftar_minggu: [47, 46, 45, 44, 43, 42, 41, 40, 39, 38],
      },
      kpi: {
        provinsi: { key: 'provinsi', label: 'PROVINSI', nilai: 1, satuan: 'Provinsi', sub: 'DKI Jakarta' },
        kabkota: { key: 'kabkota', label: 'KAB/KOTA', nilai: 1, satuan: 'Kota', sub: 'Kota Administrasi Jakarta Barat' },
        kecamatan: { key: 'kecamatan', label: 'KECAMATAN', nilai: rows.length, satuan: 'Kecamatan', sub: `${rows.length} Kecamatan Jakarta Barat` },
        unit_pelapor: { key: 'unit_pelapor', label: 'UNIT PELAPOR', nilai: totalUnit, satuan: 'Fasyankes', sub: `Fasyankes Jakarta Barat` },
        alert: {
          key: 'alert',
          label: 'ALERT',
          nilai: totalBelum + totalSudah,
          satuan: 'Sinyal',
          sub: `${totalSudah} terverifikasi`,
          terverifikasi: totalSudah,
          belum_verifikasi: totalBelum,
        },
        lap_minggu: { key: 'lap_minggu', label: 'LAP. MINGGU', nilai: totalMelapor, satuan: 'Laporan', sub: `Minggu ${selMinggu} / ${tahun}` },
      },
      charts: {
        peringatan_dini: rows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.name.slice(0, 6).toUpperCase(),
          belum_verifikasi: r.belum,
          sudah_verifikasi: r.sudah,
          total: r.belum + r.sudah,
          verif_pct: 100,
        })),
        peta_verifikasi: rows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.name.slice(0, 6).toUpperCase(),
          latitude: r.meta.latitude,
          longitude: r.meta.longitude,
          total_alert: r.belum + r.sudah,
          terverifikasi: r.sudah,
          belum_verifikasi: r.belum,
          verif_pct: 100,
        })),
        kelengkapan: rows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.name.slice(0, 6).toUpperCase(),
          kelengkapan_pct: r.kel,
          unit_melapor: Math.round((r.kel / 100) * r.unit),
          unit_total: r.unit,
          target: 80,
          status: statusOf(r.kel),
        })),
        ketepatan: rows.map((r) => ({
          provinsi: r.meta.name,
          kode: r.meta.name.slice(0, 6).toUpperCase(),
          ketepatan_pct: r.ket,
          unit_tepat: Math.round((r.ket / 100) * r.unit),
          unit_total: r.unit,
          target: 80,
          status: statusOf(r.ket),
        })),
      },
    }
  }

  const peringatan_dini = PREVIEW_PROVINCES.map((p) => {
    const total = p.belum + p.sudah
    return {
      provinsi: p.provinsi,
      kode: p.kode,
      belum_verifikasi: p.belum,
      sudah_verifikasi: p.sudah,
      total,
      verif_pct: total > 0 ? Math.round((p.sudah / total) * 1000) / 10 : 0,
    }
  })

  const peta_verifikasi = PREVIEW_PROVINCES.map((p) => {
    const total = p.belum + p.sudah
    return {
      provinsi: p.provinsi,
      kode: p.kode,
      latitude: p.latitude,
      longitude: p.longitude,
      total_alert: total,
      terverifikasi: p.sudah,
      belum_verifikasi: p.belum,
      verif_pct: total > 0 ? Math.round((p.sudah / total) * 1000) / 10 : 0,
    }
  })

  const kelengkapan = PREVIEW_PROVINCES.map((p) => ({
    provinsi: p.provinsi,
    kode: p.kode,
    kelengkapan_pct: p.kelengkapan,
    unit_melapor: Math.round((p.kelengkapan / 100) * p.unitTotal),
    unit_total: p.unitTotal,
    target: 80,
    status: statusOf(p.kelengkapan),
  }))

  const ketepatan = PREVIEW_PROVINCES.map((p) => ({
    provinsi: p.provinsi,
    kode: p.kode,
    ketepatan_pct: p.ketepatan,
    unit_tepat: Math.round((p.ketepatan / 100) * p.unitTotal),
    unit_total: p.unitTotal,
    target: 80,
    status: statusOf(p.ketepatan),
  }))

  const totalBelum = peringatan_dini.reduce((a, c) => a + c.belum_verifikasi, 0)
  const totalSudah = peringatan_dini.reduce((a, c) => a + c.sudah_verifikasi, 0)
  const avgKelengkapan =
    Math.round((kelengkapan.reduce((a, c) => a + c.kelengkapan_pct, 0) / kelengkapan.length) * 10) / 10
  const totalUnit = PREVIEW_PROVINCES.reduce((a, c) => a + c.unitTotal, 0)

  return {
    success: true,
    preview_mode: true,
    meta: {
      tahun,
      minggu,
      label_minggu: `Minggu ke-${minggu} - ${tahun}`,
      target_persentase: 80,
      daftar_minggu: Array.from({ length: 48 }, (_, i) => i + 1),
    },
    kpi: {
      provinsi: { key: 'provinsi', label: 'Provinsi Terpantau', nilai: 38, satuan: 'Provinsi', sub: 'Seluruh Indonesia' },
      kabkota: { key: 'kabkota', label: 'Kabupaten / Kota', nilai: 514, satuan: 'Wilayah', sub: 'Cakupan Nasional' },
      kecamatan: { key: 'kecamatan', label: 'Kecamatan', nilai: 7288, satuan: 'Kecamatan', sub: 'Terhubung SKDR' },
      unit_pelapor: { key: 'unit_pelapor', label: 'Unit Pelapor', nilai: totalUnit, satuan: 'Fasyankes', sub: `Kelengkapan ${avgKelengkapan}%` },
      alert: {
        key: 'alert',
        label: 'Peringatan Dini',
        nilai: totalBelum + totalSudah,
        satuan: 'Sinyal',
        sub: `${totalSudah.toLocaleString('id-ID')} terverifikasi`,
        terverifikasi: totalSudah,
        belum_verifikasi: totalBelum,
      },
      lap_minggu: { key: 'lap_minggu', label: 'Laporan Mingguan', nilai: Math.round(totalUnit * (avgKelengkapan / 100)), satuan: 'Laporan', sub: `Minggu ${minggu} / ${tahun}` },
    },
    charts: {
      peringatan_dini,
      peta_verifikasi,
      kelengkapan,
      ketepatan,
    },
  }
}

export function getPreviewDiseases() {
  return FALLBACK_IBS_SEED.map((d, idx) => ({
    id: idx + 1,
    code: d.kode || `P${idx + 1}`,
    name: d.nama || d.nama_asli || '',
    english_name: d.nama || '',
    category: d.is_total ? 'Rekapitulasi' : 'Sindrom SKDR',
    is_zoonotic: ['11HAF', '08DBT', '14ATX', '26LPT'].includes(d.kode || ''),
    description: null,
    aliases_id: [],
    is_active: true,
    report_count: 0,
  }))
}

export function getPreviewProvinces() {
  return PREVIEW_PROVINCES.map((p, idx) => ({
    id: idx + 1,
    code: p.kode,
    name: idx + 1 === 11 ? 'DKI Jakarta' : p.provinsi,
    latitude: p.latitude,
    longitude: p.longitude,
    is_active: true,
    kabkota_count: idx + 1 === 11 ? 6 : 14,
  }))
}

const PREVIEW_MBG_PROV_SEED: {
  id: number
  code: string
  name: string
  kejadian: number
  kasus: number
  meninggal: number
  kabkota: number
  slhsPemeriksaan: number
  slhsBaik: number
}[] = [
  { id: 1, code: '11', name: 'ACEH', kejadian: 8, kasus: 612, meninggal: 0, kabkota: 6, slhsPemeriksaan: 215, slhsBaik: 118 },
  { id: 17, code: '51', name: 'BALI', kejadian: 3, kasus: 245, meninggal: 0, kabkota: 3, slhsPemeriksaan: 184, slhsBaik: 122 },
  { id: 9, code: '19', name: 'BANGKA BELITUNG', kejadian: 2, kasus: 138, meninggal: 0, kabkota: 2, slhsPemeriksaan: 96, slhsBaik: 58 },
  { id: 16, code: '36', name: 'BANTEN', kejadian: 10, kasus: 1124, meninggal: 0, kabkota: 6, slhsPemeriksaan: 342, slhsBaik: 194 },
  { id: 7, code: '17', name: 'BENGKULU', kejadian: 2, kasus: 152, meninggal: 0, kabkota: 2, slhsPemeriksaan: 112, slhsBaik: 61 },
  { id: 14, code: '34', name: 'DI YOGYAKARTA', kejadian: 24, kasus: 2380, meninggal: 0, kabkota: 5, slhsPemeriksaan: 318, slhsBaik: 206 },
  { id: 29, code: '75', name: 'GORONTALO', kejadian: 7, kasus: 520, meninggal: 0, kabkota: 4, slhsPemeriksaan: 118, slhsBaik: 64 },
  { id: 11, code: '31', name: 'DKI JAKARTA', kejadian: 11, kasus: 1190, meninggal: 0, kabkota: 6, slhsPemeriksaan: 428, slhsBaik: 268 },
  { id: 5, code: '15', name: 'JAMBI', kejadian: 4, kasus: 318, meninggal: 0, kabkota: 3, slhsPemeriksaan: 165, slhsBaik: 89 },
  { id: 12, code: '32', name: 'JAWA BARAT', kejadian: 59, kasus: 6420, meninggal: 1, kabkota: 24, slhsPemeriksaan: 1140, slhsBaik: 625 },
  { id: 13, code: '33', name: 'JAWA TENGAH', kejadian: 93, kasus: 9840, meninggal: 1, kabkota: 31, slhsPemeriksaan: 1285, slhsBaik: 712 },
  { id: 15, code: '35', name: 'JAWA TIMUR', kejadian: 70, kasus: 7510, meninggal: 0, kabkota: 29, slhsPemeriksaan: 1120, slhsBaik: 604 },
  { id: 20, code: '61', name: 'KALIMANTAN BARAT', kejadian: 7, kasus: 584, meninggal: 0, kabkota: 5, slhsPemeriksaan: 210, slhsBaik: 114 },
  { id: 22, code: '63', name: 'KALIMANTAN SELATAN', kejadian: 1, kasus: 82, meninggal: 0, kabkota: 1, slhsPemeriksaan: 164, slhsBaik: 92 },
  { id: 21, code: '62', name: 'KALIMANTAN TENGAH', kejadian: 2, kasus: 164, meninggal: 0, kabkota: 2, slhsPemeriksaan: 142, slhsBaik: 76 },
  { id: 23, code: '64', name: 'KALIMANTAN TIMUR', kejadian: 11, kasus: 980, meninggal: 0, kabkota: 6, slhsPemeriksaan: 245, slhsBaik: 136 },
  { id: 24, code: '65', name: 'KALIMANTAN UTARA', kejadian: 2, kasus: 144, meninggal: 0, kabkota: 2, slhsPemeriksaan: 74, slhsBaik: 42 },
  { id: 10, code: '21', name: 'KEPULAUAN RIAU', kejadian: 5, kasus: 425, meninggal: 0, kabkota: 4, slhsPemeriksaan: 132, slhsBaik: 75 },
  { id: 8, code: '18', name: 'LAMPUNG', kejadian: 17, kasus: 1685, meninggal: 0, kabkota: 9, slhsPemeriksaan: 298, slhsBaik: 162 },
  { id: 31, code: '81', name: 'MALUKU', kejadian: 1, kasus: 74, meninggal: 0, kabkota: 1, slhsPemeriksaan: 88, slhsBaik: 46 },
  { id: 32, code: '82', name: 'MALUKU UTARA', kejadian: 2, kasus: 162, meninggal: 0, kabkota: 2, slhsPemeriksaan: 92, slhsBaik: 49 },
  { id: 18, code: '52', name: 'NUSA TENGGARA BARAT', kejadian: 10, kasus: 895, meninggal: 0, kabkota: 6, slhsPemeriksaan: 224, slhsBaik: 121 },
  { id: 19, code: '53', name: 'NUSA TENGGARA TIMUR', kejadian: 9, kasus: 790, meninggal: 0, kabkota: 7, slhsPemeriksaan: 218, slhsBaik: 112 },
  { id: 33, code: '91', name: 'PAPUA', kejadian: 2, kasus: 156, meninggal: 0, kabkota: 2, slhsPemeriksaan: 84, slhsBaik: 44 },
  { id: 34, code: '92', name: 'PAPUA BARAT', kejadian: 1, kasus: 68, meninggal: 0, kabkota: 1, slhsPemeriksaan: 58, slhsBaik: 30 },
  { id: 38, code: '96', name: 'PAPUA BARAT DAYA', kejadian: 1, kasus: 72, meninggal: 0, kabkota: 1, slhsPemeriksaan: 62, slhsBaik: 32 },
  { id: 4, code: '14', name: 'RIAU', kejadian: 10, kasus: 912, meninggal: 0, kabkota: 6, slhsPemeriksaan: 248, slhsBaik: 134 },
  { id: 30, code: '76', name: 'SULAWESI BARAT', kejadian: 3, kasus: 230, meninggal: 0, kabkota: 3, slhsPemeriksaan: 104, slhsBaik: 56 },
  { id: 27, code: '73', name: 'SULAWESI SELATAN', kejadian: 11, kasus: 1020, meninggal: 0, kabkota: 8, slhsPemeriksaan: 336, slhsBaik: 185 },
  { id: 26, code: '72', name: 'SULAWESI TENGAH', kejadian: 14, kasus: 1245, meninggal: 0, kabkota: 7, slhsPemeriksaan: 194, slhsBaik: 102 },
  { id: 28, code: '74', name: 'SULAWESI TENGGARA', kejadian: 8, kasus: 690, meninggal: 0, kabkota: 5, slhsPemeriksaan: 178, slhsBaik: 95 },
  { id: 25, code: '71', name: 'SULAWESI UTARA', kejadian: 2, kasus: 168, meninggal: 0, kabkota: 2, slhsPemeriksaan: 148, slhsBaik: 82 },
  { id: 3, code: '13', name: 'SUMATERA BARAT', kejadian: 5, kasus: 438, meninggal: 0, kabkota: 4, slhsPemeriksaan: 214, slhsBaik: 120 },
  { id: 6, code: '16', name: 'SUMATERA SELATAN', kejadian: 13, kasus: 1180, meninggal: 0, kabkota: 8, slhsPemeriksaan: 286, slhsBaik: 158 },
  { id: 2, code: '12', name: 'SUMATERA UTARA', kejadian: 17, kasus: 1560, meninggal: 0, kabkota: 11, slhsPemeriksaan: 396, slhsBaik: 214 },
]

function parseIsoDateRangeFactor(fromStr?: string | null, toStr?: string | null): {
  from: string
  to: string
  ratio: number
} {
  const from = fromStr && /^\d{4}-\d{2}-\d{2}$/.test(fromStr) ? fromStr : '2026-01-01'
  const to = toStr && /^\d{4}-\d{2}-\d{2}$/.test(toStr) ? toStr : '2026-12-31'
  const d0 = new Date(`${from}T00:00:00Z`).getTime()
  const d1 = new Date(`${to}T00:00:00Z`).getTime()
  if (Number.isNaN(d0) || Number.isNaN(d1) || d1 < d0) {
    return { from: '2026-01-01', to: '2026-12-31', ratio: 1 }
  }
  const days = Math.max(1, Math.round((d1 - d0) / 86400000) + 1)
  return { from, to, ratio: Math.min(1, Math.max(0.08, days / 365)) }
}

function buildMbgDailyAndWeekly(
  totalKej: number,
  totalKas: number,
  totalMen: number,
  fromIso: string,
  toIso: string,
) {
  const year = Number(fromIso.slice(0, 4)) || 2026
  const startMonth = Math.max(1, Number(fromIso.slice(5, 7)) || 1)
  const endMonth = Math.min(12, Math.max(startMonth, Number(toIso.slice(5, 7)) || 12))
  const daily_series: {
    tanggal: string
    kejadian: number
    kasus: number
    meninggal: number
    terpapar: number
    rawat_inap: number
  }[] = []

  const anchorDates: string[] = []
  for (let m = startMonth; m <= endMonth; m += 1) {
    for (const day of [4, 12, 20, 27]) {
      const iso = `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      if (iso >= fromIso && iso <= toIso) {
        anchorDates.push(iso)
      }
    }
  }
  if (anchorDates.length === 0) anchorDates.push(fromIso)

  const weights = anchorDates.map((_, i) => 0.65 + ((i * 5 + 3) % 7) * 0.14)
  const wSum = weights.reduce((a, b) => a + b, 0) || 1
  let remKej = totalKej
  let remKas = totalKas
  let remMen = totalMen

  anchorDates.forEach((iso, idx) => {
    const isLast = idx === anchorDates.length - 1
    const frac = weights[idx] / wSum
    const kej = isLast ? Math.max(0, remKej) : Math.min(remKej, Math.round(totalKej * frac))
    const kas = isLast ? Math.max(0, remKas) : Math.min(remKas, Math.round(totalKas * frac))
    const men = isLast ? Math.max(0, remMen) : remMen > 0 && idx === Math.floor(anchorDates.length / 2) ? 1 : 0
    remKej = Math.max(0, remKej - kej)
    remKas = Math.max(0, remKas - kas)
    remMen = Math.max(0, remMen - men)
    if (kej > 0 || kas > 0 || anchorDates.length <= 12) {
      daily_series.push({
        tanggal: iso,
        kejadian: kej,
        kasus: kas,
        meninggal: men,
        terpapar: Math.round(kas * 3.2),
        rawat_inap: Math.max(0, Math.round(kas * 0.04)),
      })
    }
  })

  const weekMap = new Map<
    string,
    { year: number; week: number; week_start: string; label: string; kejadian: number; kasus: number; meninggal: number; terpapar: number }
  >()
  for (const d of daily_series) {
    const dt = new Date(`${d.tanggal}T00:00:00Z`)
    const jan1 = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1))
    const dayOfYear = Math.floor((dt.getTime() - jan1.getTime()) / 86400000) + 1
    const week = Math.min(52, Math.max(1, Math.ceil(dayOfYear / 7)))
    const yr = dt.getUTCFullYear()
    const key = `${yr}-W${String(week).padStart(2, '0')}`
    const cur = weekMap.get(key)
    if (cur) {
      cur.kejadian += d.kejadian
      cur.kasus += d.kasus
      cur.meninggal += d.meninggal
      cur.terpapar += d.terpapar
    } else {
      weekMap.set(key, {
        year: yr,
        week,
        week_start: d.tanggal,
        label: key,
        kejadian: d.kejadian,
        kasus: d.kasus,
        meninggal: d.meninggal,
        terpapar: d.terpapar,
      })
    }
  }
  const weekly_trend = Array.from(weekMap.values()).sort((a, b) =>
    a.year === b.year ? a.week - b.week : a.year - b.year,
  )

  return { daily_series, weekly_trend }
}

export function getPreviewMbgKeracunanPayload(
  scope?: UserRegionScope | null,
  params?: URLSearchParams,
) {
  const reqProvId = Number(params?.get('province_id') || scope?.province_id || 0) || null
  const reqKabId = Number(params?.get('kabkota_id') || scope?.kabkota_id || 0) || null
  const reqKec = (params?.get('kecamatan') || '').trim()
  const { from, to, ratio } = parseIsoDateRangeFactor(params?.get('from'), params?.get('to'))

  const provSeedFiltered = reqProvId
    ? PREVIEW_MBG_PROV_SEED.filter((p) => p.id === reqProvId)
    : PREVIEW_MBG_PROV_SEED

  const provRows = provSeedFiltered.map((p) => {
    const kej = Math.max(1, Math.round(p.kejadian * ratio))
    const kas = Math.max(kej * 12, Math.round(p.kasus * ratio))
    const men = ratio >= 0.4 ? p.meninggal : 0
    const terpapar = Math.round(kas * 3.1)
    return {
      id: p.id,
      name: p.name,
      parent: null as string | null,
      kejadian: kej,
      kasus: kas,
      meninggal: men,
      terpapar,
      rawat_inap: Math.max(0, Math.round(kas * 0.035)),
      cfr_pct: kas > 0 ? Number(((men / kas) * 100).toFixed(2)) : 0,
      ar_pct: terpapar > 0 ? Number(((kas / terpapar) * 100).toFixed(1)) : 0,
    }
  })

  const activeProv = reqProvId
    ? PREVIEW_MBG_PROV_SEED.find((p) => p.id === reqProvId) || {
        id: reqProvId,
        code: String(reqProvId),
        name: getPreviewProvinces().find((x) => x.id === reqProvId)?.name || `Provinsi ${reqProvId}`,
        kejadian: 6,
        kasus: 480,
        meninggal: 0,
        kabkota: 3,
        slhsPemeriksaan: 140,
        slhsBaik: 78,
      }
    : null

  const kabBaseList = reqProvId
    ? getPreviewKabkota(String(reqProvId))
    : PREVIEW_KABKOTA.map((k) => ({
        id: k.id,
        province_id: k.province_id,
        province_name: PREVIEW_MBG_PROV_SEED.find((p) => p.id === k.province_id)?.name || '',
        name: k.name,
      }))

  const filteredKabs = reqKabId
    ? kabBaseList.filter((k) => k.id === reqKabId)
    : kabBaseList

  const kabRows = filteredKabs.map((k, idx) => {
    const provInfo = PREVIEW_MBG_PROV_SEED.find((p) => p.id === k.province_id)
    const share = Math.max(0.12, 0.36 - idx * 0.045)
    const baseKej = Math.max(1, Math.round((provInfo?.kejadian || 8) * share * ratio))
    const baseKas = Math.max(baseKej * 18, Math.round((provInfo?.kasus || 640) * share * ratio))
    const men = 0
    const terpapar = Math.round(baseKas * 3.1)
    return {
      id: k.id,
      name: k.name,
      parent: provInfo?.name || k.province_name || null,
      kejadian: baseKej,
      kasus: baseKas,
      meninggal: men,
      terpapar,
      rawat_inap: Math.max(1, Math.round(baseKas * 0.035)),
      cfr_pct: 0,
      ar_pct: terpapar > 0 ? Number(((baseKas / terpapar) * 100).toFixed(1)) : 0,
    }
  })

  const kecBase = reqKabId
    ? getPreviewKecamatan(String(reqKabId)).map((x) => ({ name: x.label, kabkota_id: reqKabId }))
    : filteredKabs.slice(0, 6).flatMap((k) =>
        getPreviewKecamatan(String(k.id))
          .slice(0, 3)
          .map((x) => ({ name: x.label, kabkota_id: k.id })),
      )

  const filteredKecs = reqKec
    ? kecBase.filter((k) => k.name.toLowerCase() === reqKec.toLowerCase())
    : kecBase

  const kecRows = (filteredKecs.length > 0 ? filteredKecs : reqKec ? [{ name: reqKec, kabkota_id: reqKabId }] : []).map(
    (kc, idx) => {
      const kej = Math.max(1, Math.round((3 - (idx % 3)) * ratio))
      const kas = Math.max(14, Math.round((48 + (idx % 4) * 19) * ratio))
      const terpapar = Math.round(kas * 3.2)
      return {
        id: null as number | null,
        name: kc.name,
        parent:
          filteredKabs.find((k) => k.id === kc.kabkota_id)?.name ||
          activeProv?.name ||
          null,
        kejadian: kej,
        kasus: kas,
        meninggal: 0,
        terpapar,
        rawat_inap: Math.max(1, Math.round(kas * 0.04)),
        cfr_pct: 0,
        ar_pct: terpapar > 0 ? Number(((kas / terpapar) * 100).toFixed(1)) : 0,
      }
    },
  )

  const activeRows = reqKec ? kecRows : reqKabId ? kecRows : reqProvId ? kabRows : provRows
  const totalKejadian = activeRows.reduce((a, r) => a + r.kejadian, 0)
  const totalKasus = activeRows.reduce((a, r) => a + r.kasus, 0)
  const totalMeninggal = activeRows.reduce((a, r) => a + r.meninggal, 0)
  const totalTerpapar = activeRows.reduce((a, r) => a + r.terpapar, 0)
  const rawatInap = activeRows.reduce((a, r) => a + r.rawat_inap, 0)
  const provUnik = reqProvId ? 1 : provRows.length
  const kabUnik = reqKabId
    ? 1
    : reqProvId
    ? kabRows.length
    : PREVIEW_MBG_PROV_SEED.reduce((a, p) => a + p.kabkota, 0)

  const { daily_series, weekly_trend } = buildMbgDailyAndWeekly(
    totalKejadian,
    totalKasus,
    totalMeninggal,
    from,
    to,
  )

  const allProvincesOpts = (scope?.province_id
    ? PREVIEW_MBG_PROV_SEED.filter((p) => p.id === scope.province_id)
    : PREVIEW_MBG_PROV_SEED
  ).map((p) => ({ id: p.id, name: p.name }))

  const allKabOpts = (reqProvId
    ? getPreviewKabkota(String(reqProvId))
    : PREVIEW_KABKOTA.map((k) => ({ id: k.id, province_id: k.province_id, name: k.name }))
  )
    .filter((k) => (scope?.kabkota_id ? k.id === scope.kabkota_id : true))
    .map((k) => ({ id: k.id, province_id: k.province_id, name: k.name }))

  return {
    success: true,
    preview_mode: true,
    data: {
      kpis: {
        total_kejadian: totalKejadian,
        draf: Math.max(0, Math.round(totalKejadian * 0.04)),
        dilaporkan: totalKejadian,
        ditutup: Math.max(0, Math.round(totalKejadian * 0.18)),
        total_kasus: totalKasus,
        total_meninggal: totalMeninggal,
        total_terpapar: totalTerpapar,
        attack_rate_pct: totalTerpapar > 0 ? Number(((totalKasus / totalTerpapar) * 100).toFixed(2)) : 0,
        cfr_pct: totalKasus > 0 ? Number(((totalMeninggal / totalKasus) * 100).toFixed(2)) : 0,
        avg_inkubasi_jam: 4.5,
        rawat_inap: rawatInap,
        rawat_jalan: Math.max(0, totalKasus - rawatInap),
        sembuh: Math.max(0, totalKasus - totalMeninggal),
        total_sekolah_terdampak: Math.max(1, Math.round(totalKejadian * 1.3)),
        sppg_unik: Math.max(1, Math.round(totalKejadian * 0.65)),
        provinsi_unik: provUnik,
        kabkota_unik: kabUnik,
        lab_belum: Math.round(totalKejadian * 0.15),
        lab_dikirim: Math.round(totalKejadian * 0.25),
        lab_hasil: Math.round(totalKejadian * 0.6),
        slhs_ya: Math.round(totalKejadian * 0.38),
        slhs_tidak: Math.round(totalKejadian * 0.62),
        ikl_memenuhi: Math.round(totalKejadian * 0.44),
        ikl_tidak_memenuhi: Math.round(totalKejadian * 0.56),
        date_min: from,
        date_max: to,
      },
      weekly_trend,
      daily_series,
      daily_updates: daily_series.map((d) => ({
        tanggal: d.tanggal,
        kejadian: d.kejadian,
        kasus: d.kasus,
        meninggal: d.meninggal,
        rawat_inap: d.rawat_inap,
        rawat_jalan: Math.max(0, d.kasus - d.rawat_inap),
        sembuh: Math.max(0, d.kasus - d.meninggal),
      })),
      ranking: {
        provinsi: provRows,
        kabkota: kabRows,
        kecamatan: kecRows,
      },
      by_gejala: [
        { nama: 'Mual / Muntah', kejadian: Math.round(totalKejadian * 0.86), jumlah_kasus: Math.round(totalKasus * 0.78), pct_kasus: 78 },
        { nama: 'Nyeri Perut', kejadian: Math.round(totalKejadian * 0.72), jumlah_kasus: Math.round(totalKasus * 0.64), pct_kasus: 64 },
        { nama: 'Diare', kejadian: Math.round(totalKejadian * 0.61), jumlah_kasus: Math.round(totalKasus * 0.52), pct_kasus: 52 },
      ],
      demografi: {
        pria: Math.round(totalKasus * 0.49),
        wanita: Math.max(0, totalKasus - Math.round(totalKasus * 0.49)),
        usia: [
          { key: 'sd', label: '6–12 th (SD)', count: Math.round(totalKasus * 0.54) },
          { key: 'smp', label: '13–15 th (SMP)', count: Math.round(totalKasus * 0.28) },
          { key: 'sma', label: '16–18 th (SMA)', count: Math.round(totalKasus * 0.18) },
        ],
        balita: 0,
        ibu_hamil: 0,
        ibu_menyusui: 0,
      },
      lingkungan_sop: {
        slhs: { ya: Math.round(totalKejadian * 0.38), tidak: Math.round(totalKejadian * 0.62), kosong: 0 },
        ikl: { memenuhi: Math.round(totalKejadian * 0.44), tidak_memenuhi: Math.round(totalKejadian * 0.56), kosong: 0 },
        sumber_air: [],
        sop_gap: [],
        faktor_risiko: [],
        penjamah: { total: 120, tersertifikasi: 84, pct_tersertifikasi: 70 },
      },
      lab_sampel: [],
      sppg_incidents: [],
      heatmap: {
        weeks: weekly_trend.slice(-12).map((w) => ({
          year: w.year,
          week: w.week,
          start: w.week_start,
          label: `M${String(w.week).padStart(2, '0')}/${String(w.year).slice(-2)}`,
        })),
        by_province: provSeedFiltered.slice(0, 12).map((p, pIdx) => {
          const wSlice = weekly_trend.slice(-12)
          const valsKej = wSlice.map((_, wIdx) => {
            const activeThreshold = (pIdx + wIdx * 3) % 5
            const mult = wIdx >= wSlice.length - 4 ? 1.18 : 0.88
            return activeThreshold === 0 ? 0 : Math.max(1, Math.round((p.kejadian / Math.max(4, wSlice.length)) * mult))
          })
          const valsKas = valsKej.map((v) => v * Math.max(8, Math.round(p.kasus / Math.max(1, p.kejadian))))
          return {
            id: p.id,
            name: p.name,
            values_kejadian: valsKej,
            values_kasus: valsKas,
            total_kejadian: p.kejadian,
            total_kasus: p.kasus,
            total_meninggal: p.meninggal,
          }
        }),
      },
      map: {
        level: reqProvId ? ('kab' as const) : ('prov' as const),
        parent: reqProvId,
        regions: reqProvId
          ? kabRows.map((k, idx) => {
              const dki = DKI_KABKOTA_META.find((d) => d.id === k.id)
              const pSeed = PREVIEW_MBG_PROV_SEED.find((p) => p.id === reqProvId)
              return {
                key: String(k.id ?? idx + 1),
                name: k.name,
                geo: dki?.code || `${pSeed?.code || '31'}${String(idx + 1).padStart(2, '0')}`,
                sppg_unik: Math.max(1, Math.round(k.kejadian * 0.7)),
                kejadian: k.kejadian,
                kasus: k.kasus,
                meninggal: k.meninggal,
                terpapar: k.terpapar,
                lab_hasil: Math.round(k.kejadian * 0.6),
                ditutup: Math.round(k.kejadian * 0.2),
              }
            })
          : provSeedFiltered.map((p) => {
              const row = provRows.find((r) => r.id === p.id)
              return {
                key: String(p.id),
                name: p.name,
                geo: p.code,
                sppg_unik: Math.max(1, Math.round((row?.kejadian || p.kejadian) * 0.65)),
                kejadian: row?.kejadian ?? p.kejadian,
                kasus: row?.kasus ?? p.kasus,
                meninggal: row?.meninggal ?? p.meninggal,
                terpapar: row?.terpapar ?? Math.round(p.kasus * 3.1),
                lab_hasil: Math.round((row?.kejadian ?? p.kejadian) * 0.6),
                ditutup: Math.round((row?.kejadian ?? p.kejadian) * 0.18),
              }
            }),
        points: [],
      },
      recent_incidents: [],
      filter_options: {
        provinces: allProvincesOpts,
        kabkota: allKabOpts,
        sppg: [],
        kecamatan: kecBase,
      },
    },
  }
}

export function getPreviewMbgGiziPayload(
  scope?: UserRegionScope | null,
  params?: URLSearchParams,
) {
  const reqProvId = Number(params?.get('province_id') || scope?.province_id || 0) || null
  const reqKabId = Number(params?.get('kabkota_id') || scope?.kabkota_id || 0) || null
  const { from, to, ratio } = parseIsoDateRangeFactor(params?.get('from'), params?.get('to'))

  const provList = reqProvId
    ? PREVIEW_MBG_PROV_SEED.filter((p) => p.id === reqProvId)
    : PREVIEW_MBG_PROV_SEED

  const basePemeriksaan = provList.reduce((a, p) => a + p.slhsPemeriksaan, 0) || 120
  const baseBaik = provList.reduce((a, p) => a + p.slhsBaik, 0) || 68
  const kabScale = reqKabId ? 0.22 : 1

  const totalKunjungan = Math.max(1, Math.round(basePemeriksaan * kabScale * ratio))
  const rekap12Baik = Math.max(0, Math.min(totalKunjungan, Math.round(baseBaik * kabScale * ratio)))
  const rekap12BelumBaik = Math.max(0, totalKunjungan - rekap12Baik)
  const provUnik = reqProvId ? 1 : Math.min(34, provList.length)
  const kabUnik = reqKabId
    ? 1
    : reqProvId
    ? Math.max(1, getPreviewKabkota(String(reqProvId)).length)
    : 195

  const giziWeeks = Array.from({ length: 12 }, (_, idx) => {
    const w = 37 + idx
    const y = Number(to.slice(0, 4)) || 2026
    // Kunjungan & Rekomendasikan (laik) trend upward; Tidak Direkomendasikan trends downward (improvement)
    const waveUp = 0.78 + idx * 0.032 + Math.sin((idx + 1) * 0.85) * 0.11
    const waveDown = 1.18 - idx * 0.03 + Math.cos((idx + 2) * 0.75) * 0.1
    const wkKunj = Math.max(1, Math.round((totalKunjungan / 12) * waveUp))
    const wkBaik = Math.min(wkKunj, Math.max(0, Math.round((rekap12Baik / 12) * (waveUp * 1.04))))
    const wkBelum = Math.max(0, Math.round((rekap12BelumBaik / 12) * waveDown))
    const wkStart = `${y}-${String(Math.min(12, Math.floor((w - 1) / 4) + 1)).padStart(2, '0')}-${String(1 + ((w - 1) % 4) * 7).padStart(2, '0')}`
    return {
      year: y,
      week: w,
      week_start: wkStart,
      label: `M${String(w).padStart(2, '0')}/${String(y).slice(-2)}`,
      kunjungan: wkKunj,
      dikirim: Math.round(wkKunj * 0.94),
      draf: Math.max(0, wkKunj - Math.round(wkKunj * 0.94)),
      rekap12_baik: wkBaik,
      rekap12_belum_baik: wkBelum,
      avg_skor: Number((74 + idx * 0.5 + (idx % 3) * 0.6).toFixed(1)),
    }
  })

  return {
    success: true,
    preview_mode: true,
    data: {
      kpis: {
        total_kunjungan: totalKunjungan,
        dikirim: Math.round(totalKunjungan * 0.94),
        draf: Math.max(0, totalKunjungan - Math.round(totalKunjungan * 0.94)),
        sppg_unik: Math.max(1, Math.round(totalKunjungan * 0.42)),
        puskesmas_unik: Math.max(1, Math.round(totalKunjungan * 0.28)),
        provinsi_unik: provUnik,
        kabkota_unik: kabUnik,
        total_formulir_tersimpan: totalKunjungan * 9,
        total_formulir_dikirim: Math.round(totalKunjungan * 8.4),
        rekap12_baik: rekap12Baik,
        rekap12_belum_baik: rekap12BelumBaik,
        rekap13_baik: Math.round(rekap12Baik * 0.96),
        rekap13_belum_baik: Math.max(0, totalKunjungan - Math.round(rekap12Baik * 0.96)),
        avg_skor_sop: 78.4,
        wilayah_3t_ya: Math.round(totalKunjungan * 0.11),
        alergi_ya: Math.round(totalKunjungan * 0.06),
        date_min: from,
        date_max: to,
      },
      by_formulir: [],
      f1_ketenagaan: {
        total: totalKunjungan,
        pengawas_sesuai: rekap12Baik,
        penjamah_b1_sesuai: Math.round(totalKunjungan * 0.72),
        pelatihan_b2_sesuai: Math.round(totalKunjungan * 0.68),
        avg_penjamah: 8.4,
      },
      f2_sop: [],
      weekly_trend: giziWeeks,
      daily_series: [],
      temuan: [],
      skor_distribusi: [],
      sppg_form: [],
      heatmap: {
        weeks: giziWeeks.map((w) => ({
          year: w.year,
          week: w.week,
          start: w.week_start,
          label: w.label,
        })),
        by_province: provList.slice(0, 14).map((p, pIdx) => ({
          id: p.id,
          name: p.name,
          values_kunjungan: giziWeeks.map((_, wIdx) =>
            (pIdx + wIdx) % 4 === 0 && wIdx < 6
              ? 0
              : Math.max(1, Math.round((p.slhsPemeriksaan / 12) * (0.85 + wIdx * 0.03))),
          ),
          values_belum_baik: giziWeeks.map((_, wIdx) =>
            Math.max(0, Math.round(((p.slhsPemeriksaan - p.slhsBaik) / 12) * (1.1 - wIdx * 0.03))),
          ),
          total_kunjungan: Math.max(1, Math.round(p.slhsPemeriksaan * kabScale * ratio)),
          rekap12_baik: Math.max(0, Math.round(p.slhsBaik * kabScale * ratio)),
          rekap12_belum_baik: Math.max(0, Math.round((p.slhsPemeriksaan - p.slhsBaik) * kabScale * ratio)),
        })),
        by_form: [],
      },
      sppg_summary: [],
      map: {
        level: reqProvId ? ('kab' as const) : ('prov' as const),
        parent: reqProvId,
        regions: reqProvId
          ? getPreviewKabkota(String(reqProvId)).map((k, idx) => {
              const dki = DKI_KABKOTA_META.find((d) => d.id === k.id)
              const pSeed = PREVIEW_MBG_PROV_SEED.find((p) => p.id === reqProvId)
              const share = Math.max(0.12, 0.34 - idx * 0.04)
              const kunj = Math.max(1, Math.round(totalKunjungan * share))
              const baik = Math.min(kunj, Math.round(kunj * 0.6))
              return {
                key: String(k.id),
                name: k.name,
                geo: dki?.code || `${pSeed?.code || '31'}${String(idx + 1).padStart(2, '0')}`,
                sppg_unik: Math.max(1, Math.round(kunj * 0.42)),
                kunjungan: kunj,
                dikirim: Math.round(kunj * 0.94),
                rekap12_baik: baik,
                rekap12_belum_baik: Math.max(0, kunj - baik),
                avg_skor: 78.4,
              }
            })
          : provList.map((p) => {
              const kunj = Math.max(1, Math.round(p.slhsPemeriksaan * ratio))
              const baik = Math.min(kunj, Math.round(p.slhsBaik * ratio))
              return {
                key: String(p.id),
                name: p.name,
                geo: p.code,
                sppg_unik: Math.max(1, Math.round(kunj * 0.42)),
                kunjungan: kunj,
                dikirim: Math.round(kunj * 0.94),
                rekap12_baik: baik,
                rekap12_belum_baik: Math.max(0, kunj - baik),
                avg_skor: 78.4,
              }
            }),
        points: [],
      },
      recent_kunjungan: [],
      filter_options: {
        provinces: (scope?.province_id
          ? PREVIEW_MBG_PROV_SEED.filter((p) => p.id === scope.province_id)
          : PREVIEW_MBG_PROV_SEED
        ).map((p) => ({ id: p.id, name: p.name })),
        kabkota: (reqProvId
          ? getPreviewKabkota(String(reqProvId))
          : PREVIEW_KABKOTA.map((k) => ({ id: k.id, province_id: k.province_id, name: k.name }))
        )
          .filter((k) => (scope?.kabkota_id ? k.id === scope.kabkota_id : true))
          .map((k) => ({ id: k.id, province_id: k.province_id, name: k.name })),
        sppg: [],
      },
    },
  }
}

interface PreviewKabSeed {
  id: number
  province_id: number
  name: string
  kecamatan: string[]
}

const PREVIEW_KABKOTA: PreviewKabSeed[] = [
  { id: 279, province_id: 17, name: 'KAB. BANGLI', kecamatan: ['Bangli', 'Kintamani', 'Susut', 'Tembuku'] },
  { id: 276, province_id: 17, name: 'KAB. BADUNG', kecamatan: ['Abiansemal', 'Kuta', 'Kuta Utara', 'Mengwi'] },
  { id: 280, province_id: 17, name: 'KOTA DENPASAR', kecamatan: ['Denpasar Barat', 'Denpasar Selatan', 'Denpasar Timur', 'Denpasar Utara'] },
  { id: 1, province_id: 1, name: 'KAB. ACEH BESAR', kecamatan: ['Baitussalam', 'Darussalam', 'Ingin Jaya'] },
  { id: 2, province_id: 1, name: 'KOTA BANDA ACEH', kecamatan: ['Baiturrahman', 'Kuta Alam', 'Syiah Kuala'] },
  { id: 155, province_id: 11, name: 'Administrasi Kepulauan Seribu', kecamatan: ['Kepulauan Seribu Selatan', 'Kepulauan Seribu Utara'] },
  { id: 156, province_id: 11, name: 'Kota Administrasi Jakarta Pusat', kecamatan: ['Cempaka Putih', 'Gambir', 'Johar Baru', 'Kemayoran', 'Menteng', 'Sawah Besar', 'Senen', 'Tanah Abang'] },
  { id: 157, province_id: 11, name: 'Kota Administrasi Jakarta Utara', kecamatan: ['Cilincing', 'Kelapa Gading', 'Koja', 'Pademangan', 'Penjaringan', 'Tanjung Priok'] },
  { id: 158, province_id: 11, name: 'Kota Administrasi Jakarta Barat', kecamatan: JAKBAR_KECAMATAN_META.map((k) => k.name) },
  { id: 159, province_id: 11, name: 'Kota Administrasi Jakarta Selatan', kecamatan: ['Cilandak', 'Jagakarsa', 'Kebayoran Baru', 'Kebayoran Lama', 'Mampang Prapatan', 'Pancoran', 'Pasar Minggu', 'Pesanggrahan', 'Setiabudi', 'Tebet'] },
  { id: 160, province_id: 11, name: 'Kota Administrasi Jakarta Timur', kecamatan: ['Cakung', 'Cipayung', 'Ciracas', 'Duren Sawit', 'Jatinegara', 'Kramat Jati', 'Makasar', 'Matraman', 'Pasar Rebo', 'Pulo Gadung'] },
  { id: 161, province_id: 12, name: 'KOTA BANDUNG', kecamatan: ['Antapani', 'Buahbatu', 'Coblong', 'Sukajadi'] },
  { id: 162, province_id: 12, name: 'KAB. BANDUNG', kecamatan: ['Baleendah', 'Cileunyi', 'Soreang'] },
  { id: 201, province_id: 13, name: 'KOTA SEMARANG', kecamatan: ['Banyumanik', 'Candisari', 'Tembalang'] },
  { id: 241, province_id: 15, name: 'KOTA SURABAYA', kecamatan: ['Gubeng', 'Rungkut', 'Tegalsari'] },
]

export function getPreviewKabkota(provinceId?: string | null) {
  const pid = Number(provinceId)
  const list = PREVIEW_KABKOTA.filter((k) => (!pid ? true : k.province_id === pid))
  if (list.length === 0 && pid) {
    const prov = PREVIEW_PROVINCES[pid - 1]
    const pName = prov?.provinsi || `Provinsi ${pid}`
    return [
      { id: pid * 100 + 1, province_id: pid, province_name: pName, name: `KAB. ${pName} INDUK`, latitude: prov?.latitude ?? null, longitude: prov?.longitude ?? null },
      { id: pid * 100 + 2, province_id: pid, province_name: pName, name: `KOTA ${pName} PUSAT`, latitude: prov?.latitude ?? null, longitude: prov?.longitude ?? null },
    ]
  }
  return list.map((k) => {
    const dki = DKI_KABKOTA_META.find((d) => d.id === k.id)
    const pGeo = PREVIEW_PROVINCES[k.province_id - 1]
    return {
      id: k.id,
      province_id: k.province_id,
      province_name: pGeo?.provinsi || '',
      name: k.name,
      latitude: dki?.latitude ?? pGeo?.latitude ?? null,
      longitude: dki?.longitude ?? pGeo?.longitude ?? null,
    }
  })
}

export function getPreviewKecamatan(kabkotaId?: string | null) {
  const kid = Number(kabkotaId)
  const found = PREVIEW_KABKOTA.find((k) => k.id === kid)
  const kecList = found?.kecamatan || ['Kecamatan Pusat', 'Kecamatan Utara', 'Kecamatan Selatan']
  return kecList.map((name, i) => ({
    value: name,
    label: name,
    n: 12 - i,
  }))
}

function unitNamesForScope(provId?: string | null, kabId?: string | null, kecName?: string | null) {
  const kid = Number(kabId)
  if (kecName && kecName.toLowerCase().includes('kintamani')) {
    return [
      'PKM. KINTAMANI I',
      'PKM. KINTAMANI II',
      'PKM. KINTAMANI III',
      'PKM. KINTAMANI IV',
      'PKM. KINTAMANI V',
      'PKM. KINTAMANI VI',
    ]
  }
  if (kecName) {
    const upper = kecName.toUpperCase()
    return [`PKM. ${upper} I`, `PKM. ${upper} II`, `KLINIK ${upper}`]
  }
  if (kid === 158) {
    return [
      'PKM. KEC. KALIDERES',
      'PKM. KEC. PALMERAH',
      'PKM. KEC. CENGKARENG',
      'PKM. KEC. GROGOL PETAMBURAN',
      'PKM. KEC. KEBON JERUK',
      'PKM. KEC. KEMBANGAN',
      'PKM. KEC. TAMAN SARI',
      'PKM. KEC. TAMBORA',
    ]
  }
  if (kid === 279) {
    return ['RS. BANGLI', 'PKM. KINTAMANI I', 'PKM. KINTAMANI II', 'PKM. BANGLI', 'PKM. SUSUT I', 'PKM. TEMBUKU I']
  }
  if (provId) {
    const prov = PREVIEW_PROVINCES[Number(provId) - 1]?.provinsi || `PROV ${provId}`
    return [`PKM. ${prov} I`, `PKM. ${prov} II`, `RSUD ${prov}`]
  }
  return ['PKM. KINTAMANI I', 'PKM. KINTAMANI II', 'RS. BANGLI', 'PKM. GAMBIR']
}

export function getPreviewUnits(provinceId?: string | null, kabkotaId?: string | null, kecName?: string | null) {
  return unitNamesForScope(provinceId, kabkotaId, kecName).map((label) => ({
    value: label,
    label,
    kind: label.startsWith('RS') ? 'Rumah Sakit' : label.startsWith('KLINIK') ? 'Klinik' : 'Puskesmas',
    ebs: 0,
    pe: 8,
    kabkota: PREVIEW_KABKOTA.find((k) => k.id === Number(kabkotaId))?.name || null,
    in_master: true,
  }))
}

export function getPreviewAnalisaOpsi(kabId?: string | null, sumber?: string | null) {
  const penyakit =
    sumber === 'ebs'
      ? [
          { value: 'd41', label: 'Gigitan Hewan Penular Rabies (GHPR)', kasus: 612, baris: 280 },
          { value: 'd18', label: 'Suspek Campak', kasus: 425, baris: 195 },
          { value: 'd46', label: 'Diare Akut', kasus: 390, baris: 164 },
          { value: 'd20', label: 'Suspek Dengue', kasus: 318, baris: 142 },
          { value: 'd62', label: 'Keracunan Pangan', kasus: 245, baris: 78 },
          { value: 'rili (penyakit serupa influenza)', label: 'ILI (Penyakit Serupa Influenza)', kasus: 194, baris: 92 },
          { value: 'd34', label: 'Malaria', kasus: 112, baris: 48 },
          { value: 'd26', label: 'Leptospirosis', kasus: 56, baris: 29 },
        ]
      : FALLBACK_IBS_SEED.filter((d) => !d.is_total).map((d, idx) => ({
          value: d.kode || `P${idx}`,
          label: d.nama || d.nama_asli || '',
          kasus: Math.max(0, 240 - idx * 8),
          baris: Math.max(1, 30 - idx),
        }))
  const kecamatan = kabId ? getPreviewKecamatan(kabId) : []
  return {
    success: true,
    preview_mode: true,
    penyakit,
    kecamatan,
    opsi: {
      kelompok: [
        { value: 'Pemerintah', label: 'Pemerintah' },
        { value: 'TNI', label: 'TNI' },
        { value: 'Polri', label: 'Polri' },
        { value: 'Swasta', label: 'Swasta' },
      ],
    },
  }
}

const PREVIEW_DISEASE_WEIGHTS: Record<string, number> = {
  ISPA: 4.5,
  '01AWD': 2.2,
  '04ARI': 1.15,
  '21STF': 0.8,
  '16SDF': 0.95,
  '08DBT': 0.35,
  '24ILI': 0.6,
  '27HFMD': 0.25,
}

function previewWeekSeed(
  code: string,
  year: number,
  week: number,
  kelompok: string,
  kec: string,
  prov = '',
  kab = ''
): number {
  if (code === '12MAL' && kec.toLowerCase().includes('kintamani')) return 0
  let hash = 0
  const key = `${code}|${kelompok}|${prov}|${kab}|${kec}|${year}`
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997
  const geoScale = kec ? 0.9 : kab ? 3.5 : prov ? 9.5 : 38
  const kelScale = kelompok && kelompok !== '-' ? 0.55 : 1
  const weight = PREVIEW_DISEASE_WEIGHTS[code] ?? 0.5
  const base = 7 + (hash % 9)
  const wave = Math.round(
    Math.sin((week + (hash % 7)) * 0.42) * 3.8 + (week === 42 ? 8 : 0) + (week >= 45 ? 3 : 0)
  )
  const yrFactor = year === 2024 ? 0.85 : year === 2025 ? 0.94 : 1
  return Math.max(0, Math.round((base + Math.max(0, wave)) * yrFactor * geoScale * kelScale * weight))
}

export function getPreviewAnalisaPivot(params: URLSearchParams) {
  const baris = params.get('baris') || 'periode'
  const kolom = params.get('kolom') || 'penyakit'
  const sy = Math.min(2030, Math.max(2015, Number(params.get('sy')) || 2026))
  const ey = Math.min(2030, Math.max(sy, Number(params.get('ey')) || sy))
  const sw = Math.min(53, Math.max(1, Number(params.get('sw')) || 1))
  const ew = Math.min(53, Math.max(1, Number(params.get('ew')) || 48))
  const prov = params.get('prov') || ''
  const kab = params.get('kab') || ''
  const kec = params.get('kec') || ''
  const kelompok = params.get('kelompok') || ''

  if (baris === 'wilayah' && kolom === 'none') {
    const reqPenyakit = (params.get('penyakit') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const selectedCodes = reqPenyakit.length > 0 ? reqPenyakit : ['01AWD']

    const calcWeight = (seedName: string, baseScale: number) => {
      let total = 0
      for (const code of selectedCodes) {
        for (let y = sy; y <= ey; y += 1) {
          const maxW = getWeeksInYear(y)
          const wStart = y === sy ? Math.min(maxW, sw) : 1
          const wEnd = y === ey ? Math.min(maxW, ew) : maxW
          for (let w = wStart; w <= wEnd; w += 1) {
            total += previewWeekSeed(code, y, w, kelompok, seedName, prov, kab)
          }
        }
      }
      return Math.max(0, Math.round(total * baseScale))
    }

    if (kec) {
      const units = unitNamesForScope(prov, kab, kec)
      return {
        success: true,
        preview_mode: true,
        data: units.map((u, idx) => {
          const ks = calcWeight(u, Math.max(0.4, 1.3 - idx * 0.14))
          return [u, u, 'Jumlah', '', 10 + idx, ks, 0, 0, Math.min(10, ks), 0, 1]
        }),
      }
    }

    if (kab) {
      const kecs = getPreviewKecamatan(kab)
      return {
        success: true,
        preview_mode: true,
        data: kecs.map((k, idx) => {
          const ks = calcWeight(k.label, Math.max(0.5, 1.8 - idx * 0.12))
          return [k.label, k.value, 'Jumlah', '', 16 + idx, ks, 0, 0, Math.round(ks * 0.15), 0, 4]
        }),
      }
    }

    if (prov) {
      const kabs = getPreviewKabkota(prov)
      return {
        success: true,
        preview_mode: true,
        data: kabs.map((k, idx) => {
          const ks = calcWeight(k.name, Math.max(0.8, 3.2 - idx * 0.3))
          return [k.name, String(k.id), 'Jumlah', '', 40 + idx * 5, ks, 0, 0, Math.round(ks * 0.12), 0, 18]
        }),
      }
    }

    const provs = getPreviewProvinces()
    return {
      success: true,
      preview_mode: true,
      data: provs.map((p) => {
        const seedProv = PREVIEW_PROVINCES.find((sp) => sp.kode === p.code)
        const scale = Math.max(0.8, (seedProv?.unitTotal || 180) / 110)
        const ks = calcWeight(p.name, scale)
        return [p.name, String(p.id), 'Jumlah', '', Math.round(scale * 45), ks, 0, 0, Math.round(ks * 0.08), 0, seedProv?.unitTotal || 120]
      }),
    }
  }

  const reqPenyakit = (params.get('penyakit') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const selectedCodes =
    reqPenyakit.length > 0
      ? reqPenyakit
      : FALLBACK_IBS_SEED.filter((d) => !d.is_total && d.kode).map((d) => String(d.kode))
  const data: (string | number)[][] = []

  for (let y = sy; y <= ey; y += 1) {
    const maxW = getWeeksInYear(y)
    const wStart = y === sy ? Math.min(maxW, sw) : 1
    const wEnd = y === ey ? Math.min(maxW, ew) : maxW
    for (let w = wStart; w <= wEnd; w += 1) {
      const label = `${y}-M${w}`
      const wsKey = `${y}-${String(w).padStart(2, '0')}-01`
      for (const code of selectedCodes) {
        const meta = FALLBACK_IBS_SEED.find((d) => d.kode === code)
        const pNama = meta?.nama || meta?.nama_asli || code
        const kasus = previewWeekSeed(code, y, w, kelompok, kec, prov, kab)
        data.push([label, wsKey, pNama, `k${code}`, 2, kasus, 0, 0, kasus >= 18 ? 1 : 0, 0, 2])
      }
    }
  }

  return {
    success: true,
    preview_mode: true,
    data,
  }
}

export function getPreviewAnalisaDaftar(params: URLSearchParams) {
  const unit = (params.get('q') || '').trim()
  const pivot = getPreviewAnalisaPivot(params)
  const rows = pivot.data.map((r, idx) => ({
    no: `IBS-2026-${String(idx + 1).padStart(6, '0')}`,
    minggu: String(r[0]),
    unit: unit || 'PKM. KINTAMANI I',
    penyakit: String(r[2]),
    kasus: Number(r[5] || 0),
    kematian: 0,
    kelompok: params.get('kelompok') || 'Pemerintah',
  }))
  return {
    success: true,
    preview_mode: true,
    total: rows.length,
    data: rows,
  }
}

export interface PreviewEbs717KpiBlock {
  ok: number
  gagal: number
  na: number
  belum?: number
  pct: number | null
  meanAll: number | null
  meanOk: number | null
  meanGagal: number | null
  medianDays?: number | null
}

export interface PreviewEbs717Row {
  key: string
  wilayah: string
  totalLaporan: number
  pctDeteksi: number | null
  pctNotifikasi: number | null
  pctRespon: number | null
  pctLengkap: number | null
  t1Mean: number | null
  t2Mean: number | null
  t3Mean: number | null
  responCepatCount: number
  responLambatCount: number
  belumResponCount: number
  discardedCount: number
}

function seededUnit(seedStr: string): number {
  let h = 2166136261
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

export function getPreviewEbs717Payload(params: URLSearchParams, scope?: UserRegionScope | null) {
  const mode = params.get('mode') || 'minggu'
  const tahun = Number(params.get('tahun')) || 2026
  const minggu = Number(params.get('minggu')) || (scope ? 47 : 49)
  const mingguAkhir = Number(params.get('minggu_akhir')) || minggu
  const bulan = Number(params.get('bulan')) || 12
  const t3Mode = params.get('t3_mode') || 'pe'
  const penyakit = (params.get('penyakit') || '').trim()
  const reqLevel = params.get('level') || (scope?.kabkota_id ? 'kabkota' : scope?.province_id ? 'provinsi' : 'nasional')
  const provFilter = scope?.province_id ? String(scope.province_id) : (params.get('prov') || '')
  const kabFilter = scope?.kabkota_id ? String(scope.kabkota_id) : (params.get('kab') || '')

  let sw = minggu
  let ew = minggu
  let customDays = 0
  if (mode === 'tanggal') {
    const t1 = (params.get('tgl1') || '').trim()
    const t2 = (params.get('tgl2') || '').trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(t1) && /^\d{4}-\d{2}-\d{2}$/.test(t2)) {
      const d0 = new Date(`${t1}T00:00:00Z`).getTime()
      const d1 = new Date(`${t2}T00:00:00Z`).getTime()
      if (!Number.isNaN(d0) && !Number.isNaN(d1)) {
        customDays = Math.max(1, Math.round(Math.abs(d1 - d0) / 86400000) + 1)
      }
    }
  } else if (mode === 'rentang') {
    sw = Math.min(minggu, mingguAkhir)
    ew = Math.max(minggu, mingguAkhir)
  } else if (mode === 'bulan') {
    sw = Math.max(1, Math.min(52, (bulan - 1) * 4 + 1))
    ew = Math.min(getWeeksInYear(tahun), sw + 3)
  } else if (mode === 'tahun') {
    sw = 1
    ew = getWeeksInYear(tahun)
  }

  const weekSpanScale =
    mode === 'tanggal'
      ? Math.max(0.6, Math.min(18, (customDays / 7) * 0.72))
      : mode === 'minggu'
      ? 1
      : mode === 'rentang'
      ? Math.max(1, ew - sw + 1) * 0.72
      : mode === 'bulan'
      ? 3.2
      : 18
  const diseaseScale = penyakit ? 0.24 : 1
  const t3BonusPct = t3Mode === 'respon_pertama' ? 6 : t3Mode === 'lab' ? -14 : 0
  const t3MeanScale = t3Mode === 'respon_pertama' ? 0.72 : t3Mode === 'lab' ? 1.45 : 1

  let regionSeeds: { key: string; wilayah: string; baseLap: number }[] = []
  let levelLabel = 'Provinsi'

  if (kabFilter || reqLevel === 'kabkota') {
    const targetKab = kabFilter || '158'
    levelLabel = 'Kecamatan'
    regionSeeds = getPreviewKecamatan(targetKab).map((k, idx) => ({
      key: k.value,
      wilayah: k.label,
      baseLap: Math.max(2, Math.round((8 - idx * 0.6) * weekSpanScale * diseaseScale)),
    }))
  } else if (provFilter || reqLevel === 'provinsi') {
    const targetProv = provFilter || '11'
    levelLabel = 'Kab/Kota'
    regionSeeds = getPreviewKabkota(targetProv).map((k, idx) => ({
      key: String(k.id),
      wilayah: k.name,
      baseLap: Math.max(3, Math.round((28 - idx * 3.4) * weekSpanScale * diseaseScale)),
    }))
  } else {
    levelLabel = 'Provinsi'
    regionSeeds = PREVIEW_PROVINCES.map((p, idx) => {
      const weight = p.unitTotal > 800 ? 250 : p.unitTotal > 320 ? 155 : p.unitTotal > 180 ? 64 : 18
      return {
        key: String(idx + 1),
        wilayah: p.provinsi === 'JAKARTA' ? 'DKI JAKARTA' : p.provinsi,
        baseLap: Math.max(1, Math.round((weight * 0.85) * weekSpanScale * diseaseScale)),
      }
    })
  }

  let t1OkAll = 0
  let t1GagalAll = 0
  let t1NaAll = 0
  let t2OkAll = 0
  let t2GagalAll = 0
  let t3OkAll = 0
  let t3GagalAll = 0
  let t3BelumAll = 0
  let c717OkAll = 0
  let c717GagalAll = 0
  let t1Weighted = 0
  let t1OkWeighted = 0
  let t1FailWeighted = 0
  let t2Weighted = 0
  let t2OkWeighted = 0
  let t2FailWeighted = 0
  let t3Weighted = 0
  let t3OkWeighted = 0
  let t3FailWeighted = 0

  const rows: PreviewEbs717Row[] = regionSeeds.map((reg) => {
    const r1 = seededUnit(`${reg.wilayah}|${tahun}|${sw}|${ew}|t1|${penyakit}`)
    const r2 = seededUnit(`${reg.wilayah}|${tahun}|${sw}|${ew}|t2|${penyakit}`)
    const r3 = seededUnit(`${reg.wilayah}|${tahun}|${sw}|${ew}|t3|${t3Mode}`)

    const total = Math.max(1, reg.baseLap)
    const naCnt = Math.round(total * (0.08 + r1 * 0.14))
    const t1Den = Math.max(1, total - naCnt)
    const p1 = Math.min(100, Math.max(68, Math.round((78 + r1 * 22) * 10) / 10))
    const t1Ok = Math.min(t1Den, Math.round((p1 / 100) * t1Den))
    const t1Fail = Math.max(0, t1Den - t1Ok)

    const p2 = Math.min(100, Math.max(15, Math.round((28 + r2 * 70) * 10) / 10))
    const t2Ok = Math.min(total, Math.round((p2 / 100) * total))
    const t2Fail = Math.max(0, total - t2Ok)

    const belumCnt = Math.round(total * (0.42 + r3 * 0.25))
    const t3Den = Math.max(1, total - belumCnt)
    const p3Raw = Math.min(100, Math.max(55, 86 + t3BonusPct + (r3 - 0.3) * 20))
    const p3 = Math.round(p3Raw * 10) / 10
    const t3Ok = Math.min(t3Den, Math.round((p3 / 100) * t3Den))
    const t3Fail = Math.max(0, t3Den - t3Ok)

    const pComplete = Math.round(((t1Ok / t1Den) * (t2Ok / total) * (t3Ok / t3Den)) * 62 * 10) / 10
    const completeOk = Math.min(t1Den, Math.round((pComplete / 100) * t1Den))
    const completeFail = Math.max(0, t1Den - completeOk)

    const t1Mean = Number((0.8 + (100 - p1) * 0.18 + r1 * 3.8).toFixed(1))
    const t2Mean = Number((0.4 + (100 - p2) * 0.095 + r2 * 1.4).toFixed(1))
    const t3Mean = Number(((0.2 + (100 - p3) * 0.06 + r3 * 0.9) * t3MeanScale).toFixed(1))

    t1OkAll += t1Ok
    t1GagalAll += t1Fail
    t1NaAll += naCnt
    t2OkAll += t2Ok
    t2GagalAll += t2Fail
    t3OkAll += t3Ok
    t3GagalAll += t3Fail
    t3BelumAll += belumCnt
    c717OkAll += completeOk
    c717GagalAll += completeFail

    t1Weighted += t1Mean * t1Den
    t1OkWeighted += Math.min(2.6, t1Mean * 0.65) * t1Ok
    t1FailWeighted += Math.max(9.5, t1Mean * 4.4) * t1Fail
    t2Weighted += t2Mean * total
    t2OkWeighted += 0.4 * t2Ok
    t2FailWeighted += Math.max(1.8, t2Mean * 1.65) * t2Fail
    t3Weighted += t3Mean * t3Den
    t3OkWeighted += Math.max(0.1, t3Mean * 0.7) * t3Ok
    t3FailWeighted += Math.max(7.5, t3Mean * 3.2) * t3Fail

    return {
      key: reg.key,
      wilayah: reg.wilayah,
      totalLaporan: total,
      pctDeteksi: p1,
      pctNotifikasi: p2,
      pctRespon: p3,
      pctLengkap: pComplete,
      t1Mean,
      t2Mean,
      t3Mean,
      responCepatCount: t3Ok,
      responLambatCount: t3Fail,
      belumResponCount: belumCnt,
      discardedCount: 0,
    }
  })

  const totalLaporan = rows.reduce((a, r) => a + r.totalLaporan, 0)
  const t1DenAll = t1OkAll + t1GagalAll
  const t2DenAll = t2OkAll + t2GagalAll
  const t3DenAll = t3OkAll + t3GagalAll
  const c717DenAll = c717OkAll + c717GagalAll

  return {
    success: true,
    preview_mode: true,
    chartKind: 'duration' as const,
    sourceLabel: 'Laporan EBS SKDR (Preview Mode · form_ebs_new)',
    levelLabel,
    totalLaporan,
    kpis: {
      deteksi: {
        ok: t1OkAll,
        gagal: t1GagalAll,
        na: t1NaAll,
        pct: t1DenAll > 0 ? Number(((t1OkAll / t1DenAll) * 100).toFixed(1)) : null,
        meanAll: t1DenAll > 0 ? Number((t1Weighted / t1DenAll).toFixed(1)) : null,
        meanOk: t1OkAll > 0 ? Number((t1OkWeighted / t1OkAll).toFixed(1)) : null,
        meanGagal: t1GagalAll > 0 ? Number((t1FailWeighted / t1GagalAll).toFixed(1)) : null,
      },
      notifikasi: {
        ok: t2OkAll,
        gagal: t2GagalAll,
        na: 0,
        pct: t2DenAll > 0 ? Number(((t2OkAll / t2DenAll) * 100).toFixed(1)) : null,
        meanAll: t2DenAll > 0 ? Number((t2Weighted / t2DenAll).toFixed(1)) : null,
        meanOk: t2OkAll > 0 ? Number((t2OkWeighted / t2OkAll).toFixed(1)) : null,
        meanGagal: t2GagalAll > 0 ? Number((t2FailWeighted / t2GagalAll).toFixed(1)) : null,
      },
      respons: {
        ok: t3OkAll,
        gagal: t3GagalAll,
        na: 0,
        belum: t3BelumAll,
        pct: t3DenAll > 0 ? Number(((t3OkAll / t3DenAll) * 100).toFixed(1)) : null,
        meanAll: t3DenAll > 0 ? Number((t3Weighted / t3DenAll).toFixed(1)) : null,
        meanOk: t3OkAll > 0 ? Number((t3OkWeighted / t3OkAll).toFixed(1)) : null,
        meanGagal: t3GagalAll > 0 ? Number((t3FailWeighted / t3GagalAll).toFixed(1)) : null,
      },
      lengkap: {
        ok: c717OkAll,
        gagal: c717GagalAll,
        na: t1NaAll,
        pct: c717DenAll > 0 ? Number(((c717OkAll / c717DenAll) * 100).toFixed(1)) : null,
        meanAll: null,
        meanOk: null,
        meanGagal: null,
      },
    },
    rows,
  }
}

export function getPreviewEbs717DetailRows(wilayahName: string, penyakit?: string | null) {
  const diseases = [
    penyakit || 'Gigitan Hewan Penular Rabies (GHPR)',
    'Suspek Dengue',
    'Suspek Campak',
    'Diare Akut',
    'ILI (Penyakit Serupa Influenza)',
    'Keracunan Pangan',
  ]
  const statuses = ['Terverifikasi', 'Dalam investigasi', 'Terverifikasi', 'Terverifikasi']
  const responses = ['≤ 24 jam', '> 24 jam', 'Belum direspons', '≤ 24 jam']
  return Array.from({ length: 12 }, (_, idx) => ({
    no: `EBS-2026-${String(41200 + idx * 17)}`,
    tanggal: `2026-12-${String(13 + (idx % 6)).padStart(2, '0')}`,
    minggu: 'M49/26',
    unit: idx % 3 === 0 ? `RSUD ${wilayahName}` : `PKM. ${wilayahName} ${idx + 1}`,
    provinsi: wilayahName,
    kabkota: wilayahName,
    penyakit: diseases[idx % diseases.length],
    kasus: 1 + (idx % 5),
    kematian: 0,
    status_rumor: statuses[idx % statuses.length],
    respon: idx % 4 === 2 ? null : responses[idx % responses.length],
    verif: statuses[idx % statuses.length],
  }))
}

export function getPreviewEbsDashPayload(params: URLSearchParams, scope?: UserRegionScope | null) {
  const provFilter = scope?.province_id ? String(scope.province_id) : (params.get('province_id') || '')
  const kabFilter = scope?.kabkota_id ? String(scope.kabkota_id) : (params.get('kabkota_id') || '')
  const allProvs = getPreviewProvinces()
  const scopedProvs = scope ? allProvs.filter((p) => p.id === scope.province_id) : allProvs
  const scopedKabs = getPreviewKabkota(provFilter || undefined)
  const visibleKabs = scope?.kabkota_id ? scopedKabs.filter((k) => k.id === scope.kabkota_id) : scopedKabs
  const useKabLevel = Boolean(provFilter || kabFilter || params.get('level') === 'kab')

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const w = 41 + i
    return { year: 2026, week: w, start: `2026-10-${String(4 + i * 7).padStart(2, '0')}`, label: `M${w}` }
  })
  const scale = kabFilter ? 0.12 : provFilter ? 0.3 : 1
  const sc = (n: number) => Math.max(1, Math.round(n * scale))

  const regionRows = (useKabLevel ? visibleKabs : scopedProvs).map((r, idx) => {
    const base = Math.max(2, Math.round((42 - idx * 3) * scale))
    return {
      key: String(r.id),
      name: r.name,
      geo: 'code' in r ? String((r as { code?: string }).code || r.id) : String(r.id),
      lat: typeof r.latitude === 'number' ? r.latitude : -6.2,
      lng: typeof r.longitude === 'number' ? r.longitude : 106.8,
      laporan: base,
      dikirim: base,
      draf: 0,
      kasus: base * 3,
      kematian: idx % 4 === 0 ? 1 : 0,
      klb: idx % 5 === 0 ? 1 : 0,
      spesimen: Math.round(base * 0.4),
      unit_unik: Math.max(1, Math.round(base * 0.65)),
    }
  })

  const totalLap = regionRows.reduce((a, b) => a + (b.laporan || 0), 0)
  const totalKas = regionRows.reduce((a, b) => a + (b.kasus || 0), 0)
  const totalMat = regionRows.reduce((a, b) => a + (b.kematian || 0), 0)

  const diseaseSeeds = [
    { penyakit: 'Gigitan Hewan Penular Rabies (GHPR)', laporan: sc(185), kasus: sc(240), kematian: sc(2), klb: sc(3), terverifikasi: sc(160) },
    { penyakit: 'Suspek Dengue', laporan: sc(142), kasus: sc(412), kematian: sc(4), klb: sc(5), terverifikasi: sc(128) },
    { penyakit: 'Suspek Campak', laporan: sc(118), kasus: sc(290), kematian: sc(1), klb: sc(4), terverifikasi: sc(104) },
    { penyakit: 'Keracunan Pangan', laporan: sc(64), kasus: sc(480), kematian: sc(1), klb: sc(12), terverifikasi: sc(58) },
    { penyakit: 'Diare Akut', laporan: sc(88), kasus: sc(310), kematian: 0, klb: sc(2), terverifikasi: sc(75) },
  ]

  return {
    success: true,
    preview_mode: true,
    data: {
      kpis: {
        total_laporan: totalLap,
        dikirim: totalLap,
        draf: 0,
        total_kasus: totalKas,
        total_kematian: totalMat,
        cfr_pct: totalKas > 0 ? Number(((totalMat / totalKas) * 100).toFixed(2)) : 0,
        klb_ya: sc(26),
        klb_berlangsung: sc(9),
        klb_berakhir: sc(17),
        spesimen_ya: sc(124),
        lab_diperiksa: sc(112),
        lab_positif: sc(41),
        tatalaksana_ya: sc(310),
        w1_ya: sc(18),
        sk_klb_ya: sc(14),
        tgc_ya: sc(22),
        pfr_ya: sc(240),
        komrisk_ya: sc(280),
        koordinasi_ya: sc(265),
        unit_unik: sc(198),
        provinsi_unik: scope ? 1 : scopedProvs.length,
        kabkota_unik: scope?.kabkota_id ? 1 : visibleKabs.length || 6,
        date_min: '2026-01-01',
        date_max: '2026-12-16',
      },
      weekly_trend: weeks.map((w, i) => ({
        year: w.year,
        week: w.week,
        week_start: w.start,
        label: w.label,
        laporan: sc(48 + (i % 3) * 11),
        dikirim: sc(48 + (i % 3) * 11),
        draf: 0,
        kasus: sc(145 + (i % 4) * 28),
        kematian: i % 3 === 0 ? 1 : 0,
        klb: sc(2 + (i % 2)),
      })),
      by_disease: diseaseSeeds,
      by_status_kejadian: [
        { status_kejadian: 'Terverifikasi', laporan: Math.round(totalLap * 0.72), kasus: Math.round(totalKas * 0.74), kematian: totalMat },
        { status_kejadian: 'Dalam investigasi', laporan: Math.round(totalLap * 0.2), kasus: Math.round(totalKas * 0.2), kematian: 0 },
        { status_kejadian: 'Discarded', laporan: Math.max(0, totalLap - Math.round(totalLap * 0.92)), kasus: Math.round(totalKas * 0.06), kematian: 0 },
      ],
      by_sumber_informasi: [
        { sumber: 'Puskesmas / Fasyankes', laporan: Math.round(totalLap * 0.58), kasus: Math.round(totalKas * 0.52) },
        { sumber: 'Rumah Sakit', laporan: Math.round(totalLap * 0.24), kasus: Math.round(totalKas * 0.26) },
        { sumber: 'Masyarakat / Media', laporan: Math.round(totalLap * 0.18), kasus: Math.round(totalKas * 0.22) },
      ],
      by_jenis_unit: [
        { jenis_unit: 'Puskesmas', laporan: Math.round(totalLap * 0.68), kasus: Math.round(totalKas * 0.65), unit_unik: sc(130) },
        { jenis_unit: 'Rumah Sakit', laporan: Math.round(totalLap * 0.24), kasus: Math.round(totalKas * 0.28), unit_unik: sc(48) },
        { jenis_unit: 'Klinik / PHEOC', laporan: Math.round(totalLap * 0.08), kasus: Math.round(totalKas * 0.07), unit_unik: sc(20) },
      ],
      by_lab_hasil: [
        { hasil: 'Demam Dengue / DBD', laporan: sc(42), diperiksa: sc(40), positif: sc(24) },
        { hasil: 'Campak Rubella', laporan: sc(28), diperiksa: sc(26), positif: sc(12) },
      ],
      by_tatalaksana: [
        { jenis: 'Pengobatan', count: sc(240) },
        { jenis: 'Isolasi', count: sc(78) },
        { jenis: 'Rujukan', count: sc(54) },
      ],
      intervensi: [
        { key: 'pfr', label: 'Pengendalian Faktor Risiko', ya: sc(240), tidak: sc(18), kosong: sc(12) },
        { key: 'komrisk', label: 'Komunikasi Risiko', ya: sc(280), tidak: sc(14), kosong: sc(8) },
        { key: 'koordinasi', label: 'Koordinasi Lintas Sektor', ya: sc(265), tidak: sc(20), kosong: sc(10) },
      ],
      age_sex_pyramid: [
        { band: '1_4th', label: '1–4 Tahun', pria: sc(28), wanita: sc(24), total: sc(52) },
        { band: '5_14th', label: '5–14 Tahun', pria: sc(46), wanita: sc(41), total: sc(87) },
        { band: '15_44th', label: '15–44 Tahun', pria: sc(74), wanita: sc(68), total: sc(142) },
        { band: '45_59th', label: '45–59 Tahun', pria: sc(32), wanita: sc(29), total: sc(61) },
      ],
      heatmap: {
        weeks,
        by_province: regionRows.slice(0, 8).map((r) => ({
          id: Number(r.key) || null,
          name: r.name,
          values_laporan: weeks.map((_, i) => Math.max(1, Math.round(((r.laporan || 2) / 8) * (0.8 + (i % 3) * 0.2)))),
          values_kasus: weeks.map((_, i) => Math.max(1, Math.round(((r.kasus || 4) / 8) * (0.8 + (i % 3) * 0.2)))),
          total_laporan: r.laporan || 0,
          total_kasus: r.kasus || 0,
          total_kematian: r.kematian || 0,
        })),
        by_disease: diseaseSeeds.map((d) => ({
          name: d.penyakit,
          values_laporan: weeks.map((_, i) => Math.max(1, Math.round((d.laporan / 8) * (0.75 + (i % 4) * 0.15)))),
          values_kasus: weeks.map((_, i) => Math.max(1, Math.round((d.kasus / 8) * (0.75 + (i % 4) * 0.15)))),
          total_laporan: d.laporan,
          total_kasus: d.kasus,
          total_kematian: d.kematian,
        })),
      },
      map: {
        level: useKabLevel ? ('kab' as const) : ('prov' as const),
        parent: provFilter ? Number(provFilter) : null,
        regions: regionRows,
        points: regionRows.slice(0, 12).map((r) => ({
          unit_nama: `PKM. ${r.name}`,
          jenis_unit: 'Puskesmas',
          province_name: scope?.province_name || r.name,
          kabkota_name: r.name,
          lat: r.lat ?? -6.2,
          lng: r.lng ?? 106.8,
          coord_source: 'preview',
          laporan: r.laporan,
          kasus: r.kasus,
          kematian: r.kematian,
          klb: r.klb,
          last_date: '2026-12-14',
        })),
      },
      recent_reports: getPreviewEbs717DetailRows(scope?.label || 'DKI Jakarta').map((row, idx) => ({
        id: idx + 1,
        no_laporan: row.no,
        status: 'dikirim',
        tgl_laporan: row.tanggal,
        tgl_rumor: row.tanggal,
        penyakit_rumor: row.penyakit,
        penyakit_terverifikasi: row.penyakit,
        status_kejadian: row.status_rumor,
        province_name: row.provinsi,
        kabkota_name: row.kabkota,
        unit_nama: row.unit,
        jenis_unit: 'Puskesmas',
        jml_kasus: row.kasus,
        jml_kematian: row.kematian,
        klb: idx % 4 === 0 ? 'Ya' : 'Tidak',
        klb_status: idx % 4 === 0 ? 'Masih Berlangsung' : null,
        spesimen: 'Ya',
      })),
      filter_options: {
        provinces: scopedProvs.map((p) => ({ id: p.id, name: p.name })),
        kabkota: visibleKabs.map((k) => ({ id: k.id, province_id: k.province_id, name: k.name })),
        penyakit: diseaseSeeds.map((d) => d.penyakit),
        jenis_unit: ['Puskesmas', 'Rumah Sakit', 'Klinik'],
        status_kejadian: ['Terverifikasi', 'Dalam investigasi', 'Discarded'],
        date_min: '2026-01-01',
        date_max: '2026-12-16',
      },
    },
  }
}

export function getPreviewIbsDashPayload(params: URLSearchParams, scope?: UserRegionScope | null) {
  const provFilter = scope?.province_id ? String(scope.province_id) : (params.get('province_id') || '')
  const kabFilter = scope?.kabkota_id ? String(scope.kabkota_id) : (params.get('kabkota_id') || '')
  const allProvs = getPreviewProvinces()
  const scopedProvs = scope ? allProvs.filter((p) => p.id === scope.province_id) : allProvs
  const scopedKabs = getPreviewKabkota(provFilter || undefined)
  const visibleKabs = scope?.kabkota_id ? scopedKabs.filter((k) => k.id === scope.kabkota_id) : scopedKabs
  const useKabLevel = Boolean(provFilter || kabFilter || params.get('level') === 'kab')
  const scale = kabFilter ? 0.14 : provFilter ? 0.35 : 1
  const sc = (n: number) => Math.max(1, Math.round(n * scale))

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const w = 41 + i
    return { year: 2026, week: w, start: `2026-10-${String(4 + i * 7).padStart(2, '0')}`, label: `M${w}` }
  })

  const regionRows = (useKabLevel ? visibleKabs : scopedProvs).map((r, idx) => {
    const lap = sc(Math.max(4, 34 - idx * 2))
    return {
      key: String(r.id),
      name: r.name,
      geo: 'code' in r ? String((r as { code?: string }).code || r.id) : String(r.id),
      lat: typeof r.latitude === 'number' ? r.latitude : -6.2,
      lng: typeof r.longitude === 'number' ? r.longitude : 106.8,
      agregat_laporan: lap,
      agregat_kasus: lap * 12,
      agregat_kematian: idx % 6 === 0 ? 1 : 0,
      agregat_lab: sc(8),
      agregat_kunjungan: lap * 65,
      individu_pasien: sc(Math.max(2, 14 - idx)),
      individu_meninggal: 0,
      unit_unik: Math.max(1, Math.round(lap * 0.7)),
    }
  })

  const diseasesSeed = FALLBACK_IBS_SEED.filter((d) => !d.is_total).slice(0, 12).map((d, idx) => ({
    kode: String(d.kode || `P${idx}`),
    kode_sms: String(d.kode_sms || 'A'),
    nama: String(d.nama || d.nama_asli || ''),
    agregat_kasus: sc(Math.max(20, 420 - idx * 32)),
    agregat_kematian: idx % 5 === 0 ? 1 : 0,
    agregat_lab: sc(Math.max(2, 18 - idx)),
    agregat_laporan_terisi: sc(45),
    individu_pasien: sc(Math.max(2, 24 - idx * 2)),
    individu_meninggal: 0,
  }))

  const totAgrLap = regionRows.reduce((a, r) => a + (r.agregat_laporan || 0), 0)
  const totAgrKas = regionRows.reduce((a, r) => a + (r.agregat_kasus || 0), 0)
  const totAgrKunj = regionRows.reduce((a, r) => a + (r.agregat_kunjungan || 0), 0)
  const totInd = regionRows.reduce((a, r) => a + (r.individu_pasien || 0), 0)

  return {
    success: true,
    preview_mode: true,
    data: {
      kpis: {
        agregat: {
          total_laporan: totAgrLap,
          dikirim: totAgrLap,
          draf: 0,
          total_kasus: totAgrKas,
          total_kematian: sc(4),
          total_lab: sc(36),
          total_kunjungan: totAgrKunj,
          cfr_pct: totAgrKas > 0 ? Number(((sc(4) / totAgrKas) * 100).toFixed(2)) : 0,
          proporsi_kunjungan_pct: totAgrKunj > 0 ? Number(((totAgrKas / totAgrKunj) * 100).toFixed(2)) : 0,
          nihil_count: sc(12),
          unit_unik: sc(240),
          provinsi_unik: scope ? 1 : scopedProvs.length,
          kabkota_unik: scope?.kabkota_id ? 1 : visibleKabs.length || 6,
        },
        individu: {
          total_laporan: totInd,
          dikirim: totInd,
          draf: 0,
          pria: Math.round(totInd * 0.52),
          wanita: Math.max(0, totInd - Math.round(totInd * 0.52)),
          meninggal: 0,
          dalam_perawatan: sc(14),
          sakit: Math.round(totInd * 0.45),
          sehat: Math.round(totInd * 0.45),
          dengan_vital: Math.round(totInd * 0.8),
          dengan_soap: Math.round(totInd * 0.72),
          unit_unik: sc(48),
          provinsi_unik: scope ? 1 : scopedProvs.length,
          kabkota_unik: scope?.kabkota_id ? 1 : visibleKabs.length || 6,
        },
      },
      weekly_trend: weeks.map((w, i) => ({
        tahun: w.year,
        minggu: w.week,
        week_start: w.start,
        label: w.label,
        agregat_laporan: sc(80 + (i % 3) * 12),
        agregat_kasus: sc(960 + (i % 4) * 140),
        agregat_kematian: 0,
        agregat_lab: sc(6),
        agregat_kunjungan: sc(6400),
        individu_pasien: sc(24 + (i % 3) * 5),
        individu_meninggal: 0,
      })),
      by_disease: diseasesSeed,
      individu_demographics: {
        by_kelamin: [
          { label: 'Laki-laki', count: Math.round(totInd * 0.52) },
          { label: 'Perempuan', count: Math.max(0, totInd - Math.round(totInd * 0.52)) },
        ],
        by_status_akhir: [
          { label: 'Sembuh / Sehat', count: Math.round(totInd * 0.5) },
          { label: 'Masih Sakit / Rawat Jalan', count: Math.round(totInd * 0.4) },
          { label: 'Dalam Perawatan', count: Math.round(totInd * 0.1) },
        ],
        by_age_group: [
          { group: '1–4 th', pria: sc(12), wanita: sc(10), total: sc(22) },
          { group: '5–14 th', pria: sc(18), wanita: sc(16), total: sc(34) },
          { group: '15–44 th', pria: sc(24), wanita: sc(22), total: sc(46) },
        ],
        by_pekerjaan: [
          { label: 'Pelajar / Mahasiswa', count: sc(36) },
          { label: 'Karyawan Swasta', count: sc(24) },
          { label: 'Ibu Rumah Tangga', count: sc(18) },
        ],
        by_status_imunisasi: [
          { label: 'Lengkap', count: sc(52) },
          { label: 'Tidak Lengkap / Tidak Diketahui', count: sc(28) },
        ],
        by_imt_kategori: [
          { kategori: 'Normal', count: sc(45) },
          { kategori: 'Gemuk / Obesitas', count: sc(18) },
        ],
        vital_summary: {
          tinggi: { count: sc(48), avg: 161.4, min: 92, max: 182 },
          berat: { count: sc(48), avg: 56.2, min: 13, max: 88 },
          imt: { count: sc(48), avg: 21.8, min: 15.2, max: 29.4 },
          suhu: { count: sc(48), avg: 37.6, min: 36.2, max: 39.4 },
          sistole: { count: sc(38), avg: 118, min: 90, max: 145 },
          diastole: { count: sc(38), avg: 78, min: 60, max: 95 },
        },
      },
      by_jenis_unit: [
        { jenis_unit: 'Puskesmas', agregat_laporan: Math.round(totAgrLap * 0.72), agregat_kasus: Math.round(totAgrKas * 0.7), individu_pasien: Math.round(totInd * 0.65) },
        { jenis_unit: 'Rumah Sakit', agregat_laporan: Math.round(totAgrLap * 0.2), agregat_kasus: Math.round(totAgrKas * 0.24), individu_pasien: Math.round(totInd * 0.35) },
      ],
      by_kelompok: [
        { kelompok: 'Pemerintah', laporan: Math.round(totAgrLap * 0.85), kasus: Math.round(totAgrKas * 0.84) },
        { kelompok: 'Swasta', laporan: Math.max(1, Math.round(totAgrLap * 0.15)), kasus: Math.round(totAgrKas * 0.16) },
      ],
      top_units: regionRows.slice(0, 6).map((r) => ({
        unit_nama: `PKM. ${r.name}`,
        jenis_unit: 'Puskesmas',
        province_name: scope?.province_name || r.name,
        kabkota_name: r.name,
        agregat_laporan: r.agregat_laporan || 0,
        agregat_kasus: r.agregat_kasus || 0,
        agregat_kunjungan: r.agregat_kunjungan || 0,
        individu_pasien: r.individu_pasien || 0,
      })),
      heatmap: {
        weeks,
        by_province: regionRows.slice(0, 8).map((r) => ({
          id: Number(r.key) || null,
          name: r.name,
          values_agregat_kasus: weeks.map((_, i) => Math.max(1, Math.round(((r.agregat_kasus || 10) / 8) * (0.8 + (i % 3) * 0.15)))),
          values_agregat_laporan: weeks.map(() => Math.max(1, Math.round((r.agregat_laporan || 4) / 8))),
          values_individu_pasien: weeks.map(() => Math.max(1, Math.round((r.individu_pasien || 2) / 8))),
          total_agregat_laporan: r.agregat_laporan || 0,
          total_agregat_kasus: r.agregat_kasus || 0,
          total_individu_pasien: r.individu_pasien || 0,
        })),
        by_disease: diseasesSeed.slice(0, 8).map((d) => ({
          kode: d.kode,
          kode_sms: d.kode_sms,
          name: d.nama,
          values_agregat_kasus: weeks.map((_, i) => Math.max(1, Math.round((d.agregat_kasus / 8) * (0.8 + (i % 3) * 0.15)))),
          values_individu_pasien: weeks.map(() => Math.max(1, Math.round(d.individu_pasien / 8))),
          total_agregat_kasus: d.agregat_kasus,
          total_individu_pasien: d.individu_pasien,
        })),
      },
      map: {
        level: useKabLevel ? ('kab' as const) : ('prov' as const),
        parent: provFilter ? Number(provFilter) : null,
        regions: regionRows,
        points: regionRows.slice(0, 10).map((r) => ({
          unit_nama: `PKM. ${r.name}`,
          jenis_unit: 'Puskesmas',
          province_name: scope?.province_name || r.name,
          kabkota_name: r.name,
          lat: r.lat ?? -6.2,
          lng: r.lng ?? 106.8,
          coord_source: 'preview',
          agregat_laporan: r.agregat_laporan,
          agregat_kasus: r.agregat_kasus,
          agregat_kematian: r.agregat_kematian,
          individu_pasien: r.individu_pasien,
          last_periode: 'M48/2026',
        })),
      },
      recent_agregat: regionRows.slice(0, 6).map((r, idx) => ({
        id: idx + 1,
        no_laporan: `IBS-2026-${String(1200 + idx)}`,
        status: 'dikirim',
        tahun: 2026,
        minggu: 48,
        province_name: scope?.province_name || r.name,
        kabkota_name: r.name,
        unit_nama: `PKM. ${r.name}`,
        jenis_unit: 'Puskesmas',
        kelompok: 'Pemerintah',
        total_kasus: r.agregat_kasus || 0,
        total_kematian: r.agregat_kematian || 0,
        total_lab: r.agregat_lab || 0,
        total_kunjungan: r.agregat_kunjungan || 0,
      })),
      recent_individu: regionRows.slice(0, 5).map((r, idx) => ({
        id: idx + 1,
        no_laporan: `IND-2026-${String(420 + idx)}`,
        status: 'dikirim',
        tahun: 2026,
        minggu: 48,
        tgl_periksa: '2026-12-01',
        penyakit_kode: '01AWD',
        penyakit_label: 'Diare Akut',
        kelamin: idx % 2 === 0 ? 'L' : 'P',
        umur: `${18 + idx * 4} th`,
        status_akhir: 'Sembuh',
        diagnosa: 'Diare Akut',
        province_name: scope?.province_name || r.name,
        kabkota_name: r.name,
        unit_nama: `PKM. ${r.name}`,
      })),
      filter_options: {
        years: [2024, 2025, 2026],
        provinces: scopedProvs.map((p) => ({ id: p.id, name: p.name })),
        kabkota: visibleKabs.map((k) => ({ id: k.id, province_id: k.province_id, name: k.name })),
        diseases: FALLBACK_IBS_SEED.filter((d) => !d.is_total).map((d) => ({
          kode: String(d.kode || ''),
          kode_sms: String(d.kode_sms || ''),
          nama: String(d.nama || d.nama_asli || ''),
        })),
        jenis_unit: ['Puskesmas', 'Rumah Sakit', 'Klinik'],
      },
    },
  }
}

export function getPreviewAnalisaSpasial(
  params: URLSearchParams,
  scope?: UserRegionScope | null,
) {
  const sumber = (params.get('sumber') || 'semua').toLowerCase()
  const sy = Number(params.get('sy') || 2026) || 2026
  const ey = Number(params.get('ey') || sy) || sy
  const sw = Number(params.get('sw') || 1) || 1
  const ew = Number(params.get('ew') || 48) || 48
  const rawProv = params.get('prov') || (scope?.province_id ? String(scope.province_id) : '')
  const rawKab = params.get('kab') || (scope?.kabkota_id ? String(scope.kabkota_id) : '')

  const srcScale = sumber === 'ebs' ? 0.14 : sumber === 'ibs' ? 0.86 : 1
  const provs = getPreviewProvinces()
  const matchedProv = scope?.province_id
    ? provs.find((p) => p.id === scope.province_id)
    : rawProv
    ? provs.find((p) => String(p.id) === rawProv) ||
      provs.find((p) => String(p.code) === rawProv.padStart(2, '0'))
    : null

  const wilayah = matchedProv
    ? getPreviewKabkota(String(matchedProv.id)).map((k, idx) => {
        const dki = DKI_KABKOTA_META.find((d) => d.id === k.id)
        const kabCode = dki?.code || `${matchedProv.code}${String(idx + 1).padStart(2, '0')}`
        const baseKasus = Math.round((3400 + ((k.id * 97) % 5800)) * srcScale)
        const kematian = Math.max(0, Math.round(baseKasus * 0.0025))
        const alert = Math.max(4, Math.round(baseKasus * 0.018))
        const klb = Math.max(0, Math.round(alert * 0.08))
        return {
          id: k.id,
          code: kabCode,
          nama: k.name,
          lat: k.latitude ?? matchedProv.latitude,
          lon: k.longitude ?? matchedProv.longitude,
          kasus: baseKasus,
          kematian,
          laporan: Math.max(12, Math.round(baseKasus * 0.06)),
          alert,
          klb,
          unit: Math.max(8, 24 + (idx % 5) * 14),
          cfr: baseKasus > 0 ? Number(((kematian / baseKasus) * 100).toFixed(2)) : 0,
          porsi: null,
          kasus_prev: Math.round(baseKasus * 0.94),
          chg_periode: 6.4,
          minggu_ini: Math.round(baseKasus / 48),
          minggu_lalu: Math.round((baseKasus / 48) * 0.96),
          chg_minggu: 4.2,
          seri: null,
          dipilih: rawKab ? String(k.id) === rawKab || kabCode === rawKab : false,
        }
      })
    : PREVIEW_PROVINCES.map((p, idx) => {
        const baseKasus = Math.round((p.unitTotal * 48 + (p.belum + p.sudah) * 19) * srcScale)
        const kematian = Math.max(0, Math.round(baseKasus * 0.0018))
        const alert = Math.round((p.belum + p.sudah) * (sumber === 'ebs' ? 0.35 : 1))
        const klb = Math.max(0, Math.round(alert * 0.07))
        return {
          id: idx + 1,
          code: p.kode,
          nama: idx + 1 === 11 ? 'DKI Jakarta' : p.provinsi,
          lat: p.latitude,
          lon: p.longitude,
          kasus: baseKasus,
          kematian,
          laporan: Math.round(p.unitTotal * 14 * srcScale),
          alert,
          klb,
          unit: p.unitTotal,
          cfr: baseKasus > 0 ? Number(((kematian / baseKasus) * 100).toFixed(2)) : 0,
          porsi: null,
          kasus_prev: Math.round(baseKasus * 0.95),
          chg_periode: 5.3,
          minggu_ini: Math.round(baseKasus / 48),
          minggu_lalu: Math.round((baseKasus / 48) * 0.97),
          chg_minggu: 3.1,
          seri: null,
          dipilih: false,
        }
      })

  const filteredWilayah =
    matchedProv && rawKab
      ? wilayah.filter((w) => String(w.id) === rawKab || w.code === rawKab)
      : wilayah
  const activeList = filteredWilayah.length > 0 ? filteredWilayah : wilayah

  // Build 12-week realistic surveillance curve for KPI sparklines & Map Dock Epidemic Curve
  const spanCount = Math.max(8, Math.min(12, ey > sy ? 12 : Math.max(8, ew - sw + 1)))
  const endWeek = Math.max(spanCount, Math.min(52, ew))
  const startWeek = Math.max(1, endWeek - spanCount + 1)
  const yrShort = String(ey).slice(-2)
  const mingguMeta = Array.from({ length: spanCount }, (_, idx) => {
    const wk = startWeek + idx
    const monthNum = Math.min(12, Math.max(1, Math.ceil((wk * 12) / 52)))
    const dayNum = Math.min(28, 1 + ((wk - 1) % 4) * 7)
    return {
      ws: `${ey}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`,
      label: `M${String(wk).padStart(2, '0')}/${yrShort}`,
    }
  })

  // Distinct deterministic wave profiles per metric (mix of rising green & declining red trends)
  const seedShift =
    (sumber === 'ebs' ? 1.3 : sumber === 'ibs' ? 0.5 : 0.9) +
    (matchedProv ? matchedProv.id * 0.17 : 0) +
    (ey % 5) * 0.25

  const makeWeights = (slope: number, amp: number, phase: number) => {
    const raw = mingguMeta.map((_, i) => {
      const t = spanCount > 1 ? i / (spanCount - 1) : 1
      const v = 1 + slope * (t - 0.45) + Math.sin(i * 0.85 + phase + seedShift) * amp + (i % 3 === 1 ? 0.04 : -0.02)
      return Math.max(0.25, v)
    })
    const sum = raw.reduce((a, b) => a + b, 0) || 1
    return raw.map((x) => x / sum)
  }

  const wKasus = makeWeights(sumber === 'ebs' ? 0.34 : 0.28, 0.12, 3.6) // rising trend (green)
  const wAlert = makeWeights(sumber === 'ebs' ? 0.26 : -0.22, 0.13, sumber === 'ebs' ? 3.8 : 0.6) // EBS rises (green), IBS dips (red)
  const wLap = makeWeights(0.26, 0.08, 3.9) // compliance laporan rises (green)
  const wKlb = makeWeights(-0.28, 0.14, 0.8) // KLB controlled downward (red)
  const wMgl = makeWeights(-0.24, 0.12, 1.2) // fatality declining (red)

  const distribute = (total: number, weights: number[]) => {
    if (total <= 0) return weights.map(() => 0)
    return weights.map((wt) => Math.max(0, Math.round(total * wt)))
  }

  const wilayahWithSeri = wilayah.map((w, idx) => {
    const phaseOff = (idx % 5) * 0.18
    const kSeri = distribute(w.kasus, makeWeights(sumber === 'ebs' ? 0.26 : 0.22, 0.14, 0.4 + phaseOff))
    const aSeri = distribute(w.alert, makeWeights(sumber === 'ebs' ? 0.16 : -0.13, 0.16, 1.2 + phaseOff))
    const lSeri = distribute(w.laporan, makeWeights(0.15, 0.1, 2.1 + phaseOff))
    const bSeri = distribute(w.klb, makeWeights(-0.24, 0.15, 0.9 + phaseOff))
    const mSeri = distribute(w.kematian, makeWeights(-0.2, 0.14, 1.8 + phaseOff))
    const mIni = kSeri[kSeri.length - 1] ?? w.minggu_ini
    const mLalu = kSeri[kSeri.length - 2] ?? w.minggu_lalu
    const chgW = mLalu > 0 ? Math.round(((mIni - mLalu) * 1000) / mLalu) / 10 : null
    return {
      ...w,
      minggu_ini: mIni,
      minggu_lalu: mLalu,
      chg_minggu: chgW,
      seri: {
        k: kSeri,
        m: mSeri,
        l: lSeri,
        a: aSeri,
        b: bSeri,
      },
    }
  })

  const activeWithSeri =
    matchedProv && rawKab
      ? wilayahWithSeri.filter((w) => String(w.id) === rawKab || w.code === rawKab)
      : wilayahWithSeri
  const effectiveActive = activeWithSeri.length > 0 ? activeWithSeri : wilayahWithSeri

  const totKasus = effectiveActive.reduce((a, w) => a + w.kasus, 0)
  const totMgl = effectiveActive.reduce((a, w) => a + w.kematian, 0)
  const totLap = effectiveActive.reduce((a, w) => a + w.laporan, 0)
  const totAlert = effectiveActive.reduce((a, w) => a + w.alert, 0)
  const totKlb = effectiveActive.reduce((a, w) => a + w.klb, 0)
  const totUnit = effectiveActive.reduce((a, w) => a + w.unit, 0)

  const kasusCurve = distribute(totKasus, wKasus)
  const alertCurve = distribute(totAlert, wAlert)
  const lapCurve = distribute(totLap, wLap)
  const klbCurve = distribute(totKlb, wKlb)
  const mglCurve = distribute(totMgl, wMgl)

  const kurva = mingguMeta.map((m, idx) => ({
    label: m.label,
    kasus: kasusCurve[idx] || 0,
    alert: alertCurve[idx] || 0,
    klb: klbCurve[idx] || 0,
    kematian: mglCurve[idx] || 0,
  }))

  const calcWindowChg = (arr: number[]) => {
    const win = Math.min(4, Math.floor(arr.length / 2))
    if (win < 1) return 0
    const curr = arr.slice(-win).reduce((a, b) => a + b, 0)
    const prev = arr.slice(-win * 2, -win).reduce((a, b) => a + b, 0)
    if (prev <= 0) return curr > 0 ? 100 : 0
    return Math.round(((curr - prev) * 1000) / prev) / 10
  }

  const ringMingguIni = kasusCurve[kasusCurve.length - 1] ?? 0
  const ringMingguLalu = kasusCurve[kasusCurve.length - 2] ?? 0
  const ringChgMinggu =
    ringMingguLalu > 0
      ? Math.round(((ringMingguIni - ringMingguLalu) * 1000) / ringMingguLalu) / 10
      : 0

  return {
    success: true,
    preview_mode: true,
    meta: {
      periode_label: `M${sw}/${sy} – M${ew}/${ey}`,
      sumber,
      prov_name: matchedProv?.name || null,
    },
    level: matchedProv ? ('kabkota' as const) : ('provinsi' as const),
    prov: matchedProv?.id ?? null,
    kab: rawKab ? [Number(rawKab) || 0] : [],
    kec: null,
    minggu: mingguMeta,
    seri: true,
    minggu_ini: mingguMeta[mingguMeta.length - 1]?.label || `M${ew}/${ey}`,
    minggu_lalu: mingguMeta[mingguMeta.length - 2]?.label || `M${Math.max(1, ew - 1)}/${ey}`,
    ringkasan: {
      kasus: totKasus,
      kematian: totMgl,
      cfr: totKasus > 0 ? Number(((totMgl / totKasus) * 100).toFixed(2)) : 0,
      laporan: totLap,
      alert: totAlert,
      klb: totKlb,
      unit: totUnit,
      unit_persis: Math.round(totUnit * 0.84),
      unit_perkiraan: Math.max(0, totUnit - Math.round(totUnit * 0.84)),
      minggu_ini: ringMingguIni,
      minggu_lalu: ringMingguLalu,
      chg_minggu: ringChgMinggu,
      chg: {
        kasus: calcWindowChg(kasusCurve),
        alert: calcWindowChg(alertCurve),
        laporan: calcWindowChg(lapCurve),
        klb: calcWindowChg(klbCurve),
        kematian: calcWindowChg(mglCurve),
      },
      kurva,
    },
    wilayah: wilayahWithSeri,
    titik: [],
    titik_kolom: [],
    titik_terpotong: false,
    lokasi_label: {},
    kab_nama: {},
    interpretasi: [
      matchedProv
        ? `Menampilkan pemetaan spasial tingkat Kab/Kota untuk ${matchedProv.name} (${wilayahWithSeri.length} kab/kota) pada periode M${sw}/${sy}–M${ew}/${ey}.`
        : `Menampilkan pemetaan spasial nasional (${wilayahWithSeri.length} provinsi) pada periode M${sw}/${sy}–M${ew}/${ey}.`,
      `Total ${totKasus.toLocaleString('id-ID')} kasus, ${totAlert.toLocaleString('id-ID')} alert/sinyal, ${totKlb.toLocaleString('id-ID')} KLB, dan ${totMgl.toLocaleString('id-ID')} kematian dari ${totLap.toLocaleString('id-ID')} laporan.`,
    ],
    ms: 12,
  }
}
