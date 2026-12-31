// Unified standalone local store for all 4 transactional Program MBG modules:
// 1. Keracunan Pangan MBG (/api/v1/keracunan-mbg*)
// 2. Pemeriksaan LAB SLHS (/api/v1/program-mbg/slhs*)
// 3. SPPG (/api/v1/program-mbg/sppg*)
// 4. Sekolah (/api/v1/program-mbg/sekolah*)
import type { Data } from '@/lib/laporan/engine'
import type { KpEvent, KpLampiran, KpRecord, KpSppg, KpSummary, KpUpdate } from '@/lib/keracunan-mbg/api'
import { hasil, rows, validate } from '@/lib/keracunan-mbg/rules'
import {
  computeSlhsSummary,
  type SekolahRecord,
  type SlhsData,
  type SlhsRecord,
  type SppgRecord,
} from './reference'

interface StoredKp extends KpRecord {
  deleted_at: string | null
  lampiran_files: Record<number, { content_b64: string; tipe: string; nama_file: string }>
}

interface MbgStore {
  nextId: number
  nextSubId: number
  seqKp: number
  seqSlhs: number
  kp: StoredKp[]
  slhs: SlhsRecord[]
  sppg: SppgRecord[]
  sekolah: SekolahRecord[]
}

const todayIso = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const nowWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' ')

function seedSppg(): SppgRecord[] {
  return [
    {
      id: 7163,
      jenis_sppg: 'SPPG Mitra',
      kode_sppg: '35.77.01.2008.02',
      mbg_kode_prov: '35',
      mbg_provinsi: 'JAWA TIMUR',
      mbg_kode_kab: '35.77',
      mbg_kabupaten: 'KOTA MADIUN',
      mbg_kode_kec: '35.77.01',
      mbg_kecamatan: 'KARTOHARJO',
      mbg_kode_kel: '35.77.01.1004',
      mbg_kelurahan: 'ORO-ORO OMBO',
      provinsi_id: 15,
      provinsi_nama: 'JAWA TIMUR',
      kabkota_id: 264,
      kabkota_nama: 'KOTA MADIUN',
      kecamatan: 'Kartoharjo',
      nama_sppg: 'SPPG Kota Madiun Kartoharjo Oro-oro Ombo 2',
      alamat_sppg: 'Jl. Diponegoro No. 48, Kel. Oro-oro Ombo, Kartoharjo',
      ka_sppg: 'Rina Kusumawati, S.Gz',
      nama_yayasan: 'Yayasan Praja Kusuma Makmur',
      alamat_yayasan: 'Jl. Pahlawan No. 12, Kota Madiun',
      status_sppg: 'Beroperasi',
      tgl_operasional: '2025-09-09',
      status_slhs: 'Ya',
      sertifikat_nama: 'SLHS-3577-2026-002.pdf',
      created_by_name: 'api',
      created_at: '2026-02-26 08:49:28',
      updated_at: '2026-12-20 10:15:00',
    },
    {
      id: 7164,
      jenis_sppg: 'SPPG Mitra',
      kode_sppg: '32.78.02.1001.04',
      mbg_kode_prov: '32',
      mbg_provinsi: 'JAWA BARAT',
      mbg_kode_kab: '32.78',
      mbg_kabupaten: 'KOTA TASIKMALAYA',
      mbg_kode_kec: '32.78.02',
      mbg_kecamatan: 'TAWANG',
      mbg_kode_kel: '32.78.02.1002',
      mbg_kelurahan: 'LENGKONGSARI',
      provinsi_id: 12,
      provinsi_nama: 'JAWA BARAT',
      kabkota_id: 184,
      kabkota_nama: 'KOTA TASIKMALAYA',
      kecamatan: 'Tawang',
      nama_sppg: 'SPPG Tawang Lengkongsari Sejahtera',
      alamat_sppg: 'Jl. Siliwangi No. 72, Kel. Lengkongsari, Tawang',
      ka_sppg: 'Dedi Setiawan, SKM',
      nama_yayasan: 'Yayasan Gizi Nusantara Priangan',
      alamat_yayasan: 'Jl. HZ Mustofa No. 101, Kota Tasikmalaya',
      status_sppg: 'Beroperasi',
      tgl_operasional: '2025-10-14',
      status_slhs: 'Ya',
      sertifikat_nama: 'SLHS-3278-2026-019.pdf',
      created_by_name: 'api',
      created_at: '2026-03-04 09:20:00',
      updated_at: '2026-12-28 14:10:00',
    },
    {
      id: 7165,
      jenis_sppg: 'SPPG di lahan Pemda',
      kode_sppg: '31.73.06.1001.01',
      mbg_kode_prov: '31',
      mbg_provinsi: 'DKI JAKARTA',
      mbg_kode_kab: '31.73',
      mbg_kabupaten: 'KOTA ADM. JAKARTA BARAT',
      mbg_kode_kec: '31.73.06',
      mbg_kecamatan: 'KALIDERES',
      mbg_kode_kel: '31.73.06.1003',
      mbg_kelurahan: 'TEGAL ALUR',
      provinsi_id: 11,
      provinsi_nama: 'DKI JAKARTA',
      kabkota_id: 158,
      kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
      kecamatan: 'Kalideres',
      nama_sppg: 'SPPG Kalideres Tegal Alur 01',
      alamat_sppg: 'Jl. Kamal Raya No. 19, Tegal Alur, Kalideres',
      ka_sppg: 'Siti Nurhaliza, S.Gz',
      nama_yayasan: 'Yayasan Bhakti Pangan Jakarta',
      alamat_yayasan: 'Jl. Daan Mogot KM 14, Jakarta Barat',
      status_sppg: 'Beroperasi',
      tgl_operasional: '2025-11-02',
      status_slhs: 'Tidak',
      sertifikat_nama: null,
      created_by_name: 'api',
      created_at: '2026-03-11 11:00:00',
      updated_at: '2026-12-27 16:05:00',
    },
    {
      id: 7166,
      jenis_sppg: 'SPPG TNI AD',
      kode_sppg: '11.05.01.2015.06',
      mbg_kode_prov: '11',
      mbg_provinsi: 'ACEH',
      mbg_kode_kab: '11.05',
      mbg_kabupaten: 'KAB. ACEH BARAT',
      mbg_kode_kec: '11.05.01',
      mbg_kecamatan: 'JOHAN PAHLAWAN',
      mbg_kode_kel: '11.05.01.2015',
      mbg_kelurahan: 'SUAK RIBEE',
      provinsi_id: 1,
      provinsi_nama: 'ACEH',
      kabkota_id: 5,
      kabkota_nama: 'KAB. ACEH BARAT',
      kecamatan: 'Johan Pahlawan',
      nama_sppg: 'SPPG Johan Pahlawan Meulaboh 06',
      alamat_sppg: 'Jl. Nasional Meulaboh–Banda Aceh KM 4, Suak Ribee',
      ka_sppg: 'T. M. Rizal, S.KM',
      nama_yayasan: 'Yayasan Kartika Pangan Aceh',
      alamat_yayasan: 'Jl. Iskandar Muda No. 9, Meulaboh',
      status_sppg: 'Beroperasi',
      tgl_operasional: '2025-08-18',
      status_slhs: 'Ya',
      sertifikat_nama: 'SLHS-1105-2026-006.pdf',
      created_by_name: 'api',
      created_at: '2026-02-26 08:49:28',
      updated_at: '2026-12-18 09:30:00',
    },
    {
      id: 7167,
      jenis_sppg: 'SPPG Ponpes',
      kode_sppg: '36.74.03.1004.03',
      mbg_kode_prov: '36',
      mbg_provinsi: 'BANTEN',
      mbg_kode_kab: '36.74',
      mbg_kabupaten: 'KOTA TANGERANG SELATAN',
      mbg_kode_kec: '36.74.03',
      mbg_kecamatan: 'PONDOK AREN',
      mbg_kode_kel: '36.74.03.1004',
      mbg_kelurahan: 'JURANG MANGU BARAT',
      provinsi_id: 16,
      provinsi_nama: 'BANTEN',
      kabkota_id: 1604,
      kabkota_nama: 'KOTA TANGERANG SELATAN',
      kecamatan: 'Pondok Aren',
      nama_sppg: 'SPPG Ponpes Al-Amanah Pondok Aren',
      alamat_sppg: 'Jl. Ceger Raya No. 33, Jurang Mangu Barat, Pondok Aren',
      ka_sppg: 'Ahmad Syafii, S.Gz',
      nama_yayasan: 'Yayasan Pendidikan Islam Al-Amanah',
      alamat_yayasan: 'Jl. Ceger Raya No. 31, Tangerang Selatan',
      status_sppg: 'Beroperasi',
      tgl_operasional: '2026-01-12',
      status_slhs: 'Tidak',
      sertifikat_nama: null,
      created_by_name: 'api',
      created_at: '2026-04-02 13:15:00',
      updated_at: '2026-12-26 11:40:00',
    },
  ]
}

