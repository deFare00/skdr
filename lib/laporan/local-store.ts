// In-memory local preview/standalone store for EBS reports when local Rust backend (8091) is offline.
// Supports full CRUD, advanced filtering, sorting, 7-component Respon Awal, duplicate check, and attachments.
import { validateEbs } from './ebs'
import { ibsTotals, validateIbs } from './ibs'
import { umurText, validateIndividu } from './individu'
import { FALLBACK_IBS_SEED } from '@/lib/parameter-penyakit'
import { EBS_LAMPIRAN_LIMITS, EBS_OPSI, EBS_PENYAKIT_LIST } from './ebs-reference'
import { UNIT_KEY, type Data, type Issue } from './engine'

export interface ResponAwalFlags {
  pe: boolean
  tlk: boolean
  tgc: boolean
  fr: boolean
  kr: boolean
  klp: boolean
  lab: boolean
}

export interface LocalLampiran {
  id: number
  judul: string | null
  nama_file: string
  tipe: string
  ukuran: number
  urutan: number
  created_at: string
  content_b64?: string
}

export interface LocalLapEvent {
  event: string
  note: string | null
  actor: string | null
  at: string
}

export interface LocalEbsRecord {
  id: number
  no_laporan: string
  no_pe: string | null
  status: 'draf' | 'dikirim'
  data: Data
  errors: Issue[]
  warnings: Issue[]
  created_by_name: string | null
  created_at: string
  updated_at: string
  submitted_at: string | null
  update_count: number
  deleted_at: string | null
  events: LocalLapEvent[]
  lampiran: LocalLampiran[]
}

export function computeResponAwal(d: Data): ResponAwalFlags {
  return {
    pe: Boolean(d.tgl_pe),
    tlk: d.tatalaksana === 'Ya',
    tgc: d.tgc === 'Ya',
    fr: d.pfr === 'Ya',
    kr: d.komrisk === 'Ya',
    klp: d.koordinasi === 'Ya',
    lab: d.spesimen === 'Ya',
  }
}

