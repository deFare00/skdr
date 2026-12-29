'use client'

import React, { useEffect, useRef, useState } from 'react'
import OlMap from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Cluster from 'ol/source/Cluster'
import OSM from 'ol/source/OSM'
import GeoJSON from 'ol/format/GeoJSON'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'
import 'ol/ol.css'
import { BarChart3, Layers, Minus, Plus, RotateCcw } from 'lucide-react'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import {
  DEFAULT_MAP_LAYER_CONFIG,
  countActiveExternalLayers,
  type ExternalOverlayHover,
  type MapLayerConfig,
} from '@/lib/map-layer-settings'
import { useMapExternalLayers } from '@/lib/use-map-external-layers'
import MapLayerSettingsDock from '@/components/dashboard/MapLayerSettingsDock'
import MapRegionAnalysisDock, {
  type CurveDatum,
  type CurveFooterMetric,
  type HotspotItem,
  type RegionDetailPayload,
} from '@/components/dashboard/MapRegionAnalysisDock'
import type { PetaVerifikasiItem } from '@/components/dasbor-menu/KinerjaView'

const INDONESIA_CENTER = [118.0, -2.2] as const
const DEFAULT_ZOOM = 4.2

export interface AlertMapAnalysisProps {
  title: string
  subtitle: string
  summaryBullets: string[]
  curveTitle: string
  curveTooltip?: string
  curveData: CurveDatum[]
  curveSeriesLabel?: string
  curveFooter?: [CurveFooterMetric, CurveFooterMetric, CurveFooterMetric]
  hotspotTitle?: string
  hotspotSubtitle?: string
  hotspots: HotspotItem[]
  selectedDetail: RegionDetailPayload | null
  emptyDetailHint?: string
}

function clusterPalette(total: number): { fill: string; halo: string } {
  if (total >= 250) {
    return { fill: '#f3511b', halo: 'rgba(243, 81, 27, 0.28)' }
  }
  if (total >= 50) {
    return { fill: '#ff8806', halo: 'rgba(255, 136, 6, 0.28)' }
  }
  if (total > 0) {
    return { fill: '#16b3ac', halo: 'rgba(22, 179, 172, 0.28)' }
  }
  return { fill: '#90c821', halo: 'rgba(144, 200, 33, 0.25)' }
}

