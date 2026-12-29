'use client'

import { BookOpenCheck, Printer, ShieldAlert, Stethoscope, TestTube2, Truck, FileText, Radio } from 'lucide-react'
import Modal from '@/components/Modal'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import { findEbsSop, type EbsSopInfo } from '@/lib/laporan/ebs-reference'

export interface SopModalProps {
  open: boolean
  penyakit: string | null | undefined
  sopOverride?: EbsSopInfo | null
  onClose: () => void
}

export default function EbsSopModal({ open, penyakit, sopOverride, onClose }: SopModalProps) {
  const ref = findEbsSop(penyakit)
  const sop = sopOverride || ref?.sop || null
  const title = penyakit || 'Penyakit Rumor'

  const handlePrint = () => {
    if (!sop || typeof window === 'undefined') return
    const w = window.open('', '_blank', 'width=860,height=720')
    if (!w) return
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    w.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>SOP — ${esc(title)} | SKDR Indonesia</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #0f172a; margin: 28px; line-height: 1.55; }
    .head { border-bottom: 2px solid #16B3AC; padding-bottom: 12px; margin-bottom: 18px; }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #0D6B67; font-weight: 700; }
    h1 { margin: 4px 0 0; font-size: 20px; }
    .sec { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; break-inside: avoid; }
    .sec h2 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #0D6B67; }
    .sec p { margin: 0; font-size: 13px; color: #334155; }
    .foot { margin-top: 20px; font-size: 11px; color: #64748b; text-align: right; }
  </style>
</head>
<body>
  <div class="head">
    <div class="eyebrow">SKDR Indonesia · Standar Operasional Prosedur (SOP) Surveilans EBS</div>
    <h1>${esc(title)}</h1>
  </div>
  <div class="sec"><h2>1. Definisi Operasional</h2><p>${esc(sop.definisi_operasional)}</p></div>
  <div class="sec"><h2>2. Tanda & Gejala Klinis</h2><p>${esc(sop.gejala)}</p></div>
  <div class="sec"><h2>3. Cara Penularan</h2><p>${esc(sop.penularan)}</p></div>
  <div class="sec"><h2>4. Pengambilan Spesimen</h2><p>${esc(sop.pengambilan_spesimen)}</p></div>
  <div class="sec"><h2>5. Penanganan & Pengiriman Spesimen</h2><p>${esc(sop.pengiriman_spesimen)}</p></div>
  <div class="sec"><h2>6. Prosedur Laboratorium</h2><p>${esc(sop.prosedur_lab)}</p></div>
  <div class="sec"><h2>7. Pelaporan & Respon Cepat</h2><p>${esc(sop.pelaporan)}${sop.respon_cepat ? '<br/>' + esc(sop.respon_cepat) : ''}</p></div>
  <div class="foot">Dicetak dari SKDR Indonesia pada ${new Date().toLocaleString('id-ID')}</div>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`)
    w.document.close()
  }

  return (
    <Modal open={open} title={`SOP — ${title}`} onClose={onClose} maxW="max-w-3xl">
      {!sop ? (
        <p className="text-sm text-[var(--ttdk-text-icon-secondary)]">
          Pilih Penyakit Rumor terlebih dahulu untuk melihat Standar Operasional Prosedur (SOP).
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ttdk-brand-200,#99e1dc)] bg-[var(--ttdk-brand-50,#f0fbfa)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--ttdk-brand-strong,#16B3AC)] text-white">
                <BookOpenCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ttdk-brand-700,#0d6b67)]">
                  Standar Operasional Prosedur (SOP)
                </p>
                <p className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{title}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                Pedoman SKDR-EBS
              </TtdkBadge>
              <TtdkButton
                type="button"
                variant="primary"
                appearance="outline"
                size="sm"
                rounded="md"
                onClick={handlePrint}
                iconLeft={<Printer className="h-3.5 w-3.5" />}
              >
                Cetak SOP
              </TtdkButton>
            </div>
          </div>

          <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
            <SopCard
              icon={<FileText className="h-4 w-4 text-[var(--ttdk-brand-strong,#16B3AC)]" />}
              title="1. Definisi Operasional"
              body={sop.definisi_operasional}
              wide
            />
            <SopCard
              icon={<Stethoscope className="h-4 w-4 text-[var(--ttdk-brand-strong,#16B3AC)]" />}
              title="2. Tanda & Gejala Klinis"
              body={sop.gejala}
            />
            <SopCard
              icon={<Radio className="h-4 w-4 text-amber-600" />}
              title="3. Cara Penularan"
              body={sop.penularan}
            />
            <SopCard
              icon={<TestTube2 className="h-4 w-4 text-sky-600" />}
              title="4. Pengambilan Spesimen"
              body={sop.pengambilan_spesimen}
            />
            <SopCard
              icon={<Truck className="h-4 w-4 text-sky-600" />}
              title="5. Penanganan & Pengiriman Spesimen"
              body={sop.pengiriman_spesimen}
            />
            <SopCard
              icon={<TestTube2 className="h-4 w-4 text-indigo-600" />}
              title="6. Prosedur Laboratorium"
              body={sop.prosedur_lab}
              wide
            />
            <SopCard
              icon={<ShieldAlert className="h-4 w-4 text-rose-600" />}
              title="7. Pelaporan & Respon Cepat"
              body={sop.respon_cepat ? `${sop.pelaporan}\n\nRespon Cepat: ${sop.respon_cepat}` : sop.pelaporan}
              wide
            />
          </div>

          <div className="flex items-center justify-between border-t border-[var(--ttdk-stroke-subtle)] pt-3">
            <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">
              Sebagai acuan cepat surveilans lapangan, bukan pengganti diagnosis klinis.
            </p>
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={onClose}>
              Tutup
            </TtdkButton>
          </div>
        </div>
      )}
    </Modal>
  )
}

function SopCard({
  icon,
  title,
  body,
  wide,
}: {
  icon: React.ReactNode
  title: string
  body: string
  wide?: boolean
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] p-3.5 ${wide ? 'sm:col-span-2' : ''}`}
    >
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--ttdk-text-icon-primary)]">
        {icon}
        <span>{title}</span>
      </div>
      <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">{body}</p>
    </div>
  )
}
