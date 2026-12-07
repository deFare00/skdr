'use client'

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { ttdkToast as toast } from '@/components/ui/Satusehat'
import PageHeader from '@/components/PageHeader'
import { TableState } from '@/components/master/MasterUi'
import { accessSend, fmtDateTime, type AccessLogRow } from '@/lib/access-api'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import {
  TtdkBadge,
  TtdkButton,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
} from '@/components/ui/Satusehat'

export default function LogAksesPage() {
  const { t } = useTranslation()
  const [rows, setRows] = useState<AccessLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErr(null)
    try {
      setRows((await accessSend<{ data: AccessLogRow[] }>('GET', '/api/v1/access-log?limit=200')).data || [])
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      setErr(m)
      toast.error(m)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Tata Kelola"
        title={t('skdr.access.log.title')}
        subtitle={t('skdr.access.log.subtitle')}
        actions={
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
        }
      />

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.access.log.time')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.users.username')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.log.action')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.log.detail')}</TtdkTableHead>
                <TtdkTableHead>IP</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {rows.map((r) => (
                <TtdkTableRow key={r.id}>
                  <TtdkTableCell className="whitespace-nowrap text-[var(--ttdk-text-icon-secondary)]">
                    {fmtDateTime(r.created_at)}
                  </TtdkTableCell>
                  <TtdkTableCell className="font-mono font-semibold text-[var(--ttdk-text-icon-primary)]">
                    {r.username || '—'}
                  </TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                      {r.action}
                    </TtdkBadge>
                  </TtdkTableCell>
                  <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {Object.entries(r.detail || {})
                      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
                      .join(' · ') || '—'}
                  </TtdkTableCell>
                  <TtdkTableCell className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {r.ip || '—'}
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
            </TtdkTableBody>
          </TtdkTable>
        </div>

        <TableState loading={loading} error={err} empty={rows.length === 0} />
      </div>
    </div>
  )
}
