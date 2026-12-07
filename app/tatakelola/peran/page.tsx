'use client'

import { useState, type FormEvent } from 'react'
import { Lock, Pencil, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import Modal from '@/components/Modal'
import PageHeader from '@/components/PageHeader'
import { FormActions } from '@/components/master/MasterUi'
import { accessSend, ROLES_PATH, useRoles, type AccessRole, type PermissionDef } from '@/lib/access-api'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkCheckbox,
  TtdkInput,
  TtdkText,
  ttdkToast as toast,
} from '@/components/ui/Satusehat'

export default function PeranPage() {
  const { t } = useTranslation()
  const { roles, permissions, loading, error, reload } = useRoles()
  const [editing, setEditing] = useState<AccessRole | null>(null)
  const [open, setOpen] = useState(false)

  const label = (k: string) => permissions.find((p) => p.key === k)?.label || k

  const remove = async (r: AccessRole) => {
    if (!window.confirm(t('skdr.access.roles.confirmDelete', { name: r.name }))) return
    try {
      await accessSend('DELETE', `${ROLES_PATH}/${r.id}`)
      toast.success(t('skdr.access.roles.deleted', { name: r.name }))
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="skdr-page px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Tata Kelola"
        title={t('skdr.access.roles.title')}
        subtitle={t('skdr.access.roles.subtitle')}
        actions={
          <>
            <TtdkButton
              type="button"
              variant="neutral"
              appearance="outline"
              size="sm"
              rounded="md"
              onClick={reload}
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
              onClick={() => {
                setEditing(null)
                setOpen(true)
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('skdr.access.roles.add')}
            </TtdkButton>
          </>
        }
      />

      {error && <TtdkAlert variant="danger" appearance="soft" rounded="md" description={error} />}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((r) => (
          <TtdkCard key={r.id} variant="bordered" rounded="md" size="md" className="flex flex-col justify-between p-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ttdk-brand-strong)]" />
                    <TtdkText as="h3" size="md" weight="bold" style={{ color: 'var(--ttdk-text-icon-primary)' }}>
                      {r.name}
                    </TtdkText>
                    {r.is_system && (
                      <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                        <Lock className="mr-1 h-2.5 w-2.5" />
                        Sistem
                      </TtdkBadge>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ttdk-text-icon-secondary)]">{r.id}</p>
                  {r.description && (
                    <p className="mt-1.5 text-xs text-[var(--ttdk-text-icon-secondary)]">{r.description}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {r.id !== 'admin' && (
                    <TtdkButton
                      type="button"
                      variant="neutral"
                      appearance="ghost"
                      size="sm"
                      rounded="md"
                      iconOnly
                      onClick={() => {
                        setEditing(r)
                        setOpen(true)
                      }}
                      title={t('common.edit')}
                      aria-label={t('skdr.master.editName', { name: r.name })}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </TtdkButton>
                  )}
                  {!r.is_system && (
                    <TtdkButton
                      type="button"
                      variant="danger"
                      appearance="ghost"
                      size="sm"
                      rounded="md"
                      iconOnly
                      onClick={() => remove(r)}
                      title={t('common.delete')}
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </TtdkButton>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.permissions.map((p) => (
                  <TtdkBadge key={p} variant="primary" appearance="soft" size="sm" rounded="full">
                    {label(p)}
                  </TtdkBadge>
                ))}
                {r.permissions.length === 0 && (
                  <span className="text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                    {t('skdr.access.roles.none')}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-4 border-t border-[var(--ttdk-stroke-subtle)] pt-2.5 text-[11px] font-medium text-[var(--ttdk-text-icon-secondary)]">
              {t('skdr.access.roles.userCount', { n: r.user_count })}
            </p>
          </TtdkCard>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        maxW="max-w-2xl"
        title={
          editing
            ? t('skdr.access.roles.editTitle', { name: editing.name })
            : t('skdr.access.roles.addTitle')
        }
      >
        <RoleForm
          key={editing?.id ?? 'new'}
          item={editing}
          permissions={permissions}
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            reload()
          }}
        />
      </Modal>
    </div>
  )
}

function RoleForm({
  item,
  permissions,
  onCancel,
  onSaved,
}: {
  item: AccessRole | null
  permissions: PermissionDef[]
  onCancel: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [f, setF] = useState({
    id: item?.id ?? '',
    name: item?.name ?? '',
    description: item?.description ?? '',
    permissions: item?.permissions ?? ['dashboard_limited'],
  })
  const [saving, setSaving] = useState(false)

  const toggle = (k: string) =>
    setF({
      ...f,
      permissions: f.permissions.includes(k)
        ? f.permissions.filter((x) => x !== k)
        : [...f.permissions, k],
    })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = {
        id: f.id.trim(),
        name: f.name.trim(),
        description: f.description.trim(),
        permissions: f.permissions,
      }
      if (item) await accessSend('PUT', `${ROLES_PATH}/${item.id}`, body)
      else await accessSend('POST', ROLES_PATH, body)
      toast.success(t('skdr.master.saved', { name: body.name }))
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TtdkInput
          label={t('skdr.access.roles.code')}
          required
          block
          size="sm"
          rounded="md"
          disabled={!!item}
          helperText={item ? undefined : t('skdr.access.roles.codeHint')}
          value={f.id}
          onChange={(e: any) => setF({ ...f, id: e?.target?.value ?? '' })}
        />
        <div className="sm:col-span-2">
          <TtdkInput
            label={t('skdr.access.roles.name')}
            required
            block
            size="sm"
            rounded="md"
            value={f.name}
            onChange={(e: any) => setF({ ...f, name: e?.target?.value ?? '' })}
          />
        </div>
      </div>

      <TtdkInput
        label={t('skdr.access.roles.description')}
        block
        size="sm"
        rounded="md"
        value={f.description}
        onChange={(e: any) => setF({ ...f, description: e?.target?.value ?? '' })}
      />

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)]">
          {t('skdr.access.roles.permissions')}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {permissions.map((p) => {
            const checked = f.permissions.includes(p.key)
            return (
              <div
                key={p.key}
                className={`rounded-[var(--ttdk-radius-md)] border p-3 transition ${
                  checked
                    ? 'border-[var(--ttdk-brand-300)] bg-[var(--ttdk-brand-50)]'
                    : 'border-[var(--ttdk-stroke-subtle)] hover:bg-[var(--ttdk-bg-base-secondary)]'
                }`}
              >
                <TtdkCheckbox
                  size="sm"
                  checked={checked}
                  onChange={() => toggle(p.key)}
                  label={p.label}
                  description={p.description}
                />
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
          {t('skdr.access.roles.implies')}
        </p>
      </div>

      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  )
}