function seedSekolah(): SekolahRecord[] {
  return [
    {
      id: 9001,
      jenjang: 'SD',
      npsn: '20534182',
      mbg_kode_prov: '35',
      mbg_provinsi: 'JAWA TIMUR',
      mbg_kode_kab: '35.77',
      mbg_kabupaten: 'KOTA MADIUN',
      mbg_kode_kec: '35.77.01',
      mbg_kecamatan: 'KARTOHARJO',
      provinsi_id: 15,
      provinsi_nama: 'JAWA TIMUR',
      kabkota_id: 264,
      kabkota_nama: 'KOTA MADIUN',
      kecamatan: 'Kartoharjo',
      nama_sekolah: 'SD Aisyiyah Kartoharjo',
      status_minimal_uks: 'Memenuhi',
      status_uks_aktif: 'Memenuhi',
      sarana_ctps: 'Memenuhi',
      status_verifikasi_puskesmas: 'Terverifikasi',
      created_by_name: 'Administrator',
      created_at: '2026-05-10 09:00:00',
      updated_at: '2026-12-22 10:00:00',
      deleted_at: null,
    },
    {
      id: 9002,
      jenjang: 'SMP',
      npsn: '20224510',
      mbg_kode_prov: '32',
      mbg_provinsi: 'JAWA BARAT',
      mbg_kode_kab: '32.78',
      mbg_kabupaten: 'KOTA TASIKMALAYA',
      mbg_kode_kec: '32.78.02',
      mbg_kecamatan: 'TAWANG',
      provinsi_id: 12,
      provinsi_nama: 'JAWA BARAT',
      kabkota_id: 184,
      kabkota_nama: 'KOTA TASIKMALAYA',
      kecamatan: 'Tawang',
      nama_sekolah: 'SMPN 2 Tasikmalaya',
      status_minimal_uks: 'Memenuhi',
      status_uks_aktif: 'Memenuhi',
      sarana_ctps: 'Memenuhi',
      status_verifikasi_puskesmas: 'Terverifikasi',
      created_by_name: 'Administrator',
      created_at: '2026-05-12 09:30:00',
      updated_at: '2026-12-24 11:20:00',
      deleted_at: null,
    },
    {
      id: 9003,
      jenjang: 'SD',
      npsn: '20105421',
      mbg_kode_prov: '31',
      mbg_provinsi: 'DKI JAKARTA',
      mbg_kode_kab: '31.73',
      mbg_kabupaten: 'KOTA ADM. JAKARTA BARAT',
      mbg_kode_kec: '31.73.06',
      mbg_kecamatan: 'KALIDERES',
      provinsi_id: 11,
      provinsi_nama: 'DKI JAKARTA',
      kabkota_id: 158,
      kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
      kecamatan: 'Kalideres',
      nama_sekolah: 'SDN Tegal Alur 04 Pagi',
      status_minimal_uks: 'Memenuhi',
      status_uks_aktif: 'Tidak Memenuhi',
      sarana_ctps: 'Memenuhi',
      status_verifikasi_puskesmas: 'Tidak Terverifikasi',
      created_by_name: 'Petugas Surveilans',
      created_at: '2026-06-01 08:15:00',
      updated_at: '2026-12-28 08:45:00',
      deleted_at: null,
    },
    {
      id: 9004,
      jenjang: 'MI',
      npsn: '60703214',
      mbg_kode_prov: '11',
      mbg_provinsi: 'ACEH',
      mbg_kode_kab: '11.05',
      mbg_kabupaten: 'KAB. ACEH BARAT',
      mbg_kode_kec: '11.05.01',
      mbg_kecamatan: 'JOHAN PAHLAWAN',
      provinsi_id: 1,
      provinsi_nama: 'ACEH',
      kabkota_id: 5,
      kabkota_nama: 'KAB. ACEH BARAT',
      kecamatan: 'Johan Pahlawan',
      nama_sekolah: 'MIN 1 Aceh Barat',
      status_minimal_uks: 'Tidak Memenuhi',
      status_uks_aktif: 'Tidak Memenuhi',
      sarana_ctps: 'Tidak Memenuhi',
      status_verifikasi_puskesmas: 'Tidak Terverifikasi',
      created_by_name: 'Administrator',
      created_at: '2026-06-14 14:10:00',
      updated_at: '2026-12-19 15:00:00',
      deleted_at: null,
    },
    {
      id: 9005,
      jenjang: 'MTs',
      npsn: '20622911',
      mbg_kode_prov: '36',
      mbg_provinsi: 'BANTEN',
      mbg_kode_kab: '36.74',
      mbg_kabupaten: 'KOTA TANGERANG SELATAN',
      mbg_kode_kec: '36.74.03',
      mbg_kecamatan: 'PONDOK AREN',
      provinsi_id: 16,
      provinsi_nama: 'BANTEN',
      kabkota_id: 1604,
      kabkota_nama: 'KOTA TANGERANG SELATAN',
      kecamatan: 'Pondok Aren',
      nama_sekolah: 'MTs Al-Amanah Pondok Aren',
      status_minimal_uks: 'Memenuhi',
      status_uks_aktif: 'Memenuhi',
      sarana_ctps: 'Memenuhi',
      status_verifikasi_puskesmas: 'Terverifikasi',
      created_by_name: 'Administrator',
      created_at: '2026-07-02 10:00:00',
      updated_at: '2026-12-27 13:00:00',
      deleted_at: null,
    },
  ]
}