function nowWib(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatLegacyNoEbs(seq: number, dateIso: string): string {
  const [y, m, d] = dateIso.split('-')
  return `${d}${m}${y}${String(15190 + seq).padStart(5, '0')}`
}

function seedRecords(): LocalEbsRecord[] {
  const today = todayIso()
  const seeds: Omit<LocalEbsRecord, 'errors' | 'warnings'>[] = [
    {
      id: 1,
      no_laporan: formatLegacyNoEbs(6, today),
      no_pe: 'PE-2026-0412',
      status: 'dikirim',
      data: {
        tgl_laporan: today,
        jenis_unit: 'Rumah Sakit',
        provinsi_id: 22,
        provinsi_nama: 'KALIMANTAN SELATAN',
        kabkota_id: 2201,
        kabkota_nama: 'KAB. BANJAR',
        kecamatan: 'Martapura',
        kecamatan_nama: 'Martapura',
        unit_pelapor: 'RS. RATU ZALECHA',
        nama_pelapor: 'dr. Rina Amelia – RS Ratu Zalecha',
        hp_pelapor: '081251009911',
        penyakit_rumor: 'Suspek Campak',
        tgl_rumor: '2026-12-27',
        status_kejadian: 'Terverifikasi',
        penyakit_terverifikasi: 'Suspek Campak',
        sumber_informasi: 'Petugas RS',
        sumber_verifikasi: 'Petugas Surv Kab',
        jml_kasus: 2,
        jml_kematian: 0,
        usia: { pria: { '1_4th': 1 }, wanita: { '5_9th': 1 } },
        dom_sama: true,
        dom_provinsi_id: 22,
        dom_provinsi_nama: 'KALIMANTAN SELATAN',
        dom_kabkota_id: 2201,
        dom_kabkota_nama: 'KAB. BANJAR',
        dom_kecamatan: 'Martapura',
        dom_kecamatan_nama: 'Martapura',
        dom_alamat: 'Jl. A. Yani Km 39 Kel. Jawa, Martapura',
        gejala: 'Demam tinggi 3 hari, ruam makulopapular wajah & badan, batuk, pilek.',
        tgl_onset: '2026-12-18',
        tgl_faskes: '2026-12-26',
        kronologi: '<p>Ditemukan 2 anak serumah dengan gejala demam dan ruam khas campak. Riwayat imunisasi belum lengkap. Tim surveilans telah melakukan PE dan edukasi keluarga.</p>',
        spesimen: 'Tidak',
        tatalaksana: 'Ya',
        tatalaksana_tgl: '2026-12-27',
        tatalaksana_jenis: ['Isolasi', 'Pengobatan'],
        klb: 'Tidak',
        w1: 'Tidak',
        sk_klb: 'Tidak',
        tgl_pe: '2026-12-27',
        tgc: 'Tidak',
        pfr: 'Tidak',
        komrisk: 'Ya',
        komrisk_tgl: '2026-12-27',
        koordinasi: 'Ya',
        koordinasi_tgl: '2026-12-28',
      },
      created_by_name: 'Administrator',
      created_at: `${today} 08:15:00`,
      updated_at: `${today} 09:30:00`,
      submitted_at: `${today} 09:30:00`,
      update_count: 1,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 08:15:00` },
        { event: 'diubah', note: 'Update #1', actor: 'Administrator', at: `${today} 09:10:00` },
        { event: 'dikirim', note: null, actor: 'Administrator', at: `${today} 09:30:00` },
      ],
      lampiran: [],
    },
    {
      id: 2,
      no_laporan: formatLegacyNoEbs(5, today),
      no_pe: null,
      status: 'dikirim',
      data: {
        tgl_laporan: today,
        jenis_unit: 'Klinik',
        provinsi_id: 16,
        provinsi_nama: 'BANTEN',
        kabkota_id: 1604,
        kabkota_nama: 'KOTA TANGERANG SELATAN',
        kecamatan: 'Pondok Aren',
        kecamatan_nama: 'Pondok Aren',
        unit_pelapor: 'Klinik Wahyu',
        nama_pelapor: 'Ns. Dedi Saputra – Klinik Wahyu',
        hp_pelapor: '081388221144',
        penyakit_rumor: 'ILI (Penyakit Serupa Influenza)',
        tgl_rumor: '2026-12-28',
        status_kejadian: 'Terverifikasi',
        penyakit_terverifikasi: 'ILI (Penyakit Serupa Influenza)',
        sumber_informasi: 'Klinik',
        sumber_verifikasi: 'Petugas Puskesmas',
        jml_kasus: 3,
        jml_kematian: 0,
        usia: { pria: { '20_44th': 2 }, wanita: { '20_44th': 1 } },
        dom_sama: true,
        dom_provinsi_id: 16,
        dom_provinsi_nama: 'BANTEN',
        dom_kabkota_id: 1604,
        dom_kabkota_nama: 'KOTA TANGERANG SELATAN',
        dom_kecamatan: 'Pondok Aren',
        dom_kecamatan_nama: 'Pondok Aren',
        dom_alamat: 'Komplek Bintaro Jaya Sektor 5, Pondok Aren',
        gejala: 'Demam ≥38°C, batuk kering, nyeri tenggorokan.',
        tgl_onset: '2026-12-27',
        tgl_faskes: '2026-12-28',
        kronologi: '<p>Tiga pasien dewasa dari satu kantor datang dengan gejala demam dan batuk sejak 27 Desember.</p>',
        spesimen: 'Tidak',
        tatalaksana: 'Ya',
        tatalaksana_tgl: '2026-12-28',
        tatalaksana_jenis: ['Pengobatan'],
        klb: 'Tidak',
        w1: 'Tidak',
        sk_klb: 'Tidak',
        tgc: 'Tidak',
        pfr: 'Tidak',
        komrisk: 'Ya',
        komrisk_tgl: '2026-12-28',
        koordinasi: 'Tidak',
      },
      created_by_name: 'Petugas Surveilans',
      created_at: `${today} 07:40:00`,
      updated_at: `${today} 08:05:00`,
      submitted_at: `${today} 08:05:00`,
      update_count: 0,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Petugas Surveilans', at: `${today} 07:40:00` },
        { event: 'dikirim', note: null, actor: 'Petugas Surveilans', at: `${today} 08:05:00` },
      ],
      lampiran: [],
    },
    {
      id: 3,
      no_laporan: formatLegacyNoEbs(4, today),
      no_pe: 'PE-2026-0415',
      status: 'dikirim',
      data: {
        tgl_laporan: today,
        jenis_unit: 'Puskesmas',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        unit_pelapor: 'PKM. KEC. KALIDERES',
        nama_pelapor: 'Siti Rahayu, SKM – PKM Kec. Kalideres',
        hp_pelapor: '081290001234',
        penyakit_rumor: 'Suspek Leptospirosis',
        tgl_rumor: '2026-12-26',
        status_kejadian: 'Terverifikasi dan sudah dilakukan koordinasi lintas sektor',
        penyakit_terverifikasi: 'Leptospirosis',
        sumber_informasi: 'Petugas Puskesmas',
        sumber_verifikasi: 'Labkesda Provinsi',
        jml_kasus: 4,
        jml_kematian: 1,
        usia: { pria: { '20_44th': 2, '45_54th': 1 }, wanita: { '20_44th': 1 } },
        dom_sama: true,
        dom_provinsi_id: 11,
        dom_provinsi_nama: 'DKI JAKARTA',
        dom_kabkota_id: 158,
        dom_kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        dom_kecamatan: 'Kalideres',
        dom_kecamatan_nama: 'Kalideres',
        dom_alamat: 'RW 04 Kel. Tegal Alur, Kalideres (area pasca genangan)',
        gejala: 'Demam mendadak, nyeri otot betis hebat, mata merah, ikterus pada 1 kasus berat.',
        tgl_onset: '2026-12-22',
        tgl_meninggal: '2026-12-26',
        tgl_faskes: '2026-12-25',
        kronologi: '<p>Klaster 4 kasus pasca banjir lokal di RW 04 Tegal Alur. 1 pasien meninggal di RS rujukan. TGC telah dimobilisasi bersama kelurahan untuk pengendalian tikus dan distribusi desinfektan.</p>',
        spesimen: 'Ya',
        lab_jml_diperiksa: 4,
        lab_tgl_ambil: '2026-12-26',
        lab_tgl_kirim: '2026-12-26',
        lab_tgl_hasil: '2026-12-28',
        lab_hasil: 'Positif',
        lab_jml_positif: 3,
        tatalaksana: 'Ya',
        tatalaksana_tgl: '2026-12-26',
        tatalaksana_jenis: ['Pengobatan', 'Rujukan'],
        klb: 'Ya',
        w1: 'Ya',
        w1_sumber: 'Puskesmas',
        w1_tgl: '2026-12-26',
        sk_klb: 'Ya',
        klb_tgl_mulai: '2026-12-26',
        tgl_pe: '2026-12-26',
        tgc: 'Ya',
        tgc_tgl: '2026-12-26',
        klb_status: 'Masih Berlangsung',
        klb_no_id: 'KLB-3173-2026-09',
        pfr: 'Ya',
        pfr_tgl: '2026-12-27',
        pfr_uraian: 'Pemasangan perangkap tikus, pembersihan saluran air, pembagian sepatu boot & desinfektan warga.',
        komrisk: 'Ya',
        komrisk_tgl: '2026-12-27',
        koordinasi: 'Ya',
        koordinasi_tgl: '2026-12-27',
      },
      created_by_name: 'Admin Kota Administrasi Jakarta Barat',
      created_at: `${today} 06:20:00`,
      updated_at: `${today} 09:45:00`,
      submitted_at: `${today} 09:45:00`,
      update_count: 2,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Admin Kota Administrasi Jakarta Barat', at: `${today} 06:20:00` },
        { event: 'diubah', note: 'Update #1', actor: 'Admin Kota Administrasi Jakarta Barat', at: `${today} 08:10:00` },
        { event: 'diubah', note: 'Update #2 (hasil lab masuk)', actor: 'Admin Kota Administrasi Jakarta Barat', at: `${today} 09:40:00` },
        { event: 'dikirim', note: null, actor: 'Admin Kota Administrasi Jakarta Barat', at: `${today} 09:45:00` },
      ],
      lampiran: [],
    },
    {
      id: 4,
      no_laporan: formatLegacyNoEbs(3, today),
      no_pe: null,
      status: 'draf',
      data: {
        tgl_laporan: today,
        jenis_unit: 'Puskesmas',
        provinsi_id: 17,
        provinsi_nama: 'BALI',
        kabkota_id: 279,
        kabkota_nama: 'KAB. BANGLI',
        kecamatan: 'Kintamani',
        kecamatan_nama: 'Kintamani',
        unit_pelapor: 'PKM. KINTAMANI I',
        nama_pelapor: 'I Made Surya – PKM Kintamani I',
        hp_pelapor: '081933445566',
        penyakit_rumor: 'Gigitan Hewan Penular Rabies (GHPR)',
        tgl_rumor: '2026-12-28',
        status_kejadian: 'Dalam investigasi',
        sumber_informasi: 'Surveilans Berbasis Masyarakat (SBM)',
        jml_kasus: 2,
        jml_kematian: 0,
        dom_sama: true,
        dom_provinsi_id: 17,
        dom_provinsi_nama: 'BALI',
        dom_kabkota_id: 279,
        dom_kabkota_nama: 'KAB. BANGLI',
        dom_kecamatan: 'Kintamani',
        dom_kecamatan_nama: 'Kintamani',
        dom_alamat: 'Banjar Kintamani Tengah',
        gejala: 'Luka gigitan anjing liar pada betis kanan (2 warga).',
        tgl_onset: '2026-12-28',
        tgl_faskes: '2026-12-28',
        spesimen: 'Tidak',
        tatalaksana: 'Ya',
        tatalaksana_tgl: '2026-12-28',
        tatalaksana_jenis: ['Pengobatan'],
      },
      created_by_name: 'Petugas Surveilans',
      created_at: `${today} 09:00:00`,
      updated_at: `${today} 09:15:00`,
      submitted_at: null,
      update_count: 0,
      deleted_at: null,
      events: [{ event: 'dibuat', note: null, actor: 'Petugas Surveilans', at: `${today} 09:00:00` }],
      lampiran: [],
    },
  ]

  return seeds.map((s) => {
    const v = validateEbs(s.data, today)
    return { ...s, errors: v.errors, warnings: v.warnings }
  })
}

export interface LocalIbsRecord {
  id: number
  no_laporan: string
  status: 'draf' | 'dikirim'
  sts_simpan: 'Web' | 'WA' | 'E-PUSK'
  sts_tepat: 'Ya' | 'Tidak'
  alert_belum: number
  alert_verif: number
  data: Data
  errors: Issue[]
  warnings: Issue[]
  created_by_name: string | null
  created_at: string
  updated_at: string
  submitted_at: string | null
  update_count: number
  deleted_at: string | null
  events: LocalLapEvent[]
  lampiran: LocalLampiran[]
}

export interface LocalIndividuRecord {
  id: number
  no_laporan: string
  no_ebs: string | null
  status: 'draf' | 'dikirim'
  synced: boolean
  alert_count: number
  upload_oleh: string | null
  tgl_upload: string | null
  data: Data
  errors: Issue[]
  warnings: Issue[]
  created_by_name: string | null
  created_at: string
  updated_at: string
  submitted_at: string | null
  update_count: number
  deleted_at: string | null
  events: LocalLapEvent[]
  lampiran: LocalLampiran[]
}

interface StoreState {
  nextId: number
  nextLampiranId: number
  seq: number
  ebs: LocalEbsRecord[]
  ibs: LocalIbsRecord[]
  individu: LocalIndividuRecord[]
}

const IBS_DISEASES = FALLBACK_IBS_SEED.filter((d): d is typeof d & { kode: string } => !d.is_total && typeof d.kode === 'string')
const IBS_CODES: string[] = IBS_DISEASES.map((d) => d.kode)

function seedIbsRecords(): LocalIbsRecord[] {
  const today = todayIso()
  const seeds: Omit<LocalIbsRecord, 'errors' | 'warnings'>[] = [
    {
      id: 101,
      no_laporan: 'IBS-2026-005101',
      status: 'dikirim',
      sts_simpan: 'Web',
      sts_tepat: 'Ya',
      alert_belum: 1,
      alert_verif: 2,
      data: {
        jenis_unit: 'Puskesmas',
        kelompok: 'Pemerintah',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        unit_pelapor: 'PKM. KEC. KALIDERES',
        petugas: 'Siti Rahayu, SKM',
        tahun: 2026,
        minggu: 51,
        tgl_entri: today,
        tgl_formulir: today,
        rows: {
          '01AWD': { kasus: 18, kematian: 0, lab: 2 },
          '16SDF': { kasus: 6, kematian: 0, lab: 6 },
          '04ARI': { kasus: 12, kematian: 0, lab: 1 },
          '18MEA': { kasus: 2, kematian: 0, lab: 2 },
          ISPA: { kasus: 84, kematian: 0, lab: 0 },
        },
        total_kunjungan: 612,
      },
      created_by_name: 'Administrator',
      created_at: `${today} 08:10:00`,
      updated_at: `${today} 08:25:00`,
      submitted_at: `${today} 08:25:00`,
      update_count: 0,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 08:10:00` },
        { event: 'dikirim', note: null, actor: 'Administrator', at: `${today} 08:25:00` },
      ],
      lampiran: [],
    },
    {
      id: 102,
      no_laporan: 'IBS-2026-005102',
      status: 'dikirim',
      sts_simpan: 'WA',
      sts_tepat: 'Tidak',
      alert_belum: 2,
      alert_verif: 0,
      data: {
        jenis_unit: 'Puskesmas',
        kelompok: 'Pemerintah',
        provinsi_id: 17,
        provinsi_nama: 'BALI',
        kabkota_id: 279,
        kabkota_nama: 'KAB. BANGLI',
        kecamatan: 'Kintamani',
        kecamatan_nama: 'Kintamani',
        unit_pelapor: 'PKM. KINTAMANI I',
        petugas: 'I Made Surya',
        tahun: 2026,
        minggu: 51,
        tgl_entri: today,
        tgl_formulir: today,
        rows: {
          '01AWD': { kasus: 9, kematian: 0, lab: 0 },
          '08DBT': { kasus: 4, kematian: 0, lab: 0 },
          '24ILI': { kasus: 15, kematian: 0, lab: 3 },
          ISPA: { kasus: 52, kematian: 0, lab: 0 },
        },
        total_kunjungan: 269,
      },
      created_by_name: 'Petugas Surveilans',
      created_at: `${today} 07:30:00`,
      updated_at: `${today} 09:05:00`,
      submitted_at: `${today} 09:05:00`,
      update_count: 1,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Petugas Surveilans', at: `${today} 07:30:00` },
        { event: 'diubah', note: 'Update #1', actor: 'Petugas Surveilans', at: `${today} 09:00:00` },
        { event: 'dikirim', note: null, actor: 'Petugas Surveilans', at: `${today} 09:05:00` },
      ],
      lampiran: [],
    },
    {
      id: 103,
      no_laporan: 'IBS-2026-005103',
      status: 'dikirim',
      sts_simpan: 'E-PUSK',
      sts_tepat: 'Ya',
      alert_belum: 0,
      alert_verif: 3,
      data: {
        jenis_unit: 'Rumah Sakit',
        kelompok: 'Swasta',
        provinsi_id: 16,
        provinsi_nama: 'BANTEN',
        kabkota_id: 1604,
        kabkota_nama: 'KOTA TANGERANG SELATAN',
        kecamatan: 'Pondok Aren',
        kecamatan_nama: 'Pondok Aren',
        unit_pelapor: 'RS Premier Bintaro',
        petugas: 'dr. Hendra Wijaya',
        tahun: 2026,
        minggu: 50,
        tgl_entri: '2026-12-22',
        tgl_formulir: '2026-12-22',
        rows: {
          '16SDF': { kasus: 14, kematian: 1, lab: 14 },
          '21STF': { kasus: 8, kematian: 0, lab: 8 },
          '27HFMD': { kasus: 3, kematian: 0, lab: 3 },
        },
        total_kunjungan: 840,
      },
      created_by_name: 'Sinkronisasi E-PUSK',
      created_at: '2026-12-22 10:15:00',
      updated_at: '2026-12-22 10:20:00',
      submitted_at: '2026-12-22 10:20:00',
      update_count: 0,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: 'Sinkronisasi E-PUSK', actor: 'Sistem', at: '2026-12-22 10:15:00' },
        { event: 'dikirim', note: null, actor: 'Sistem', at: '2026-12-22 10:20:00' },
      ],
      lampiran: [],
    },
    {
      id: 104,
      no_laporan: 'IBS-2026-005104',
      status: 'draf',
      sts_simpan: 'Web',
      sts_tepat: 'Ya',
      alert_belum: 0,
      alert_verif: 0,
      data: {
        jenis_unit: 'Puskesmas',
        kelompok: 'Pemerintah',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Cengkareng',
        kecamatan_nama: 'Cengkareng',
        unit_pelapor: 'PKM. KEC. CENGKARENG',
        petugas: 'Administrator',
        tahun: 2026,
        minggu: 51,
        tgl_entri: today,
        tgl_formulir: today,
        rows: {
          '01AWD': { kasus: 7, kematian: 0, lab: 1 },
          ISPA: { kasus: 31, kematian: 0, lab: 0 },
        },
      },
      created_by_name: 'Administrator',
      created_at: `${today} 09:40:00`,
      updated_at: `${today} 09:45:00`,
      submitted_at: null,
      update_count: 0,
      deleted_at: null,
      events: [{ event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 09:40:00` }],
      lampiran: [],
    },
  ]

  return seeds.map((s) => {
    const v = validateIbs(s.data, today, IBS_CODES)
    return { ...s, errors: v.errors, warnings: v.warnings }
  })
}

function seedIndividuRecords(): LocalIndividuRecord[] {
  const today = todayIso()
  const seeds: Omit<LocalIndividuRecord, 'errors' | 'warnings'>[] = [
    {
      id: 201,
      no_laporan: 'IND-2026-000201',
      no_ebs: null,
      status: 'dikirim',
      synced: true,
      alert_count: 0,
      upload_oleh: 'E-PUSK Import',
      tgl_upload: `${today} 08:12:00`,
      data: {
        jenis_unit: 'Puskesmas',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        unit_pelapor: 'PKM. KEC. KALIDERES',
        petugas: 'Siti Rahayu, SKM',
        hp_petugas: '081290001234',
        tahun: 2026,
        minggu: 51,
        nama_pasien: 'Ahmad Fauzi',
        no_epid: 'EPID-3173-26-0081',
        nik: '3173061205920004',
        umur_tahun: 34,
        umur_bulan: 0,
        umur_hari: 0,
        kelamin: 'Pria',
        pekerjaan: 'Karyawan',
        alamat: 'Jl. Peta Barat No. 18, RT 03/RW 05, Kalideres',
        lat: '-6.1496',
        lng: '106.7062',
        penyakit: '01AWD',
        tgl_periksa: '2026-12-22',
        status_akhir: 'Sehat',
        status_imunisasi: 'Lengkap',
        keluhan: 'BAB cair 5x sehari, mual',
        lama_sakit: '2 Hari',
        icdx: 'A09',
        icdx_terpilih: 'A09',
        diagnosa: 'Gastroenteritis akut suspek infeksi',
        tinggi: '170',
        berat: '68',
        imt: 23.5,
        imt_auto: true,
        suhu: '37,6',
        sistole: '120',
        diastole: '80',
        soap_s: 'Pasien mengeluh BAB cair sejak 2 hari lalu.',
        soap_o: 'Keadaan umum baik, turgor kulit cukup.',
        soap_a: 'Diare akut tanpa dehidrasi.',
        soap_p: 'Oralit, Zinc 10 hari, edukasi PHBS.',
      },
      created_by_name: 'Administrator',
      created_at: `${today} 08:12:00`,
      updated_at: `${today} 08:15:00`,
      submitted_at: `${today} 08:15:00`,
      update_count: 0,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 08:12:00` },
        { event: 'dikirim', note: null, actor: 'Administrator', at: `${today} 08:15:00` },
      ],
      lampiran: [],
    },
    {
      id: 202,
      no_laporan: 'IND-2026-000202',
      no_ebs: '2912202615194',
      status: 'dikirim',
      synced: false,
      alert_count: 1,
      upload_oleh: 'Administrator',
      tgl_upload: `${today} 09:05:00`,
      data: {
        jenis_unit: 'Puskesmas',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        unit_pelapor: 'PKM. KEC. KALIDERES',
        petugas: 'Siti Rahayu, SKM',
        hp_petugas: '081290001234',
        tahun: 2026,
        minggu: 51,
        nama_pasien: 'Nadia Putri',
        no_epid: 'EPID-3173-26-0089',
        nik: '3173065409210002',
        umur_tahun: 5,
        umur_bulan: 3,
        umur_hari: 0,
        kelamin: 'Wanita',
        pekerjaan: 'Tidak bekerja',
        alamat: 'Kel. Tegal Alur, RT 04/RW 02, Kalideres',
        lat: '-6.1228',
        lng: '106.7124',
        penyakit: '18MEA',
        tgl_periksa: '2026-12-23',
        status_akhir: 'Masih dalam perawatan',
        status_imunisasi: 'Tidak lengkap',
        keluhan: 'Demam tinggi 4 hari, ruam merah wajah & badan, batuk',
        lama_sakit: '4 Hari',
        icdx: 'B05.9',
        icdx_terpilih: 'B05.9',
        diagnosa: 'Suspek Campak (Measles)',
        tinggi: '108',
        berat: '17,5',
        imt: 15.0,
        imt_auto: true,
        suhu: '38,8',
      },
      created_by_name: 'Administrator',
      created_at: `${today} 09:05:00`,
      updated_at: `${today} 09:10:00`,
      submitted_at: `${today} 09:10:00`,
      update_count: 1,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 09:05:00` },
        { event: 'dikirim', note: null, actor: 'Administrator', at: `${today} 09:10:00` },
      ],
      lampiran: [],
    },
    {
      id: 203,
      no_laporan: 'IND-2026-000203',
      no_ebs: null,
      status: 'dikirim',
      synced: false,
      alert_count: 1,
      upload_oleh: 'Petugas Surveilans',
      tgl_upload: `${today} 09:20:00`,
      data: {
        jenis_unit: 'Rumah Sakit',
        provinsi_id: 16,
        provinsi_nama: 'BANTEN',
        kabkota_id: 1604,
        kabkota_nama: 'KOTA TANGERANG SELATAN',
        kecamatan: 'Pondok Aren',
        kecamatan_nama: 'Pondok Aren',
        unit_pelapor: 'RS Premier Bintaro',
        petugas: 'dr. Hendra Wijaya',
        tahun: 2026,
        minggu: 51,
        nama_pasien: 'Budi Santoso',
        no_epid: 'EPID-3674-26-0112',
        nik: '3674031807780009',
        umur_tahun: 48,
        umur_bulan: 0,
        umur_hari: 0,
        kelamin: 'Pria',
        pekerjaan: 'Wiraswasta',
        alamat: 'Bintaro Jaya Sektor 7, Pondok Aren',
        lat: '-6.2775',
        lng: '106.7226',
        penyakit: '16SDF',
        tgl_periksa: '2026-12-21',
        status_akhir: 'Meninggal',
        tgl_meninggal: '2026-12-24',
        status_imunisasi: 'Tidak diketahui',
        keluhan: 'Demam mendadak 5 hari, nyeri otot, perdarahan gusi',
        lama_sakit: '5 Hari',
        icdx: 'A91',
        icdx_terpilih: 'A91',
        diagnosa: 'Dengue Haemorrhagic Fever (DSS)',
        suhu: '39,2',
      },
      created_by_name: 'Petugas Surveilans',
      created_at: `${today} 09:20:00`,
      updated_at: `${today} 09:25:00`,
      submitted_at: `${today} 09:25:00`,
      update_count: 0,
      deleted_at: null,
      events: [
        { event: 'dibuat', note: null, actor: 'Petugas Surveilans', at: `${today} 09:20:00` },
        { event: 'dikirim', note: null, actor: 'Petugas Surveilans', at: `${today} 09:25:00` },
      ],
      lampiran: [],
    },
  ]

  return seeds.map((s) => {
    const v = validateIndividu(s.data, today, IBS_CODES)
    return { ...s, errors: v.errors, warnings: v.warnings }
  })
}

const g = globalThis as unknown as { __skdrLocalLaporanStore?: StoreState }

function getStore(): StoreState {
  if (!g.__skdrLocalLaporanStore) {
    g.__skdrLocalLaporanStore = {
      nextId: 300,
      nextLampiranId: 100,
      seq: 10,
      ebs: seedRecords(),
      ibs: seedIbsRecords(),
      individu: seedIndividuRecords(),
    }
  }
  if (!g.__skdrLocalLaporanStore.ibs) g.__skdrLocalLaporanStore.ibs = seedIbsRecords()
  if (!g.__skdrLocalLaporanStore.individu) g.__skdrLocalLaporanStore.individu = seedIndividuRecords()
  return g.__skdrLocalLaporanStore
}

export function getLocalOpsiPayload() {
  return {
    opsi: EBS_OPSI,
    penyakit: EBS_PENYAKIT_LIST,
    today: todayIso(),
    lampiran: EBS_LAMPIRAN_LIMITS,
  }
}

export function toListRow(r: LocalEbsRecord) {
  const d = r.data || {}
  return {
    id: r.id,
    no_laporan: r.no_laporan,
    no_pe: r.no_pe || d.no_pe || null,
    status: r.status,
    tahun: d.tgl_laporan ? Number(String(d.tgl_laporan).slice(0, 4)) : null,
    minggu: null,
    tgl_laporan: d.tgl_laporan || null,
    tgl_onset: d.tgl_onset || null,
    tgl_rumor: d.tgl_rumor || null,
    penyakit: d.penyakit_rumor || null,
    penyakit_terverifikasi: d.penyakit_terverifikasi || null,
    kasus: d.jml_kasus != null ? Number(d.jml_kasus) : null,
    kematian: d.jml_kematian != null ? Number(d.jml_kematian) : 0,
    kunjungan: null,
    unit: d.unit_pelapor || null,
    jenis_unit: d.jenis_unit || null,
    petugas: d.nama_pelapor || null,
    provinsi: d.provinsi_nama || null,
    kabkota: d.kabkota_nama || null,
    kecamatan: d.kecamatan_nama || d.kecamatan || null,
    dom_provinsi: d.dom_provinsi_nama || (d.dom_sama ? d.provinsi_nama : null) || null,
    dom_kabkota: d.dom_kabkota_nama || (d.dom_sama ? d.kabkota_nama : null) || null,
    dom_kecamatan: d.dom_kecamatan_nama || d.dom_kecamatan || (d.dom_sama ? d.kecamatan_nama || d.kecamatan : null) || null,
    dom_alamat: d.dom_alamat || null,
    status_kejadian: d.status_kejadian || null,
    klb: d.klb || null,
    klb_status: d.klb_status || null,
    respon_awal: computeResponAwal(d),
    update_count: r.update_count,
    error_count: r.errors.length,
    updated_at: r.updated_at,
    created_by_name: r.created_by_name,
  }
}

export function listLocalEbs(params: URLSearchParams) {
  const store = getStore()
  const active = store.ebs.filter((r) => !r.deleted_at)
  const by_status: Record<string, number> = { draf: 0, dikirim: 0 }
  active.forEach((r) => {
    by_status[r.status] = (by_status[r.status] || 0) + 1
  })

  const status = params.get('status') || ''
  const search = (params.get('search') || '').trim().toLowerCase()
  const adaKematian = params.get('ada_kematian') === '1' || params.get('ada_kematian') === 'true'
  const klbFilter = params.get('klb') || ''
  const tglDari = params.get('tgl_dari') || ''
  const tglSampai = params.get('tgl_sampai') || ''
  const tahun = params.get('tahun') || ''
  const bulan = params.get('bulan') || ''
  const jenisUnit = params.get('jenis_unit') || ''
  const provinsiId = params.get('provinsi_id') || ''
  const kabkotaId = params.get('kabkota_id') || ''
  const kecamatan = (params.get('kecamatan') || '').trim().toLowerCase()
  const unit = (params.get('unit') || '').trim().toLowerCase()
  const penyakitRumor = params.get('penyakit_rumor') || ''
  const penyakitVerif = params.get('penyakit_terverifikasi') || ''
  const statusKejadian = params.get('status_kejadian') || ''
  const sortBy = params.get('sort_by') || 'updated_at'
  const sortDir = params.get('sort_dir') === 'asc' ? 1 : -1

  let filtered = active.filter((r) => {
    const d = r.data || {}
    if (status && status !== 'all' && r.status !== status) return false
    if (adaKematian && !(Number(d.jml_kematian) > 0)) return false
    if (klbFilter && d.klb !== klbFilter) return false
    const tgl = String(d.tgl_laporan || '')
    if (tglDari && tgl && tgl < tglDari) return false
    if (tglSampai && tgl && tgl > tglSampai) return false
    if (tahun && tgl && !tgl.startsWith(tahun)) return false
    if (bulan && tgl && tgl.slice(5, 7) !== bulan.padStart(2, '0')) return false
    if (jenisUnit && d.jenis_unit !== jenisUnit) return false
    if (provinsiId && String(d.provinsi_id || '') !== provinsiId) return false
    if (kabkotaId && String(d.kabkota_id || '') !== kabkotaId) return false
    if (kecamatan && !String(d.kecamatan_nama || d.kecamatan || '').toLowerCase().includes(kecamatan)) return false
    if (unit && !String(d.unit_pelapor || '').toLowerCase().includes(unit)) return false
    if (penyakitRumor && d.penyakit_rumor !== penyakitRumor) return false
    if (penyakitVerif && d.penyakit_terverifikasi !== penyakitVerif) return false
    if (statusKejadian && d.status_kejadian !== statusKejadian) return false
    if (search) {
      const hay = [
        r.no_laporan,
        r.no_pe,
        d.penyakit_rumor,
        d.penyakit_terverifikasi,
        d.unit_pelapor,
        d.jenis_unit,
        d.provinsi_nama,
        d.kabkota_nama,
        d.kecamatan_nama || d.kecamatan,
        d.dom_provinsi_nama,
        d.dom_kabkota_nama,
        d.dom_kecamatan_nama || d.dom_kecamatan,
        d.nama_pelapor,
        d.status_kejadian,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  filtered = filtered.sort((a, b) => {
    const ra = toListRow(a) as Record<string, any>
    const rb = toListRow(b) as Record<string, any>
    const va = ra[sortBy] ?? ''
    const vb = rb[sortBy] ?? ''
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir
    return String(va).localeCompare(String(vb), 'id') * sortDir
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  const slice = filtered.slice((page - 1) * perPage, page * perPage).map(toListRow)

  return { data: slice, total, total_pages, by_status }
}

export function getLocalEbs(id: number): LocalEbsRecord | null {
  const store = getStore()
  return store.ebs.find((r) => r.id === id && !r.deleted_at) || null
}

export function createLocalEbs(data: Data, actorName: string): LocalEbsRecord {
  const store = getStore()
  const today = todayIso()
  const ts = nowWib()
  const id = store.nextId++
  const seq = store.seq++
  const merged: Data = { ...data, tgl_laporan: data.tgl_laporan || today }
  const val = validateEbs(merged, today)
  const rec: LocalEbsRecord = {
    id,
    no_laporan: formatLegacyNoEbs(seq, today),
    no_pe: merged.no_pe || null,
    status: 'draf',
    data: merged,
    errors: val.errors,
    warnings: val.warnings,
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    submitted_at: null,
    update_count: 0,
    deleted_at: null,
    events: [{ event: 'dibuat', note: null, actor: actorName, at: ts }],
    lampiran: [],
  }
  store.ebs.unshift(rec)
  return rec
}

export function updateLocalEbs(id: number, data: Data, actorName: string): LocalEbsRecord | null {
  const rec = getLocalEbs(id)
  if (!rec) return null
  const today = todayIso()
  const ts = nowWib()
  const merged: Data = { ...data, tgl_laporan: rec.data.tgl_laporan || today }
  const val = validateEbs(merged, today)
  rec.data = merged
  rec.errors = val.errors
  rec.warnings = val.warnings
  rec.updated_at = ts
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  }
  return rec
}

export function submitLocalEbs(id: number, actorName: string): { ok: boolean; rec: LocalEbsRecord | null; error?: string } {
  const rec = getLocalEbs(id)
  if (!rec) return { ok: false, rec: null, error: 'Laporan tidak ditemukan' }
  const today = todayIso()
  const val = validateEbs(rec.data, today)
  rec.errors = val.errors
  rec.warnings = val.warnings
  if (val.errors.length > 0) {
    return { ok: false, rec, error: `Masih ada ${val.errors.length} isian yang belum valid` }
  }
  const ts = nowWib()
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  } else {
    rec.status = 'dikirim'
    rec.submitted_at = ts
    rec.events.push({ event: 'dikirim', note: null, actor: actorName, at: ts })
  }
  rec.updated_at = ts
  return { ok: true, rec }
}

export function deleteLocalEbs(id: number, actorName: string): boolean {
  const rec = getLocalEbs(id)
  if (!rec) return false
  const ts = nowWib()
  rec.deleted_at = ts
  rec.events.push({ event: 'dihapus', note: null, actor: actorName, at: ts })
  return true
}

export function addLocalLampiran(
  id: number,
  nama: string,
  judul: string | null,
  tipe: string,
  buf: Buffer,
): LocalLampiran | null {
  const rec = getLocalEbs(id)
  if (!rec) return null
  const store = getStore()
  const item: LocalLampiran = {
    id: store.nextLampiranId++,
    judul: judul || nama.replace(/\.[^.]+$/, ''),
    nama_file: nama,
    tipe: tipe || 'application/octet-stream',
    ukuran: buf.byteLength,
    urutan: rec.lampiran.length + 1,
    created_at: nowWib(),
    content_b64: buf.toString('base64'),
  }
  rec.lampiran.push(item)
  rec.updated_at = nowWib()
  return { ...item, content_b64: undefined }
}

export function updateLocalLampiran(
  id: number,
  lid: number,
  patch: { judul?: string; direction?: 'up' | 'down' },
): LocalLampiran[] | null {
  const rec = getLocalEbs(id)
  if (!rec) return null
  const idx = rec.lampiran.findIndex((x) => x.id === lid)
  if (idx < 0) return null
  if (patch.judul !== undefined) {
    rec.lampiran[idx].judul = patch.judul
  }
  if (patch.direction === 'up' && idx > 0) {
    const tmp = rec.lampiran[idx - 1]
    rec.lampiran[idx - 1] = rec.lampiran[idx]
    rec.lampiran[idx] = tmp
  } else if (patch.direction === 'down' && idx < rec.lampiran.length - 1) {
    const tmp = rec.lampiran[idx + 1]
    rec.lampiran[idx + 1] = rec.lampiran[idx]
    rec.lampiran[idx] = tmp
  }
  rec.lampiran.forEach((l, i) => {
    l.urutan = i + 1
  })
  rec.updated_at = nowWib()
  return rec.lampiran.map((l) => ({ ...l, content_b64: undefined }))
}

export function getLocalLampiranFile(id: number, lid: number): LocalLampiran | null {
  const rec = getLocalEbs(id)
  if (!rec) return null
  return rec.lampiran.find((x) => x.id === lid) || null
}

export function deleteLocalLampiran(id: number, lid: number): boolean {
  const rec = getLocalEbs(id)
  if (!rec) return false
  const before = rec.lampiran.length
  rec.lampiran = rec.lampiran.filter((x) => x.id !== lid)
  rec.lampiran.forEach((l, i) => {
    l.urutan = i + 1
  })
  return rec.lampiran.length !== before
}

export function getLocalPrefill(actorName: string, jenis = 'ebs') {
  const store = getStore()
  const pool = jenis === 'ibs' ? store.ibs : jenis === 'individu' ? store.individu : store.ebs
  // Only prefill from reports actually created by the user in this session (id >= 300),
  // avoiding seed region IDs that may differ from live staging master_provinces/kabkota IDs.
  const last = pool.find((r) => !r.deleted_at && r.id >= 300)
  return {
    nama: actorName,
    last: last?.data || {},
    last_no: last?.no_laporan || null,
  }
}

// ─── IBS Agregat local CRUD ───────────────────────────────────────────────────
export function toIbsListRow(r: LocalIbsRecord) {
  const d = r.data || {}
  const t = ibsTotals(d, IBS_DISEASES)
  return {
    id: r.id,
    no_laporan: r.no_laporan,
    status: r.status,
    sts_simpan: r.sts_simpan,
    sts_tepat: r.sts_tepat,
    alert_belum: r.alert_belum,
    alert_verif: r.alert_verif,
    tahun: d.tahun ? Number(d.tahun) : null,
    minggu: d.minggu ? Number(d.minggu) : null,
    tgl_laporan: d.tgl_formulir || d.tgl_entri || null,
    tgl_rumor: null,
    penyakit: null,
    penyakit_terverifikasi: null,
    kasus: t.kasus,
    kematian: t.kematian,
    lab: t.lab,
    kunjungan: d.total_kunjungan != null ? Number(d.total_kunjungan) : null,
    unit: d.unit_pelapor || null,
    jenis_unit: d.jenis_unit || null,
    kelompok: d.kelompok || null,
    petugas: d.petugas || null,
    provinsi: d.provinsi_nama || null,
    kabkota: d.kabkota_nama || null,
    kecamatan: d.kecamatan_nama || d.kecamatan || null,
    status_kejadian: null,
    klb: null,
    klb_status: null,
    update_count: r.update_count,
    error_count: r.errors.length,
    updated_at: r.updated_at,
    created_by_name: r.created_by_name,
  }
}

export function listLocalIbs(params: URLSearchParams) {
  const store = getStore()
  const active = store.ibs.filter((r) => !r.deleted_at)
  const by_status: Record<string, number> = { draf: 0, dikirim: 0 }
  active.forEach((r) => {
    by_status[r.status] = (by_status[r.status] || 0) + 1
  })

  const status = params.get('status') || ''
  const search = (params.get('search') || '').trim().toLowerCase()
  const terlambat = params.get('terlambat') === '1' || params.get('sts_tepat') === 'Tidak'
  const stsTepat = params.get('sts_tepat') || ''
  const adaAlert = params.get('ada_alert') === '1'
  const kanal = params.get('sts_simpan') || ''
  const jenisUnit = params.get('jenis_unit') || ''
  const kelompok = params.get('kelompok') || ''
  const provinsiId = params.get('provinsi_id') || ''
  const kabkotaId = params.get('kabkota_id') || ''
  const kecamatan = (params.get('kecamatan') || '').trim().toLowerCase()
  const unit = (params.get('unit') || '').trim().toLowerCase()
  const tahun = params.get('tahun') || ''
  const minggu = params.get('minggu') || ''
  const sortBy = params.get('sort_by') || 'updated_at'
  const sortDir = params.get('sort_dir') === 'asc' ? 1 : -1

  let filtered = active.filter((r) => {
    const d = r.data || {}
    if (status && status !== 'all' && r.status !== status) return false
    if (terlambat && r.sts_tepat !== 'Tidak') return false
    if (stsTepat && r.sts_tepat !== stsTepat) return false
    if (adaAlert && r.alert_belum + r.alert_verif === 0) return false
    if (kanal && r.sts_simpan !== kanal) return false
    if (jenisUnit && d.jenis_unit !== jenisUnit) return false
    if (kelompok && d.kelompok !== kelompok) return false
    if (provinsiId && String(d.provinsi_id || '') !== provinsiId) return false
    if (kabkotaId && String(d.kabkota_id || '') !== kabkotaId) return false
    if (kecamatan && !String(d.kecamatan_nama || d.kecamatan || '').toLowerCase().includes(kecamatan)) return false
    if (unit && !String(d.unit_pelapor || '').toLowerCase().includes(unit)) return false
    if (tahun && String(d.tahun || '') !== tahun) return false
    if (minggu && String(d.minggu || '') !== minggu) return false
    if (search) {
      const hay = [
        r.no_laporan,
        r.sts_simpan,
        d.unit_pelapor,
        d.jenis_unit,
        d.kelompok,
        d.petugas,
        d.provinsi_nama,
        d.kabkota_nama,
        d.kecamatan_nama || d.kecamatan,
        d.tahun ? `minggu ${d.minggu}/${d.tahun}` : '',
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  filtered = filtered.sort((a, b) => {
    const ra = toIbsListRow(a) as Record<string, any>
    const rb = toIbsListRow(b) as Record<string, any>
    const va = ra[sortBy] ?? ''
    const vb = rb[sortBy] ?? ''
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir
    return String(va).localeCompare(String(vb), 'id') * sortDir
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  const slice = filtered.slice((page - 1) * perPage, page * perPage).map(toIbsListRow)
  return { data: slice, total, total_pages, by_status }
}

export function getLocalIbs(id: number): LocalIbsRecord | null {
  return getStore().ibs.find((r) => r.id === id && !r.deleted_at) || null
}

export function createLocalIbs(data: Data, actorName: string): LocalIbsRecord {
  const store = getStore()
  const today = todayIso()
  const ts = nowWib()
  const id = store.nextId++
  const seq = store.seq++
  const merged: Data = { ...data, tgl_entri: data.tgl_entri || today, tgl_formulir: data.tgl_formulir || today }
  const val = validateIbs(merged, today, IBS_CODES)
  const rec: LocalIbsRecord = {
    id,
    no_laporan: `IBS-${today.slice(0, 4)}-${String(5100 + seq).padStart(6, '0')}`,
    status: 'draf',
    sts_simpan: 'Web',
    sts_tepat: 'Ya',
    alert_belum: 0,
    alert_verif: 0,
    data: merged,
    errors: val.errors,
    warnings: val.warnings,
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    submitted_at: null,
    update_count: 0,
    deleted_at: null,
    events: [{ event: 'dibuat', note: null, actor: actorName, at: ts }],
    lampiran: [],
  }
  store.ibs.unshift(rec)
  return rec
}

export function updateLocalIbs(id: number, data: Data, actorName: string): LocalIbsRecord | null {
  const rec = getLocalIbs(id)
  if (!rec) return null
  const today = todayIso()
  const ts = nowWib()
  const merged: Data = { ...data, tgl_entri: rec.data.tgl_entri || today, tgl_formulir: rec.data.tgl_formulir || today }
  const val = validateIbs(merged, today, IBS_CODES)
  rec.data = merged
  rec.errors = val.errors
  rec.warnings = val.warnings
  rec.updated_at = ts
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  }
  return rec
}

export function submitLocalIbs(id: number, actorName: string): { ok: boolean; rec: LocalIbsRecord | null; error?: string } {
  const rec = getLocalIbs(id)
  if (!rec) return { ok: false, rec: null, error: 'Laporan IBS tidak ditemukan' }
  const today = todayIso()
  const val = validateIbs(rec.data, today, IBS_CODES)
  rec.errors = val.errors
  rec.warnings = val.warnings
  if (val.errors.length > 0) return { ok: false, rec, error: `Masih ada ${val.errors.length} isian yang belum valid` }
  const ts = nowWib()
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  } else {
    rec.status = 'dikirim'
    rec.submitted_at = ts
    rec.events.push({ event: 'dikirim', note: null, actor: actorName, at: ts })
  }
  rec.updated_at = ts
  return { ok: true, rec }
}

export function deleteLocalIbs(id: number, actorName: string): boolean {
  const rec = getLocalIbs(id)
  if (!rec) return false
  const ts = nowWib()
  rec.deleted_at = ts
  rec.events.push({ event: 'dihapus', note: null, actor: actorName, at: ts })
  return true
}

export function checkLocalDupIbs(unitKey: string, tahun: number, excludeId: number) {
  return getStore()
    .ibs.filter((r) => !r.deleted_at && r.id !== excludeId)
    .filter((r) => UNIT_KEY(r.data) === unitKey && Number(r.data.tahun) === tahun && r.data.minggu)
    .map((r) => ({ id: r.id, no: r.no_laporan, status: r.status, minggu: Number(r.data.minggu) }))
}

// ─── Form Individu IBS local CRUD ─────────────────────────────────────────────
export function toIndividuListRow(r: LocalIndividuRecord) {
  const d = r.data || {}
  const dis = IBS_DISEASES.find((p) => p.kode === d.penyakit)
  return {
    id: r.id,
    no_laporan: r.no_laporan,
    no_epid: d.no_epid || null,
    no_ebs: r.no_ebs || d.no_ebs || null,
    status: r.status,
    synced: r.synced,
    alert_count: r.alert_count,
    upload_oleh: r.upload_oleh || r.created_by_name,
    tgl_upload: r.tgl_upload || r.created_at,
    tahun: d.tahun ? Number(d.tahun) : null,
    minggu: d.minggu ? Number(d.minggu) : null,
    tgl_laporan: d.tgl_periksa || null,
    tgl_periksa: d.tgl_periksa || null,
    tgl_rumor: null,
    nama_pasien: d.nama_pasien || null,
    nik: d.nik || null,
    kelamin: d.kelamin === 'Pria' ? 'L' : d.kelamin === 'Wanita' ? 'P' : d.kelamin || null,
    umur: umurText(d),
    penyakit: d.penyakit || null,
    penyakit_label: dis ? `${dis.kode_sms} — ${dis.nama}` : d.penyakit || null,
    penyakit_terverifikasi: null,
    keluhan: d.keluhan || null,
    lama_sakit: d.lama_sakit || null,
    icdx: d.icdx_terpilih || d.icdx || null,
    diagnosa: d.diagnosa || null,
    status_akhir: d.status_akhir || null,
    kasus: 1,
    kematian: d.status_akhir === 'Meninggal' ? 1 : 0,
    kunjungan: null,
    unit: d.unit_pelapor || null,
    jenis_unit: d.jenis_unit || null,
    petugas: d.petugas || null,
    provinsi: d.provinsi_nama || null,
    kabkota: d.kabkota_nama || null,
    kecamatan: d.kecamatan_nama || d.kecamatan || null,
    status_kejadian: null,
    klb: null,
    klb_status: null,
    update_count: r.update_count,
    error_count: r.errors.length,
    updated_at: r.updated_at,
    created_by_name: r.created_by_name,
  }
}

export function listLocalIndividu(params: URLSearchParams) {
  const store = getStore()
  const active = store.individu.filter((r) => !r.deleted_at)
  const by_status: Record<string, number> = { draf: 0, dikirim: 0 }
  active.forEach((r) => {
    by_status[r.status] = (by_status[r.status] || 0) + 1
  })

  const status = params.get('status') || ''
  const search = (params.get('search') || '').trim().toLowerCase()
  const belumSinkron = params.get('belum_sinkron') === '1' || params.get('synced') === '0'
  const syncedF = params.get('synced') || ''
  const meninggalOnly = params.get('meninggal') === '1'
  const statusAkhir = params.get('status_akhir') || ''
  const jenisUnit = params.get('jenis_unit') || ''
  const provinsiId = params.get('provinsi_id') || ''
  const kabkotaId = params.get('kabkota_id') || ''
  const kecamatan = (params.get('kecamatan') || '').trim().toLowerCase()
  const unit = (params.get('unit') || '').trim().toLowerCase()
  const tahun = params.get('tahun') || ''
  const minggu = params.get('minggu') || ''
  const penyakit = params.get('penyakit') || ''
  const sortBy = params.get('sort_by') || 'updated_at'
  const sortDir = params.get('sort_dir') === 'asc' ? 1 : -1

  let filtered = active.filter((r) => {
    const d = r.data || {}
    if (status && status !== 'all' && r.status !== status) return false
    if (belumSinkron && r.synced) return false
    if (syncedF === '1' && !r.synced) return false
    if (meninggalOnly && d.status_akhir !== 'Meninggal') return false
    if (statusAkhir && d.status_akhir !== statusAkhir) return false
    if (jenisUnit && d.jenis_unit !== jenisUnit) return false
    if (provinsiId && String(d.provinsi_id || '') !== provinsiId) return false
    if (kabkotaId && String(d.kabkota_id || '') !== kabkotaId) return false
    if (kecamatan && !String(d.kecamatan_nama || d.kecamatan || '').toLowerCase().includes(kecamatan)) return false
    if (unit && !String(d.unit_pelapor || '').toLowerCase().includes(unit)) return false
    if (tahun && String(d.tahun || '') !== tahun) return false
    if (minggu && String(d.minggu || '') !== minggu) return false
    if (penyakit && d.penyakit !== penyakit) return false
    if (search) {
      const row = toIndividuListRow(r)
      const hay = [
        r.no_laporan,
        d.no_epid,
        r.no_ebs,
        d.nama_pasien,
        d.nik,
        d.diagnosa,
        d.keluhan,
        d.icdx,
        row.penyakit_label,
        d.unit_pelapor,
        d.provinsi_nama,
        d.kabkota_nama,
        d.kecamatan_nama || d.kecamatan,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  filtered = filtered.sort((a, b) => {
    const ra = toIndividuListRow(a) as Record<string, any>
    const rb = toIndividuListRow(b) as Record<string, any>
    const va = ra[sortBy] ?? ''
    const vb = rb[sortBy] ?? ''
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir
    return String(va).localeCompare(String(vb), 'id') * sortDir
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  const slice = filtered.slice((page - 1) * perPage, page * perPage).map(toIndividuListRow)
  return { data: slice, total, total_pages, by_status }
}

export function getLocalIndividu(id: number): LocalIndividuRecord | null {
  return getStore().individu.find((r) => r.id === id && !r.deleted_at) || null
}

export function createLocalIndividu(data: Data, actorName: string): LocalIndividuRecord {
  const store = getStore()
  const today = todayIso()
  const ts = nowWib()
  const id = store.nextId++
  const seq = store.seq++
  const merged: Data = { ...data }
  if (merged.icdx && !merged.icdx_terpilih) merged.icdx_terpilih = String(merged.icdx).toUpperCase().trim()
  const val = validateIndividu(merged, today, IBS_CODES)
  const rec: LocalIndividuRecord = {
    id,
    no_laporan: `IND-${today.slice(0, 4)}-${String(200 + seq).padStart(6, '0')}`,
    no_ebs: null,
    status: 'draf',
    synced: false,
    alert_count: 0,
    upload_oleh: actorName,
    tgl_upload: ts,
    data: merged,
    errors: val.errors,
    warnings: val.warnings,
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    submitted_at: null,
    update_count: 0,
    deleted_at: null,
    events: [{ event: 'dibuat', note: null, actor: actorName, at: ts }],
    lampiran: [],
  }
  store.individu.unshift(rec)
  return rec
}

export function updateLocalIndividu(id: number, data: Data, actorName: string): LocalIndividuRecord | null {
  const rec = getLocalIndividu(id)
  if (!rec) return null
  const today = todayIso()
  const ts = nowWib()
  const merged: Data = { ...data }
  if (merged.icdx) merged.icdx_terpilih = String(merged.icdx).toUpperCase().trim()
  const val = validateIndividu(merged, today, IBS_CODES)
  rec.data = merged
  rec.errors = val.errors
  rec.warnings = val.warnings
  rec.updated_at = ts
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  }
  return rec
}

export function submitLocalIndividu(id: number, actorName: string): { ok: boolean; rec: LocalIndividuRecord | null; error?: string } {
  const rec = getLocalIndividu(id)
  if (!rec) return { ok: false, rec: null, error: 'Laporan Individu tidak ditemukan' }
  const today = todayIso()
  const val = validateIndividu(rec.data, today, IBS_CODES)
  rec.errors = val.errors
  rec.warnings = val.warnings
  if (val.errors.length > 0) return { ok: false, rec, error: `Masih ada ${val.errors.length} isian yang belum valid` }
  const ts = nowWib()
  if (rec.status === 'dikirim') {
    rec.update_count += 1
    rec.events.push({ event: 'diubah', note: `Update #${rec.update_count}`, actor: actorName, at: ts })
  } else {
    rec.status = 'dikirim'
    rec.submitted_at = ts
    rec.events.push({ event: 'dikirim', note: null, actor: actorName, at: ts })
  }
  rec.updated_at = ts
  return { ok: true, rec }
}

