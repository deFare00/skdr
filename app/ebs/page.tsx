'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, PlayCircle, RefreshCw, XCircle } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import SearchInput from '@/components/SearchInput'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import { masterSend } from '@/lib/skdr-master-api'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkCheckbox,
  TtdkSelectbox,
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
  years: string
  status: string
  started_at: string | null
  finished_at: string | null
  fetched: number
  upserted: number
  duration_ms: number | null
  error: string | null
}
interface EbsStatus {
  key_configured: boolean
  running: boolean
  totals: { reports: number; alerts: number; mapped_reports: number }
  logs: SyncLog[]
}
interface Diagnosa {
  id: number
  raw_name: string
  disease_id: number | null
  disease_name: string | null
  report_count: number
}
interface Disease {
  id: number
  code: string
  name: string
}

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${PUBLIC_BASE_PATH}${path}`, { cache: 'no-store' })
  const j = await r.json()
  if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`)
  return j.data as T
}
const nf = (n: number) => n.toLocaleString('id-ID')

export default function EbsSyncPage() {
  const { t } = useTranslation()
  const [st, setSt] = useState<EbsStatus | null>(null)
  const [diags, setDiags] = useState<Diagnosa[]>([])
  const [diseases, setDiseases] = useState<Disease[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [onlyUnmapped, setOnlyUnmapped] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [s, d, m] = await Promise.all([
        get<EbsStatus>('/api/v1/admin/ebs/status'),
        get<Diagnosa[]>('/api/v1/admin/ebs/diagnosa'),
        get<Disease[]>('/api/v1/master/diseases'),
      ])
      setSt(s)
      setDiags(d)
      setDiseases(m)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!st?.running) return
    const h = setInterval(load, 4000)
    return () => clearInterval(h)
  }, [st?.running, load])

  const syncNow = async () => {
    try {
      await masterSend('POST', '/api/v1/admin/ebs/sync', {})
      toast.success(t('skdr.ebs.started'))
      setTimeout(load, 800)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const mapDiag = async (d: Diagnosa, diseaseId: string) => {
    try {
      await masterSend('PUT', `/api/v1/admin/ebs/diagnosa/${d.id}`, {
        disease_id: diseaseId ? Number(diseaseId) : null,
      })
      toast.success(t('skdr.ebs.mapped'))
      load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  const q = search.trim().toLowerCase()
  const shown = diags.filter(
    (d) =>
      (!onlyUnmapped || !d.disease_id) &&
      (!q || d.raw_name.toLowerCase().includes(q) || (d.disease_name || '').toLowerCase().includes(q)),
  )

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Integrasi"
        title={t('skdr.ebs.title')}
        subtitle={t('skdr.ebs.subtitle')}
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
              disabled={!!st?.running || !st?.key_configured}
              loading={!!st?.running}
            >
              <PlayCircle className="mr-1.5 h-4 w-4" />
              {st?.running ? t('skdr.ebs.running') : t('skdr.ebs.syncNow')}
            </TtdkButton>
          </>
        }
      />

      {st && !st.key_configured && (
        <TtdkAlert variant="warning" appearance="soft" rounded="md" description={t('skdr.ebs.noKey')} />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: t('skdr.ebs.reports'), val: nf(st?.totals.reports ?? 0) },
          { label: t('skdr.ebs.alerts'), val: nf(st?.totals.alerts ?? 0) },
          { label: t('skdr.ebs.mappedCount'), val: `${nf(st?.totals.mapped_reports ?? 0)} / ${nf(st?.totals.reports ?? 0)}` },
        ].map((k) => (
          <TtdkCard key={k.label} variant="bordered" rounded="md" size="md" className="p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
              {k.label}
            </div>
            <div className="mt-1 text-2xl font-black text-[var(--ttdk-text-icon-primary)] tabular-nums">{k.val}</div>
          </TtdkCard>
        ))}
      </div>

      <section className="skdr-table-card">
        <div className="flex items-center justify-between border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.ebs.logsTitle')}</h2>
            <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">{t('skdr.ebs.logsHint')}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="sm" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.ebs.colTime')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.ebs.colTrigger')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.ebs.colYears')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.ebs.colFetched')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.ebs.colSaved')}</TtdkTableHead>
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
                  <TtdkTableCell className="font-mono">{l.years}</TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge
                      variant={l.status === 'ok' ? 'success' : l.status === 'running' ? 'warning' : 'danger'}
                      appearance="soft"
                      size="sm"
                      rounded="full"
                    >
                      {l.status === 'ok' ? (
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                      ) : l.status === 'failed' ? (
                        <XCircle className="mr-1 h-3 w-3" />
                      ) : null}
                      {l.status}
                    </TtdkBadge>
                    {l.error && <span className="ml-2 text-[var(--ttdk-color-red-600,#d93025)]">{l.error}</span>}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums">{nf(l.fetched)}</TtdkTableCell>
                  <TtdkTableCell align="right" className="font-semibold text-[var(--ttdk-text-icon-primary)] tabular-nums">
                    {nf(l.upserted)}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                    {l.duration_ms != null ? `${(l.duration_ms / 1000).toFixed(1)}s` : '—'}
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
              {st && st.logs.length === 0 && (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={7} align="center" className="py-8 text-[var(--ttdk-text-icon-secondary)]">
                    {t('skdr.ebs.noLogs')}
                  </TtdkTableCell>
                </TtdkTableRow>
              )}
            </TtdkTableBody>
          </TtdkTable>
        </div>
      </section>

      <section className="skdr-table-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">{t('skdr.ebs.mapTitle')}</h2>
            <p className="text-xs text-[var(--ttdk-text-icon-secondary)]">{t('skdr.ebs.mapHint')}</p>
          </div>
          <div className="ml-auto w-full max-w-xs">
            <SearchInput value={search} onChange={setSearch} placeholder={t('skdr.ebs.mapSearch')} />
          </div>
          <TtdkCheckbox
            size="sm"
            checked={onlyUnmapped}
            onChange={(c) => setOnlyUnmapped(c)}
            label={t('skdr.ebs.onlyUnmapped')}
          />
        </div>

        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.ebs.colDiagnosa')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.ebs.colReports')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.ebs.colMappedDisease')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {shown.map((d) => (
                <TtdkTableRow key={d.id}>
                  <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                    {d.raw_name}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                    {nf(d.report_count)}
                  </TtdkTableCell>
                  <TtdkTableCell>
                    <div className="max-w-xs">
                      <TtdkSelectbox
                        size="sm"
                        rounded="md"
                        searchable
                        clearable
                        placeholder={t('skdr.ebs.unmapped')}
                        value={d.disease_id ? String(d.disease_id) : ''}
                        options={[
                          { value: '', label: t('skdr.ebs.unmapped') },
                          ...diseases.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` })),
                        ]}
                        onChange={(v) => mapDiag(d, String(v ?? ''))}
                      />
                    </div>
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
            </TtdkTableBody>
          </TtdkTable>
        </div>
      </section>
    </div>
  )
}
