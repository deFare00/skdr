'use client'

import React from 'react'
import {
  ArrowRight,
  Clock,
  Microscope,
  Radio,
  Users,
} from 'lucide-react'
import { triggerModal } from '@/components/landing/LandingModals'
import { TtdkAccordion, TtdkButton } from '@/components/ui/Satusehat'

const RESPONSE_STEPS = [
  {
    value: 'step-1',
    title: '01 · Deteksi Dini Sinyal & Pelaporan Awal (Target ≤ 7 Hari)',
    subtitle: 'Penangkapan sinyal dari fasyankes (IBS), rumor media/masyarakat (EBS), serta klaster MBG.',
    badge: 'Fase Deteksi',
    content: (
      <div className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        <p>
          Petugas Puskesmas, Rumah Sakit, maupun kader masyarakat mencatat kejadian luar biasa atau peningkatan kasus
          sindrom di atas ambang mingguan ke modul EBS / IBS SKDR.
        </p>
        <p className="font-medium" style={{ color: 'var(--ssds-text-primary)' }}>
          Keluaran fase: Tiket sinyal dengan koordinat wilayah, tanggal onset, dan kategori risiko awal.
        </p>
      </div>
    ),
  },
  {
    value: 'step-2',
    title: '02 · Verifikasi & Notifikasi Berjenjang (Target ≤ 1 Hari / 24 Jam)',
    subtitle: 'Triase epidemiologi oleh Dinas Kesehatan Kabupaten/Kota, Provinsi, dan PHEOC Pusat.',
    badge: 'Fase Verifikasi',
    content: (
      <div className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        <p>
          Tim surveilans Dinkes memvalidasi kebenaran rumor, menyingkirkan duplikasi pelaporan, serta menetapkan status
          alert menjadi rumor tervalidasi atau sinyal berpotensi KLB dalam 24 jam pertama.
        </p>
        <p className="font-medium" style={{ color: 'var(--ssds-text-primary)' }}>
          Keluaran fase: Status verifikasi resmi dan eskalasi otomatis ke Tim Gerak Cepat (TGC).
        </p>
      </div>
    ),
  },
  {
    value: 'step-3',
    title: '03 · Penyelidikan Epidemiologi & Spesimen Laboratorium (Form PE)',
    subtitle: 'Pengisian Form PE individu terstandar, pelacakan kontak, serta pengambilan sampel lab.',
    badge: 'Fase Investigasi',
    content: (
      <div className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        <p>
          TGC melaksanakan wawancara kasus, pencatatan riwayat paparan zoonosis atau sumber penularan (makanan/air),
          serta pengiriman spesimen ke laboratorium rujukan untuk konfirmasi etiologi.
        </p>
        <p className="font-medium" style={{ color: 'var(--ssds-text-primary)' }}>
          Keluaran fase: Profil risiko kasus, hasil konfirmasi laboratorium, dan peta sebaran kontak.
        </p>
      </div>
    ),
  },
  {
    value: 'step-4',
    title: '04 · Pengendalian Awal & Koordinasi Lintas Sektor (Target ≤ 7 Hari)',
    subtitle: 'Pelaksanaan respon terintegrasi bersama pendekatan One Health dan penutupan respon KLB.',
    badge: 'Fase Respon',
    content: (
      <div className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
        <p>
          Tindakan penanggulangan dilaksanakan menyeluruh: pemberian profilaksis/VAR, karantina wilayah terbatas,
          edukasi risiko, serta koordinasi lintas kementerian untuk kasus zoonosis dan keamanan pangan.
        </p>
        <p className="font-medium" style={{ color: 'var(--ssds-text-primary)' }}>
          Keluaran fase: Laporan respons awal tuntas dalam 7 hari dan evaluasi kinerja ketahanan 7-1-7.
        </p>
      </div>
    ),
  },
]

const ONE_HEALTH_CARDS = [
  {
    icon: Clock,
    title: 'Matriks Kinerja 7-1-7',
    desc: 'Mengukur keterlambatan di setiap fase penanggulangan untuk perbaikan berkesinambungan dari tingkat Puskesmas hingga Pusat.',
  },
  {
    icon: Users,
    title: 'Koordinasi Tim Gerak Cepat',
    desc: 'Sinkronisasi lintas unit klinis, epidemiolog, kesehatan lingkungan, dan laboratorium dalam satu alur kerja.',
  },
  {
    icon: Microscope,
    title: 'Pendekatan One Health',
    desc: 'Integrasi pelaporan penyakit zoonosis antara sektor kesehatan manusia, kesehatan hewan, dan satwa liar.',
  },
]

export default function LandingRapidResponse() {
  return (
    <section
      id="respons"
      className="border-b bg-white py-16 sm:py-20"
      style={{ borderColor: 'var(--ssds-border-default)' }}
      data-testid="landing-rapid-response"
    >
      <div className="ssds-wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="ssds-eyebrow mb-2">Standar Prosedur &amp; Ketahanan</p>
            <h2 className="ssds-h2">Mekanisme Respon Cepat &amp; Kerangka 7-1-7</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--ssds-text-secondary)' }}>
              Setiap alert dan sinyal EBS dikawal berjenjang mengikuti kerangka waktu WHO 7-1-7 agar tidak ada kasus
              potensial KLB yang terlewat.
            </p>
          </div>

          <div className="shrink-0">
            <TtdkButton
              type="button"
              variant="primary"
              appearance="outline"
              size="md"
              onClick={() => triggerModal('respons')}
              iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              data-testid="btn-kerangka-717"
            >
              Pelajari Kerangka 7-1-7
            </TtdkButton>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <TtdkAccordion
              items={RESPONSE_STEPS}
              defaultValue="step-1"
              collapsible
              variant="bordered"
            />
          </div>

          <div className="flex flex-col gap-4 lg:col-span-5">
            {ONE_HEALTH_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <div
                  key={card.title}
                  className="rounded-xl border p-5"
                  style={{
                    borderColor: 'var(--ssds-border-default)',
                    backgroundColor: 'var(--ssds-bg-subtle)',
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: 'var(--ssds-bg-brand-subtle)',
                        color: 'var(--ssds-text-brand)',
                      }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3
                        className="text-base font-semibold"
                        style={{ color: 'var(--ssds-text-primary)' }}
                      >
                        {card.title}
                      </h3>
                      <p
                        className="mt-1.5 text-sm leading-relaxed"
                        style={{ color: 'var(--ssds-text-secondary)' }}
                      >
                        {card.desc}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}

            <div
              className="rounded-xl border p-5"
              style={{
                borderColor: 'var(--ssds-green-200)',
                backgroundColor: 'var(--ssds-bg-brand-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <Radio className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ssds-text-brand)' }} aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--ssds-text-primary)' }}>
                    Terhubung dengan PHEOC Kementerian Kesehatan RI
                  </p>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ssds-text-secondary)' }}>
                    Notifikasi kritikal diteruskan langsung kepada petugas surveilans provinsi &amp; pusat untuk
                    pengambilan keputusan cepat.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
