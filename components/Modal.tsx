'use client'

import React from 'react'
import { TtdkModal, TtdkText } from '@/components/ui/Satusehat'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: React.ReactNode
  subtitle?: string
  wide?: boolean
  maxW?: string
  maxWidth?: string
  children: React.ReactNode
  footer?: React.ReactNode
}

function resolveModalSize(wide?: boolean, maxW?: string): 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' {
  if (maxW?.includes('7xl') || maxW?.includes('6xl')) return '5xl'
  if (maxW?.includes('5xl')) return '4xl'
  if (maxW?.includes('4xl')) return '3xl'
  if (maxW?.includes('3xl') || maxW?.includes('2xl')) return '2xl'
  if (wide || maxW?.includes('xl')) return 'xl'
  return 'lg'
}

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  wide,
  maxW,
  maxWidth,
  children,
  footer,
}: ModalProps) {
  return (
    <TtdkModal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
      onClose={onClose}
      size={resolveModalSize(wide, maxW || maxWidth)}
      dismissible
      scrollable
      title={typeof title === 'string' ? title : undefined}
      description={subtitle}
      header={
        typeof title !== 'string' ? (
          <div>
            <div className="text-base font-bold text-[var(--ttdk-text-icon-primary)]">{title}</div>
            {subtitle && (
              <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                {subtitle}
              </TtdkText>
            )}
          </div>
        ) : undefined
      }
      footer={footer}
      contentClass="z-[70]"
      overlayClass="z-[65]"
    >
      <div className="space-y-4">{children}</div>
    </TtdkModal>
  )
}
