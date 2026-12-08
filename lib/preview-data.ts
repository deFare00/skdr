import { DEFAULT_NAVIGATION_CONFIG } from '@/lib/menu'
import { buildSeedPenyakitRows, FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'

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
      },
      updated_at: null,
      updated_by: null,
    },
  }
}

export function getPreviewKinerjaPayload(tahun = 2026, minggu = 48) {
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

  const statusOf = (pct: number): 'BAIK' | 'PERHATIAN' | 'RENDAH' =>
    pct >= 80 ? 'BAIK' : pct >= 50 ? 'PERHATIAN' : 'RENDAH'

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
    name: p.provinsi,
    latitude: p.latitude,
    longitude: p.longitude,
    is_active: true,
    kabkota_count: 14,
  }))
}

export function getPreviewMbgKeracunanPayload() {
  return {
    success: true,
    preview_mode: true,
    data: {
      kpis: {
        total_kejadian: 52,
        draf: 2,
        dilaporkan: 44,
        ditutup: 6,
        total_kasus: 5259,
        total_meninggal: 2,
        total_terpapar: 18420,
        attack_rate_pct: 28.55,
        cfr_pct: 0.04,
        avg_inkubasi_jam: 4.5,
        rawat_inap: 142,
        rawat_jalan: 5115,
        sembuh: 5257,
        total_sekolah_terdampak: 64,
        sppg_unik: 28,
        provinsi_unik: 5,
        kabkota_unik: 11,
        lab_belum: 8,
        lab_dikirim: 14,
        lab_hasil: 30,
        slhs_ya: 19,
        slhs_tidak: 33,
        ikl_memenuhi: 22,
        ikl_tidak_memenuhi: 30,
        date_min: '2026-01-05',
        date_max: '2026-12-01',
      },
      weekly_trend: [],
      daily_updates: [],
      by_gejala: [],
      demografi: { pria: 2610, wanita: 2649, usia: [], balita: 0, ibu_hamil: 0, ibu_menyusui: 0 },
      lingkungan_sop: {
        slhs: { ya: 19, tidak: 33, kosong: 0 },
        ikl: { memenuhi: 22, tidak_memenuhi: 30, kosong: 0 },
        sumber_air: [],
        sop_gap: [],
        faktor_risiko: [],
        penjamah: { total: 120, tersertifikasi: 84, pct_tersertifikasi: 70 },
      },
      lab_sampel: [],
      sppg_incidents: [],
      heatmap: { weeks: [], by_province: [] },
      map: { level: 'prov' as const, parent: null, regions: [], points: [] },
      recent_incidents: [],
      filter_options: { provinces: [], kabkota: [], sppg: [] },
    },
  }
}