export function deleteLocalIndividu(id: number, actorName: string): boolean {
  const rec = getLocalIndividu(id)
  if (!rec) return false
  const ts = nowWib()
  rec.deleted_at = ts
  rec.events.push({ event: 'dihapus', note: null, actor: actorName, at: ts })
  return true
}

export function checkLocalDupIndividu(
  unitKey: string,
  opts: { nama?: string; tgl?: string; tahun?: number; minggu?: number; excludeId?: number },
) {
  const store = getStore()
  const active = store.individu.filter((r) => !r.deleted_at && r.id !== (opts.excludeId || 0))
  const sama =
    opts.nama && opts.tgl
      ? active
          .filter(
            (r) =>
              UNIT_KEY(r.data) === unitKey &&
              String(r.data.nama_pasien || '').trim().toLowerCase() === opts.nama!.trim().toLowerCase() &&
              String(r.data.tgl_periksa || '') === opts.tgl,
          )
          .map((r) => ({ id: r.id, no: r.no_laporan, status: r.status, tgl: r.data.tgl_periksa || null }))
      : []
  const periode =
    opts.tahun && opts.minggu
      ? active.filter(
          (r) => UNIT_KEY(r.data) === unitKey && Number(r.data.tahun) === opts.tahun && Number(r.data.minggu) === opts.minggu,
        ).length
      : 0
  return { sama, periode }
}

