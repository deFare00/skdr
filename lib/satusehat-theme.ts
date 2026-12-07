'use client'

import type { CSSProperties } from 'react'

/**
 * Official SATUSEHAT Chart & Semantic Color Tokens
 * Backed by @ttdk-design-system/library-react/theme/tokens.css
 */
export const SATUSEHAT_CHART_COLORS = [
  'var(--ttdk-chart-categorical-data-01, #16b3ac)',
  'var(--ttdk-chart-categorical-data-02, #3899fe)',
  'var(--ttdk-chart-categorical-data-03, #f3a11e)',
  'var(--ttdk-chart-categorical-data-04, #9c86f4)',
  'var(--ttdk-chart-categorical-data-05, #f58290)',
  'var(--ttdk-chart-categorical-data-06, #6ec410)',
  'var(--ttdk-chart-categorical-data-07, #16b3e1)',
  'var(--ttdk-chart-categorical-data-08, #f37024)',
  'var(--ttdk-chart-categorical-data-09, #1d57a8)',
  'var(--ttdk-chart-categorical-data-10, #62686f)',
] as const

export const SATUSEHAT_RISK_COLORS = {
  minimal: 'var(--ttdk-chart-risk-01, #e1fbfa)',
  low: 'var(--ttdk-chart-risk-02, #4ce3a5)',
  moderate: 'var(--ttdk-chart-risk-03, #f9d13e)',
  high: 'var(--ttdk-chart-risk-04, #f37024)',
  critical: 'var(--ttdk-chart-risk-05, #ea4335)',
} as const

export const SATUSEHAT_SEMANTIC = {
  brand: 'var(--ttdk-brand-default, #16b3ac)',
  brandStrong: 'var(--ttdk-brand-strong, #128f8a)',
  brandDeep: 'var(--ttdk-brand-700, #0d6b67)',
  brandSubtle: 'var(--ttdk-brand-subtle, #e1fbfa)',
  blue: 'var(--ttdk-color-brand-blue-500, #3899fe)',
  blueStrong: 'var(--ttdk-color-brand-blue-600, #1e81e8)',
  success: 'var(--ttdk-color-green-600, #3fa70b)',
  warning: 'var(--ttdk-color-yellow-700, #f3a11e)',
  danger: 'var(--ttdk-color-red-600, #d93025)',
  textPrimary: 'var(--ttdk-text-icon-primary, #141313)',
  textSecondary: 'var(--ttdk-text-icon-secondary, #62686f)',
  strokeSubtle: 'var(--ttdk-stroke-subtle, #e4e5e7)',
  bgCard: 'var(--ttdk-bg-card, #ffffff)',
  bgSubtle: 'var(--ttdk-bg-base-secondary, #f6f7f8)',
} as const

export const RECHARTS_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: 'var(--ttdk-bg-card, #ffffff)',
  borderColor: 'var(--ttdk-stroke-subtle, #e4e5e7)',
  borderRadius: 'var(--ttdk-radius-sm, 8px)',
  boxShadow: '0 8px 24px -4px rgba(20, 19, 19, 0.08)',
  fontFamily: 'var(--ttdk-font-sans)',
  fontSize: '12px',
  color: 'var(--ttdk-text-icon-primary, #141313)',
}

export const RECHARTS_AXIS_TICK = {
  fontSize: 11,
  fill: '#62686f',
  fontFamily: 'var(--ttdk-font-sans)',
}

export const RECHARTS_GRID_STROKE = '#e4e5e7'

export function resolveSatusehatChartHex(index: number): string {
  const palette = [
    '#16b3ac',
    '#3899fe',
    '#f3a11e',
    '#9c86f4',
    '#f58290',
    '#6ec410',
    '#16b3e1',
    '#f37024',
    '#1d57a8',
    '#62686f',
  ]
  return palette[((index % palette.length) + palette.length) % palette.length]
}
