'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Bird, ChevronDown, Flame, Layers, MapPin, Plane, Settings, Wind, X } from 'lucide-react'
import { tr, useTranslation } from '@/lib/i18n/LanguageContext'
import type { ExternalIntelLayers, MapLayerStatus, OutbreakLocation } from '@/types'
import ChoroLegend from '@/components/ChoroLegend'
import { buildChoroClasses, useChoroConfig, type ChoroClass } from '@/lib/choropleth-classes'
import AseanMap, {
  type BorderNeighborShape,
  type HazardEvent,
  type IntelLoaders,
  type MarkerPeriod,
  type RegionBorderLink,
} from '@/components/AseanMap'
import { TtdkButton, TtdkCheckbox } from '@/components/ui/Satusehat'

type Base = 'osm' | 'terrain' | 'satellite' | 'light' | 'dark'
type MarkerLookbackDays = 7 | 14 | 30 | 90

export default function SpatialOutbreakMap({
  countries,
  locations,
  highlightCountry,
  borderNeighbors,
  regionLinks,
  hazardEvents = [],
  initialCenter,
  initialZoom,
  onSelectCountry,
  boundaryScope,
  prototypeMode = false,
  ebsOnly,
  hideSpreadRoute,
  sourceMode = 'all',
  fitTo,
  markerPeriod,
  intelOverride,
  intelLoaders,
  legendExtra,
  legendCollapsible = false,
  legendDefaultOpen = true,
  onLayerStatus,
  markersOverride,
  layerOpacity,
  regionHoverStats,
  onSelectRegion,
  resetSignal,
  layerPanel,
  layerPanelTitle,
  hideBuiltinLayers = false,
  choroplethOverride,
}: {
  countries: { name: string; cases: number; deaths?: number }[]
  locations: OutbreakLocation[]
  embedded?: boolean
  highlightCountry?: string
  borderNeighbors?: BorderNeighborShape[]
  regionLinks?: RegionBorderLink[]
  regionalMode?: boolean
  hazardEvents?: HazardEvent[]
  initialCenter?: [number, number]
  initialZoom?: number
  onSelectCountry?: (country: string) => void
  boundaryScope?: 'asean' | 'asean3' | 'global' | 'indonesia'
  prototypeMode?: boolean
  ebsOnly?: boolean
  hideSpreadRoute?: boolean
  sourceMode?: 'all' | 'ebs' | 'pe'
  fitTo?: [number, number, number, number] | null
  markerPeriod?: MarkerPeriod | null
  intelOverride?: Partial<ExternalIntelLayers>
  intelLoaders?: IntelLoaders
  legendExtra?: ReactNode
  legendCollapsible?: boolean
  legendDefaultOpen?: boolean
  onLayerStatus?: (key: string, status: MapLayerStatus) => void
  markersOverride?: boolean
  layerOpacity?: { markers?: number; wildlife?: number; vectors?: number; regions?: number }
  regionHoverStats?: boolean
  onSelectRegion?: (region: { name: string; level: number; code: string | null }) => void
  resetSignal?: number
  layerPanel?: ReactNode
  layerPanelTitle?: string
  hideBuiltinLayers?: boolean
  choroplethOverride?: boolean
}) {
  const { t, locale } = useTranslation()
  const periodActive = !!(markerPeriod?.start && markerPeriod?.end)
  const fmtDay = (v: string) => {
    const d = new Date(`${v.slice(0, 10)}T00:00:00Z`)
    return Number.isNaN(d.getTime())
      ? v
      : d.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        })
  }
  const periodLabel = periodActive ? `${fmtDay(markerPeriod!.start!)} – ${fmtDay(markerPeriod!.end!)}` : ''
  const [legendOpen, setLegendOpen] = useState(legendDefaultOpen)
  useEffect(() => {
    setLegendOpen(legendDefaultOpen)
  }, [legendDefaultOpen])

  const [settings, setSettings] = useState(false)
  const [windLegend, setWindLegend] = useState(false)
  const [adminLevel, setAdminLevel] = useState(1)
  const [regionClasses, setRegionClasses] = useState<ChoroClass[] | null>(null)
  const choroCfg = useChoroConfig()
  const [base, setBase] = useState<Base>('osm')
  const [markers, setMarkers] = useState(true)
  const [markerLookbackDays, setMarkerLookbackDays] = useState<MarkerLookbackDays>(30)
  const [admin, setAdmin] = useState(true)
  const [choropleth, setChoropleth] = useState(true)
  const [wind, setWind] = useState(false)
  const [bnpb, setBnpb] = useState({
    flood: false,
    earthquake: false,
    landslide: false,
    forestFire: false,
    hillshade: false,
    population: false,
  })
  const [intel, setIntel] = useState<ExternalIntelLayers>({
    vectors: false,
    flights: false,
    flightRoutes: false,
    fires: false,
    wildlife: false,
  })
  const [layerStatus, setLayerStatus] = useState<Record<string, MapLayerStatus>>({})

  const reset = () => {
    setBase('osm')
    setMarkers(true)
    setMarkerLookbackDays(30)
    setAdmin(true)
    setChoropleth(true)
    setWind(false)
    setWindLegend(false)
    setBnpb({
      flood: false,
      earthquake: false,
      landslide: false,
      forestFire: false,
      hillshade: false,
      population: false,
    })
    setIntel({
      vectors: false,
      flights: false,
      flightRoutes: false,
      fires: false,
      wildlife: false,
    })
  }

  const choroOn = choroplethOverride ?? choropleth
  const choroClasses =
    admin && regionClasses ? regionClasses : buildChoroClasses(choroCfg, (countries || []).map((c) => c.cases || 0))

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)]">
      <AseanMap
        embedded
        prototypeMode={prototypeMode}
        ebsOnly={ebsOnly ?? prototypeMode}
        hideSpreadRoute={hideSpreadRoute ?? prototypeMode}
        sourceMode={sourceMode}
        baseMap={base}
        showMarkers={markersOverride ?? markers}
        showAdmin={admin}
        countryData={choroOn ? countries : undefined}
        outbreakLocations={locations}
        markerLookbackDays={markerLookbackDays}
        markerPeriod={periodActive ? markerPeriod : null}
        bnpbLayers={bnpb}
        showWind={wind}
        highlightCountry={highlightCountry}
        borderNeighbors={borderNeighbors}
        regionLinks={regionLinks}
        hazardEvents={hazardEvents}
        showHazards={false}
        intelLayers={intelOverride ? { ...intel, ...intelOverride } : intel}
        intelLoaders={intelLoaders}
        initialCenter={initialCenter}
        initialZoom={initialZoom}
        fitTo={fitTo}
        boundaryScope={boundaryScope}
        onLayerStatus={(key, status) => {
          setLayerStatus((prev) =>
            prev[key]?.state === status.state && prev[key]?.message === status.message
              ? prev
              : { ...prev, [key]: status },
          )
          onLayerStatus?.(key, status)
        }}
        onSelectCountry={onSelectCountry}
        onAdminLevel={setAdminLevel}
        layerOpacity={layerOpacity}
        regionHoverStats={regionHoverStats}
        onSelectRegion={onSelectRegion}
        resetSignal={resetSignal}
        onChoroClasses={setRegionClasses}
      />

      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <TtdkButton
          type="button"
          variant="neutral"
          appearance="outline"
          size="sm"
          rounded="md"
          onClick={() => setSettings(true)}
          data-testid="map-settings-open"
          aria-expanded={settings}
          className="bg-[var(--ttdk-bg-card)]/95 shadow-md backdrop-blur-sm"
        >
          <Settings className="mr-1.5 h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
          <span className="text-xs font-bold">{t('map.spatialControls')}</span>
        </TtdkButton>
      </div>

      <div
        className="skdr-card absolute bottom-3 left-3 z-10 flex flex-col gap-1 bg-[var(--ttdk-bg-card)]/95 px-3 py-2 text-[11px] font-semibold text-[var(--ttdk-text-icon-primary)] shadow-md backdrop-blur-sm"
        data-testid="map-legend"
      >
        {legendCollapsible ? (
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            aria-expanded={legendOpen}
            className="flex items-center justify-between gap-3 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
            data-testid="map-legend-toggle"
          >
            {t('map.legend')}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${legendOpen ? '' : '-rotate-90'}`} />
          </button>
        ) : null}
        {legendCollapsible && !legendOpen ? null : (
          <>
            {periodActive && (markersOverride ?? markers) ? (
              <span className="text-[var(--ttdk-text-icon-secondary)]" data-testid="map-marker-period">
                {tr('skdr.map.markerPeriod', { period: periodLabel })}
              </span>
            ) : null}
            {sourceMode !== 'pe' ? (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full border-2 border-white shadow" style={{ backgroundColor: 'rgb(var(--src-ebs))' }} />
                {tr('skdr.map.legendEbs')}
              </span>
            ) : null}
            {sourceMode !== 'ebs' ? (
              <span className="flex items-center gap-1.5">
                <span className="mx-0.5 h-2.5 w-2.5 rotate-45 border border-white shadow" style={{ backgroundColor: 'rgb(var(--src-pe))' }} />
                {tr('skdr.map.legendPe')}
              </span>
            ) : null}
            {choroOn ? (
              <span className="text-[var(--ttdk-text-icon-secondary)]">
                {tr(
                  sourceMode === 'all'
                    ? 'skdr.map.legendChoroAll'
                    : sourceMode === 'ebs'
                      ? 'skdr.map.legendChoroEbs'
                      : 'skdr.map.legendChoroPe',
                )}
              </span>
            ) : null}
            {legendExtra}
            {choroOn && choroClasses ? (
              <ChoroLegend
                classes={choroClasses}
                label={tr(
                  adminLevel >= 3
                    ? 'skdr.map.perKecamatan'
                    : adminLevel === 2
                      ? 'skdr.map.perKabkota'
                      : 'skdr.map.perProvinsi',
                )}
              />
            ) : null}
          </>
        )}
      </div>

      {windLegend && wind && !prototypeMode && (
        <div className="skdr-card absolute bottom-4 left-4 z-10 max-w-[320px] space-y-3 bg-[var(--ttdk-bg-card)]/95 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-[var(--ttdk-stroke-subtle)] pb-1.5">
            <div className="flex items-center gap-1.5">
              <Wind className="h-3.5 w-3.5 text-[var(--ttdk-brand-strong)]" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ttdk-text-icon-primary)]">
                {t('map.windFlow')} (GFS)
              </span>
            </div>
            <button
              onClick={() => setWindLegend(false)}
              className="rounded p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:text-[var(--ttdk-text-icon-primary)]"
              aria-label={t('common.close')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-gradient-to-r from-[rgb(15,60,140)] via-[rgb(85,160,115)] via-[rgb(215,195,60)] via-[rgb(210,125,35)] to-[rgb(185,35,10)] shadow-inner" />
            <div className="flex justify-between px-0.5 text-[8.5px] font-bold text-[var(--ttdk-text-icon-secondary)]">
              <span>0 km/h</span>
              <span>20 km/h</span>
              <span>40 km/h</span>
              <span>&gt;60 km/h</span>
            </div>
          </div>
        </div>
      )}

      {settings && (
        <>
          <button
            onClick={() => setSettings(false)}
            className="absolute inset-0 z-20 bg-slate-900/20"
            aria-label={t('common.close')}
          />
          <aside
            data-testid="map-settings"
            className="absolute right-0 top-0 z-30 flex h-full w-[min(360px,100%)] flex-col border-l border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]/95 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between border-b border-[var(--ttdk-stroke-subtle)] px-4 py-3">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />
                <span className="text-sm font-bold text-[var(--ttdk-text-icon-primary)]">
                  {t('map.spatialControls')}
                </span>
              </div>
              <button
                onClick={() => setSettings(false)}
                className="rounded-[var(--ttdk-radius-xs)] p-1 text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)]"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-4">
              {layerPanel ? <Group title={layerPanelTitle || tr('skdr.map.mapLayers')}>{layerPanel}</Group> : null}
              {!prototypeMode && (
                <Group title={tr('skdr.map.mapLayers')}>
                  {!hideBuiltinLayers && (
                    <>
                      <Row
                        icon={<MapPin className="h-4 w-4" />}
                        title={t('map.outbreakMarkers')}
                        sub={t('map.outbreakMarkersSub')}
                        value={markers}
                        set={setMarkers}
                      />
                      <div className="ml-10 rounded-[var(--ttdk-radius-md)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--ttdk-text-icon-secondary)]">
                          {tr('skdr.map.markerRange')}
                        </p>
                        {periodActive ? (
                          <p className="mt-2 text-[11px] font-semibold text-[var(--ttdk-text-icon-primary)]" data-testid="map-marker-range-period">
                            {tr('skdr.map.markerRangeFollowsPeriod')}: {periodLabel}
                          </p>
                        ) : (
                          <div className="mt-2 grid grid-cols-2 gap-1.5">
                            {([7, 14, 30, 90] as const).map((days) => (
                              <button
                                key={days}
                                type="button"
                                onClick={() => setMarkerLookbackDays(days)}
                                className={`rounded-[var(--ttdk-radius-xs)] border px-2 py-1.5 text-[10px] font-bold transition ${
                                  markerLookbackDays === days
                                    ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]'
                                    : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] text-[var(--ttdk-text-icon-secondary)] hover:border-[var(--ttdk-brand-300)]'
                                }`}
                              >
                                {days === 90 ? tr('skdr.map.3months') : tr('skdr.map.days', { days })}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  <Row
                    icon={<Layers className="h-4 w-4" />}
                    title={t('map.adminBoundaries')}
                    sub={t('map.adminBoundariesSub')}
                    value={admin}
                    set={setAdmin}
                  />
                  {!hideBuiltinLayers && (
                    <Row
                      icon={<Layers className="h-4 w-4" />}
                      title={t('map.casesChoropleth')}
                      sub={t('map.casesChoroplethSub')}
                      value={choropleth}
                      set={setChoropleth}
                    />
                  )}
                  <Row
                    icon={<Wind className="h-4 w-4" />}
                    title={t('map.windFlow')}
                    sub={t('map.windFlowSub')}
                    value={wind}
                    set={(v) => {
                      setWind(v)
                      setWindLegend(v)
                    }}
                  />
                </Group>
              )}

              <Group title={t('map.baseMap')}>
                <div className="grid grid-cols-2 gap-2">
                  {(['osm', 'terrain', 'satellite', 'light', 'dark'] as Base[]).map((x) => (
                    <button
                      key={x}
                      onClick={() => setBase(x)}
                      className={`rounded-[var(--ttdk-radius-sm)] border px-3 py-2 text-left text-[11px] font-bold capitalize ${
                        base === x
                          ? 'border-[var(--ttdk-brand-strong)] bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]'
                          : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] text-[var(--ttdk-text-icon-secondary)]'
                      }`}
                    >
                      {tr(`skdr.map.base_${x}`)}
                    </button>
                  ))}
                </div>
              </Group>

              {!prototypeMode && (
                <>
                  <Group title={tr('skdr.map.intelGroup')}>
                    <Row
                      icon={<Plane className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />}
                      title={tr('skdr.map.flightsTitle')}
                      sub={tr('skdr.map.flightsSub')}
                      value={Boolean(intel.flightRoutes)}
                      set={(v) => setIntel((p) => ({ ...p, flightRoutes: v }))}
                      status={layerStatus.flightRoutes}
                    />
                    <Row
                      icon={<Flame className="h-4 w-4 text-[var(--ttdk-color-red-600,#d93025)]" />}
                      title={tr('skdr.map.firesTitle')}
                      sub={tr('skdr.map.firesSub')}
                      value={Boolean(intel.fires)}
                      set={(v) => setIntel((p) => ({ ...p, fires: v }))}
                      status={layerStatus.fires}
                    />
                    {!hideBuiltinLayers && (
                      <Row
                        icon={<Bird className="h-4 w-4 text-[var(--ttdk-brand-strong)]" />}
                        title={tr('skdr.map.wildlifeTitle')}
                        sub={tr('skdr.map.wildlifeSub')}
                        value={Boolean(intel.wildlife)}
                        set={(v) => setIntel((p) => ({ ...p, wildlife: v }))}
                        status={layerStatus.wildlife}
                      />
                    )}
                  </Group>

                  <Group title={t('map.bnpbInarisk')}>
                    {(
                      [
                        ['flood', t('map.hazardFlood')],
                        ['earthquake', t('map.hazardQuake')],
                        ['landslide', t('map.hazardSlide')],
                        ['forestFire', t('map.hazardFire')],
                        ['hillshade', t('map.hillshade')],
                        ['population', t('map.population')],
                      ] as const
                    ).map(([k, l]) => (
                      <Row
                        key={k}
                        icon={<Layers className="h-4 w-4" />}
                        title={l}
                        sub={tr('skdr.map.bnpbSub')}
                        value={bnpb[k]}
                        set={(v) => setBnpb((p) => ({ ...p, [k]: v }))}
                      />
                    ))}
                  </Group>
                </>
              )}
            </div>
            <div className="border-t border-[var(--ttdk-stroke-subtle)] p-3">
              <TtdkButton type="button" variant="primary" size="md" rounded="md" block onClick={reset}>
                {t('map.resetLayers')}
              </TtdkButton>
            </div>
          </aside>
        </>
      )}
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-[10px] font-extrabold uppercase tracking-widest text-[var(--ttdk-text-icon-secondary)]">
        {title}
      </p>
      <div className="space-y-2.5">{children}</div>
    </div>
  )
}

function Row({
  icon,
  title,
  sub,
  value,
  set,
  status,
}: {
  icon: ReactNode
  title: string
  sub: string
  value: boolean
  set: (v: boolean) => void
  status?: MapLayerStatus
}) {
  const statusText =
    !value || !status || status.state === 'idle'
      ? null
      : status.state === 'loading'
        ? status.message || tr('skdr.map.stLoading')
        : status.state === 'timeout'
          ? status.message || tr('skdr.map.stTimeout')
          : status.state === 'auth'
            ? status.message || tr('skdr.map.stAuth')
            : status.state === 'unavailable'
              ? status.message || tr('skdr.map.stUnavail')
              : status.state === 'upstream' || status.state === 'error'
                ? status.message || tr('skdr.map.stUpstream')
                : status.state === 'cached'
                  ? status.message || tr('skdr.map.stCached')
                  : status.state === 'empty'
                    ? status.message || tr('skdr.map.stNoData')
                    : status.message

  return (
    <div className="-mx-1.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 rounded-[var(--ttdk-radius-sm)] px-1.5 py-1.5 transition hover:bg-[var(--ttdk-bg-base-secondary)]">
      <span className="rounded-[var(--ttdk-radius-xs)] bg-[var(--ttdk-bg-base-secondary)] p-1.5 text-[var(--ttdk-text-icon-secondary)]">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="break-words text-xs font-bold text-[var(--ttdk-text-icon-primary)]">{title}</div>
        <div className="break-words text-[10px] text-[var(--ttdk-text-icon-secondary)]">{sub}</div>
        {statusText && (
          <div className="mt-0.5 break-words text-[10px] font-semibold text-[var(--ttdk-brand-strong)]">
            {statusText}
          </div>
        )}
      </div>
      <div className="pt-0.5">
        <TtdkCheckbox size="sm" checked={value} onChange={(checked) => set(checked)} />
      </div>
    </div>
  )
}
