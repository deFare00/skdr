'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plane, RefreshCw } from 'lucide-react'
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
  TtdkTabs,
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
interface AirportItem {
  id: number
  iata: string
  icao: string | null
  name: string
  city: string | null
  country_iso2: string
  latitude: number
  longitude: number
  airport_type: string
  degree: number
  is_active: boolean
  updated_at: string | null
}
interface RouteItem {
  id: number
  origin_iata: string
  dest_iata: string
  origin_name: string | null
  dest_name: string | null
  airline: string | null
  is_active: boolean
}
interface FlightStatus {
  running: boolean
  totals: { total_airports: number; total_routes: number; major_hubs: number; coverage: string; source: string }
  airports: AirportItem[]
  routes: RouteItem[]
  logs: SyncLog[]
}

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${PUBLIC_BASE_PATH}${path}`, { cache: 'no-store' })
  const j = await r.json()
  if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`)
  return j.data as T
}
const nf = (n: number) => n.toLocaleString('id-ID')

export default function FlightSyncPage() {
  const { t } = useTranslation()
  const [st, setSt] = useState<FlightStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [tab, setTab] = useState<'airports' | 'routes'>('airports')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await get<FlightStatus>('/api/v1/integrasi/flight/status')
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
      await masterSend('POST', '/api/v1/integrasi/flight/sync', {})
      toast.success(t('skdr.flight.started'))
      setTimeout(load, 1500)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSyncing(false)
    }
  }

  const filteredAirports = useMemo(() => {
    const list = st?.airports || []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (a) =>
        a.iata.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.city && a.city.toLowerCase().includes(q)) ||
        (a.icao && a.icao.toLowerCase().includes(q)),
    )
  }, [st, search])

  const filteredRoutes = useMemo(() => {
    const list = st?.routes || []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (r) =>
        r.origin_iata.toLowerCase().includes(q) ||
        r.dest_iata.toLowerCase().includes(q) ||
        (r.origin_name && r.origin_name.toLowerCase().includes(q)) ||
        (r.dest_name && r.dest_name.toLowerCase().includes(q)) ||
        (r.airline && r.airline.toLowerCase().includes(q)),
    )
  }, [st, search])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Integrasi"
        title={t('skdr.flight.title')}
        subtitle={t('skdr.flight.subtitle')}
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
              <Plane className="mr-1.5 h-4 w-4" />
              {syncing ? t('skdr.flight.running') : t('skdr.flight.syncNow')}
            </TtdkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { l: t('skdr.flight.totalAirports'), v: nf(st?.totals.total_airports ?? 0), s: 'Simpul Mobilitas' },
          { l: t('skdr.flight.totalRoutes'), v: nf(st?.totals.total_routes ?? 0), s: 'Koridor Rute Aktif' },
          { l: t('skdr.flight.majorHubs'), v: nf(st?.totals.major_hubs ?? 0), s: 'Bandara Hub Utama' },
          { l: t('skdr.flight.coverage'), v: st?.totals.coverage ?? 'Indonesia Domestik', s: 'Jaringan Nasional' },
          { l: t('skdr.flight.source'), v: st?.totals.source ?? 'Flight Connect / OpenFlights', s: 'Transportasi Udara' },
        ].map((k) => (
          <TtdkCard key={k.l} variant="bordered" rounded="md" size="md" className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              {k.l}
            </p>
            <p className="mt-1 text-lg font-black text-[var(--ttdk-text-icon-primary)]">{k.v}</p>
            <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{k.s}</p>
          </TtdkCard>
        ))}
      </div>

      <section className="skdr-table-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <TtdkTabs
            variant="line"
            size="sm"
            value={tab}
            onChange={(v) => {
              setTab(v as 'airports' | 'routes')
              setSearch('')
            }}
            items={[
              { label: t('skdr.flight.airportsTitle'), value: 'airports', badge: st?.airports.length ?? 0 },
              { label: t('skdr.flight.routesTitle'), value: 'routes', badge: st?.routes.length ?? 0 },
            ]}
          />
          <div className="w-full max-w-xs">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={tab === 'airports' ? 'Cari bandara atau kota...' : 'Cari rute penerbangan...'}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {tab === 'airports' ? (
            <TtdkTable variant="default" size="md" hoverable>
              <TtdkTableHeader>
                <TtdkTableRow>
                  <TtdkTableHead>#</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.iata')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.icao')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.name')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.city')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.coordinates')}</TtdkTableHead>
                  <TtdkTableHead align="right">{t('skdr.flight.degree')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.hubCategory')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.master.status')}</TtdkTableHead>
                </TtdkTableRow>
              </TtdkTableHeader>
              <TtdkTableBody>
                {filteredAirports.length === 0 ? (
                  <TtdkTableRow>
                    <TtdkTableCell colSpan={9} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                      Tidak ada data bandara.
                    </TtdkTableCell>
                  </TtdkTableRow>
                ) : (
                  filteredAirports.map((a, i) => (
                    <TtdkTableRow key={a.id}>
                      <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">{i + 1}</TtdkTableCell>
                      <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-brand-strong)]">{a.iata}</TtdkTableCell>
                      <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">{a.icao ?? '—'}</TtdkTableCell>
                      <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">{a.name}</TtdkTableCell>
                      <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">{a.city ?? '—'}</TtdkTableCell>
                      <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                        {a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}
                      </TtdkTableCell>
                      <TtdkTableCell align="right" className="font-mono font-bold">{a.degree}</TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge
                          variant={a.degree >= 25 ? 'info' : a.degree >= 15 ? 'primary' : 'neutral'}
                          appearance="soft"
                          size="sm"
                          rounded="full"
                        >
                          {a.degree >= 25 ? 'Major Hub' : a.degree >= 15 ? 'Regional Hub' : 'Feeder'}
                        </TtdkBadge>
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge variant={a.is_active ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                          {a.is_active ? 'Aktif' : 'Nonaktif'}
                        </TtdkBadge>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  ))
                )}
              </TtdkTableBody>
            </TtdkTable>
          ) : (
            <TtdkTable variant="default" size="md" hoverable>
              <TtdkTableHeader>
                <TtdkTableRow>
                  <TtdkTableHead>#</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.origin')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.dest')}</TtdkTableHead>
                  <TtdkTableHead>Nama Koridor Rute</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.flight.airline')}</TtdkTableHead>
                  <TtdkTableHead>{t('skdr.master.status')}</TtdkTableHead>
                </TtdkTableRow>
              </TtdkTableHeader>
              <TtdkTableBody>
                {filteredRoutes.length === 0 ? (
                  <TtdkTableRow>
                    <TtdkTableCell colSpan={6} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                      Tidak ada data rute penerbangan.
                    </TtdkTableCell>
                  </TtdkTableRow>
                ) : (
                  filteredRoutes.map((r, i) => (
                    <TtdkTableRow key={r.id}>
                      <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">{i + 1}</TtdkTableCell>
                      <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-brand-strong)]">{r.origin_iata}</TtdkTableCell>
                      <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-brand-strong)]">{r.dest_iata}</TtdkTableCell>
                      <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                        {[r.origin_name || r.origin_iata, r.dest_name || r.dest_iata].join(' → ')}
                      </TtdkTableCell>
                      <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">{r.airline || '—'}</TtdkTableCell>
                      <TtdkTableCell>
                        <TtdkBadge variant={r.is_active ? 'success' : 'neutral'} appearance="soft" size="sm" rounded="full">
                          {r.is_active ? 'Aktif' : 'Nonaktif'}
                        </TtdkBadge>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  ))
                )}
              </TtdkTableBody>
            </TtdkTable>
          )}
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
                    <TtdkBadge variant={l.status === 'ok' ? 'success' : l.status === 'running' ? 'warning' : 'danger'} appearance="soft" size="sm" rounded="full">
                      {l.status}
                    </TtdkBadge>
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