function seedSlhs(): SlhsRecord[] {
  const today = todayIso()
  const raw: Omit<SlhsRecord, 'status_lab' | 'rekomendasi'>[] = [
    {
      id: 501,
      no_slhs: '30122026028',
      status: 'dikirim',
      data: {
        tgl_pelaporan: '2026-12-30 09:15:00',
        petugas_pelapor: 'Administrator',
        hp_pelapor: '081223456789',
        email_pelapor: 'dinkes.tasikmalaya@kemkes.go.id',
        kategori_unit: 'Dinas Kesehatan Kabupaten',
        wilayah_id: 12,
        wilayah_nama: 'JAWA BARAT',
        pengambil_nama: 'Irma Rahayu, SKM',
        pengambil_hp: '081320112233',
        pengambil_email: 'irma.rahayu@dinkestasik.go.id',
        provinsi_id: 12,
        provinsi_nama: 'JAWA BARAT',
        kabkota_id: 184,
        kabkota_nama: 'KOTA TASIKMALAYA',
        kecamatan: 'Tawang',
        kecamatan_nama: 'Tawang',
        desa: 'Lengkongsari',
        nama_sppg: 'SPPG Tawang Lengkongsari Sejahtera',
        yayasan_sppg: 'Yayasan Gizi Nusantara Priangan',
        kode_sppg: '32.78.02.1001.04',
        tgl_ambil: '2026-12-24',
        tgl_periksa: '2026-12-25',
        tgl_selesai: '2026-12-28',
        tgl_kirim_dinkes: '2026-12-29',
        uji_makanan: 'Dilakukan',
        sample_makanan: [
          { id: 'm1', nama: 'Nasi Putih & Ayam Semur', hasil: 'Memenuhi Standar' },
          { id: 'm2', nama: 'Sayur Tumis Buncis Wortel', hasil: 'Memenuhi Standar' },
        ],
        uji_air: 'Dilakukan',
        sample_air: [{ id: 'a1', sumber: 'PDAM', hasil: 'Memenuhi Standar' }],
        uji_alat: 'Dilakukan',
        sample_alat: [{ id: 'u1', alat: 'Food Tray Stainless', hasil: 'Memenuhi Standar' }],
        uji_rhodamin: 'Dilakukan',
        hasil_rhodamin: 'Memenuhi Standar',
        uji_methanyl: 'Dilakukan',
        hasil_methanyl: 'Memenuhi Standar',
        uji_boraks: 'Dilakukan',
        hasil_boraks: 'Memenuhi Standar',
        uji_formalin: 'Dilakukan',
        hasil_formalin: 'Memenuhi Standar',
      },
      created_by_name: 'Administrator',
      created_at: '2026-12-30 09:15:00',
      updated_at: '2026-12-30 09:30:00',
      update_count: 0,
      deleted_at: null,
    },
    {
      id: 502,
      no_slhs: '29122026014',
      status: 'dikirim',
      data: {
        tgl_pelaporan: '2026-12-29 14:20:00',
        petugas_pelapor: 'Siti Rahayu, SKM',
        hp_pelapor: '081290001234',
        email_pelapor: 'kalideres@jakarta.go.id',
        kategori_unit: 'Puskesmas',
        wilayah_id: 11,
        wilayah_nama: 'DKI JAKARTA',
        pengambil_nama: 'dr. Budi Santoso',
        pengambil_hp: '081288776655',
        pengambil_email: 'lab.kalideres@jakarta.go.id',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        desa: 'Tegal Alur',
        nama_sppg: 'SPPG Kalideres Tegal Alur 01',
        yayasan_sppg: 'Yayasan Bhakti Pangan Jakarta',
        kode_sppg: '31.73.06.1001.01',
        tgl_ambil: '2026-12-22',
        tgl_periksa: '2026-12-23',
        tgl_selesai: '2026-12-27',
        tgl_kirim_dinkes: '2026-12-28',
        uji_makanan: 'Dilakukan',
        sample_makanan: [{ id: 'm1', nama: 'Telur Balado', hasil: 'Tidak Memenuhi Standar' }],
        uji_air: 'Dilakukan',
        sample_air: [{ id: 'a1', sumber: 'Sumur Bor', hasil: 'Tidak Memenuhi Standar' }],
        uji_alat: 'Dilakukan',
        sample_alat: [{ id: 'u1', alat: 'Sendok & Food Tray', hasil: 'Memenuhi Standar' }],
        uji_rhodamin: 'Dilakukan',
        hasil_rhodamin: 'Memenuhi Standar',
        uji_methanyl: 'Dilakukan',
        hasil_methanyl: 'Tidak Ada Faktor Risiko',
        uji_boraks: 'Dilakukan',
        hasil_boraks: 'Memenuhi Standar',
        uji_formalin: 'Dilakukan',
        hasil_formalin: 'Memenuhi Standar',
      },
      created_by_name: 'Siti Rahayu, SKM',
      created_at: '2026-12-29 14:20:00',
      updated_at: '2026-12-29 15:00:00',
      update_count: 1,
      deleted_at: null,
    },
    {
      id: 503,
      no_slhs: '31122026003',
      status: 'draf',
      data: {
        tgl_pelaporan: `${today} 08:30:00`,
        petugas_pelapor: 'Administrator',
        hp_pelapor: '081110002233',
        kategori_unit: 'Laboratorium',
        wilayah_id: 16,
        wilayah_nama: 'BANTEN',
        pengambil_nama: 'Nadia Kusuma, S.Si',
        provinsi_id: 16,
        provinsi_nama: 'BANTEN',
        kabkota_id: 1604,
        kabkota_nama: 'KOTA TANGERANG SELATAN',
        kecamatan: 'Pondok Aren',
        kecamatan_nama: 'Pondok Aren',
        desa: 'Jurang Mangu Barat',
        nama_sppg: 'SPPG Ponpes Al-Amanah Pondok Aren',
        yayasan_sppg: 'Yayasan Pendidikan Islam Al-Amanah',
        kode_sppg: '36.74.03.1004.03',
        tgl_ambil: today,
        uji_makanan: 'Dilakukan',
        sample_makanan: [{ id: 'm1', nama: 'Ayam Goreng Lengkuas', hasil: '' }],
        uji_air: 'Dilakukan',
        sample_air: [{ id: 'a1', sumber: 'Air Isi Ulang', hasil: '' }],
        uji_alat: 'Tidak dilakukan',
        uji_rhodamin: 'Dilakukan',
        uji_methanyl: 'Tidak dilakukan',
        uji_boraks: 'Dilakukan',
        uji_formalin: 'Dilakukan',
      },
      created_by_name: 'Administrator',
      created_at: `${today} 08:30:00`,
      updated_at: `${today} 08:40:00`,
      update_count: 0,
      deleted_at: null,
    },
  ]

  return raw.map((r) => {
    const s = computeSlhsSummary(r.data)
    return { ...r, status_lab: s.statusLab, rekomendasi: s.rekomendasi, data: { ...r.data, rekomendasi: s.rekomendasi } }
  })
}

