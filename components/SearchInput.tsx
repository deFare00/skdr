'use client'

import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/LanguageContext'
import { TtdkInput } from '@/components/ui/Satusehat'

export default function SearchInput({
  value,
  onChange,
  placeholder,
  id,
  ariaLabel,
  className = '',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  id?: string
  ariaLabel?: string
  className?: string
}) {
  const { t } = useTranslation()
  const [local, setLocal] = useState(value)

  useEffect(() => {
    setLocal(value)
  }, [value])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (local !== value) onChange(local)
    }, 300)
    return () => clearTimeout(timer)
  }, [local, value, onChange])

  return (
    <TtdkInput
      id={id}
      value={local}
      onChange={(e: any) => setLocal(e?.target?.value ?? '')}
      placeholder={placeholder || `${t('common.search')}...`}
      aria-label={ariaLabel || placeholder || t('common.search')}
      size="sm"
      rounded="md"
      block
      className={className}
      iconLeft={<Search className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
      iconRight={
        local ? (
          <button
            type="button"
            onClick={() => {
              setLocal('')
              onChange('')
            }}
            aria-label="Hapus pencarian"
            className="flex items-center justify-center rounded-full p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : undefined
      }
    />
  )
}