export function syncLocalIndividuToIbs(params: { unit?: string; tahun?: number; minggu?: number; dryRun?: boolean }, actorName: string) {
  const store = getStore()
  const candidates = store.individu.filter((r) => {
    if (r.deleted_at || r.synced || r.status !== 'dikirim') return false
    if (params.unit && String(r.data.unit_pelapor || '').toLowerCase() !== params.unit.toLowerCase()) return false
    if (params.tahun && Number(r.data.tahun) !== params.tahun) return false
    if (params.minggu && Number(r.data.minggu) !== params.minggu) return false
    return true
  })
  if (params.dryRun) {
    return { count: candidates.length, synced: 0 }
  }
  const ts = nowWib()
  candidates.forEach((r) => {
    r.synced = true
    r.updated_at = ts
    r.events.push({ event: 'diubah', note: 'Disinkronkan ke Data Agregat IBS', actor: actorName, at: ts })
  })
  return { count: candidates.length, synced: candidates.length }
}

export function checkLocalDupEbs(penyakit: string, kabkotaId: number, tgl: string, excludeId: number) {
  const store = getStore()
  const tMs = Date.parse(`${tgl}T00:00:00Z`)
  const lokal = store.ebs
    .filter((r) => !r.deleted_at && r.id !== excludeId)
    .filter((r) => {
      const d = r.data || {}
      if (String(d.penyakit_rumor || '').toLowerCase() !== penyakit.toLowerCase()) return false
      const rk = Number(d.dom_kabkota_id || d.kabkota_id || 0)
      if (kabkotaId && rk && rk !== kabkotaId) return false
      if (d.tgl_rumor && Number.isFinite(tMs)) {
        const diffDays = Math.abs(Date.parse(`${d.tgl_rumor}T00:00:00Z`) - tMs) / 86400000
        if (diffDays > 7) return false
      }
      return true
    })
    .map((r) => ({
      id: r.id,
      no: r.no_laporan,
      status: r.status,
      tgl: r.data.tgl_rumor || null,
      unit: r.data.unit_pelapor || null,
      kasus: r.data.jml_kasus ?? null,
    }))
  return { lokal, ebs: [] }
}