function seedKp(): StoredKp[] {
  const today = todayIso()
  const seeds: {
    id: number
    no_laporan: string
    status: 'draf' | 'dilaporkan' | 'ditutup'
    provinsi: string
    kabkota: string
    data: Data
    updates: KpUpdate[]
    events: KpEvent[]
    created_at: string
    updated_at: string
    reported_at: string | null
    closed_at: string | null
  }[] = [
    {
      id: 401,
      no_laporan: '26122026019',
      status: 'dilaporkan',
      provinsi: 'JAWA TIMUR',
      kabkota: 'KOTA MADIUN',
      data: {
        tgl_kejadian: '2026-12-26T11:30',
        jam_makan: '2026-12-26T09:15',
        jam_gejala: '2026-12-26T11:45',
        provinsi_id: 15,
        provinsi_nama: 'JAWA TIMUR',
        kabkota_id: 264,
        kabkota_nama: 'KOTA MADIUN',
        kecamatan: 'Kartoharjo',
        kecamatan_nama: 'Kartoharjo',
        desa: 'Oro-oro Ombo',
        nama_sppg: 'SPPG Kota Madiun Kartoharjo Oro-oro Ombo 2',
        yayasan_sppg: 'Yayasan Praja Kusuma Makmur',
        kode_sppg: '35.77.01.2008.02',
        pelapor_nama: 'Dinkes Kota Madiun',
        pelapor_hp: '081234567890',
        pelapor_email: 'surveilans@madiunkota.go.id',
        sekolah: [
          {
            id: 'sk1',
            nama: 'SD Aisyiyah Kartoharjo',
            siswa: 320,
            porsi: 300,
            uks: 'Ya',
            organoleptik: 'Ya',
            ctps: 'Ya',
          },
        ],
        jumlah_kasus: 42,
        jumlah_meninggal: 0,
        rawat_inap: 6,
        rawat_jalan: 24,
        sembuh: 12,
        jumlah_terpapar: 300,
        kloter: 2,
        jumlah_sekolah: 1,
        pria: 20,
        wanita: 22,
        usia_5_9: 18,
        usia_10_14: 24,
        gejala: [
          { nama: 'Mual', jumlah: 38 },
          { nama: 'Muntah', jumlah: 31 },
          { nama: 'Sakit Perut', jumlah: 29 },
          { nama: 'Diare', jumlah: 19 },
        ],
        inkubasi_min: '2',
        inkubasi_max: '5',
        inkubasi_rata: '3,2',
        inkubasi_median: '3',
        menu_karbo: 'Nasi Putih',
        menu_protein1: 'Ayam Suwir Kecap',
        menu_protein2: 'Tempe Orek',
        menu_sayur: 'Tumis Buncis',
        menu_buah: 'Pisang Ambon',
        faskes: 'RSUD Kota Madiun, Puskesmas Oro-oro Ombo',
        diagnosa_banding: 'Intoksikasi Staphylococcus aureus / Bacillus cereus (tipe emetik)',
        slhs: 'Ya',
        ikl: 'Memenuhi Syarat',
        pt_kepala: 1,
        pt_ahli_gizi: 1,
        pt_akuntan: 1,
        pt_asisten: 2,
        pt_masak: 12,
        pt_porsi: 8,
        pt_sopir: 4,
        pt_cuci: 6,
        pt_security: 2,
        sumber_air: [{ id: 'sa1', sumber: 'PDAM', keperluan: 'Pemasakan & pencucian' }],
        penjamah_total: 26,
        penjamah_sertifikasi: 22,
        bank_sampel: 'Ya',
        sampah_kapasitas: 240,
        sampah_tipe: 'Tertutup',
        sampah_lokasi: 'di Luar Gedung',
        aduan_hari_h: 'Ya',
        aduan_kondisi: 'Aroma ayam sedikit asam pada kloter ke-2',
        lab_nama: 'BBLKM Surabaya',
        lab_tgl_ambil: '2026-12-26T14:00',
        lab_tgl_kirim: '2026-12-26T16:30',
        lab_tgl_hasil: '2026-12-29T10:00',
        sampel: [
          {
            id: 'sp1',
            kategori: 'Pangan',
            sampel: 'Ayam Suwir Kecap (Bank Sampel)',
            sumber: 'SPPG Oro-oro Ombo 2',
            mikro: 'Positif',
            mikro_detail: 'Staphylococcus aureus (+) 1,4×10⁵ CFU/g',
            kimia: 'Negatif',
            kimia_detail: 'Boraks (-), Formalin (-)',
          },
          {
            id: 'sp2',
            kategori: 'Air',
            sampel: 'Air Keran Dapur',
            sumber: 'PDAM SPPG',
            mikro: 'Negatif',
            mikro_detail: 'E. coli 0 CFU/100ml',
            kimia: 'Negatif',
            kimia_detail: 'Memenuhi baku mutu',
          },
        ],
      },
      updates: [
        {
          id: 1,
          tanggal: '2026-12-28',
          kasus: 42,
          meninggal: 0,
          rawat_inap: 6,
          rawat_jalan: 24,
          sembuh: 12,
          catatan: 'Semua pasien rawat inap stabil, 12 siswa telah pulang.',
          created_by_name: 'Administrator',
          updated_at: '2026-12-28 16:00:00',
        },
      ],
      events: [
        { event: 'dibuat', note: null, actor: 'Administrator', at: '2026-12-26 12:10:00' },
        { event: 'dilaporkan', note: 'Laporan cepat dikirim', actor: 'Administrator', at: '2026-12-26 12:25:00' },
        { event: 'lab_hasil', note: 'Hasil BBLKM Surabaya diterima', actor: 'Administrator', at: '2026-12-29 10:15:00' },
      ],
      created_at: '2026-12-26 12:10:00',
      updated_at: '2026-12-29 10:15:00',
      reported_at: '2026-12-26 12:25:00',
      closed_at: null,
    },
    {
      id: 402,
      no_laporan: '29122026004',
      status: 'dilaporkan',
      provinsi: 'DKI JAKARTA',
      kabkota: 'KOTA ADM. JAKARTA BARAT',
      data: {
        tgl_kejadian: '2026-12-29T10:45',
        jam_makan: '2026-12-29T08:30',
        jam_gejala: '2026-12-29T11:00',
        provinsi_id: 11,
        provinsi_nama: 'DKI JAKARTA',
        kabkota_id: 158,
        kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
        kecamatan: 'Kalideres',
        kecamatan_nama: 'Kalideres',
        desa: 'Tegal Alur',
        nama_sppg: 'SPPG Kalideres Tegal Alur 01',
        yayasan_sppg: 'Yayasan Bhakti Pangan Jakarta',
        kode_sppg: '31.73.06.1001.01',
        pelapor_nama: 'Siti Rahayu, SKM',
        pelapor_hp: '081290001234',
        sekolah: [
          {
            id: 'sk1',
            nama: 'SDN Tegal Alur 04 Pagi',
            siswa: 260,
            porsi: 250,
            uks: 'Ya',
            organoleptik: 'Tidak',
            ctps: 'Ya',
          },
        ],
        jumlah_kasus: 18,
        jumlah_meninggal: 0,
        rawat_inap: 2,
        rawat_jalan: 16,
        sembuh: 0,
        kloter: 1,
        jumlah_sekolah: 1,
        pria: 8,
        wanita: 10,
        gejala: [
          { nama: 'Mual', jumlah: 16 },
          { nama: 'Sakit Perut', jumlah: 14 },
          { nama: 'Diare', jumlah: 11 },
        ],
        menu_karbo: 'Nasi Putih',
        menu_protein1: 'Telur Balado',
        menu_protein2: 'Tahu Goreng',
        menu_sayur: 'Capcay',
        menu_buah: 'Jeruk',
        faskes: 'Puskesmas Kec. Kalideres',
        slhs: 'Tidak',
        lab_nama: 'Labkesda DKI Jakarta',
        lab_tgl_ambil: '2026-12-29T13:00',
        lab_tgl_kirim: '2026-12-29T15:00',
        sampel: [
          {
            id: 'sp1',
            kategori: 'Pangan',
            sampel: 'Telur Balado',
            sumber: 'SDN Tegal Alur 04',
            mikro: 'Belum',
            kimia: 'Belum',
          },
        ],
      },
      updates: [],
      events: [
        { event: 'dibuat', note: null, actor: 'Siti Rahayu, SKM', at: '2026-12-29 11:30:00' },
        { event: 'dilaporkan', note: null, actor: 'Siti Rahayu, SKM', at: '2026-12-29 11:45:00' },
        { event: 'lab_dikirim', note: 'Sampel dikirim ke Labkesda DKI', actor: 'Siti Rahayu, SKM', at: '2026-12-29 15:10:00' },
      ],
      created_at: '2026-12-29 11:30:00',
      updated_at: '2026-12-29 15:10:00',
      reported_at: '2026-12-29 11:45:00',
      closed_at: null,
    },
    {
      id: 403,
      no_laporan: '31122026001',
      status: 'draf',
      provinsi: 'BANTEN',
      kabkota: 'KOTA TANGERANG SELATAN',
      data: {
        tgl_kejadian: `${today}T09:00`,
        provinsi_id: 16,
        provinsi_nama: 'BANTEN',
        kabkota_id: 1604,
        kabkota_nama: 'KOTA TANGERANG SELATAN',
        kecamatan: 'Pondok Aren',
        kecamatan_nama: 'Pondok Aren',
        desa: 'Jurang Mangu Barat',
        nama_sppg: 'SPPG Ponpes Al-Amanah Pondok Aren',
        yayasan_sppg: 'Yayasan Pendidikan Islam Al-Amanah',
        kode_sppg: '36.74.03.1004.03',
        pelapor_nama: 'Administrator',
        jumlah_kasus: 7,
        jumlah_meninggal: 0,
      },
      updates: [],
      events: [{ event: 'dibuat', note: null, actor: 'Administrator', at: `${today} 09:20:00` }],
      created_at: `${today} 09:20:00`,
      updated_at: `${today} 09:20:00`,
      reported_at: null,
      closed_at: null,
    },
  ]

  return seeds.map((s) => {
    const v = validate(s.data, today)
    const h = hasil(s.data)
    return {
      id: s.id,
      no_laporan: s.no_laporan,
      status: s.status,
      lab_status: h.lab_status,
      data: s.data,
      errors: v.errors,
      warnings: v.warnings,
      created_by_name: s.data.pelapor_nama || 'Administrator',
      created_at: s.created_at,
      updated_at: s.updated_at,
      reported_at: s.reported_at,
      closed_at: s.closed_at,
      provinsi: s.provinsi,
      kabkota: s.kabkota,
      events: s.events,
      updates: s.updates,
      lampiran: [],
      pengawasan: null,
      deleted_at: null,
      lampiran_files: {},
    }
  })
}

