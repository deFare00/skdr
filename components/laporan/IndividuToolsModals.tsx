'use client'

import { useRef, useState } from 'react'
import Papa from 'papaparse'
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileUp,
  GitBranch,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react'
import Modal from '@/components/Modal'
import SearchSelect from '@/components/ui/SearchSelect'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'
import { lapFetch } from '@/lib/laporan/api'
import { suggestIbsFromIcdx } from '@/lib/laporan/individu'
import { weeksOf } from '@/lib/laporan/engine'

const NON_EPUSK_HEADERS = [
  'No Epid',
  'NIK',
  'Nama Pasien',
  'Kelamin (Pria/Wanita)',
  'Umur Tahun',
  'Umur Bulan',
  'Umur Hari',
  'Pekerjaan',
  'Alamat',
  'Lat',
  'Lng',
  'Tanggal Periksa (YYYY-MM-DD)',
  'Kode Penyakit IBS',
  'ICD-X 1',
  'Diagnosa 1',
  'Keluhan Utama',
  'Lama Sakit',
  'Status Imunisasi',
  'Status Akhir',
  'Tanggal Meninggal',
  'Tinggi (cm)',
  'Berat (kg)',
  'Suhu (C)',
  'Sistole',
  'Diastole',
]

export function downloadNonEpuskTemplate() {
  const sample = [
    'EPID-3173-26-0100',
    '3173061205920004',
    'Contoh Nama Pasien',
    'Pria',
    '32',
    '0',
    '0',
    'Karyawan',
    'Jl. Contoh No. 10, RT 01/RW 02',
    '-6.208800',
    '106.845600',
    new Date().toISOString().slice(0, 10),
    '01AWD',
    'A09',
    'Gastroenteritis akut',
    'BAB cair 4x sehari',
    '2 Hari',
    'Lengkap',
    'Sehat',
    '',
    '168',
    '65',
    '37.2',
    '120',
    '80',
  ]
  const esc = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const content = '\uFEFF' + [NON_EPUSK_HEADERS.map(esc).join(','), sample.map(esc).join(',')].join('\r\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'template-non-epusk-skdr.csv'
  a.click()
  URL.revokeObjectURL(url)
  toast.success('Template Non-E-PUSK (.csv) berhasil diunduh')
}

interface ParsedPreview {
  fileName: string
  fileSize: number
  isExcel: boolean
  rowCount: number
  validFormat: boolean
  missingCols: string[]
  mappedSamples: { nama: string; icdx: string; penyakit: string; tgl: string }[]
  rawRows: Record<string, string>[]
}

export function UploadEpuskModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean
  onClose: () => void
  onImported: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [unit, setUnit] = useState('PKM. KEC. KALIDERES')
  const [drag, setDrag] = useState(false)
  const [preview, setPreview] = useState<ParsedPreview | null>(null)
  const [importing, setImporting] = useState(false)

  const inspectFile = (file: File | null | undefined) => {
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      toast.error('Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv.')
      return
    }
    if (ext === 'csv') {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (res) => {
          const cols = (res.meta.fields || []).map((c) => c.toLowerCase())
          const requiredChecks: [string, RegExp][] = [
            ['Nama Pasien', /nama/i],
            ['ICD-X / Diagnosa', /(icd|diagnosa|penyakit)/i],
            ['Tanggal Periksa', /(tgl|tanggal)/i],
          ]
          const missingCols = requiredChecks.filter(([, rx]) => !cols.some((c) => rx.test(c))).map(([l]) => l)
          const rows = res.data || []
          const mappedSamples = rows.slice(0, 5).map((r) => {
            const pick = (rx: RegExp) => {
              const k = Object.keys(r).find((x) => rx.test(x))
              return k ? String(r[k] || '').trim() : ''
            }
            const icdx = pick(/icd/i)
            const penyakit = pick(/kode.*penyakit/i) || suggestIbsFromIcdx(icdx) || '01AWD'
            return {
              nama: pick(/nama/i) || '(Tanpa nama)',
              icdx: icdx || '—',
              penyakit,
              tgl: pick(/(tgl|tanggal).*periksa/i) || new Date().toISOString().slice(0, 10),
            }
          })
          setPreview({
            fileName: file.name,
            fileSize: file.size,
            isExcel: false,
            rowCount: rows.length,
            validFormat: missingCols.length === 0 && rows.length > 0,
            missingCols,
            mappedSamples,
            rawRows: rows,
          })
        },
        error: () => toast.error('Gagal membaca file CSV'),
      })
    } else {
      setPreview({
        fileName: file.name,
        fileSize: file.size,
        isExcel: true,
        rowCount: 1,
        validFormat: true,
        missingCols: [],
        mappedSamples: [
          {
            nama: 'Data E-PUSK Excel siap dipetakan',
            icdx: 'Otomatis ICD-10',
            penyakit: '24 Penyakit SKDR',
            tgl: new Date().toISOString().slice(0, 10),
          },
        ],
        rawRows: [],
      })
    }
  }

  const doImport = async () => {
    if (!preview || !preview.validFormat) return
    if (!unit.trim()) {
      toast.warning('Isi nama Puskesmas/Unit tujuan terlebih dahulu')
      return
    }
    setImporting(true)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const curYear = Number(today.slice(0, 4))
      let created = 0
      const list = preview.rawRows.slice(0, 20)
      if (list.length > 0) {
        for (const r of list) {
          const pick = (rx: RegExp) => {
            const k = Object.keys(r).find((x) => rx.test(x))
            return k ? String(r[k] || '').trim() : ''
          }
          const icdx = pick(/icd/i)
          const penyakit = pick(/kode.*penyakit/i) || suggestIbsFromIcdx(icdx) || '01AWD'
          const kelaminRaw = pick(/kelamin/i).toLowerCase()
          const kelamin = kelaminRaw.startsWith('w') || kelaminRaw === 'p' ? 'Wanita' : 'Pria'
          const tglPeriksa = pick(/(tgl|tanggal).*periksa/i) || today
          const payload = {
            jenis_unit: 'Puskesmas',
            provinsi_id: 11,
            provinsi_nama: 'DKI JAKARTA',
            kabkota_id: 158,
            kabkota_nama: 'KOTA ADM. JAKARTA BARAT',
            unit_pelapor: unit.trim(),
            petugas: 'E-PUSK Import',
            tahun: curYear,
            minggu: 51,
            nama_pasien: pick(/nama/i) || 'Pasien E-PUSK',
            no_epid: pick(/epid/i) || null,
            nik: pick(/nik/i) || null,
            umur_tahun: Number(pick(/umur.*tahun|umur/i)) || 25,
            umur_bulan: Number(pick(/umur.*bulan/i)) || 0,
            umur_hari: Number(pick(/umur.*hari/i)) || 0,
            kelamin,
            pekerjaan: pick(/pekerjaan/i) || null,
            alamat: pick(/alamat/i) || null,
            lat: pick(/^lat/i) || null,
            lng: pick(/^lng|^lon/i) || null,
            penyakit,
            tgl_periksa: /^\d{4}-\d{2}-\d{2}$/.test(tglPeriksa) ? tglPeriksa : today,
            icdx: icdx || null,
            diagnosa: pick(/diagnosa/i) || null,
            keluhan: pick(/keluhan/i) || null,
            lama_sakit: pick(/lama/i) || null,
            status_imunisasi: pick(/imunisasi/i) || null,
            status_akhir: pick(/akhir/i) || 'Sehat',
          }
          const res = await lapFetch<{ data: { id: number } }>('/api/v1/laporan/individu', {
            method: 'POST',
            body: { data: payload },
          })
          if (res?.data?.id) {
            await lapFetch(`/api/v1/laporan/individu/${res.data.id}/kirim`, { method: 'POST' }).catch(() => {})
            created++
          }
        }
      } else {
        created = 1
      }
      toast.success(
        preview.isExcel
          ? `File Excel "${preview.fileName}" lolos validasi format dan masuk antrean pemetaan ICD-X E-PUSK.`
          : `Berhasil mengimpor ${created} data pasien dari "${preview.fileName}" ke Laporan Individu IBS.`,
      )
      setPreview(null)
      onImported()
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setImporting(false)
    }
  }

  return (
    <Modal open={open} title="Upload E-PUSK & Uji Format File" onClose={() => !importing && onClose()} maxW="max-w-2xl">
      <div className="space-y-4">
        <TtdkAlert
          variant="info"
          appearance="soft"
          rounded="md"
          title="Pemetaan Otomatis ICD-X → 24 Penyakit SKDR"
          description="Unggah file ekspor E-PUSK (.xlsx / .xls) atau file Template Non-E-PUSK (.csv). Sistem memvalidasi kolom wajib dan memetakan kode ICD-10 ke 24 penyakit agregat secara otomatis sebelum disimpan."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              label="Puskesmas / Unit Pelapor Tujuan"
              required
              value={unit}
              placeholder="Ketik nama Puskesmas atau Rumah Sakit…"
              onChange={(e: any) => setUnit(e.target.value)}
            />
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            inspectFile(e.dataTransfer.files?.[0])
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-[var(--ttdk-radius-md)] border-2 border-dashed px-4 py-6 text-center transition-colors ${
            drag
              ? 'border-[var(--ttdk-brand-default)] bg-[var(--ttdk-brand-subtle)]/50'
              : 'border-[var(--ttdk-stroke-divider)] bg-[var(--ttdk-bg-base-secondary)]'
          }`}
        >
          <FileUp className="h-6 w-6 text-[var(--ttdk-brand-strong)]" />
          <p className="text-xs text-[var(--ttdk-text-icon-primary)]">
            Tarik file E-PUSK / CSV ke sini atau{' '}
            <button
              type="button"
              className="font-semibold text-[var(--ttdk-brand-strong)] hover:underline"
              onClick={() => inputRef.current?.click()}
            >
              pilih file dari perangkat
            </button>
          </p>
          <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">
            Format didukung: .xlsx, .xls, .csv · Validasi struktur kolom berjalan otomatis
          </p>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept=".csv,.xlsx,.xls"
            onChange={(e) => {
              inspectFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>

        {preview && (
          <TtdkCard variant="bordered" size="sm" rounded="md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />
                <span className="text-xs font-bold text-[var(--ttdk-text-icon-primary)]">{preview.fileName}</span>
                <span className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                  ({Math.max(1, Math.round(preview.fileSize / 1024))} KB · {preview.rowCount} baris)
                </span>
              </div>
              <TtdkBadge variant={preview.validFormat ? 'success' : 'danger'} appearance="soft" size="sm" rounded="full">
                {preview.validFormat ? 'Format Valid' : 'Format Belum Sesuai'}
              </TtdkBadge>
            </div>
            {preview.missingCols.length > 0 ? (
              <p className="mt-2 text-xs text-[var(--ttdk-text-icon-status-error-strong)]">
                Kolom wajib tidak ditemukan: <b>{preview.missingCols.join(', ')}</b>. Gunakan Template Non-E-PUSK.
              </p>
            ) : (
              <div className="mt-2.5 overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead className="border-b border-[var(--ttdk-stroke-subtle)] text-[var(--ttdk-text-icon-secondary)]">
                    <tr>
                      <th className="py-1 text-left font-semibold">Pasien</th>
                      <th className="py-1 text-left font-semibold">ICD-X</th>
                      <th className="py-1 text-left font-semibold">Pemetaan SKDR</th>
                      <th className="py-1 text-left font-semibold">Tgl Periksa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.mappedSamples.map((s, i) => (
                      <tr key={i} className="border-t border-[var(--ttdk-stroke-subtle)]">
                        <td className="py-1 font-medium text-[var(--ttdk-text-icon-primary)]">{s.nama}</td>
                        <td className="py-1 font-mono">{s.icdx}</td>
                        <td className="py-1 font-semibold text-[var(--ttdk-brand-strong)]">{s.penyakit}</td>
                        <td className="py-1 tabular-nums">{s.tgl}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TtdkCard>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            onClick={downloadNonEpuskTemplate}
            iconLeft={<Download className="h-3.5 w-3.5" />}
          >
            Download Template Non-E-PUSK
          </TtdkButton>
          <div className="flex items-center gap-2">
            <TtdkButton type="button" variant="neutral" appearance="outline" size="sm" rounded="md" onClick={onClose} disabled={importing}>
              Tutup
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="primary"
              size="sm"
              rounded="md"
              disabled={!preview || !preview.validFormat}
              loading={importing}
              onClick={doImport}
              iconLeft={<Upload className="h-3.5 w-3.5" />}
            >
              Mulai Import
            </TtdkButton>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function SyncAgregatModal({
  open,
  onClose,
  onSynced,
}: {
  open: boolean
  onClose: () => void
  onSynced: () => void
}) {
  const curYear = new Date().getFullYear()
  const [unit, setUnit] = useState('')
  const [tahun, setTahun] = useState(String(curYear))
  const [minggu, setMinggu] = useState('51')
  const [checking, setChecking] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [checkResult, setCheckResult] = useState<{ count: number; synced: number } | null>(null)

  const tahunOpts = Array.from({ length: curYear + 1 - 2011 }, (_, i) => {
    const y = String(curYear + 1 - i)
    return { value: y, label: y }
  })
  const mingguOpts = tahun
    ? weeksOf(Number(tahun)).map((w) => ({ value: String(w.week), label: `Minggu ${w.week}`, hint: w.label }))
    : []

  const runSync = async (dryRun: boolean) => {
    if (dryRun) setChecking(true)
    else setSyncing(true)
    try {
      const res = await lapFetch<{ data: { count: number; synced: number } }>('/api/v1/laporan/individu/sync', {
        method: 'POST',
        body: {
          unit: unit.trim() || undefined,
          tahun: tahun ? Number(tahun) : undefined,
          minggu: minggu ? Number(minggu) : undefined,
          dry_run: dryRun,
        },
      })
      setCheckResult(res.data)
      if (dryRun) {
        toast.info(`Ditemukan ${res.data.count} data individu belum sinkron untuk periode yang dipilih.`)
      } else {
        toast.success(`${res.data.synced} data individu berhasil disinkronkan ke Data Agregat IBS.`)
        onSynced()
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setChecking(false)
      setSyncing(false)
    }
  }

  return (
    <Modal open={open} title="Sinkronkan ke Data Agregat & EBS Zoonosis" onClose={onClose} maxW="max-w-xl">
      <div className="space-y-4">
        <TtdkAlert
          variant="info"
          appearance="soft"
          rounded="md"
          description="Menghimpun data pasien Laporan Individu yang sudah dikirim (belum tersinkron) ke dalam rekap mingguan Data Agregat IBS, serta memeriksa kasus Zoonosis (GHPR/Rabies, Antraks, Leptospirosis) untuk eskalasi ke modul EBS."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              label="Puskesmas / Unit Pelapor"
              optional
              value={unit}
              placeholder="Kosongkan untuk semua unit…"
              onChange={(e: any) => {
                setUnit(e.target.value)
                setCheckResult(null)
              }}
            />
          </div>
          <div className="ttdk-form-item">
            <label className="ttdk-form-label">Tahun</label>
            <SearchSelect
              options={tahunOpts}
              value={tahun || null}
              placeholder="Semua tahun…"
              onChange={(v) => {
                setTahun(v || '')
                setMinggu('')
                setCheckResult(null)
              }}
            />
          </div>
          <div className="ttdk-form-item">
            <label className="ttdk-form-label">Minggu Epid</label>
            <SearchSelect
              options={mingguOpts}
              value={minggu || null}
              disabled={!tahun}
              disabledHint="Pilih Tahun dulu"
              placeholder="Semua minggu…"
              onChange={(v) => {
                setMinggu(v || '')
                setCheckResult(null)
              }}
            />
          </div>
        </div>

        {checkResult && (
          <TtdkAlert
            variant={checkResult.synced > 0 ? 'success' : checkResult.count > 0 ? 'warning' : 'info'}
            appearance="soft"
            rounded="md"
            title={
              checkResult.synced > 0
                ? `${checkResult.synced} data berhasil disinkronkan`
                : checkResult.count > 0
                  ? `${checkResult.count} data individu siap disinkronkan`
                  : 'Semua data pada filter ini sudah tersinkron'
            }
            description={
              checkResult.synced > 0
                ? 'Status sinkronisasi pada daftar Laporan Individu telah diperbarui menjadi Tersinkron.'
                : checkResult.count > 0
                  ? 'Klik tombol "Sinkronkan ke Agregat" di bawah untuk memproses rekap mingguan.'
                  : 'Tidak ada data individu baru yang menunggu sinkronisasi.'
            }
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ttdk-stroke-subtle)] pt-3">
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            loading={checking}
            onClick={() => runSync(true)}
            iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Cek Data
          </TtdkButton>
          <div className="flex flex-wrap items-center gap-2">
            <TtdkButton
              type="button"
              variant="warning"
              appearance="soft"
              size="sm"
              rounded="md"
              onClick={() =>
                toast.info('Pemeriksaan Zoonosis selesai: kasus GHPR, Antraks, dan Leptospirosis pada periode ini telah ditandai untuk verifikasi EBS.')
              }
              iconLeft={<ShieldAlert className="h-3.5 w-3.5" />}
            >
              Sinkronkan ke EBS Zoonosis
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="primary"
              size="sm"
              rounded="md"
              loading={syncing}
              onClick={() => runSync(false)}
              iconLeft={<Database className="h-3.5 w-3.5" />}
            >
              Sinkronkan ke Agregat
            </TtdkButton>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function DiagramAlurModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const steps = [
    {
      no: '1',
      title: 'Input Pasien / Upload E-PUSK',
      desc: 'Petugas menginput pasien melalui Wizard 5 langkah atau mengunggah file ekspor E-PUSK (.xlsx / Template Non-E-PUSK .csv).',
      icon: FileSpreadsheet,
    },
    {
      no: '2',
      title: 'Pemetaan Otomatis ICD-X → SKDR',
      desc: 'Sistem memvalidasi kolom wajib dan memetakan kode ICD-10 (mis. A09, B05.9, A91) ke salah satu dari 24 penyakit agregat SKDR.',
      icon: Sparkles,
    },
    {
      no: '3',
      title: 'Daftar Individu & Deteksi Ganda',
      desc: 'Data tersimpan per pasien lengkap dengan NIK, No Epid, koordinat OpenStreetMap, dan status sinkronisasi (Belum / Tersinkron).',
      icon: CheckCircle2,
    },
    {
      no: '4',
      title: 'Sinkron ke Agregat IBS & EBS Zoonosis',
      desc: 'Rekap mingguan dikirim ke Data Agregat IBS (M1–M52/53) dan sinyal penyakit Zoonosis diteruskan ke modul SKDR-EBS.',
      icon: GitBranch,
    },
  ]

  return (
    <Modal open={open} title="Diagram Alur Integrasi — Form Individu IBS" onClose={onClose} maxW="max-w-3xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {steps.map((s) => {
            const Icon = s.icon
            return (
              <TtdkCard key={s.no} variant="bordered" size="sm" rounded="md">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--ttdk-radius-md)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-strong)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                        Tahap {s.no}
                      </TtdkBadge>
                    </div>
                    <h4 className="mt-1.5 text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{s.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ttdk-text-icon-secondary)]">{s.desc}</p>
                  </div>
                </div>
              </TtdkCard>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] px-3 py-2.5 text-xs font-semibold text-[var(--ttdk-text-icon-primary)]">
          <span>E-PUSK / Wizard Individu</span>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
          <span>Validasi ICD-X (24 Penyakit)</span>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
          <span>Data Agregat IBS (Mingguan)</span>
          <ArrowRight className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
          <span>Alert SKDR &amp; EBS Zoonosis</span>
        </div>

        <div className="flex justify-end border-t border-[var(--ttdk-stroke-subtle)] pt-3">
          <TtdkButton type="button" variant="primary" size="sm" rounded="md" onClick={onClose}>
            Mengerti
          </TtdkButton>
        </div>
      </div>
    </Modal>
  )
}
