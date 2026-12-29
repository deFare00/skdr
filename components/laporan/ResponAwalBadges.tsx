'use client'

import { Check, X } from 'lucide-react'
import type { ResponAwalFlags } from '@/lib/laporan/local-store'

export const RESPON_AWAL_ITEMS: { key: keyof ResponAwalFlags; code: string; label: string }[] = [
  { key: 'pe', code: 'PE', label: 'Penyelidikan Epidemiologi (PE)' },
  { key: 'tlk', code: 'TLK', label: 'Tata Laksana Kasus' },
  { key: 'tgc', code: 'TGC', label: 'Mobilisasi Tim Gerak Cepat (TGC)' },
  { key: 'fr', code: 'FR', label: 'Pengendalian Faktor Risiko' },
  { key: 'kr', code: 'KR', label: 'Komunikasi Risiko' },
  { key: 'klp', code: 'KLP', label: 'Koordinasi Lintas Sektor / LP' },
  { key: 'lab', code: 'LAB', label: 'Pengambilan Spesimen Laboratorium' },
]

export function ResponAwalBadges({
  flags,
  compact = true,
  showCount = false,
}: {
  flags?: Partial<ResponAwalFlags> | null
  compact?: boolean
  showCount?: boolean
}) {
  if (!flags) {
    return <span className="text-[11px] text-slate-400">—</span>
  }
  const f = flags
  const done = RESPON_AWAL_ITEMS.filter((it) => Boolean(f[it.key])).length

  return (
    <div className="space-y-1">
      <div className={`flex flex-wrap gap-1 ${compact ? 'max-w-[190px]' : ''}`}>
        {RESPON_AWAL_ITEMS.map((it) => {
          const ok = Boolean(f[it.key])
          return (
            <span
              key={it.key}
              title={`${it.label}: ${ok ? 'Sudah dilakukan' : 'Belum dilakukan'}`}
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold leading-none transition ${
                ok
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              {ok ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : <X className="h-2.5 w-2.5" strokeWidth={2.5} />}
              {it.code}
            </span>
          )
        })}
      </div>
      {showCount && (
        <div className="text-[11px] font-medium text-[var(--ttdk-text-icon-secondary)]">
          <span className="font-bold text-[var(--ttdk-text-icon-primary)]">{done}/7</span> komponen respon awal terlaksana
        </div>
      )}
    </div>
  )
}