export default function AlertVerificationMap({
  points,
  selectedProv,
  onSelectProv,
  focusCenter,
  focusZoom,
  entityLabel,
  height = 560,
  analysis,
}: {
  points: PetaVerifikasiItem[]
  selectedProv: string | null
  onSelectProv: (prov: string | null) => void
  focusCenter?: [number, number]
  focusZoom?: number
  entityLabel?: string
  height?: number
  analysis?: AlertMapAnalysisProps
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<OlMap | null>(null)
  const baseLayerRef = useRef<TileLayer<any> | null>(null)
  const boundaryLayerRef = useRef<VectorLayer<any> | null>(null)
  const clusterLayerRef = useRef<VectorLayer<any> | null>(null)
  const clusterSourceRef = useRef<Cluster | null>(null)
  const pointsSourceRef = useRef<VectorSource | null>(null)

  const selectedProvRef = useRef<string | null>(selectedProv)
  selectedProvRef.current = selectedProv
  const onSelectProvRef = useRef(onSelectProv)
  onSelectProvRef.current = onSelectProv

  const [hovered, setHovered] = useState<PetaVerifikasiItem | null>(null)
  const [hoveredOverlay, setHoveredOverlay] = useState<ExternalOverlayHover | null>(null)
  const [mapReady, setMapReady] = useState(false)

  const [layerConfig, setLayerConfig] = useState<MapLayerConfig>(() => ({
    ...DEFAULT_MAP_LAYER_CONFIG,
    bnpb: { ...DEFAULT_MAP_LAYER_CONFIG.bnpb },
  }))
  const [leftDockOpen, setLeftDockOpen] = useState(true)
  const [rightDockOpen, setRightDockOpen] = useState(true)

  // Responsive initial dock state on smaller viewports
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.innerWidth < 1280) {
      setRightDockOpen(false)
    }
    if (window.innerWidth < 768) {
      setLeftDockOpen(false)
    }
  }, [])

  const { statuses, inspectExternalPixel } = useMapExternalLayers({
    mapRef,
    baseLayerRef,
    mapReady,
    config: layerConfig,
  })
  const inspectExternalRef = useRef(inspectExternalPixel)
  inspectExternalRef.current = inspectExternalPixel

  const baseCenter = focusCenter || INDONESIA_CENTER
  const baseZoom = focusZoom || DEFAULT_ZOOM
  const areaWord = entityLabel || 'provinsi'

  useEffect(() => {
    if (!containerRef.current) return

    const osmLayer = new TileLayer({
      source: new OSM({
        url: `${PUBLIC_BASE_PATH}/osm-tiles/{z}/{x}/{y}.png`,
        crossOrigin: 'anonymous',
      }),
      opacity: 0.68,
      zIndex: 0,
      className: 'skdr-satusehat-osm',
    })
    baseLayerRef.current = osmLayer

    const boundarySource = new VectorSource({
      url: `${PUBLIC_BASE_PATH}/data/indonesia-38-provinces.geojson`,
      format: new GeoJSON(),
    })

    const boundaryLayer = new VectorLayer({
      source: boundarySource,
      zIndex: 2,
      style: new Style({
        fill: new Fill({ color: 'rgba(255, 255, 255, 0.24)' }),
        stroke: new Stroke({ color: '#99dcd9', width: 1 }),
      }),
    })
    boundaryLayerRef.current = boundaryLayer

    const rawSource = new VectorSource()
    pointsSourceRef.current = rawSource

    const clusterSource = new Cluster({
      distance: 28,
      minDistance: 16,
      source: rawSource,
    })
    clusterSourceRef.current = clusterSource

    const styleCache: Record<string, Style[]> = {}

    const clusterLayer = new VectorLayer({
      source: clusterSource,
      zIndex: 12,
      style: (feature) => {
        const clustered = feature.get('features') as Feature[]
        if (!clustered || clustered.length === 0) return undefined

        const sumTotal = clustered.reduce(
          (acc, f) => acc + Number(f.get('total_alert') || 0),
          0,
        )
        const isSingle = clustered.length === 1
        const singleProv = isSingle ? (clustered[0].get('provinsi') as string) : ''
        const isSelected = Boolean(
          selectedProvRef.current && isSingle && singleProv === selectedProvRef.current,
        )
        const palette = clusterPalette(sumTotal)

        const radius =
          sumTotal >= 500 ? 22 : sumTotal >= 100 ? 19 : sumTotal >= 10 ? 16 : 14
        const key = `${sumTotal}-${isSelected}-${radius}`
        if (styleCache[key]) return styleCache[key]

        const styles = [
          new Style({
            image: new CircleStyle({
              radius: radius + 6,
              fill: new Fill({
                color: isSelected ? 'rgba(13, 107, 103, 0.32)' : palette.halo,
              }),
            }),
          }),
          new Style({
            image: new CircleStyle({
              radius,
              fill: new Fill({ color: isSelected ? '#0d6b67' : palette.fill }),
              stroke: new Stroke({ color: '#ffffff', width: isSelected ? 2.5 : 1.5 }),
            }),
            text: new Text({
              text: sumTotal.toLocaleString('id-ID'),
              fill: new Fill({ color: '#ffffff' }),
              font: '700 11px Manrope, sans-serif',
            }),
          }),
        ]
        styleCache[key] = styles
        return styles
      },
    })
    clusterLayerRef.current = clusterLayer

    const map = new OlMap({
      target: containerRef.current,
      layers: [osmLayer, boundaryLayer, clusterLayer],
      controls: [],
      view: new View({
        center: fromLonLat([baseCenter[0], baseCenter[1]]),
        zoom: baseZoom,
        minZoom: 3,
        maxZoom: 15,
      }),
    })

    // Automatically disable clustering when zoomed in (>= 5.2) or when a region is selected
    // so every province bubble displays its exact individual alert count matching Detail Wilayah.
    const syncClusterDistance = () => {
      const z = map.getView().getZoom() ?? baseZoom
      const shouldSplit = z >= 5.2 || Boolean(selectedProvRef.current)
      clusterSource.setDistance(shouldSplit ? 0 : 28)
    }
    map.getView().on('change:resolution', syncClusterDistance)
    syncClusterDistance()

    map.on('pointermove', (evt) => {
      if (evt.dragging) return
      // Check external API overlay points first (BMKG, FIRMS, Open-Meteo AQI & Weather)
      const extHover = inspectExternalRef.current(evt.pixel)
      if (extHover) {
        setHoveredOverlay(extHover)
        setHovered(null)
        if (containerRef.current) containerRef.current.style.cursor = 'pointer'
        return
      }
      setHoveredOverlay(null)

      const hit = map.forEachFeatureAtPixel(
        evt.pixel,
        (f) => f,
        { layerFilter: (l) => l === clusterLayer, hitTolerance: 6 },
      )
      if (hit) {
        const sub = hit.get('features') as Feature[] | undefined
        if (sub && sub.length === 1) {
          setHovered(sub[0].get('rawItem') as PetaVerifikasiItem)
        } else if (sub && sub.length > 1) {
          const total = sub.reduce((a, b) => a + Number(b.get('total_alert') || 0), 0)
          const verif = sub.reduce((a, b) => a + Number(b.get('terverifikasi') || 0), 0)
          const unv = sub.reduce((a, b) => a + Number(b.get('belum_verifikasi') || 0), 0)
          const names = sub
            .map((f) => String(f.get('provinsi') || '').trim())
            .filter(Boolean)
            .slice(0, 3)
          const labelSuffix =
            names.length > 0
              ? ` (${names.join(', ')}${sub.length > 3 ? ', …' : ''})`
              : ''
          setHovered({
            provinsi: `${sub.length} Wilayah Terklaster${labelSuffix}`,
            kode: 'KLUSTER',
            latitude: 0,
            longitude: 0,
            total_alert: total,
            terverifikasi: verif,
            belum_verifikasi: unv,
            verif_pct: total > 0 ? Math.round((verif * 1000) / total) / 10 : 0,
          })
        }
        if (containerRef.current) containerRef.current.style.cursor = 'pointer'
      } else {
        setHovered(null)
        if (containerRef.current) containerRef.current.style.cursor = ''
      }
    })

    map.on('singleclick', (evt) => {
      const hit = map.forEachFeatureAtPixel(
        evt.pixel,
        (f) => f,
        { layerFilter: (l) => l === clusterLayer, hitTolerance: 6 },
      )
      if (!hit) {
        onSelectProvRef.current(null)
        return
      }
      const sub = hit.get('features') as Feature[] | undefined
      if (!sub || sub.length === 0) return
      if (sub.length === 1) {
        const p = sub[0].get('provinsi') as string
        onSelectProvRef.current(selectedProvRef.current === p ? null : p)
      } else {
        const coords = sub.map((f) => (f.getGeometry() as Point).getCoordinates())
        const xs = coords.map((c) => c[0])
        const ys = coords.map((c) => c[1])
        map.getView().fit(
          [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
          { padding: [48, 48, 48, 48], maxZoom: Math.max(6.5, baseZoom + 1), duration: 300 },
        )
      }
    })

    const ro = new ResizeObserver(() => {
      map.updateSize()
    })
    ro.observe(containerRef.current)

    mapRef.current = map
    setMapReady(true)

    return () => {
      ro.disconnect()
      map.setTarget(undefined)
      mapRef.current = null
      pointsSourceRef.current = null
      baseLayerRef.current = null
      boundaryLayerRef.current = null
      clusterLayerRef.current = null
      clusterSourceRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync primary opacity & boundary toggle
  useEffect(() => {
    boundaryLayerRef.current?.setVisible(layerConfig.showBoundaries)
    clusterLayerRef.current?.setOpacity(layerConfig.primaryOpacity)
  }, [layerConfig.showBoundaries, layerConfig.primaryOpacity, mapReady])

  // Force cluster split & redraw when selectedProv changes
  useEffect(() => {
    const cs = clusterSourceRef.current
    const z = mapRef.current?.getView().getZoom() ?? baseZoom
    if (cs) {
      cs.setDistance(selectedProv || z >= 5.2 ? 0 : 28)
    }
    clusterLayerRef.current?.changed()
  }, [selectedProv, baseZoom])

  // Sync features when data updates
  useEffect(() => {
    const src = pointsSourceRef.current
    if (!src || !mapReady) return
    src.clear()
    const valid = points.filter((p) => (p.total_alert || 0) > 0 && p.latitude && p.longitude)
    const features = valid.map(
      (p) =>
        new Feature({
          geometry: new Point(fromLonLat([p.longitude, p.latitude])),
          provinsi: p.provinsi,
          total_alert: p.total_alert,
          terverifikasi: p.terverifikasi,
          belum_verifikasi: p.belum_verifikasi,
          rawItem: p,
        }),
    )
    src.addFeatures(features)
  }, [points, mapReady])

  // Center smoothly when regional focus changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || selectedProv) return
    map.getView().animate({
      center: fromLonLat([baseCenter[0], baseCenter[1]]),
      zoom: baseZoom,
      duration: 280,
    })
  }, [mapReady, baseCenter[0], baseCenter[1], baseZoom, selectedProv]) // eslint-disable-line react-hooks/exhaustive-deps

  // Smoothly pan when province/region selected from chart or hotspot dock
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedProv) return
    const target = points.find((p) => p.provinsi === selectedProv)
    if (target?.longitude && target?.latitude) {
      map.getView().animate({
        center: fromLonLat([target.longitude, target.latitude]),
        zoom: Math.max(6.2, baseZoom + 0.8),
        duration: 320,
      })
    }
  }, [selectedProv, points, baseZoom])

  const zoomBy = (delta: number) => {
    const view = mapRef.current?.getView()
    if (!view) return
    const cur = view.getZoom() ?? baseZoom
    view.animate({ zoom: Math.max(3, Math.min(15, cur + delta)), duration: 200 })
  }

  const resetView = () => {
    onSelectProv(null)
    mapRef.current?.getView().animate({
      center: fromLonLat([baseCenter[0], baseCenter[1]]),
      zoom: baseZoom,
      duration: 260,
    })
  }

  const activeItem =
    hovered || (selectedProv ? points.find((p) => p.provinsi === selectedProv) || null : null)
  const activeExternalCount = countActiveExternalLayers(layerConfig)

  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-[#e4e5e7] bg-white"
      data-testid="alert-verification-map-shell"
    >
      {/* Top Integrated Map Toolbar (SATUSEHAT controls) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e5e7] bg-[#f7f8f9] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {analysis && (
            <TtdkButton
              type="button"
              variant={leftDockOpen ? 'primary' : 'neutral'}
              appearance={leftDockOpen ? 'soft' : 'outline'}
              size="sm"
              onClick={() => setLeftDockOpen((v) => !v)}
              iconLeft={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
              data-testid="toggle-dashboard-analysis-dock"
            >
              Ringkasan &amp; Hotspot
            </TtdkButton>
          )}
          <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
            {points.length.toLocaleString('id-ID')} {areaWord} terdata
          </TtdkBadge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeExternalCount > 0 && (
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              {activeExternalCount} lapisan eksternal aktif
            </TtdkBadge>
          )}
          <TtdkButton
            type="button"
            variant={rightDockOpen ? 'primary' : 'neutral'}
            appearance={rightDockOpen ? 'soft' : 'outline'}
            size="sm"
            onClick={() => setRightDockOpen((v) => !v)}
            iconLeft={<Layers className="h-3.5 w-3.5" aria-hidden="true" />}
            data-testid="toggle-dashboard-layer-dock"
          >
            Pengaturan Peta
          </TtdkButton>
        </div>
      </div>

      {/* Main 3-Pane Map Workspace: Left Analysis Dock + Center Canvas + Right Layer Settings Dock */}
      <div className="relative flex w-full overflow-hidden" style={{ height: `${height}px` }}>
        {analysis && (
          <MapRegionAnalysisDock
            open={leftDockOpen}
            onToggleOpen={() => setLeftDockOpen((v) => !v)}
            title={analysis.title}
            subtitle={analysis.subtitle}
            summaryBullets={analysis.summaryBullets}
            curveTitle={analysis.curveTitle}
            curveTooltip={analysis.curveTooltip}
            curveData={analysis.curveData}
            curveSeriesLabel={analysis.curveSeriesLabel}
            curveFooter={analysis.curveFooter}
            hotspotTitle={analysis.hotspotTitle}
            hotspotSubtitle={analysis.hotspotSubtitle}
            hotspots={analysis.hotspots}
            selectedId={selectedProv}
            selectedDetail={analysis.selectedDetail}
            emptyDetailHint={analysis.emptyDetailHint}
            onSelectHotspot={(id) => onSelectProv(id)}
            onClearSelection={() => onSelectProv(null)}
          />
        )}

        {/* Center OpenLayers Map Canvas */}
        <div className="relative min-w-0 flex-1 overflow-hidden bg-[#e9f2f7]">
          <div ref={containerRef} className="h-full w-full" />

          {/* Top-Left Zoom Controls */}
          <div className="absolute left-3 top-3 z-10 flex flex-col overflow-hidden rounded-lg border border-[#e4e5e7] bg-white shadow-xs">
            <button
              type="button"
              onClick={() => zoomBy(1)}
              aria-label="Perbesar peta"
              className="flex h-7 w-7 items-center justify-center border-b border-[#e4e5e7] text-[#141313] transition hover:bg-[#f7f8f9]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => zoomBy(-1)}
              aria-label="Perkecil peta"
              className="flex h-7 w-7 items-center justify-center border-b border-[#e4e5e7] text-[#141313] transition hover:bg-[#f7f8f9]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset posisi peta"
              title="Tampilkan seluruh wilayah"
              className="flex h-7 w-7 items-center justify-center text-[#62686f] transition hover:bg-[#f7f8f9] hover:text-[#141313]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          {/* Top-Right External Overlay Hover Card (Open-Meteo / BMKG / NASA FIRMS) */}
          {hoveredOverlay && (
            <div className="pointer-events-none absolute right-3 top-3 z-20 w-[256px] space-y-1.5 rounded-xl border border-[#e4e5e7] bg-white/95 p-3 text-xs shadow-md backdrop-blur-xs">
              <div className="flex items-start justify-between gap-2 border-b border-[#f1f2f3] pb-1.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0d6b67]">
                    {hoveredOverlay.source}
                  </div>
                  <div className="truncate font-bold text-[#141313]">{hoveredOverlay.title}</div>
                </div>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: hoveredOverlay.badgeColor }}
                >
                  {hoveredOverlay.badgeText}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#141313]">
                {hoveredOverlay.primaryStat}
              </p>
              <div className="space-y-0.5 border-t border-[#f1f2f3] pt-1.5 text-[10.5px] text-[#62686f]">
                {hoveredOverlay.details.map((d, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="truncate">{d.label}</span>
                    <strong className="shrink-0 tabular-nums text-[#141313]">{d.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Interactive Status & Legend Strip */}
          <div className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e4e5e7] bg-white/95 px-3 py-2 text-[11px] backdrop-blur-xs">
            {activeItem ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-bold text-[#0d6b67]">{activeItem.provinsi}</span>
                <span className="text-slate-300">|</span>
                <span className="tabular-nums text-[#141313]">
                  Total: <strong>{activeItem.total_alert.toLocaleString('id-ID')}</strong>
                </span>
                <span className="tabular-nums text-[#128f8a]">
                  Terverifikasi:{' '}
                  <strong>{activeItem.terverifikasi.toLocaleString('id-ID')}</strong>
                </span>
                <span className="tabular-nums text-[#f02d2d]">
                  Belum: <strong>{activeItem.belum_verifikasi.toLocaleString('id-ID')}</strong>
                </span>
              </div>
            ) : (
              <span className="text-[#62686f]">
                Klik atau arahkan kursor ke lingkaran klaster untuk detail verifikasi {areaWord}.
              </span>
            )}

            <div className="flex items-center gap-2.5 text-[10.5px] font-medium text-[#62686f]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#16b3ac]" /> &lt;50
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#ff8806]" /> 50–249
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#f3511b]" /> ≥250
              </span>
            </div>
          </div>
        </div>

        {/* Right Map Layer Settings Dock */}
        <MapLayerSettingsDock
          open={rightDockOpen}
          onToggleOpen={() => setRightDockOpen((v) => !v)}
          config={layerConfig}
          onChange={setLayerConfig}
          statuses={statuses}
          primaryLayerLabel="Lapisan Klaster Alert SKDR"
          showBoundaryToggle
        />
      </div>
    </div>
  )
}
