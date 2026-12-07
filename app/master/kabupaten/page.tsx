'use client'

import { useEffect, useState } from 'react'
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
import { fetchProvinces, type MasterProvince } from '@/lib/skdr-api'
import {
  MASTER_PATHS,
  masterSend,
  setMasterStatus,
  useMasterList,
  type AdminKabkota,
} from '@/lib/skdr-master-api'
import {
  TtdkBadge,
  TtdkCheckbox,
  TtdkInput,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
} from '@/components/ui/Satusehat'

export default function MasterKabupatenPage() {
  const { t } = useTranslation()
  const [provs, setProvs] = useState<MasterProvince[]>([])
  const [provId, setProvId] = useState('')
  const [kind, setKind] = useState('')
  const list = useMasterList<AdminKabkota>(MASTER_PATHS.kabkota, {
    province_id: provId || undefined,
    kind: kind || undefined,
  })
  const [editing, setEditing] = useState<AdminKabkota | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    fetchProvinces().then(setProvs).catch(() => {})
  }, [])

  const toggle = async (k: AdminKabkota) => {
    const msg = k.is_active
      ? t('skdr.master.confirmDeactivate', { name: k.name })
      : t('skdr.master.confirmActivate', { name: k.name })
    if (!window.confirm(msg)) return
    try {
      await setMasterStatus(MASTER_PATHS.kabkota, k.id, !k.is_active)
      toast.success(
        k.is_active
          ? t('skdr.master.deactivated', { name: k.name })
          : t('skdr.master.activated', { name: k.name }),
      )
      list.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <MasterHeader
        title={t('skdr.master.kab.title')}
        subtitle={t('skdr.master.kab.subtitle')}
        loading={list.loading}
        onRefresh={list.reload}
        onAdd={() => {
          setEditing(null)
          setOpen(true)
        }}
        addLabel={t('skdr.master.kab.add')}
      />

      <MasterToolbar
        search={list.search}
        setSearch={list.setSearch}
        placeholder={t('skdr.master.kab.search')}
        status={list.status}
        setStatus={list.setStatus}
        total={list.total}
      >
        <div className="w-48">
          <TtdkSelectbox
            size="sm"
            rounded="md"
            searchable
            clearable
            placeholder={t('skdr.master.allProvinces')}
            value={provId}
            options={[
              { value: '', label: t('skdr.master.allProvinces') },
              ...provs.map((p) => ({ value: String(p.id), label: p.name })),
            ]}
            onChange={(v) => setProvId(String(v ?? ''))}
          />
        </div>
        <div className="w-36">
          <TtdkSelectbox
            size="sm"
            rounded="md"
            clearable
            placeholder={t('skdr.master.kab.allKinds')}
            value={kind}
            options={[
              { value: '', label: t('skdr.master.kab.allKinds') },
              { value: 'kabupaten', label: 'Kabupaten' },
              { value: 'kota', label: 'Kota' },
            ]}
            onChange={(v) => setKind(String(v ?? ''))}
          />
        </div>
      </MasterToolbar>

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.master.code')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.kab.name')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.kab.kind')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.master.province')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.coordinates')}</TtdkTableHead>
                <TtdkTableHead align="center">{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.actions')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {list.data.map((k) => (
                <TtdkTableRow key={k.id}>
                  <TtdkTableCell className="font-mono font-bold text-[var(--ttdk-text-icon-primary)]">
                    {k.kemendagri_code || k.code}
                  </TtdkTableCell>
                  <TtdkTableCell className="font-semibold text-[var(--ttdk-text-icon-primary)]">
                    {k.name}
                  </TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
                      {k.kind === 'kota' ? 'Kota' : 'Kabupaten'}
                    </TtdkBadge>
                  </TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                    {k.province_name}
                  </TtdkTableCell>
                  <TtdkTableCell align="right" className="font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {k.latitude.toFixed(3)}, {k.longitude.toFixed(3)}
                  </TtdkTableCell>
                  <TtdkTableCell align="center">
                    <StatusBadge active={k.is_active} />
                  </TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1.5">
                      <EditButton
                        onClick={() => {
                          setEditing(k)
                          setOpen(true)
                        }}
                        label={t('skdr.master.editName', { name: k.name })}
                      />
                      <StatusToggle active={k.is_active} onToggle={() => toggle(k)} name={k.name} />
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

      <KabModal
        open={open}
        item={editing}
        provs={provs}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false)
          list.reload()
        }}
      />
    </div>
  )
}