const g = globalThis as unknown as { __skdrProgramMbgStore?: MbgStore }

function getStore(): MbgStore {
  if (!g.__skdrProgramMbgStore) {
    g.__skdrProgramMbgStore = {
      nextId: 10000,
      nextSubId: 500,
      seqKp: 20,
      seqSlhs: 30,
      kp: seedKp(),
      slhs: seedSlhs(),
      sppg: seedSppg(),
      sekolah: seedSekolah(),
    }
  }
  return g.__skdrProgramMbgStore
}

// ─── 1. KERACUNAN PANGAN MBG ──────────────────────────────────────────────────
function toKpListRow(r: StoredKp) {
  const d = r.data || {}
  const h = hasil(d)
  const sk = rows(d, 'sekolah')
    .map((x) => x.nama)
    .filter(Boolean)
    .join(', ')
  return {
    id: r.id,
    no_laporan: r.no_laporan,
    status: r.status,
    lab_status: h.lab_status,
    tgl_kejadian: d.tgl_kejadian ? String(d.tgl_kejadian).slice(0, 10) : null,
    tgl_lapor: r.reported_at ? r.reported_at.slice(0, 10) : r.created_at?.slice(0, 10) || null,
    pelapor_nama: d.pelapor_nama || r.created_by_name,
    provinsi: r.provinsi || d.provinsi_nama || null,
    kabkota: r.kabkota || d.kabkota_nama || null,
    kecamatan: d.kecamatan_nama || d.kecamatan || null,
    desa: d.desa || null,
    sekolah: sk || null,
    nama_sppg: d.nama_sppg || null,
    yayasan_sppg: d.yayasan_sppg || null,
    kasus: h.kasus,
    meninggal: h.meninggal,
    terpapar: h.terpapar,
    ar: h.ar,
    error_count: r.errors.length,
    created_by_name: r.created_by_name,
    update_terakhir: r.updated_at,
  }
}

