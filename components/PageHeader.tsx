'use client'

import React from 'react'
import { TtdkText } from '@/components/ui/Satusehat'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  subtitle?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
  wideActions?: boolean
}

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  meta,
  actions,
  wideActions = false,
}: PageHeaderProps) {
  return (
    <header
      className={
        wideActions
          ? 'skdr-section-head flex flex-col gap-3.5 2xl:flex-row 2xl:items-start 2xl:justify-between 2xl:gap-6'
          : 'skdr-section-head flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-5'
      }
      data-testid="page-header"
    >
      <div className="min-w-0 flex-1">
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
        <div
          className={
            wideActions
              ? 'flex w-full shrink-0 items-center 2xl:w-auto 2xl:justify-end'
              : 'flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end'
          }
        >
          {actions}
        </div>
      )}
    </header>
  )
}