function KabModal({
  open,
  item,
  provs,
  onClose,
  onSaved,
}: {
  open: boolean
  item: AdminKabkota | null
  provs: MasterProvince[]
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [f, setF] = useState({
    province_id: '',
    code: '',
    kemendagri_code: '',
    name: '',
    kind: 'kabupaten',
    lat: '',
    lon: '',
    is_active: true,
  })
  const [saving, setSaving] = useState(false)
  const [prevKey, setPrevKey] = useState('')
  const key = `${open}:${item?.id ?? 'new'}`

  if (key !== prevKey) {
    setPrevKey(key)
    setF({
      province_id: item ? String(item.province_id) : '',
      code: item?.code || '',
      kemendagri_code: item?.kemendagri_code || '',
      name: item?.name || '',
      kind: item?.kind || 'kabupaten',
      lat: item ? String(item.latitude) : '',
      lon: item ? String(item.longitude) : '',
      is_active: item ? item.is_active : true,
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.province_id || !f.name.trim() || !f.lat.trim() || !f.lon.trim()) {
      toast.error(t('skdr.master.requiredFields'))
      return
    }
    const lat = Number(f.lat)
    const lon = Number(f.lon)
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      toast.error(t('skdr.master.invalidCoords'))
      return
    }
    const kem = f.kemendagri_code.trim() || f.code.trim()
    const body = {
      province_id: Number(f.province_id),
      code: f.code.trim() || kem,
      kemendagri_code: kem || undefined,
      name: f.name.trim(),
      kind: f.kind,
      latitude: lat,
      longitude: lon,
      is_active: f.is_active,
    }
    setSaving(true)
    try {
      await masterSend(item ? 'PUT' : 'POST', item ? `${MASTER_PATHS.kabkota}/${item.id}` : MASTER_PATHS.kabkota, body)
      toast.success(t('skdr.master.saved', { name: body.name }))
      onSaved()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? t('skdr.master.kab.edit') : t('skdr.master.kab.add')} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TtdkSelectbox
            label={t('skdr.master.province')}
            required
            block
            searchable
            size="sm"
            rounded="md"
            placeholder="Pilih provinsi"
            value={f.province_id}
            options={provs.map((p) => ({ value: String(p.id), label: p.name }))}
            onChange={(v) => setF({ ...f, province_id: String(v ?? '') })}
          />
          <TtdkSelectbox
            label={t('skdr.master.kab.kind')}
            required
            block
            size="sm"
            rounded="md"
            value={f.kind}
            options={[
              { value: 'kabupaten', label: 'Kabupaten' },
              { value: 'kota', label: 'Kota' },
            ]}
            onChange={(v) => setF({ ...f, kind: String(v ?? 'kabupaten') })}
          />
          <TtdkInput
            label={t('skdr.master.kab.name')}
            required
            block
            size="sm"
            rounded="md"
            placeholder="Kota Surabaya"
            value={f.name}
            onChange={(e: any) => setF({ ...f, name: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.kab.kemendagri')}
            block
            size="sm"
            rounded="md"
            placeholder="35.78"
            value={f.kemendagri_code}
            onChange={(e: any) => setF({ ...f, kemendagri_code: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.latitude')}
            required
            block
            size="sm"
            rounded="md"
            placeholder="-7.2575"
            value={f.lat}
            onChange={(e: any) => setF({ ...f, lat: e?.target?.value ?? '' })}
          />
          <TtdkInput
            label={t('skdr.master.longitude')}
            required
            block
            size="sm"
            rounded="md"
            placeholder="112.7521"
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
