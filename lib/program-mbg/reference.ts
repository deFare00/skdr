// Referensi resmi Program MBG — 100% paritas dengan skdr.kemkes.go.id
// (/form-mbg, /form-slhs, /sppg, /sekolah)

export const JENIS_SPPG_OPTIONS = [
  'SPPG di lahan BUMN',
  'SPPG di lahan Pemda',
  'SPPG Mitra',
  'SPPG POLRI',
  'SPPG Ponpes',
  'SPPG TNI AD',
  'SPPG TNI AD I',
  'SPPG TNI AL',
  'SPPG TNI AU',
] as const

export const JENJANG_SEKOLAH_OPTIONS = [
  'KB',
  'MA',
  'MI',
  'MTs',
  'PKBM',
  'RA',
  'SD',
  'SKB',
  'SMA',
  'SMK',
  'SMP',
  'SPK KB',
  'SPK SD',
  'SPK SMA',
  'SPK SMP',
  'SPK TK',
  'SPS',
  'TK',
  'TPA',
] as const

export const KATEGORI_UNIT_SLHS_OPTIONS = [
  'BKK',
  'Dinas Kesehatan Kabupaten',
  'Dinas Kesehatan Provinsi',
  'Klinik',
  'Laboratorium',
  'PHEOC',
  'Puskesmas',
  'Rumah Sakit',
] as const

export const SUMBER_AIR_MBG_OPTIONS = [
  'Air Isi Ulang',
  'Mata Air',
  'PDAM',
  'Penampungan Air Hujan',
  'Sumur Bor',
  'Sumur gali',
] as const

export const STATUS_UJI_OPTIONS = ['Dilakukan', 'Tidak dilakukan'] as const

export const HASIL_ECOLI_OPTIONS = ['Memenuhi Standar', 'Tidak Memenuhi Standar'] as const

export const HASIL_KIMIA_OPTIONS = [
  'Memenuhi Standar',
  'Tidak Memenuhi Standar',
  'Tidak Ada Faktor Risiko',
] as const

export const STATUS_UKS_OPTIONS = ['Memenuhi', 'Tidak Memenuhi'] as const
export const STATUS_VERIF_PUSKESMAS_OPTIONS = ['Terverifikasi', 'Tidak Terverifikasi'] as const

export interface SlhsSampleMakanan {
  id?: string
  nama: string
  hasil: string
}

export interface SlhsSampleAir {
  id?: string
  sumber: string
  hasil: string
}

export interface SlhsSampleAlat {
  id?: string
  alat: string
  hasil: string
}

export interface SlhsData {
  // A. Data Pelapor (1-5)
  tgl_pelaporan?: string | null
  petugas_pelapor?: string | null
  hp_pelapor?: string | null
  email_pelapor?: string | null
  // B. Data Pengambil Sampel (6-10)
  kategori_unit?: string | null
  wilayah_id?: number | null
  wilayah_nama?: string | null
  pengambil_nama?: string | null
  pengambil_hp?: string | null
  pengambil_email?: string | null
  // C. Data SPPG (11-17)
  provinsi_id?: number | null
  provinsi_nama?: string | null
  kabkota_id?: number | null
  kabkota_nama?: string | null
  kecamatan?: string | null
  kecamatan_nama?: string | null
  desa?: string | null
  nama_sppg?: string | null
  yayasan_sppg?: string | null
  kode_sppg?: string | null
  // D. Tanggal Analisa Sample (18-21)
  tgl_ambil?: string | null
  tgl_periksa?: string | null
  tgl_selesai?: string | null
  tgl_kirim_dinkes?: string | null
  // E. Pemeriksaan E-Coli (22-27)
  uji_makanan?: string | null
  sample_makanan?: SlhsSampleMakanan[]
  uji_air?: string | null
  sample_air?: SlhsSampleAir[]
  uji_alat?: string | null
  sample_alat?: SlhsSampleAlat[]
  // F. Cemaran Kimia (28-35)
  uji_rhodamin?: string | null
  hasil_rhodamin?: string | null
  uji_methanyl?: string | null
  hasil_methanyl?: string | null
  uji_boraks?: string | null
  hasil_boraks?: string | null
  uji_formalin?: string | null
  hasil_formalin?: string | null
  // 36. Rekomendasi (otomatis)
  rekomendasi?: 'Direkomendasikan' | 'Tidak Direkomendasikan' | '-' | null
}

