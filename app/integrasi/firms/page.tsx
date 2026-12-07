'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Flame, PlayCircle, RefreshCw, XCircle } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import SearchInput from '@/components/SearchInput'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { masterSend } from '@/lib/skdr-master-api'
import {
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

interface SyncLog {
  id: number
  trigger: string
  status: string
  started_at: string | null
  finished_at: string | null
  items_fetched: number
  items_upserted: number
  duration_ms: number
  error: string | null
}
interface HotspotItem {
  latitude: number
  longitude: number
  brightness?: number | null
  confidence?: string | null
  acq_date?: string | null
  acq_time?: string | null
  satellite?: string | null
  frp?: number | null
}
interface FirmsStatus {
  running: boolean
  totals: { total_hotspots: number; satellite: string; interval: string; coverage: string; source: string }
  hotspots: HotspotItem[]
  logs: SyncLog[]
}

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${PUBLIC_BASE_PATH}${path}`, { cache: 'no-store' })
  const j = await r.json()
  if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`)
  return j.data as T
}
const nf = (n: number) => n.toLocaleString('id-ID')

export default function FirmsSyncPage() {
  const { t } = useTranslation()
  const [st, setSt] = useState<FirmsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await get<FirmsStatus>('/api/v1/integrasi/firms/status')
      setSt(data)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const syncNow = async () => {
    setSyncing(true)
    try {
      await masterSend('POST', '/api/v1/integrasi/firms/sync', {})
      toast.success(t('skdr.firms.started'))
      setTimeout(load, 1500)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSyncing(false)
    }
  }

  const filteredHotspots = useMemo(() => {
    const list = st?.hotspots || []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (h) =>
        (h.confidence && h.confidence.toLowerCase().includes(q)) ||
        (h.acq_date && h.acq_date.toLowerCase().includes(q)) ||
        String(h.latitude).includes(q) ||
        String(h.longitude).includes(q),
    )
  }, [st, search])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Integrasi"
        title={t('skdr.firms.title')}
        subtitle={t('skdr.firms.subtitle')}
        actions={
          <>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={load}
              disabled={loading}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {t('skdr.master.refresh')}
            </TtdkButton>
            <TtdkButton
              type="button"
              variant="primary"
              size="sm"
              rounded="md"
              onClick={syncNow}
              disabled={syncing || loading}
              loading={syncing}
            >
              <Flame className="mr-1.5 h-4 w-4" />
              {syncing ? t('skdr.firms.running') : t('skdr.firms.syncNow')}
            </TtdkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <TtdkCard variant="bordered" rounded="md" size="md" className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
            {t('skdr.firms.hotspots24h')}
          </p>
          <p className="mt-1 text-2xl font-black text-[var(--ttdk-color-coral-600,#f37024)] tabular-nums">
            {nf(st?.totals.total_hotspots ?? 0)}
          </p>
          <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">Titik Panas Terpantau</p>
        </TtdkCard>
        {[
          { l: t('skdr.firms.satellite'), v: st?.totals.satellite ?? 'Suomi-NPP VIIRS', s: 'Resolusi 375 meter' },
          { l: t('skdr.firms.interval'), v: st?.totals.interval ?? '3 Jam / Realtime', s: 'Siklus Orbit Satelit' },
          { l: t('skdr.firms.coverage'), v: st?.totals.coverage ?? 'Indonesia & ASEAN', s: 'Wilayah Asia Tenggara' },
          { l: t('skdr.firms.source'), v: st?.totals.source ?? 'NASA EOSDIS FIRMS', s: 'Earthdata LANCE Data Pool' },
        ].map((k) => (
          <TtdkCard key={k.l} variant="bordered" rounded="md" size="md" className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              {k.l}
            </p>
            <p className="mt-1 text-xs font-bold text-[var(--ttdk-text-icon-primary)]">{k.v}</p>
            <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{k.s}</p>
          </TtdkCard>
        ))}
      </div>

      <section className="skdr-table-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <div>
            <p className="skdr-section-eyebrow">{t('skdr.eyebrow.firms')}</p>
            <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.firms.hotspotsTitle')}</h2>
          </div>
          <div className="w-full max-w-xs">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari koordinat, tanggal, confidence..." />
          </div>
        </div>
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>#</TtdkTableHead>
                <TtdkTableHead>{t('skdr.firms.lat')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.firms.lon')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.firms.brightness')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.firms.confidence')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.firms.sat')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.firms.frp')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.firms.acq')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {filteredHotspots.length === 0 ? (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={8} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                    Tidak ada data titik panas.
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                filteredHotspots.map((h, i) => (
                  <TtdkTableRow key={i}>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {i + 1}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-text-icon-primary)]">
                      {h.latitude.toFixed(4)}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-text-icon-primary)]">
                      {h.longitude.toFixed(4)}
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="font-mono font-bold text-[var(--ttdk-color-coral-600,#f37024)]">
                      {h.brightness ? `${h.brightness.toFixed(1)} K` : '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge
                        variant={h.confidence === 'high' ? 'danger' : h.confidence === 'nominal' ? 'warning' : 'neutral'}
                        appearance="soft"
                        size="sm"
                        rounded="full"
                      >
                        {h.confidence ?? 'nominal'}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                      {h.satellite ?? 'N'}
                    </TtdkTableCell>
                    <TtdkTableCell align="right" className="font-mono">
                      {h.frp ? `${h.frp.toFixed(1)} MW` : '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {h.acq_date ?? '—'} {h.acq_time ? `(${h.acq_time} UTC)` : ''}
                    </TtdkTableCell>
                  </TtdkTableRow>
                ))
              )}
            </TtdkTableBody>
          </TtdkTable>
        </div>
      </section>

      <section className="skdr-table-card">
        <div className="border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.ebs.logsTitle')}</h2>
        </div>
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="sm" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.ebs.colTime')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.ebs.colTrigger')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">Diambil</TtdkTableHead>
                <TtdkTableHead align="right">Disimpan</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.ebs.colDuration')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {(st?.logs || []).map((l) => (
                <TtdkTableRow key={l.id}>
                  <TtdkTableCell>{l.started_at ? new Date(l.started_at).toLocaleString('id-ID') : '—'}</TtdkTableCell>
                  <TtdkTableCell className="font-mono">{l.trigger}</TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge
                      variant={l.status === 'ok' ? 'success' : l.status === 'running' ? 'warning' : 'danger'}
                      appearance="soft"
                      size="sm"
                      rounded="full"
                    >
                      {l.status === 'ok' ? <CheckCircle2 className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                      {l.status}
                    </TtdkBadge>
                    {l.error && <span className="ml-2 text-xs text-[var(--ttdk-color-red-600,#d93025)]">{l.error}</span>}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums">{nf(l.items_fetched)}</TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums font-semibold">{nf(l.items_upserted)}</TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums">{(l.duration_ms / 1000).toFixed(1)}s</TtdkTableCell>
                </TtdkTableRow>
              ))}
            </TtdkTableBody>
          </TtdkTable>
        </div>
      </section>
    </div>
  )
}
