// In-memory local preview/standalone store for EBS reports when local Rust backend (8091) is offline.
// Supports full CRUD, advanced filtering, sorting, 7-component Respon Awal, duplicate check, and attachments.
import { validateEbs } from './ebs'
import { EBS_LAMPIRAN_LIMITS, EBS_OPSI, EBS_PENYAKIT_LIST } from './ebs-reference'
import type { Data, Issue } from './engine'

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

interface StoreState {
  nextId: number
  nextLampiranId: number
  seq: number
  ebs: LocalEbsRecord[]
}

const g = globalThis as unknown as { __skdrLocalLaporanStore?: StoreState }

function getStore(): StoreState {
  if (!g.__skdrLocalLaporanStore) {
    g.__skdrLocalLaporanStore = {
      nextId: 10,
      nextLampiranId: 100,
      seq: 10,
      ebs: seedRecords(),
    }
  }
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

export function getLocalPrefill(actorName: string) {
  const store = getStore()
  // Only prefill from reports actually created by the user in this session (id >= 10),
  // avoiding seed region IDs that may differ from live staging master_provinces/kabkota IDs.
  const last = store.ebs.find((r) => !r.deleted_at && r.id >= 10)
  return {
    nama: actorName,
    last: last?.data || {},
    last_no: last?.no_laporan || null,
  }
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
