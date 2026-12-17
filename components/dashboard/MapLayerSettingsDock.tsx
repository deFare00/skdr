'use client'

import React from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Flame,
  Layers,
  Map as MapIcon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wind,
} from 'lucide-react'
import { TtdkBadge, TtdkButton, TtdkCheckbox } from '@/components/ui/Satusehat'
import {
  BNPB_LAYER_DEFS,
  MAP_LAYER_PRESETS,
  countActiveExternalLayers,
  type BaseMapKind,
  type BnpbLayerKey,
  type ExternalLayerStatuses,
  type LayerRuntimeStatus,
  type MapLayerConfig,
} from '@/lib/map-layer-settings'

const BASEMAP_OPTIONS: Array<{ key: BaseMapKind; label: string; hint: string }> = [
  { key: 'light', label: 'SATUSEHAT Light', hint: 'Peta terang bersih' },
  { key: 'osm', label: 'OSM Standar', hint: 'Jalan & wilayah' },
  { key: 'satellite', label: 'Citra Satelit', hint: 'Esri Imagery' },
  { key: 'none', label: 'Tanpa Peta', hint: 'Fokus data saja' },
]

function StatusPill({
  active,
  status,
  unit = '',
}: {
  active: boolean
  status: LayerRuntimeStatus
  unit?: string
}) {
  if (!active) return null
  if (status.state === 'loading') {
    return (
      <TtdkBadge variant="info" appearance="soft" size="sm" rounded="full">
        Memuat…
      </TtdkBadge>
    )
  }
  if (status.state === 'live') {
    return (
      <TtdkBadge variant="success" appearance="soft" size="sm" rounded="full" dot>
        Live{status.count !== undefined ? ` · ${status.count}${unit}` : ''}
      </TtdkBadge>
    )
  }
  if (status.state === 'fallback') {
    return (
      <TtdkBadge variant="warning" appearance="soft" size="sm" rounded="full">
        Estimasi{status.count !== undefined ? ` · ${status.count}${unit}` : ''}
      </TtdkBadge>
    )
  }
  if (status.state === 'error') {
    return (
      <TtdkBadge variant="danger" appearance="soft" size="sm" rounded="full">
        Offline
      </TtdkBadge>
    )
  }
  return null
}

export interface MapLayerSettingsDockProps {
  open: boolean
  onToggleOpen: () => void
  config: MapLayerConfig
  onChange: (next: MapLayerConfig) => void
  statuses: ExternalLayerStatuses
  primaryLayerLabel?: string
  showBoundaryToggle?: boolean
}

