'use client'

import React from 'react'
import { TtdkCard } from '@/components/ui/Satusehat'

type Props = React.HTMLAttributes<HTMLDivElement> & {
  as?: 'div' | 'article' | 'section'
  pad?: 'none' | 'sm' | 'md'
  interactive?: boolean
}

export const cardClass = (pad: Props['pad'] = 'md', interactive = false) =>
  `skdr-card ${pad === 'none' ? '' : pad === 'sm' ? 'p-3' : 'p-4'} ${interactive ? 'transition-colors hover:border-[var(--ttdk-brand-300)]' : ''}`

export default function Card({
  pad = 'md',
  interactive = false,
  className = '',
  children,
  ...rest
}: Props) {
  return (
    <TtdkCard
      variant="bordered"
      rounded="md"
      size={pad === 'sm' ? 'sm' : 'md'}
      hoverable={interactive}
      className={`${pad === 'none' ? '!p-0' : ''} ${className}`.trim()}
      {...(rest as any)}
    >
      {children}
    </TtdkCard>
  )
}
