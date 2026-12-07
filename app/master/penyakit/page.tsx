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
  type AdminDisease,
} from '@/lib/skdr-master-api'
import {
  TtdkBadge,
  TtdkCheckbox,
  TtdkInput,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkTextarea,
} from '@/components/ui/Satusehat'

export default function MasterPenyakitPage() {
  const { t } = useTranslation()
  const list = useMasterList<AdminDisease>(MASTER_PATHS.diseases)
  const [editing, setEditing] = useState<AdminDisease | null>(null)
  const [open, setOpen] = useState(false)

  const toggle = async (d: AdminDisease) => {
    const msg = d.is_active
      ? t('skdr.master.confirmDeactivate', { name: d.name })
      : t('skdr.master.confirmActivate', { name: d.name })
    if (!window.confirm(msg)) return
    try {
      await setMasterStatus(MASTER_PATHS.diseases, d.id, !d.is_active)
      toast.success(
        d.is_active
          ? t('skdr.master.deactivated', { name: d.name })
          : t('skdr.master.activated', { name: d.name }),
      )
      list.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <MasterHeader
        title={t('skdr.master.dis.title')}
        subtitle={t('skdr.master.dis.subtitle')}
        loading={list.loading}
        onRefresh={list.reload}
        onAdd={() => {
          setEditing(null)
          setOpen(true)
        }}
        addLabel={t('skdr.master.dis.add')}
      />

      <MasterToolbar
        search={list.search}
        setSearch={list.setSearch}
        placeholder={t('skdr.master.dis.search')}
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
                <TtdkTableHead>{t('skdr.master.dis.name')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.dis.category')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.dis.aliases')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.dis.reports')}</TtdkTableHead>
                <TtdkTableHead align="center">{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.actions')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {list.data.map((d) => (
                <TtdkTableRow key={d.id}>
                  <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-text-icon-primary)]">
                    {d.code}
                  </TtdkTableCell>
                  <TtdkTableCell>
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[var(--ttdk-text-icon-primary)]">
                      <span>{d.name}</span>
                      {d.is_zoonotic && (
                        <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
                          Zoonosis
                        </TtdkBadge>
                      )}
                    </div>
                    {d.english_name && (
                      <div className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">{d.english_name}</div>
                    )}
                  </TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                    {d.category || '—'}
                  </TtdkTableCell>
                  <TtdkTableCell className="max-w-xs truncate text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {d.aliases_id.join(', ') || '—'}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="tabular-nums text-[var(--ttdk-text-icon-secondary)]">
                    {d.report_count.toLocaleString('id-ID')}
                  </TtdkTableCell>
                  <TtdkTableCell align="center">
                    <StatusBadge active={d.is_active} />
                  </TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1.5">
                      <EditButton
                        onClick={() => {
                          setEditing(d)
                          setOpen(true)
                        }}
                        label={t('skdr.master.editName', { name: d.name })}
                      />
                      <StatusToggle active={d.is_active} onToggle={() => toggle(d)} name={d.name} />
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

      <DisModal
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

function DisModal({
  open,
  item,
  onClose,
  onSaved,
}: {
  open: boolean
  item: AdminDisease | null
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [f, setF] = useState({
    code: '',
    name: '',
    english_name: '',
    category: '',
    is_zoonotic: true,
    description: '',
    aliases: '',
    is_active: true,
  })
  const [saving, setSaving] = useState(false)
  const [prevKey, setPrevKey] = useState('')
  const key = `${open}:${item?.id ?? 'new'}`

  if (key !== prevKey) {
    setPrevKey(key)
    setF({
      code: item?.code || '',
      name: item?.name || '',
      english_name: item?.english_name || '',
      category: item?.category || '',
      is_zoonotic: item ? item.is_zoonotic : true,
      description: item?.description || '',
      aliases: item?.aliases_id?.join(', ') || '',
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
      code: f.code.trim().toUpperCase(),
      name: f.name.trim(),
      english_name: f.english_name.trim() || null,
      category: f.category.trim() || null,
      is_zoonotic: f.is_zoonotic,
      description: f.description.trim() || null,
      aliases_id: f.aliases
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      is_active: f.is_active,
    }
    setSaving(true)
    try {
      await masterSend(item ? 'PUT' : 'POST', item ? `${MASTER_PATHS.diseases}/${item.id}` : MASTER_PATHS.diseases, body)
      toast.success(t('skdr.master.saved', { name: body.name }))
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? t('skdr.master.dis.edit') : t('skdr.master.dis.add')} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TtdkInput
            label={t('skdr.master.dis.code')}
            required
            block
            size="sm"
            rounded="md"
            maxLength={32}
            placeholder="ANTHRAX"
            value={f.code}
            onChange={(e: any) => setF({ ...f, code: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.dis.name')}
            required
            block
            size="sm"
            rounded="md"
            placeholder="Antraks"
            value={f.name}
            onChange={(e: any) => setF({ ...f, name: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.dis.english')}
            block
            size="sm"
            rounded="md"
            placeholder="Anthrax"
            value={f.english_name}
            onChange={(e: any) => setF({ ...f, english_name: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.dis.category')}
            block
            size="sm"
            rounded="md"
            placeholder="Zoonosis / Bakterial"
            value={f.category}
            onChange={(e: any) => setF({ ...f, category: e?.target?.value ?? '' })}
          />
        </div>

        <TtdkInput
          label={t('skdr.master.dis.aliases')}
          block
          size="sm"
          rounded="md"
          placeholder="antraks, anthrax, antraks kulit"
          helperText={t('skdr.master.dis.aliasesHint')}
          value={f.aliases}
          onChange={(e: any) => setF({ ...f, aliases: e?.target?.value ?? '' })}
        />

        <TtdkTextarea
          label={t('skdr.master.dis.description')}
          rows={2}
          block
          size="sm"
          rounded="md"
          value={f.description}
          onChange={(e: any) => setF({ ...f, description: e?.target?.value ?? '' })}
        />

        <div className="flex flex-wrap items-center gap-6">
          <Field label="Zoonosis">
            <TtdkCheckbox
              size="sm"
              checked={f.is_zoonotic}
              onChange={(checked) => setF({ ...f, is_zoonotic: checked })}
              label={t('skdr.master.dis.isZoonotic')}
            />
          </Field>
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
        </div>

        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  )
}
