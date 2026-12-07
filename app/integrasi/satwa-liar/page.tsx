'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bird, RefreshCw } from 'lucide-react'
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
interface OccurrenceItem {
  species?: string | null
  genericName?: string | null
  scientificName?: string | null
  country?: string | null
  eventDate?: string | null
  decimalLatitude: number
  decimalLongitude: number
}
interface WildlifeStatus {
  running: boolean
  totals: { total_occurrences: number; species_group: string; country: string; coordinate_rate: string; source: string }
  occurrences: OccurrenceItem[]
  logs: SyncLog[]
}

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${PUBLIC_BASE_PATH}${path}`, { cache: 'no-store' })
  const j = await r.json()
  if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`)
  return j.data as T
}
const nf = (n: number) => n.toLocaleString('id-ID')

export default function WildlifeSyncPage() {
  const { t } = useTranslation()
  const [st, setSt] = useState<WildlifeStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await get<WildlifeStatus>('/api/v1/integrasi/satwa-liar/status')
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
      await masterSend('POST', '/api/v1/integrasi/satwa-liar/sync', {})
      toast.success(t('skdr.wildlife.started'))
      setTimeout(load, 1500)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSyncing(false)
    }
  }

  const filteredOccurrences = useMemo(() => {
    const list = st?.occurrences || []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (o) =>
        (o.species && o.species.toLowerCase().includes(q)) ||
        (o.scientificName && o.scientificName.toLowerCase().includes(q)) ||
        (o.genericName && o.genericName.toLowerCase().includes(q)) ||
        (o.eventDate && o.eventDate.toLowerCase().includes(q)),
    )
  }, [st, search])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Integrasi"
        title={t('skdr.wildlife.title')}
        subtitle={t('skdr.wildlife.subtitle')}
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
              <Bird className="mr-1.5 h-4 w-4" />
              {syncing ? t('skdr.wildlife.running') : t('skdr.wildlife.syncNow')}
            </TtdkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <TtdkCard variant="bordered" rounded="md" size="md" className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
            {t('skdr.wildlife.occurrences')}
          </p>
          <p className="mt-1 text-2xl font-black text-[var(--ttdk-brand-700)] tabular-nums">
            {nf(st?.totals.total_occurrences ?? 0)}
          </p>
          <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">Perjumpaan Terdata</p>
        </TtdkCard>
        {[
          { l: t('skdr.wildlife.group'), v: st?.totals.species_group ?? 'Aves (Burung / Unggas)', s: 'ClassKey 212 GBIF' },
          { l: t('skdr.wildlife.country'), v: st?.totals.country ?? 'Indonesia (ID)', s: 'Cakupan Nasional' },
          { l: t('skdr.wildlife.georeferenced'), v: st?.totals.coordinate_rate ?? '100% Georeferenced', s: 'Koordinat Valid' },
          { l: t('skdr.wildlife.source'), v: st?.totals.source ?? 'GBIF Occurrence API', s: 'Global Biodiversity Info' },
        ].map((k) => (
          <TtdkCard key={k.l} variant="bordered" rounded="md" size="md" className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">{k.l}</p>
            <p className="mt-1 text-xs font-bold text-[var(--ttdk-text-icon-primary)]">{k.v}</p>
            <p className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{k.s}</p>
          </TtdkCard>
        ))}
      </div>

      <section className="skdr-table-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <div>
            <p className="skdr-section-eyebrow">{t('skdr.eyebrow.wildlife')}</p>
            <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">
              {t('skdr.wildlife.occurrencesTitle')}
            </h2>
          </div>
          <div className="w-full max-w-xs">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari nama spesies, genus, tanggal..." />
          </div>
        </div>
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>#</TtdkTableHead>
                <TtdkTableHead>{t('skdr.wildlife.species')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.wildlife.genus')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.wildlife.coordinates')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.wildlife.date')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.wildlife.countryCol')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.status')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {filteredOccurrences.length === 0 ? (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={7} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                    Tidak ada catatan perjumpaan satwa liar.
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                filteredOccurrences.map((o, i) => (
                  <TtdkTableRow key={i}>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {i + 1}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <p className="font-bold italic text-[var(--ttdk-text-icon-primary)]">
                        {o.species ?? o.genericName ?? 'Aves sp.'}
                      </p>
                      {o.scientificName && (
                        <p className="max-w-xs truncate text-[10px] text-[var(--ttdk-text-icon-secondary)]">
                          {o.scientificName}
                        </p>
                      )}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[var(--ttdk-text-icon-secondary)]">
                      {o.genericName ?? '—'}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {o.decimalLatitude.toFixed(4)}, {o.decimalLongitude.toFixed(4)}
                    </TtdkTableCell>
                    <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                      {o.eventDate ?? '—'}
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="md">
                        {o.country ?? 'ID'}
                      </TtdkBadge>
                    </TtdkTableCell>
                    <TtdkTableCell>
                      <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full">
                        Terverifikasi
                      </TtdkBadge>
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
          <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.wildlife.logTitle')}</h2>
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
