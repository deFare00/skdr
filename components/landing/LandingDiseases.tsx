'use client'

import React from 'react'
import {
  Activity,
  AlertCircle,
  Bug,
  CheckCircle2,
  Droplets,
  Feather,
  Flame,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react'
import { TtdkTabs } from '@/components/ui/Satusehat'

type DiseaseSpec = {
  id: string
  label: string
  category: string
  alertThreshold: string
  definition: string
  symptoms: string[]
  immediateAction: string[]
  icon: typeof Bug
}

const PRIORITY_DISEASES: DiseaseSpec[] = [
  {
    id: 'antraks',
    label: 'Antraks',
    category: 'Zoonosis Prioritas',
    alertThreshold: '≥ 1 Kasus Suspek = Sinyal Alert KLB',
    definition:
      'Penyakit infeksi akut yang disebabkan bakteri pembentuk spora Bacillus anthracis, umum menular dari ternak herbivora terinfeksi ke manusia melalui kontak kulit, saluran napas, atau pencernaan.',
    symptoms: [
      'Papula atau vesikel gatal yang berkembang menjadi eskar hitam nekrotik khas pada kulit.',
      'Demam tinggi mendadak, nyeri otot berat, sesak napas progresif pada tipe inhalasi.',
      'Mual, muntah hebat, nyeri perut akut atau diare berdarah setelah konsumsi daging tercemar.',
    ],
    immediateAction: [
      'Laporkan sebagai sinyal EBS segera dalam waktu < 24 jam tanpa menunggu hasil laboratorium.',
      'Lakukan Penyelidikan Epidemiologi terpadu bersama petugas kesehatan hewan (One Health).',
      'Ambil sampel swab lesi atau darah sebelum pemberian antibiotik definitif.',
    ],
    icon: Bug,
  },
  {
    id: 'rabies',
    label: 'Rabies / GHPR',
    category: 'Zoonosis Prioritas',
    alertThreshold: '≥ 1 Kasus Suspek Lyssavirus / Kematian Pasca Gigitan',
    definition:
      'Infeksi virus neurotropik fatal pada sistem saraf pusat yang ditularkan melalui air liur hewan penular rabies (HPR) seperti anjing, kucing, atau kera.',
    symptoms: [
      'Riwayat gigitan, cakaran, atau jilatan hewan HPR pada mukosa atau luka terbuka.',
      'Gejala prodromal: nyeri atau kesemutan pada bekas luka, demam, gelisah.',
      'Hidrofobia (takut air), aerofobia, hipersalivasi, dan kejang progresif pada fase lanjut.',
    ],
    immediateAction: [
      'Cuci luka gigitan segera dengan sabun di bawah air mengalir minimal 15 menit.',
      'Berikan Vaksin Anti Rabies (VAR) dan Serum Anti Rabies (SAR) sesuai kategori risiko.',
      'Koordinasikan observasi 14 hari atau pemeriksaan spesimen otak hewan penular.',
    ],
    icon: ShieldAlert,
  },
  {
    id: 'leptospirosis',
    label: 'Leptospirosis',
    category: 'Berbasis Lingkungan & Banjir',
    alertThreshold: '≥ 1 Kasus Probable / Kenaikan ≥ 2x Lipat Tren Mingguan',
    definition:
      'Penyakit zoonosis bakteri Leptospira spp. yang menular melalui kontak kulit atau mukosa dengan air, tanah, maupun lumpur yang terkontaminasi urin hewan pengerat terinfeksi.',
    symptoms: [
      'Demam mendadak disertai sakit kepala berat dan nyeri tekan otot betis (mialgia gastrocnemius).',
      'Konjungtiva mata tampak kemerahan tanpa sekret (conjunctival suffusion).',
      'Ikterus (kulit/sklera menguning), oliguria, atau perdarahan mukosa pada sindrom Weil.',
    ],
    immediateAction: [
      'Kirim sinyal kewaspadaan jika ditemukan klaster pascabanjir atau wilayah endemis tikus.',
      'Lakukan konfirmasi serologi RDT/MAT dan tatalaksana antibiotik dini sesuai pedoman.',
      'Petakan area genangan dan edukasi penggunaan alat pelindung diri (sepatu bot).',
    ],
    icon: Droplets,
  },
  {
    id: 'flu-burung',
    label: 'Flu Burung (HPAI)',
    category: 'Infeksi Saluran Napas Berat',
    alertThreshold: '≥ 1 Kasus Suspek Avian Influenza = Notifikasi < 24 Jam',
    definition:
      'Infeksi virus influenza tipe A (H5N1 atau subtipe avian lain) pada manusia dengan tingkat keparahan tinggi yang berkaitan dengan paparan unggas sakit atau mati mendadak.',
    symptoms: [
      'Demam ≥ 38°C disertai batuk, nyeri tenggorokan, atau sesak napas progresif cepat.',
      'Riwayat kontak langsung dengan unggas mati mendadak atau pasar unggas hidup dalam 7 hari terakhir.',
      'Tanda pneumonia berat atau gagal napas akut pada foto toraks.',
    ],
    immediateAction: [
      'Isolasi pasien dan terapkan pencegahan pengendalian infeksi (PPI) droplet serta airborne.',
      'Ambil usap tenggorok/nasofaring untuk dikirim ke laboratorium rujukan virologi nasional.',
      'Lacak kontak erat rumah tangga dan peternak bersama dinas peternakan setempat.',
    ],
    icon: Feather,
  },
  {
    id: 'campak',
    label: 'Campak Klinis / Rubella',
    category: 'PD3I (Penyakit Dicegah Imunisasi)',
    alertThreshold: '≥ 1 Kasus Suspek Campak (Verifikasi KLB Jika Klaster)',
    definition:
      'Penyakit virus sangat menular yang ditandai demam dan ruam makulopapular menyeluruh, menjadi indikator penting kewaspadaan imunisasi rutin nasional.',
    symptoms: [
      'Demam tinggi yang mendahului munculnya ruam makulopapular kemerahan menyeluruh.',
      'Minimal satu dari gejala 3C: batuk (cough), pilek (coryza), atau mata merah (conjunctivitis).',
      'Dapat ditemukan bercak Koplik pada mukosa bukal sebelum ruam kulit muncul.',
    ],
    immediateAction: [
      'Lakukan pencatatan kasus individu suspek campak dan ambil sampel serum dalam rentang 4–28 hari.',
      'Evaluasi status imunisasi kasus dan cakupan wilayah sekitar untuk pertimbangan ORI.',
      'Pantau komplikasi seperti pneumonia, diare dehidrasi berat, atau ensefalitis.',
    ],
    icon: Flame,
  },
  {
    id: 'ispa',
    label: 'ILI / Suspek COVID-19 & ISPA',
    category: 'Surveilans Pernapasan Akut',
    alertThreshold: 'Kenaikan ≥ 2x Lipat Rata-rata 3 Minggu Sebelumnya',
    definition:
      'Pemantauan tren mingguan kasus Influenza-Like Illness (ILI) dan infeksi saluran pernapasan akut berat (SARI) guna menangkap dini potensi gelombang patogen respirasi baru.',
    symptoms: [
      'Awitan demam mendadak ≥ 38°C disertai batuk dalam 10 hari terakhir.',
      'Nyeri tenggorokan, kongesti hidung, kelelahan, atau sesak napas pada kasus rawat inap.',
      'Munculnya klaster kasus serupa pada institusi pendidikan, asrama, atau fasilitas kerja.',
    ],
    immediateAction: [
      'Pastikan entri data sindrom mingguan M1–M52/53 tepat waktu sebelum batas pelaporan SKDR.',
      'Verifikasi apabila grafik mingguan memotong garis ambang statistik C1–C3.',
      'Koordinasikan pemeriksaan panel swab sentinel bila ditemukan peningkatan klaster tidak biasa.',
    ],
    icon: Stethoscope,
  },
]

export default function LandingDiseases() {
  const tabItems = PRIORITY_DISEASES.map((disease) => {
    const Icon = disease.icon
    return {
      value: disease.id,
      label: disease.label,
      icon: <Icon className="h-4 w-4" aria-hidden="true" />,
      content: (
        <div
          className="mt-6 rounded-xl border bg-white p-6 sm:p-8"
          style={{ borderColor: 'var(--ssds-border-default)' }}
        >
          <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-start sm:justify-between"
            style={{ borderColor: 'var(--ssds-border-default)' }}
          >
            <div>
              <p className="ssds-eyebrow">{disease.category}</p>
              <h3
                className="mt-1.5 text-2xl font-bold tracking-[-0.02em]"
                style={{ color: 'var(--ssds-text-primary)' }}
              >
                {disease.label}
              </h3>
            </div>

            <div
              className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--ssds-green-200)',
                backgroundColor: 'var(--ssds-bg-brand-subtle)',
                color: 'var(--ssds-text-brand)',
              }}
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{disease.alertThreshold}</span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h4
                className="ssds-mono text-xs font-semibold uppercase tracking-[0.06em]"
                style={{ color: 'var(--ssds-text-secondary)' }}
              >
                Definisi Operasional
              </h4>
              <p className="mt-2.5 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--ssds-text-primary)' }}>
                {disease.definition}
              </p>

              <div
                className="mt-5 rounded-lg border p-4"
                style={{
                  borderColor: 'var(--ssds-border-default)',
                  backgroundColor: 'var(--ssds-bg-subtle)',
                }}
              >
                <p className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--ssds-text-brand)' }}>
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  Rujukan Pedoman Nasional SKDR
                </p>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                  Setiap kasus yang memenuhi definisi suspek wajib dicatat ke dalam laporan mingguan IBS atau sinyal
                  EBS sesuai kategori ambang alert.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              <div>
                <h4
                  className="ssds-mono text-xs font-semibold uppercase tracking-[0.06em]"
                  style={{ color: 'var(--ssds-text-secondary)' }}
                >
                  Gejala Klinis Utama
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {disease.symptoms.map((sym, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span
                        className="ssds-mono mt-0.5 text-xs font-semibold"
                        style={{ color: 'var(--ssds-text-brand)' }}
                      >
                        0{idx + 1}
                      </span>
                      <span style={{ color: 'var(--ssds-text-secondary)' }}>{sym}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4
                  className="ssds-mono text-xs font-semibold uppercase tracking-[0.06em]"
                  style={{ color: 'var(--ssds-text-secondary)' }}
                >
                  Tindakan Respon Cepat
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {disease.immediateAction.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--ssds-green-600)' }}
                        aria-hidden="true"
                      />
                      <span style={{ color: 'var(--ssds-text-secondary)' }}>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ),
    }
  })

  return (
    <section
      id="penyakit"
      className="border-b py-16 sm:py-20"
      style={{
        backgroundColor: 'var(--ssds-bg-subtle)',
        borderColor: 'var(--ssds-border-default)',
      }}
      data-testid="landing-diseases"
    >
      <div className="ssds-wrap">
        <div className="mb-10 max-w-2xl">
          <p className="ssds-eyebrow mb-2">Kamus Operasional Penyakit Prioritas</p>
          <h2 className="ssds-h2">Penyakit Menular Potensial KLB &amp; Ambang Sinyal</h2>
          <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
            Ringkasan definisi kasus, gejala klinis utama, dan ambang peringatan dini untuk referensi cepat petugas
            surveilans fasyankes dan dinas kesehatan.
          </p>
        </div>

        <TtdkTabs items={tabItems} defaultValue="antraks" variant="line" size="md" />
      </div>
    </section>
  )
}
