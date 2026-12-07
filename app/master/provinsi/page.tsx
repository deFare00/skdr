'use client'

import { useState } from 'react'
import { ttdkToast as toast } from '@/components/ui/Satusehat'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import {
  EditButton,
  Field,
  FormActions,
  MasterHeader,
  MasterToolbar,
  StatusBadge,
  StatusToggle,
  TableState,
} from '@/components/master/MasterUi'
import {
  MASTER_PATHS,
  masterSend,
  setMasterStatus,
  useMasterList,
  type AdminProvince,
} from '@/lib/skdr-master-api'
import {
  TtdkCheckbox,
  TtdkInput,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
} from '@/components/ui/Satusehat'

export default function MasterProvinsiPage() {
  const { t } = useTranslation()
  const list = useMasterList<AdminProvince>(MASTER_PATHS.provinces)
  const [editing, setEditing] = useState<AdminProvince | null>(null)
  const [open, setOpen] = useState(false)

  const toggle = async (p: AdminProvince) => {
    const msg = p.is_active
      ? t('skdr.master.confirmDeactivate', { name: p.name })
      : t('skdr.master.confirmActivate', { name: p.name })
    if (!window.confirm(msg)) return
    try {
      await setMasterStatus(MASTER_PATHS.provinces, p.id, !p.is_active)
      toast.success(
        p.is_active
          ? t('skdr.master.deactivated', { name: p.name })
          : t('skdr.master.activated', { name: p.name }),
      )
      list.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <MasterHeader
        title={t('skdr.master.prov.title')}
        subtitle={t('skdr.master.prov.subtitle')}
        loading={list.loading}
        onRefresh={list.reload}
        onAdd={() => {
          setEditing(null)
          setOpen(true)
        }}
        addLabel={t('skdr.master.prov.add')}
      />

      <MasterToolbar
        search={list.search}
        setSearch={list.setSearch}
        placeholder={t('skdr.master.prov.search')}
        status={list.status}
        setStatus={list.setStatus}
        total={list.total}
      />

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.master.code')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.prov.name')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.prov.kabkotaCount')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.coordinates')}</TtdkTableHead>
                <TtdkTableHead align="center">{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.actions')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {list.data.map((p) => (
                <TtdkTableRow key={p.id}>
                  <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-text-icon-primary)]">
                    {p.code}
                  </TtdkTableCell>
                  <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                    {p.name}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                    {p.kabkota_count}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {p.latitude != null && p.longitude != null
                      ? `${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}`
                      : '—'}
                  </TtdkTableCell>
                  <TtdkTableCell align="center">
                    <StatusBadge active={p.is_active} />
                  </TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1.5">
                      <EditButton
                        onClick={() => {
                          setEditing(p)
                          setOpen(true)
                        }}
                        label={t('skdr.master.editName', { name: p.name })}
                      />
                      <StatusToggle active={p.is_active} onToggle={() => toggle(p)} name={p.name} />
                    </div>
                  </TtdkTableCell>
                </TtdkTableRow>
              ))}
            </TtdkTableBody>
          </TtdkTable>
        </div>

        <TableState loading={list.loading} error={list.error} empty={list.data.length === 0} />

        <div className="px-4 pb-3">
          <Pagination
            page={list.page}
            totalPages={list.totalPages}
            total={list.total}
            perPage={list.perPage}
            onPage={list.setPage}
            onPerPage={list.setPerPage}
          />
        </div>
      </div>

      <ProvModal
        open={open}
        item={editing}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false)
          list.reload()
        }}
      />
    </div>
  )
}

function ProvModal({
  open,
  item,
  onClose,
  onSaved,
}: {
  open: boolean
  item: AdminProvince | null
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [f, setF] = useState({ code: '', name: '', lat: '', lon: '', is_active: true })
  const [saving, setSaving] = useState(false)
  const [prevKey, setPrevKey] = useState('')
  const key = `${open}:${item?.id ?? 'new'}`

  if (key !== prevKey) {
    setPrevKey(key)
    setF({
      code: item?.code || '',
      name: item?.name || '',
      lat: item?.latitude != null ? String(item.latitude) : '',
      lon: item?.longitude != null ? String(item.longitude) : '',
      is_active: item ? item.is_active : true,
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.code.trim() || !f.name.trim()) {
      toast.error(t('skdr.master.requiredFields'))
      return
    }
    const body = {
      code: f.code.trim(),
      name: f.name.trim(),
      latitude: f.lat.trim() === '' ? null : Number(f.lat),
      longitude: f.lon.trim() === '' ? null : Number(f.lon),
      is_active: f.is_active,
    }
    if ((f.lat.trim() && Number.isNaN(body.latitude)) || (f.lon.trim() && Number.isNaN(body.longitude))) {
      toast.error(t('skdr.master.invalidCoords'))
      return
    }
    setSaving(true)
    try {
      await masterSend(item ? 'PUT' : 'POST', item ? `${MASTER_PATHS.provinces}/${item.id}` : MASTER_PATHS.provinces, body)
      toast.success(t('skdr.master.saved', { name: body.name }))
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? t('skdr.master.prov.edit') : t('skdr.master.prov.add')}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TtdkInput
            label={t('skdr.master.prov.code')}
            required
            block
            size="sm"
            rounded="md"
            maxLength={10}
            placeholder="31"
            helperText="Kode Kemendagri 2 digit"
            value={f.code}
            onChange={(e: any) => setF({ ...f, code: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.prov.name')}
            required
            block
            size="sm"
            rounded="md"
            placeholder="DKI Jakarta"
            value={f.name}
            onChange={(e: any) => setF({ ...f, name: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.latitude')}
            block
            size="sm"
            rounded="md"
            placeholder="-6.2088"
            value={f.lat}
            onChange={(e: any) => setF({ ...f, lat: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.longitude')}
            block
            size="sm"
            rounded="md"
            placeholder="106.8456"
            value={f.lon}
            onChange={(e: any) => setF({ ...f, lon: e?.target?.value ?? '' })}
          />
        </div>
        {item && (
          <Field label={t('skdr.master.status')}>
            <TtdkCheckbox
              size="sm"
              checked={f.is_active}
              onChange={(checked) => setF({ ...f, is_active: checked })}
              label={t('skdr.master.active')}
            />
          </Field>
        )}
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  )
}
