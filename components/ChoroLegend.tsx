'use client'

import type { ChoroClass } from '@/lib/choropleth-classes'

export default function ChoroLegend({ classes, label }: { classes: ChoroClass[]; label: string }) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[var(--ttdk-text-icon-secondary)]"
      data-testid="choro-legend"
    >
      <span>{label}:</span>
      {classes.map((c) => (
        <span key={c.label} className="flex items-center gap-1">
          <span
            className="h-3 w-5 rounded-[3px] border border-[var(--ttdk-stroke-divider)]"
            style={{ background: c.color }}
          />
          <span className="tabular-nums text-[var(--ttdk-text-icon-primary)]">{c.label}</span>
        </span>
      ))}
    </div>
  )
}
