'use client'

import React from 'react'
import { TtdkText } from '@/components/ui/Satusehat'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  subtitle?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
}

export default function PageHeader({ eyebrow, title, subtitle, meta, actions }: PageHeaderProps) {
  return (
    <header
      className="skdr-section-head grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6"
      data-testid="page-header"
    >
      <div className="min-w-0 lg:col-span-8">
        {eyebrow && (
          <p className="skdr-section-eyebrow mb-1" data-testid="page-eyebrow">
            {eyebrow}
          </p>
        )}
        <TtdkText as="h1" weight="bold" className="skdr-section-title">
          {title}
        </TtdkText>
        {subtitle && <div className="skdr-section-desc">{subtitle}</div>}
        {meta && <div className="mt-2">{meta}</div>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
          {actions}
        </div>
      )}
    </header>
  )
}