export default function MapLayerSettingsDock({
  open,
  onToggleOpen,
  config,
  onChange,
  statuses,
  primaryLayerLabel = 'Lapisan Data SKDR',
  showBoundaryToggle = true,
}: MapLayerSettingsDockProps) {
  const activeCount = countActiveExternalLayers(config)

  const toggleBnpb = (key: BnpbLayerKey, checked: boolean) => {
    onChange({
      ...config,
      bnpb: { ...config.bnpb, [key]: checked },
    })
  }

  if (!open) {
    return (
      <aside
        className="flex h-full w-11 shrink-0 flex-col items-center justify-between border-l border-[#e4e5e7] bg-[#f7f8f9] py-2.5"
        aria-label="Panel Pengaturan Peta tertutup"
        data-testid="map-layer-dock-collapsed"
      >
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onToggleOpen}
            title="Buka Pengaturan Peta"
            aria-label="Buka Pengaturan Peta"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e5e7] bg-white text-[#0d6b67] shadow-2xs transition hover:bg-[#e1fbfa]"
            data-testid="map-layer-dock-open-btn"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#16b3ac] px-1 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </div>
        <span
          className="select-none text-[10px] font-bold uppercase tracking-widest text-[#62686f]"
          style={{ writingMode: 'vertical-rl' }}
        >
          Pengaturan Peta
        </span>
      </aside>
    )
  }

  return (
    <aside
      className="flex h-full w-[308px] max-w-full shrink-0 flex-col border-l border-[#e4e5e7] bg-[#f7f8f9]"
      aria-label="Pengaturan Peta"
      data-testid="map-layer-dock"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#e4e5e7] bg-white px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e1fbfa] text-[#0d6b67]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13px] font-bold text-[#141313]">Pengaturan Peta</p>
              {activeCount > 0 && (
                <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                  {activeCount} aktif
                </TtdkBadge>
              )}
            </div>
            <p className="truncate text-[10.5px] text-[#62686f]">
              Open-Meteo · InaRISK · BMKG · FIRMS · GFS
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          title="Tutup Pengaturan Peta"
          aria-label="Tutup Pengaturan Peta"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#62686f] transition hover:bg-[#f1f2f3] hover:text-[#141313]"
          data-testid="map-layer-dock-close-btn"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-[11.5px] text-[#141313]">
        {/* 1. Preset Skenario Cepat */}
        <section className="rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="mb-2 flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <Sparkles className="h-3 w-3 text-[#0d6b67]" aria-hidden="true" />
              Preset Skenario Cepat
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MAP_LAYER_PRESETS.map((preset) => (
              <TtdkButton
                key={preset.id}
                type="button"
                variant={preset.id === 'reset' ? 'neutral' : 'primary'}
                appearance={preset.id === 'reset' ? 'outline' : 'soft'}
                size="sm"
                block
                title={preset.description}
                onClick={() => onChange(preset.apply(config))}
                iconLeft={
                  preset.id === 'reset' ? (
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  ) : undefined
                }
                data-testid={`map-preset-${preset.id}`}
              >
                <span className="truncate text-[11px]">{preset.label}</span>
              </TtdkButton>
            ))}
          </div>
        </section>

        {/* 2. Peta Dasar (Basemap) */}
        <section className="rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <p className="mb-2 flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
            <MapIcon className="h-3 w-3 text-[#0d6b67]" aria-hidden="true" />
            Peta Dasar (Basemap)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {BASEMAP_OPTIONS.map((opt) => {
              const selected = config.basemap === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChange({ ...config, basemap: opt.key })}
                  className={`rounded-md border px-2 py-1.5 text-left transition ${
                    selected
                      ? 'border-[#16b3ac] bg-[#e1fbfa]/70 text-[#0d6b67]'
                      : 'border-[#e4e5e7] bg-white text-[#141313] hover:bg-[#f7f8f9]'
                  }`}
                  data-testid={`basemap-opt-${opt.key}`}
                >
                  <div className="truncate text-[11px] font-semibold">{opt.label}</div>
                  <div className="truncate text-[9.5px] text-[#62686f]">{opt.hint}</div>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. Lapisan Utama */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
            {primaryLayerLabel}
          </p>
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#4a4f53]">Transparansi Lapisan</span>
              <span className="font-mono font-semibold text-[#0d6b67]">
                {Math.round(config.primaryOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={Math.round(config.primaryOpacity * 100)}
              onChange={(e) =>
                onChange({ ...config, primaryOpacity: Number(e.target.value) / 100 })
              }
              className="h-1.5 w-full cursor-pointer accent-[#16b3ac]"
              aria-label="Transparansi lapisan utama"
            />
          </div>
          {showBoundaryToggle && (
            <div className="border-t border-[#f1f2f3] pt-2">
              <TtdkCheckbox
                size="sm"
                variant="primary"
                checked={config.showBoundaries}
                onChange={(checked) => onChange({ ...config, showBoundaries: checked })}
                label="Batas Administrasi Provinsi"
              />
            </div>
          )}
        </section>

        {/* 4. Open-Meteo (Cuaca & Kualitas Udara) */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <CloudRain className="h-3 w-3 text-[#1e81e8]" aria-hidden="true" />
              Open-Meteo (Cuaca & Udara)
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <TtdkCheckbox
                size="sm"
                variant="info"
                checked={config.meteoWeather}
                onChange={(checked) => onChange({ ...config, meteoWeather: checked })}
                label="Curah Hujan & Suhu"
                description="Suhu °C, kelembapan & hujan 38 provinsi"
              />
              <StatusPill active={config.meteoWeather} status={statuses.meteoWeather} />
            </div>

            <div className="flex items-start justify-between gap-2 border-t border-[#f1f2f3] pt-2">
              <TtdkCheckbox
                size="sm"
                variant="warning"
                checked={config.meteoAqi}
                onChange={(checked) => onChange({ ...config, meteoAqi: checked })}
                label="Kualitas Udara (PM2.5 / AQI)"
                description="Indeks US AQI & partikulat ISPA"
              />
              <StatusPill active={config.meteoAqi} status={statuses.meteoAqi} />
            </div>
          </div>
        </section>

        {/* 5. BNPB InaRISK */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <ShieldAlert className="h-3 w-3 text-[#f3511b]" aria-hidden="true" />
              BNPB InaRISK
            </span>
            <span className="font-mono text-[10px] font-semibold text-[#62686f]">
              {Math.round(config.bnpbOpacity * 100)}%
            </span>
          </div>

          <div className="space-y-1.5">
            {BNPB_LAYER_DEFS.map((def) => (
              <div key={def.key} className="flex items-center justify-between gap-2">
                <TtdkCheckbox
                  size="sm"
                  variant="primary"
                  checked={config.bnpb[def.key]}
                  onChange={(checked) => toggleBnpb(def.key, checked)}
                  label={def.label}
                />
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                  style={{ backgroundColor: def.color }}
                  title={def.subtitle}
                />
              </div>
            ))}
          </div>

          <div className="border-t border-[#f1f2f3] pt-2">
            <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#62686f]">
              <span>Transparansi Lapisan BNPB</span>
              <span className="font-mono font-semibold text-[#0d6b67]">
                {Math.round(config.bnpbOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={95}
              step={5}
              value={Math.round(config.bnpbOpacity * 100)}
              onChange={(e) =>
                onChange({ ...config, bnpbOpacity: Number(e.target.value) / 100 })
              }
              className="h-1.5 w-full cursor-pointer accent-[#16b3ac]"
              aria-label="Transparansi lapisan BNPB InaRISK"
            />
          </div>
        </section>

        {/* 6. BMKG Gempabumi */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <Activity className="h-3 w-3 text-[#d93025]" aria-hidden="true" />
              BMKG (TEWS)
            </span>
            <StatusPill active={config.bmkgQuakes} status={statuses.bmkgQuakes} />
          </div>
          <TtdkCheckbox
            size="sm"
            variant="danger"
            checked={config.bmkgQuakes}
            onChange={(checked) => onChange({ ...config, bmkgQuakes: checked })}
            label="Gempabumi Terkini & Dirasakan"
            description="Episentrum M≥5.0 & dirasakan BMKG"
          />
        </section>

        {/* 7. NASA FIRMS */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <Flame className="h-3 w-3 text-[#f3511b]" aria-hidden="true" />
              NASA FIRMS
            </span>
            <StatusPill active={config.nasaFirms} status={statuses.nasaFirms} />
          </div>
          <TtdkCheckbox
            size="sm"
            variant="warning"
            checked={config.nasaFirms}
            onChange={(checked) => onChange({ ...config, nasaFirms: checked })}
            label="Titik Api Aktif / Karhutla"
            description="Deteksi termal satelit VIIRS / MODIS"
          />
        </section>

        {/* 8. Aliran Angin (NOAA GFS) */}
        <section className="space-y-2 rounded-lg border border-[#e4e5e7] bg-white p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-[#62686f]">
              <Wind className="h-3 w-3 text-[#0d6b67]" aria-hidden="true" />
              Aliran Angin (NOAA GFS)
            </span>
            <StatusPill active={config.windFlow} status={statuses.windFlow} />
          </div>
          <TtdkCheckbox
            size="sm"
            variant="primary"
            checked={config.windFlow}
            onChange={(checked) => onChange({ ...config, windFlow: checked })}
            label="Aliran Angin Real-Time"
            description="Animasi arah & kecepatan angin permukaan"
          />
          {config.windFlow && (
            <div className="pt-1">
              <div
                className="h-1.5 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #0d6b67 0%, #16b3ac 25%, #1e81e8 48%, #d97706 72%, #f3511b 88%, #c50a24 100%)',
                }}
              />
              <div className="mt-1 flex items-center justify-between text-[9.5px] font-medium text-[#62686f]">
                <span>Pelan (&lt;10 km/j)</span>
                <span>Sedang</span>
                <span>Kencang (&gt;50 km/j)</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </aside>
  )
}