export function listLocalKp(params: URLSearchParams) {
  const active = getStore().kp.filter((r) => !r.deleted_at)
  const provSet = new Set<string>()
  const kabSet = new Set<string>()
  const summary: KpSummary & { provinsi_count: number; kabkota_count: number } = {
    kejadian: 0,
    kasus: 0,
    meninggal: 0,
    menunggu_lab: 0,
    hasil_lab: 0,
    draf: 0,
    aktif: 0,
    dilaporkan: 0,
    ditutup: 0,
    provinsi_count: 0,
    kabkota_count: 0,
  }
  active.forEach((r) => {
    const h = hasil(r.data)
    if (r.provinsi || r.data.provinsi_nama) provSet.add(String(r.provinsi || r.data.provinsi_nama))
    if (r.kabkota || r.data.kabkota_nama) kabSet.add(String(r.kabkota || r.data.kabkota_nama))
    if (r.status === 'draf') summary.draf++
    else {
      summary.kejadian++
      summary.dilaporkan++
      summary.kasus += h.kasus || 0
      summary.meninggal += h.meninggal || 0
      if (r.status === 'ditutup') summary.ditutup++
      else summary.aktif++
      if (h.lab_status === 'dikirim') summary.menunggu_lab++
      if (h.lab_status === 'hasil') summary.hasil_lab++
    }
  })
  summary.provinsi_count = provSet.size
  summary.kabkota_count = kabSet.size

  const status = params.get('status') || ''
  const search = (params.get('search') || '').trim().toLowerCase()
  const noMbg = (params.get('no_mbg') || '').trim().toLowerCase()
  const prov = params.get('provinsi_id') || ''
  const kab = params.get('kabkota_id') || ''
  const kec = (params.get('kecamatan') || '').trim().toLowerCase()
  const desa = (params.get('desa') || '').trim().toLowerCase()
  const dari = params.get('dari') || ''
  const sampai = params.get('sampai') || ''

  const filtered = active.filter((r) => {
    const d = r.data || {}
    const h = hasil(d)
    if (status && status !== 'all') {
      if (status === 'draf' && r.status !== 'draf') return false
      if (status === 'aktif' && r.status !== 'dilaporkan') return false
      if (status === 'menunggu_lab' && !(r.status === 'dilaporkan' && h.lab_status === 'dikirim')) return false
      if (status === 'hasil_lab' && !(r.status === 'dilaporkan' && h.lab_status === 'hasil')) return false
      if (status === 'ditutup' && r.status !== 'ditutup') return false
    }
    if (noMbg && !r.no_laporan.toLowerCase().includes(noMbg)) return false
    if (prov && String(d.provinsi_id || '') !== prov) return false
    if (kab && String(d.kabkota_id || '') !== kab) return false
    if (kec && !String(d.kecamatan_nama || d.kecamatan || '').toLowerCase().includes(kec)) return false
    if (desa && !String(d.desa || '').toLowerCase().includes(desa)) return false
    const tgl = String(d.tgl_kejadian || '').slice(0, 10)
    if (dari && tgl && tgl < dari) return false
    if (sampai && tgl && tgl > sampai) return false
    if (search) {
      const row = toKpListRow(r)
      const hay = [
        row.no_laporan,
        row.nama_sppg,
        row.yayasan_sppg,
        row.sekolah,
        row.provinsi,
        row.kabkota,
        row.kecamatan,
        row.desa,
        row.pelapor_nama,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  const data = filtered.slice((page - 1) * perPage, page * perPage).map(toKpListRow)
  return { data, total, total_pages, summary }
}

export function getLocalKp(id: number): KpRecord | null {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const { deleted_at: _, lampiran_files: __, ...pub } = rec
  return pub
}

export function createLocalKp(data: Data, actorName: string): KpRecord {
  const store = getStore()
  const today = todayIso()
  const ts = nowWib()
  const id = store.nextId++
  const seq = store.seqKp++
  const val = validate(data, today)
  const h = hasil(data)
  const ddmmyyyy = `${today.slice(8, 10)}${today.slice(5, 7)}${today.slice(0, 4)}`
  const rec: StoredKp = {
    id,
    no_laporan: `${ddmmyyyy}${String(seq).padStart(3, '0')}`,
    status: 'draf',
    lab_status: h.lab_status,
    data,
    errors: val.errors,
    warnings: val.warnings,
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    reported_at: null,
    closed_at: null,
    provinsi: data.provinsi_nama || null,
    kabkota: data.kabkota_nama || null,
    events: [{ event: 'dibuat', note: null, actor: actorName, at: ts }],
    updates: [],
    lampiran: [],
    pengawasan: null,
    deleted_at: null,
    lampiran_files: {},
  }
  store.kp.unshift(rec)
  return getLocalKp(id)!
}

export function updateLocalKp(id: number, data: Data, actorName: string): KpRecord | null {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const today = todayIso()
  const ts = nowWib()
  const val = validate(data, today)
  const h = hasil(data)
  const prevLab = rec.lab_status
  rec.data = data
  rec.errors = val.errors
  rec.warnings = val.warnings
  rec.lab_status = h.lab_status
  rec.provinsi = data.provinsi_nama || rec.provinsi
  rec.kabkota = data.kabkota_nama || rec.kabkota
  rec.updated_at = ts
  if (prevLab !== h.lab_status) {
    rec.events.unshift({
      event: h.lab_status === 'hasil' ? 'lab_hasil' : 'lab_dikirim',
      note: null,
      actor: actorName,
      at: ts,
    })
  }
  return getLocalKp(id)
}

export function submitLocalKp(id: number, actorName: string): { ok: boolean; rec: KpRecord | null; error?: string } {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return { ok: false, rec: null, error: 'Laporan kejadian tidak ditemukan' }
  const today = todayIso()
  const val = validate(rec.data, today)
  rec.errors = val.errors
  rec.warnings = val.warnings
  if (val.errors.length > 0) return { ok: false, rec: getLocalKp(id), error: `Masih ada ${val.errors.length} isian yang belum valid` }
  const ts = nowWib()
  rec.status = 'dilaporkan'
  rec.reported_at = rec.reported_at || ts
  rec.updated_at = ts
  rec.events.unshift({ event: 'dilaporkan', note: null, actor: actorName, at: ts })
  return { ok: true, rec: getLocalKp(id) }
}

export function deleteLocalKp(id: number, actorName: string): boolean {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return false
  const ts = nowWib()
  rec.deleted_at = ts
  rec.events.unshift({ event: 'dihapus', note: null, actor: actorName, at: ts })
  return true
}

export function closeLocalKp(id: number, kesimpulan: string, penyebab: string | null, actorName: string): KpRecord | null {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const ts = nowWib()
  rec.status = 'ditutup'
  rec.closed_at = ts
  rec.updated_at = ts
  rec.data = { ...rec.data, tutup: { tanggal: todayIso(), oleh: actorName, kesimpulan, penyebab } }
  rec.events.unshift({ event: 'ditutup', note: kesimpulan, actor: actorName, at: ts })
  return getLocalKp(id)
}

export function reopenLocalKp(id: number, actorName: string): KpRecord | null {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const ts = nowWib()
  rec.status = 'dilaporkan'
  rec.closed_at = null
  rec.updated_at = ts
  rec.events.unshift({ event: 'dibuka', note: null, actor: actorName, at: ts })
  return getLocalKp(id)
}

export function addLocalKpHarian(
  id: number,
  body: { tanggal: string; kasus: number; meninggal: number; rawat_inap: number | null; rawat_jalan: number | null; sembuh: number | null; catatan: string | null },
  actorName: string,
) {
  const store = getStore()
  const rec = store.kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const ts = nowWib()
  const u: KpUpdate = {
    id: store.nextSubId++,
    tanggal: body.tanggal,
    kasus: Number(body.kasus),
    meninggal: Number(body.meninggal),
    rawat_inap: body.rawat_inap != null ? Number(body.rawat_inap) : null,
    rawat_jalan: body.rawat_jalan != null ? Number(body.rawat_jalan) : null,
    sembuh: body.sembuh != null ? Number(body.sembuh) : null,
    catatan: body.catatan,
    created_by_name: actorName,
    updated_at: ts,
  }
  rec.updates.unshift(u)
  rec.data = {
    ...rec.data,
    jumlah_kasus: u.kasus,
    jumlah_meninggal: u.meninggal,
    ...(u.rawat_inap !== null ? { rawat_inap: u.rawat_inap } : {}),
    ...(u.rawat_jalan !== null ? { rawat_jalan: u.rawat_jalan } : {}),
    ...(u.sembuh !== null ? { sembuh: u.sembuh } : {}),
  }
  rec.updated_at = ts
  rec.events.unshift({ event: 'update_harian', note: `${u.tanggal}: ${u.kasus} kasus`, actor: actorName, at: ts })
  return getLocalKp(id)
}

export function deleteLocalKpHarian(id: number, uid: number, actorName: string) {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  rec.updates = rec.updates.filter((u) => u.id !== uid)
  const ts = nowWib()
  rec.updated_at = ts
  rec.events.unshift({ event: 'update_dihapus', note: null, actor: actorName, at: ts })
  return getLocalKp(id)
}

export function addLocalKpLampiran(
  id: number,
  kategori: KpLampiran['kategori'],
  nama: string,
  judul: string,
  tipe: string,
  ukuran: number,
  content_b64: string,
): KpLampiran | null {
  const store = getStore()
  const rec = store.kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return null
  const lid = store.nextSubId++
  const item: KpLampiran = { id: lid, kategori, judul, nama_file: nama, tipe, ukuran, created_at: nowWib() }
  rec.lampiran.push(item)
  rec.lampiran_files[lid] = { content_b64, tipe, nama_file: nama }
  return item
}

export function deleteLocalKpLampiran(id: number, lid: number): boolean {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  if (!rec) return false
  rec.lampiran = rec.lampiran.filter((l) => l.id !== lid)
  delete rec.lampiran_files[lid]
  return true
}

export function getLocalKpLampiranFile(id: number, lid: number) {
  const rec = getStore().kp.find((r) => r.id === id && !r.deleted_at)
  return rec?.lampiran_files[lid] || null
}

export function lookupLocalSppgRef(q: string, kabkotaId?: string | null): KpSppg[] {
  const store = getStore()
  const nq = q.trim().toLowerCase()
  return store.sppg
    .filter((s) => {
      if (kabkotaId && s.kabkota_id && String(s.kabkota_id) !== kabkotaId) return false
      if (nq) {
        const hay = `${s.nama_sppg} ${s.nama_yayasan} ${s.kode_sppg} ${s.kabkota_nama} ${s.kecamatan}`.toLowerCase()
        if (!hay.includes(nq)) return false
      }
      return true
    })
    .slice(0, 20)
    .map((s) => ({
      nama: s.nama_sppg,
      yayasan: s.nama_yayasan,
      kode: s.kode_sppg,
      provinsi_id: s.provinsi_id,
      kabkota_id: s.kabkota_id,
      jumlah: store.kp.filter((k) => !k.deleted_at && k.data.nama_sppg === s.nama_sppg).length,
      sumber: ['sppg'],
    }))
}

export function getLocalKpPrefill(actorName: string) {
  const latest = getStore().kp.find((r) => !r.deleted_at && r.id >= 10000)
  return {
    nama: actorName,
    email: null,
    last: latest?.data || {},
    last_no: latest?.no_laporan || null,
  }
}

// ─── 2. PEMERIKSAAN LAB SLHS ──────────────────────────────────────────────────
export function listLocalSlhs(params: URLSearchParams) {
  const active = getStore().slhs.filter((r) => !r.deleted_at)
  const provSet = new Set<string>()
  const kabSet = new Set<string>()
  let rekom = 0
  let tidakRekom = 0
  let selesai = 0
  active.forEach((r) => {
    if (r.data.provinsi_nama) provSet.add(r.data.provinsi_nama)
    if (r.data.kabkota_nama) kabSet.add(r.data.kabkota_nama)
    if (r.rekomendasi === 'Direkomendasikan') rekom++
    else if (r.rekomendasi === 'Tidak Direkomendasikan') tidakRekom++
    if (r.status_lab === 'Selesai') selesai++
  })

  const search = (params.get('search') || '').trim().toLowerCase()
  const noSlhs = (params.get('no_slhs') || '').trim().toLowerCase()
  const katUnit = params.get('kategori_unit') || ''
  const wilayahId = params.get('wilayah_id') || ''
  const pengambil = (params.get('pengambil_nama') || '').trim().toLowerCase()
  const pengambilHp = (params.get('pengambil_hp') || '').trim().toLowerCase()
  const pengambilEmail = (params.get('pengambil_email') || '').trim().toLowerCase()
  const prov = params.get('provinsi_id') || ''
  const kab = params.get('kabkota_id') || ''
  const kec = (params.get('kecamatan') || '').trim().toLowerCase()
  const desa = (params.get('desa') || '').trim().toLowerCase()
  const sppg = (params.get('nama_sppg') || '').trim().toLowerCase()
  const yayasan = (params.get('yayasan_sppg') || '').trim().toLowerCase()
  const rekomendasiF = params.get('rekomendasi') || ''
  const statusF = params.get('status') || ''

  const filtered = active.filter((r) => {
    const d = r.data
    if (statusF && statusF !== 'all' && r.status !== statusF) return false
    if (rekomendasiF && r.rekomendasi !== rekomendasiF) return false
    if (noSlhs && !r.no_slhs.toLowerCase().includes(noSlhs)) return false
    if (katUnit && d.kategori_unit !== katUnit) return false
    if (wilayahId && String(d.wilayah_id || '') !== wilayahId) return false
    if (pengambil && !String(d.pengambil_nama || '').toLowerCase().includes(pengambil)) return false
    if (pengambilHp && !String(d.pengambil_hp || '').toLowerCase().includes(pengambilHp)) return false
    if (pengambilEmail && !String(d.pengambil_email || '').toLowerCase().includes(pengambilEmail)) return false
    if (prov && String(d.provinsi_id || '') !== prov) return false
    if (kab && String(d.kabkota_id || '') !== kab) return false
    if (kec && !String(d.kecamatan_nama || d.kecamatan || '').toLowerCase().includes(kec)) return false
    if (desa && !String(d.desa || '').toLowerCase().includes(desa)) return false
    if (sppg && !String(d.nama_sppg || '').toLowerCase().includes(sppg)) return false
    if (yayasan && !String(d.yayasan_sppg || '').toLowerCase().includes(yayasan)) return false
    if (search) {
      const hay = [
        r.no_slhs,
        d.pengambil_nama,
        d.kategori_unit,
        d.wilayah_nama,
        d.provinsi_nama,
        d.kabkota_nama,
        d.kecamatan_nama || d.kecamatan,
        d.desa,
        d.nama_sppg,
        d.yayasan_sppg,
        r.rekomendasi,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  return {
    data: filtered.slice((page - 1) * perPage, page * perPage),
    total,
    total_pages,
    summary: {
      provinsi: provSet.size,
      kabkota: kabSet.size,
      pemeriksaan: active.length,
      direkomendasikan: rekom,
      tidak_direkomendasikan: tidakRekom,
      selesai,
    },
  }
}

export function getLocalSlhs(id: number): SlhsRecord | null {
  return getStore().slhs.find((r) => r.id === id && !r.deleted_at) || null
}

export function createLocalSlhs(data: SlhsData, actorName: string, submit = false): SlhsRecord {
  const store = getStore()
  const today = todayIso()
  const ts = nowWib()
  const id = store.nextId++
  const seq = store.seqSlhs++
  const ddmmyyyy = `${today.slice(8, 10)}${today.slice(5, 7)}${today.slice(0, 4)}`
  const merged: SlhsData = {
    ...data,
    tgl_pelaporan: data.tgl_pelaporan || ts,
    petugas_pelapor: data.petugas_pelapor || actorName,
  }
  const s = computeSlhsSummary(merged)
  merged.rekomendasi = s.rekomendasi
  const rec: SlhsRecord = {
    id,
    no_slhs: `${ddmmyyyy}${String(seq).padStart(3, '0')}`,
    status: submit ? 'dikirim' : 'draf',
    status_lab: s.statusLab,
    rekomendasi: s.rekomendasi,
    data: merged,
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    update_count: 0,
    deleted_at: null,
  }
  store.slhs.unshift(rec)
  return rec
}

export function updateLocalSlhs(id: number, data: SlhsData, submit?: boolean): SlhsRecord | null {
  const rec = getLocalSlhs(id)
  if (!rec) return null
  const ts = nowWib()
  const merged: SlhsData = { ...rec.data, ...data }
  const s = computeSlhsSummary(merged)
  merged.rekomendasi = s.rekomendasi
  rec.data = merged
  rec.status_lab = s.statusLab
  rec.rekomendasi = s.rekomendasi
  if (submit) rec.status = 'dikirim'
  if (rec.status === 'dikirim') rec.update_count += 1
  rec.updated_at = ts
  return rec
}

export function deleteLocalSlhs(id: number): boolean {
  const rec = getLocalSlhs(id)
  if (!rec) return false
  rec.deleted_at = nowWib()
  return true
}

// ─── 3. SPPG ──────────────────────────────────────────────────────────────────
export function listLocalSppg(params: URLSearchParams) {
  const all = getStore().sppg
  const provSet = new Set(all.map((s) => s.provinsi_nama).filter(Boolean))
  const kabSet = new Set(all.map((s) => s.kabkota_nama).filter(Boolean))
  const kecSet = new Set(all.map((s) => s.kecamatan).filter(Boolean))
  const slhsYes = all.filter((s) => s.status_slhs === 'Ya').length

  const search = (params.get('search') || '').trim().toLowerCase()
  const jenis = params.get('jenis_sppg') || ''
  const kode = (params.get('kode_sppg') || '').trim().toLowerCase()
  const prov = params.get('provinsi_id') || ''
  const kab = params.get('kabkota_id') || ''
  const kec = (params.get('kecamatan') || '').trim().toLowerCase()
  const nama = (params.get('nama_sppg') || '').trim().toLowerCase()
  const alamat = (params.get('alamat_sppg') || '').trim().toLowerCase()
  const ka = (params.get('ka_sppg') || '').trim().toLowerCase()
  const yayasan = (params.get('nama_yayasan') || '').trim().toLowerCase()
  const alamatYayasan = (params.get('alamat_yayasan') || '').trim().toLowerCase()
  const statusSppg = (params.get('status_sppg') || '').trim().toLowerCase()
  const tglOps = (params.get('tgl_operasional') || '').trim()
  const statusSlhs = params.get('status_slhs') || ''

  const filtered = all.filter((s) => {
    if (jenis && s.jenis_sppg !== jenis) return false
    if (kode && !s.kode_sppg.toLowerCase().includes(kode)) return false
    if (prov && String(s.provinsi_id || '') !== prov) return false
    if (kab && String(s.kabkota_id || '') !== kab) return false
    if (kec && !s.kecamatan.toLowerCase().includes(kec)) return false
    if (nama && !s.nama_sppg.toLowerCase().includes(nama)) return false
    if (alamat && !s.alamat_sppg.toLowerCase().includes(alamat)) return false
    if (ka && !s.ka_sppg.toLowerCase().includes(ka)) return false
    if (yayasan && !s.nama_yayasan.toLowerCase().includes(yayasan)) return false
    if (alamatYayasan && !s.alamat_yayasan.toLowerCase().includes(alamatYayasan)) return false
    if (statusSppg && !s.status_sppg.toLowerCase().includes(statusSppg)) return false
    if (tglOps && !s.tgl_operasional.includes(tglOps)) return false
    if (statusSlhs && s.status_slhs !== statusSlhs) return false
    if (search) {
      const hay = [s.jenis_sppg, s.kode_sppg, s.nama_sppg, s.nama_yayasan, s.ka_sppg, s.provinsi_nama, s.kabkota_nama, s.kecamatan]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  return {
    data: filtered.slice((page - 1) * perPage, page * perPage),
    total,
    total_pages,
    summary: {
      provinsi: provSet.size,
      kabkota: kabSet.size,
      kecamatan: kecSet.size,
      total_sppg: all.length,
      slhs: slhsYes,
    },
  }
}

export function updateLocalSppg(
  id: number,
  patch: Partial<Pick<SppgRecord, 'provinsi_id' | 'provinsi_nama' | 'kabkota_id' | 'kabkota_nama' | 'kecamatan' | 'status_slhs' | 'sertifikat_nama'>>,
): SppgRecord | null {
  const rec = getStore().sppg.find((s) => s.id === id)
  if (!rec) return null
  Object.assign(rec, patch, { updated_at: nowWib() })
  return rec
}

// ─── 4. SEKOLAH ───────────────────────────────────────────────────────────────
export function listLocalSekolah(params: URLSearchParams) {
  const active = getStore().sekolah.filter((s) => !s.deleted_at)
  const summary = {
    total: active.length,
    uks_minimal: active.filter((s) => s.status_minimal_uks === 'Memenuhi').length,
    uks_aktif: active.filter((s) => s.status_uks_aktif === 'Memenuhi').length,
    ctps: active.filter((s) => s.sarana_ctps === 'Memenuhi').length,
    terverifikasi: active.filter((s) => s.status_verifikasi_puskesmas === 'Terverifikasi').length,
  }

  const search = (params.get('search') || '').trim().toLowerCase()
  const jenjang = params.get('jenjang') || ''
  const npsn = (params.get('npsn') || '').trim().toLowerCase()
  const prov = params.get('provinsi_id') || ''
  const kab = params.get('kabkota_id') || ''
  const kec = (params.get('kecamatan') || '').trim().toLowerCase()
  const nama = (params.get('nama_sekolah') || '').trim().toLowerCase()
  const uksMin = params.get('status_minimal_uks') || ''
  const uksAktif = params.get('status_uks_aktif') || ''
  const ctps = params.get('sarana_ctps') || ''
  const verif = params.get('status_verifikasi_puskesmas') || ''

  const filtered = active.filter((s) => {
    if (jenjang && s.jenjang !== jenjang) return false
    if (npsn && !s.npsn.toLowerCase().includes(npsn)) return false
    if (prov && String(s.provinsi_id || '') !== prov) return false
    if (kab && String(s.kabkota_id || '') !== kab) return false
    if (kec && !s.kecamatan.toLowerCase().includes(kec)) return false
    if (nama && !s.nama_sekolah.toLowerCase().includes(nama)) return false
    if (uksMin && s.status_minimal_uks !== uksMin) return false
    if (uksAktif && s.status_uks_aktif !== uksAktif) return false
    if (ctps && s.sarana_ctps !== ctps) return false
    if (verif && s.status_verifikasi_puskesmas !== verif) return false
    if (search) {
      const hay = [s.jenjang, s.npsn, s.nama_sekolah, s.provinsi_nama, s.kabkota_nama, s.kecamatan].join(' ').toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const page = Math.max(1, Number(params.get('page') || 1))
  const perPageRaw = Number(params.get('per_page') || 20)
  const perPage = perPageRaw <= 0 ? Math.max(1, filtered.length) : Math.min(1000, perPageRaw)
  const total = filtered.length
  const total_pages = Math.max(1, Math.ceil(total / perPage))
  return {
    data: filtered.slice((page - 1) * perPage, page * perPage),
    total,
    total_pages,
    summary,
  }
}

export function createLocalSekolah(payload: Partial<SekolahRecord>, actorName: string): SekolahRecord {
  const store = getStore()
  const ts = nowWib()
  const rec: SekolahRecord = {
    id: store.nextId++,
    jenjang: payload.jenjang || 'SD',
    npsn: payload.npsn || '',
    mbg_kode_prov: payload.mbg_kode_prov || '',
    mbg_provinsi: payload.mbg_provinsi || payload.provinsi_nama || '',
    mbg_kode_kab: payload.mbg_kode_kab || '',
    mbg_kabupaten: payload.mbg_kabupaten || payload.kabkota_nama || '',
    mbg_kode_kec: payload.mbg_kode_kec || '',
    mbg_kecamatan: payload.mbg_kecamatan || payload.kecamatan || '',
    provinsi_id: payload.provinsi_id ?? null,
    provinsi_nama: payload.provinsi_nama || '',
    kabkota_id: payload.kabkota_id ?? null,
    kabkota_nama: payload.kabkota_nama || '',
    kecamatan: payload.kecamatan || '',
    nama_sekolah: payload.nama_sekolah || '',
    status_minimal_uks: payload.status_minimal_uks || '',
    status_uks_aktif: payload.status_uks_aktif || '',
    sarana_ctps: payload.sarana_ctps || '',
    status_verifikasi_puskesmas: payload.status_verifikasi_puskesmas || '',
    created_by_name: actorName,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  }
  store.sekolah.unshift(rec)
  return rec
}

export function updateLocalSekolah(id: number, payload: Partial<SekolahRecord>): SekolahRecord | null {
  const rec = getStore().sekolah.find((s) => s.id === id && !s.deleted_at)
  if (!rec) return null
  Object.assign(rec, payload, { updated_at: nowWib() })
  return rec
}

export function deleteLocalSekolah(id: number): boolean {
  const rec = getStore().sekolah.find((s) => s.id === id && !s.deleted_at)
  if (!rec) return false
  rec.deleted_at = nowWib()
  return true
}
