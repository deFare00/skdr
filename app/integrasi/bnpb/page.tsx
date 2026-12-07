'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CloudLightning, RefreshCw } from 'lucide-react'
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
interface LayerItem {
  key: string
  label: string
  category: string
  server: string
  layers: string
  description: string
}
interface BnpbStatus {
  running: boolean
  totals: { total_layers: number; hazard_layers: number; active_status: string; source: string }
  layers: LayerItem[]
  logs: SyncLog[]
}

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${PUBLIC_BASE_PATH}${path}`, { cache: 'no-store' })
  const j = await r.json()
  if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`)
  return j.data as T
}
const nf = (n: number) => n.toLocaleString('id-ID')

export default function BnpbSyncPage() {
  const { t } = useTranslation()
  const [st, setSt] = useState<BnpbStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await get<BnpbStatus>('/api/v1/integrasi/bnpb/status')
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
      await masterSend('POST', '/api/v1/integrasi/bnpb/sync', {})
      toast.success(t('skdr.bnpb.started'))
      setTimeout(load, 1500)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSyncing(false)
    }
  }

  const filteredLayers = useMemo(() => {
    const list = st?.layers || []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.layers.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q),
    )
  }, [st, search])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Integrasi"
        title={t('skdr.bnpb.title')}
        subtitle={t('skdr.bnpb.subtitle')}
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
              <CloudLightning className="mr-1.5 h-4 w-4" />
              {syncing ? t('skdr.bnpb.running') : t('skdr.bnpb.syncNow')}
            </TtdkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t('skdr.bnpb.totalLayers'), val: nf(st?.totals.total_layers ?? 0) },
          { label: t('skdr.bnpb.hazardLayers'), val: nf(st?.totals.hazard_layers ?? 0) },
          { label: t('skdr.bnpb.activeStatus'), val: st?.totals.active_status || '—' },
          { label: t('skdr.bnpb.source'), val: st?.totals.source || 'BNPB InaRISK GIS' },
        ].map((k) => (
          <TtdkCard key={k.label} variant="bordered" rounded="md" size="md" className="p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              {k.label}
            </div>
            <div className="mt-1 truncate text-xl font-black text-[var(--ttdk-text-icon-primary)]">{k.val}</div>
          </TtdkCard>
        ))}
      </div>

      <section className="skdr-table-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.bnpb.tableTitle')}</h2>
            <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">{t('skdr.bnpb.tableHint')}</p>
          </div>
          <div className="ml-auto w-full max-w-xs">
            <SearchInput value={search} onChange={setSearch} placeholder={t('skdr.ebs.mapSearch')} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.bnpb.colLayer')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.bnpb.colCategory')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.bnpb.colDesc')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.bnpb.colId')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {filteredLayers.map((l) => (
                <TtdkTableRow key={l.key}>
                  <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">{l.label}</TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                      {l.category}
                    </TtdkBadge>
                  </TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">{l.description}</TtdkTableCell>
                  <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {l.layers}
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
              {filteredLayers.length === 0 && (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={4} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                    Tidak ada layer yang cocok.
                  </TtdkTableCell>
                </TtdkTableRow>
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
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                    {l.started_at ? new Date(l.started_at).toLocaleString('id-ID') : '—'}
                  </TtdkTableCell>
                  <TtdkTableCell className="font-mono">{l.trigger}</TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge
                      variant={l.status === 'ok' ? 'success' : l.status === 'running' ? 'warning' : 'danger'}
                      appearance="soft"
                      size="sm"
                      rounded="full"
                    >
                      {l.status}
                    </TtdkBadge>
                    {l.error && <span className="ml-2 text-[var(--ttdk-color-red-600,#d93025)]">{l.error}</span>}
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
