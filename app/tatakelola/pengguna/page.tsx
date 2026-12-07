'use client'

import { useState, type FormEvent } from 'react'
import { ttdkToast as toast } from '@/components/ui/Satusehat'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import { useAuth } from '@/lib/skdr-auth'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import {
  accessSend,
  fmtDateTime,
  useRoles,
  USERS_PATH,
  type AccessRole,
  type AccessUser,
} from '@/lib/access-api'
import { useMasterList } from '@/lib/skdr-master-api'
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
  TtdkAlert,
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

export default function PenggunaPage() {
  const { t } = useTranslation()
  const { user: me } = useAuth()
  const { roles } = useRoles()
  const [role, setRole] = useState('')
  const list = useMasterList<AccessUser>(USERS_PATH, { role: role || undefined })
  const [editing, setEditing] = useState<AccessUser | null>(null)
  const [open, setOpen] = useState(false)

  const toggle = async (u: AccessUser) => {
    const msg = u.is_active
      ? t('skdr.master.confirmDeactivate', { name: u.username })
      : t('skdr.master.confirmActivate', { name: u.username })
    if (!window.confirm(msg)) return
    try {
      await accessSend('PATCH', `${USERS_PATH}/${u.id}/status`, { is_active: !u.is_active })
      toast.success(
        u.is_active
          ? t('skdr.master.deactivated', { name: u.username })
          : t('skdr.master.activated', { name: u.username }),
      )
      list.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <MasterHeader
        title={t('skdr.access.users.title')}
        subtitle={t('skdr.access.users.subtitle')}
        loading={list.loading}
        onRefresh={list.reload}
        onAdd={() => {
          setEditing(null)
          setOpen(true)
        }}
        addLabel={t('skdr.access.users.add')}
      />

      <MasterToolbar
        search={list.search}
        setSearch={list.setSearch}
        placeholder={t('skdr.access.users.search')}
        status={list.status}
        setStatus={list.setStatus}
        total={list.total}
      >
        <div className="w-48">
          <TtdkSelectbox
            size="sm"
            rounded="md"
            clearable
            placeholder={t('skdr.master.statusAll')}
            value={role}
            options={[
              { value: '', label: t('skdr.master.statusAll') },
              ...roles.map((r) => ({ value: r.id, label: r.name })),
            ]}
            onChange={(v) => setRole(String(v ?? ''))}
          />
        </div>
      </MasterToolbar>

      <div className="skdr-table-card">
        <div className="overflow-x-auto">
          <TtdkTable variant="default" size="md" hoverable>
            <TtdkTableHeader>
              <TtdkTableRow>
                <TtdkTableHead>{t('skdr.access.users.username')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.users.fullName')}</TtdkTableHead>
                <TtdkTableHead>Email</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.users.role')}</TtdkTableHead>
                <TtdkTableHead>{t('skdr.access.users.lastLogin')}</TtdkTableHead>
                <TtdkTableHead align="center">{t('skdr.master.status')}</TtdkTableHead>
                <TtdkTableHead align="right">{t('skdr.master.actions')}</TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {list.data.map((u) => (
                <TtdkTableRow key={u.id}>
                  <TtdkTableCell>
                    <div className="flex items-center gap-2 font-mono font-semibold text-[var(--ttdk-text-icon-primary)]">
                      <span>{u.username}</span>
                      {me?.id === u.id && (
                        <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                          {t('skdr.access.users.you')}
                        </TtdkBadge>
                      )}
                    </div>
                  </TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-primary)]">{u.full_name || '—'}</TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">{u.email || '—'}</TtdkTableCell>
                  <TtdkTableCell>
                    <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                      {u.role_name}
                    </TtdkBadge>
                  </TtdkTableCell>
                  <TtdkTableCell className="text-[var(--ttdk-text-icon-secondary)]">
                    {fmtDateTime(u.last_login_at)}
                  </TtdkTableCell>
                  <TtdkTableCell align="center">
                    <StatusBadge active={u.is_active} />
                  </TtdkTableCell>
                  <TtdkTableCell align="right">
                    <div className="inline-flex items-center gap-1.5">
                      <EditButton
                        onClick={() => {
                          setEditing(u)
                          setOpen(true)
                        }}
                        label={t('skdr.master.editName', { name: u.username })}
                      />
                      {me?.id !== u.id && (
                        <StatusToggle active={u.is_active} onToggle={() => toggle(u)} name={u.username} />
                      )}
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        maxW="max-w-2xl"
        title={
          editing
            ? t('skdr.access.users.editTitle', { name: editing.username })
            : t('skdr.access.users.addTitle')
        }
      >
        <UserForm
          key={editing?.id ?? 'new'}
          item={editing}
          roles={roles}
          self={me?.id === editing?.id}
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            list.reload()
          }}
        />
      </Modal>
    </div>
  )
}

function UserForm({
  item,
  roles,
  self,
  onCancel,
  onSaved,
}: {
  item: AccessUser | null
  roles: AccessRole[]
  self: boolean
  onCancel: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [f, setF] = useState({
    username: item?.username ?? '',
    full_name: item?.full_name ?? '',
    email: item?.email ?? '',
    role: item?.role ?? (roles.find((r) => r.id === 'viewer')?.id || roles[0]?.id || ''),
    password: '',
    confirm: '',
    is_active: item?.is_active ?? true,
  })
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!item && !f.password) return toast.error(t('skdr.access.users.passwordRequired'))
    if (f.password && f.password !== f.confirm) return toast.error(t('skdr.auth.passwordMismatch'))
    setSaving(true)
    try {
      const body = {
        username: f.username.trim(),
        full_name: f.full_name.trim(),
        email: f.email.trim(),
        role: f.role,
        is_active: f.is_active,
        password: f.password || undefined,
      }
      if (item) await accessSend('PUT', `${USERS_PATH}/${item.id}`, body)
      else await accessSend('POST', USERS_PATH, body)
      toast.success(t('skdr.master.saved', { name: body.username || item?.username || '' }))
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const selected = roles.find((r) => r.id === f.role)

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TtdkInput
          label={t('skdr.access.users.username')}
          required
          block
          size="sm"
          rounded="md"
          disabled={!!item}
          value={f.username}
          onChange={(e: any) => setF({ ...f, username: e?.target?.value ?? '' })}
        />
        <TtdkInput
          label={t('skdr.access.users.fullName')}
          block
          size="sm"
          rounded="md"
          value={f.full_name}
          onChange={(e: any) => setF({ ...f, full_name: e?.target?.value ?? '' })}
        />
        <TtdkInput
          label="Email"
          type="email"
          block
          size="sm"
          rounded="md"
          value={f.email}
          onChange={(e: any) => setF({ ...f, email: e?.target?.value ?? '' })}
        />
        <TtdkSelectbox
          label={t('skdr.access.users.role')}
          required
          block
          size="sm"
          rounded="md"
          disabled={self}
          value={f.role}
          options={roles.map((r) => ({ value: r.id, label: r.name }))}
          onChange={(v) => setF({ ...f, role: String(v ?? '') })}
        />
        <TtdkInput
          label={item ? t('skdr.access.users.resetPassword') : t('skdr.auth.password')}
          type="password"
          required={!item}
          block
          size="sm"
          rounded="md"
          placeholder={item ? 'Kosongkan jika tidak diganti' : 'Minimal 8 karakter'}
          value={f.password}
          onChange={(e: any) => setF({ ...f, password: e?.target?.value ?? '' })}
        />
        <TtdkInput
          label={t('skdr.auth.confirmPassword')}
          type="password"
          required={!item || !!f.password}
          block
          size="sm"
          rounded="md"
          value={f.confirm}
          onChange={(e: any) => setF({ ...f, confirm: e?.target?.value ?? '' })}
        />
      </div>

      {selected?.description && (
        <TtdkAlert
          variant="info"
          appearance="soft"
          rounded="md"
          title={`Hak Akses Peran: ${selected.name}`}
          description={`${selected.description} (${selected.permissions.join(', ')})`}
        />
      )}

      {item && !self && (
        <Field label={t('skdr.master.status')}>
          <TtdkCheckbox
            size="sm"
            checked={f.is_active}
            onChange={(checked) => setF({ ...f, is_active: checked })}
            label={t('skdr.master.active')}
          />
        </Field>
      )}

      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  )
}