/** Hitung status pemeriksaan & rekomendasi SLHS secara otomatis dari 7 kelompok uji (E-Coli + Kimia) */
export function computeSlhsSummary(d: SlhsData): {
  statusLab: 'Selesai' | 'Proses' | 'Belum'
  rekomendasi: 'Direkomendasikan' | 'Tidak Direkomendasikan' | '-'
  totalUjiDilakukan: number
  memenuhiCount: number
  tidakMemenuhiCount: number
} {
  const outcomes: string[] = []
  if (d.uji_makanan === 'Dilakukan') {
    ;(d.sample_makanan || []).forEach((s) => {
      if (s.hasil) outcomes.push(s.hasil)
    })
  }
  if (d.uji_air === 'Dilakukan') {
    ;(d.sample_air || []).forEach((s) => {
      if (s.hasil) outcomes.push(s.hasil)
    })
  }
  if (d.uji_alat === 'Dilakukan') {
    ;(d.sample_alat || []).forEach((s) => {
      if (s.hasil) outcomes.push(s.hasil)
    })
  }
  if (d.uji_rhodamin === 'Dilakukan' && d.hasil_rhodamin) outcomes.push(d.hasil_rhodamin)
  if (d.uji_methanyl === 'Dilakukan' && d.hasil_methanyl) outcomes.push(d.hasil_methanyl)
  if (d.uji_boraks === 'Dilakukan' && d.hasil_boraks) outcomes.push(d.hasil_boraks)
  if (d.uji_formalin === 'Dilakukan' && d.hasil_formalin) outcomes.push(d.hasil_formalin)

  const tidakMemenuhiCount = outcomes.filter((o) => o === 'Tidak Memenuhi Standar').length
  const memenuhiCount = outcomes.filter((o) => o === 'Memenuhi Standar' || o === 'Tidak Ada Faktor Risiko').length

  const anyDilakukan =
    d.uji_makanan === 'Dilakukan' ||
    d.uji_air === 'Dilakukan' ||
    d.uji_alat === 'Dilakukan' ||
    d.uji_rhodamin === 'Dilakukan' ||
    d.uji_methanyl === 'Dilakukan' ||
    d.uji_boraks === 'Dilakukan' ||
    d.uji_formalin === 'Dilakukan'

  const statusLab: 'Selesai' | 'Proses' | 'Belum' =
    d.tgl_selesai || outcomes.length > 0 ? 'Selesai' : anyDilakukan || d.tgl_ambil || d.tgl_periksa ? 'Proses' : 'Belum'

  const rekomendasi: 'Direkomendasikan' | 'Tidak Direkomendasikan' | '-' =
    tidakMemenuhiCount > 0 ? 'Tidak Direkomendasikan' : memenuhiCount > 0 ? 'Direkomendasikan' : '-'

  return {
    statusLab,
    rekomendasi,
    totalUjiDilakukan: outcomes.length,
    memenuhiCount,
    tidakMemenuhiCount,
  }
}

export interface SlhsRecord {
  id: number
  no_slhs: string
  status: 'draf' | 'dikirim'
  status_lab: 'Selesai' | 'Proses' | 'Belum'
  rekomendasi: 'Direkomendasikan' | 'Tidak Direkomendasikan' | '-'
  data: SlhsData
  created_by_name: string | null
  created_at: string
  updated_at: string
  update_count: number
  deleted_at: string | null
}

export interface SppgRecord {
  id: number
  jenis_sppg: string
  kode_sppg: string
  // A. Data lokasi asli dari server MBG (read-only)
  mbg_kode_prov: string
  mbg_provinsi: string
  mbg_kode_kab: string
  mbg_kabupaten: string
  mbg_kode_kec: string
  mbg_kecamatan: string
  mbg_kode_kel: string
  mbg_kelurahan: string
  // B. Data sinkronisasi SKDR & SLHS (editable: wilayah SKDR, status_slhs, sertifikat)
  provinsi_id: number | null
  provinsi_nama: string
  kabkota_id: number | null
  kabkota_nama: string
  kecamatan: string
  nama_sppg: string
  alamat_sppg: string
  ka_sppg: string
  nama_yayasan: string
  alamat_yayasan: string
  status_sppg: string
  tgl_operasional: string
  status_slhs: 'Ya' | 'Tidak' | ''
  sertifikat_nama: string | null
  created_by_name: string
  created_at: string
  updated_at: string
}

export interface SekolahRecord {
  id: number
  jenjang: string
  npsn: string
  // A. Data asli server MBG (read-only)
  mbg_kode_prov: string
  mbg_provinsi: string
  mbg_kode_kab: string
  mbg_kabupaten: string
  mbg_kode_kec: string
  mbg_kecamatan: string
  // B. Data lokasi SKDR
  provinsi_id: number | null
  provinsi_nama: string
  kabkota_id: number | null
  kabkota_nama: string
  kecamatan: string
  nama_sekolah: string
  // C. Status UKS & CTPS
  status_minimal_uks: 'Memenuhi' | 'Tidak Memenuhi' | ''
  status_uks_aktif: 'Memenuhi' | 'Tidak Memenuhi' | ''
  sarana_ctps: 'Memenuhi' | 'Tidak Memenuhi' | ''
  status_verifikasi_puskesmas: 'Terverifikasi' | 'Tidak Terverifikasi' | ''
  created_by_name: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}
