'use client'

import React, { useEffect, useRef, useState } from 'react'
import OlMap from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import OSM from 'ol/source/OSM'
import GeoJSON from 'ol/format/GeoJSON'
import { createEmpty, extend, isEmpty } from 'ol/extent'
import { fromLonLat } from 'ol/proj'
import { Fill, Stroke, Style } from 'ol/style'
import 'ol/ol.css'
import { ArrowLeft, Minus, Plus, RotateCcw } from 'lucide-react'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'

const INDONESIA_CENTER: [number, number] = [118.0, -2.2]
const INDONESIA_ZOOM = 4.45

export interface MapFeatureDatum {
  code: string
  name: string
  color: string
  badgeText: string
  badgeColor: string
  primaryStat: string
  details: Array<{ label: string; value: string }>
}

export interface MapLegendItem {
  label: string
  color: string
  count?: number
}

export interface PemetaanRisikoMapProps {
  /** 2-digit Kemendagri province code (e.g. '31') or '' for Nasional */
  selectedProvCode: string
  /** 4-digit Kemendagri kab/kota code (e.g. '3173') or '' */
  selectedKabCode: string
  /** Whether province is locked by user account scope */
  lockedProv?: boolean
  /** Map keyed by 2-digit prov code (when national) or 4-digit kab code (when province selected) */
  dataByCode: Record<string, MapFeatureDatum>
  legend: MapLegendItem[]
  height?: number
  onSelectProvince: (provCode: string) => void
  onSelectKabkota: (kabCode: string) => void
  onResetNational: () => void
}

let provFcPromise: Promise<any> | null = null
let kabFcPromise: Promise<any> | null = null

function fetchProvFc(): Promise<any> {
  if (!provFcPromise) {
    provFcPromise = fetch(`${PUBLIC_BASE_PATH}/data/indonesia-38-provinces.geojson`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
  }
  return provFcPromise
}

function fetchKabFc(): Promise<any> {
  if (!kabFcPromise) {
    kabFcPromise = fetch(`${PUBLIC_BASE_PATH}/data/indonesia-kabupaten.geojson`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
  }
  return kabFcPromise
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#cbd5e1').replace('#', '')
  if (clean.length !== 6) return `rgba(203, 213, 225, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default function PemetaanRisikoMap({
  selectedProvCode,
  selectedKabCode,
  lockedProv = false,
  dataByCode,
  legend,
  height = 510,
  onSelectProvince,
  onSelectKabkota,
  onResetNational,
}: PemetaanRisikoMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<OlMap | null>(null)
  const provLayerRef = useRef<VectorLayer<any> | null>(null)
  const kabLayerRef = useRef<VectorLayer<any> | null>(null)
  const provSrcRef = useRef<VectorSource | null>(null)
  const kabSrcRef = useRef<VectorSource | null>(null)

  const [hovered, setHovered] = useState<MapFeatureDatum | null>(null)
  const [geoReady, setGeoReady] = useState(false)

  const dataRef = useRef(dataByCode)
  dataRef.current = dataByCode
  const selectedProvRef = useRef(selectedProvCode)
  selectedProvRef.current = selectedProvCode
  const selectedKabRef = useRef(selectedKabCode)
  selectedKabRef.current = selectedKabCode
  const onProvRef = useRef(onSelectProvince)
  onProvRef.current = onSelectProvince
  const onKabRef = useRef(onSelectKabkota)
  onKabRef.current = onSelectKabkota
  const lockedRef = useRef(lockedProv)
  lockedRef.current = lockedProv

  // Initialize OpenLayers map once
  useEffect(() => {
    if (!containerRef.current) return

    const osmLayer = new TileLayer({
      source: new OSM({
        url: `${PUBLIC_BASE_PATH}/osm-tiles/{z}/{x}/{y}.png`,
        crossOrigin: 'anonymous',
      }),
      className: 'skdr-satusehat-osm',
    })

    const provSrc = new VectorSource()
    const kabSrc = new VectorSource()
    provSrcRef.current = provSrc
    kabSrcRef.current = kabSrc

    const provLayer = new VectorLayer({
      source: provSrc,
      zIndex: 2,
    })
    const kabLayer = new VectorLayer({
      source: kabSrc,
      zIndex: 3,
    })
    provLayerRef.current = provLayer
    kabLayerRef.current = kabLayer

    const map = new OlMap({
      target: containerRef.current,
      controls: [],
      layers: [osmLayer, provLayer, kabLayer],
      view: new View({
        center: fromLonLat(INDONESIA_CENTER),
        zoom: INDONESIA_ZOOM,
        minZoom: 3.6,
        maxZoom: 13,
      }),
    })

    map.on('pointermove', (evt) => {
      if (evt.dragging) return
      const isProvView = !selectedProvRef.current
      let found: MapFeatureDatum | null = null

      map.forEachFeatureAtPixel(
        evt.pixel,
        (feat) => {
          if (found) return
          if (!isProvView && feat.get('kode_kab')) {
            const code = String(feat.get('kode_kab')).padStart(4, '0')
            const nama = String(feat.get('nama_kab') || '')
            const datum = dataRef.current[code]
            found = datum || {
              code,
              name: nama,
              color: '#cbd5e1',
              badgeText: 'Belum Ada Data',
              badgeColor: '#62686f',
              primaryStat: 'Tidak ada penilaian pada filter aktif',
              details: [],
            }
            return
          }
          if (isProvView && feat.get('id_provinsi')) {
            const code = String(feat.get('id_provinsi')).padStart(2, '0')
            const nama = String(feat.get('provinsi') || '')
            const datum = dataRef.current[code]
            found = datum || {
              code,
              name: nama,
              color: '#cbd5e1',
              badgeText: 'Belum Ada Data',
              badgeColor: '#62686f',
              primaryStat: 'Belum ada data pada filter aktif',
              details: [],
            }
          }
        },
        { hitTolerance: 2 },
      )

      setHovered(found)
      const el = map.getTargetElement()
      if (el) el.style.cursor = found ? 'pointer' : ''
    })

    map.on('singleclick', (evt) => {
      const isProvView = !selectedProvRef.current
      let handled = false
      map.forEachFeatureAtPixel(evt.pixel, (feat) => {
        if (handled) return
        if (!isProvView && feat.get('kode_kab')) {
          const code = String(feat.get('kode_kab')).padStart(4, '0')
          onKabRef.current(code === selectedKabRef.current ? '' : code)
          handled = true
          return
        }
        if (isProvView && feat.get('id_provinsi') && !lockedRef.current) {
          const code = String(feat.get('id_provinsi')).padStart(2, '0')
          onProvRef.current(code)
          handled = true
        }
      })
    })

    mapRef.current = map

    // Load province boundaries immediately
    const fmt = new GeoJSON({ featureProjection: 'EPSG:3857' })
    void fetchProvFc().then((fc) => {
      if (!fc || !provSrcRef.current) return
      provSrcRef.current.clear()
      provSrcRef.current.addFeatures(fmt.readFeatures(fc))
      setGeoReady(true)
    })

    return () => {
      map.setTarget(undefined)
      mapRef.current = null
    }
  }, [])

  // Load Kab/Kota polygons for the selected province & smoothly fit map extent
  useEffect(() => {
    const map = mapRef.current
    const kabSrc = kabSrcRef.current
    if (!map || !kabSrc) return

    let active = true
    if (!selectedProvCode) {
      kabSrc.clear()
      map.getView().animate({
        center: fromLonLat(INDONESIA_CENTER),
        zoom: INDONESIA_ZOOM,
        duration: 320,
      })
      return
    }

    const pCode = selectedProvCode.padStart(2, '0')
    void fetchKabFc().then((fc) => {
      if (!active || !fc || !kabSrcRef.current || !mapRef.current) return
      const filteredFeatures = (fc.features || []).filter(
        (f: any) => String(f?.properties?.kode_prov || '').padStart(2, '0') === pCode,
      )
      const fmt = new GeoJSON({ featureProjection: 'EPSG:3857' })
      const olFeats = fmt.readFeatures({
        type: 'FeatureCollection',
        features: filteredFeatures,
      })
      kabSrcRef.current.clear()
      kabSrcRef.current.addFeatures(olFeats)

      const ext = createEmpty()
      const focusFeats = selectedKabCode
        ? olFeats.filter(
            (f) => String(f.get('kode_kab') || '').padStart(4, '0') === selectedKabCode.padStart(4, '0'),
          )
        : olFeats
      const targetList = focusFeats.length > 0 ? focusFeats : olFeats
      targetList.forEach((f) => {
        const g = f.getGeometry()
        if (g) extend(ext, g.getExtent())
      })
      if (!isEmpty(ext)) {
        mapRef.current.getView().fit(ext, {
          padding: [42, 42, 42, 42],
          duration: 360,
          maxZoom: selectedKabCode ? 11.2 : 9.8,
        })
      }
    })

    return () => {
      active = false
    }
  }, [selectedProvCode, selectedKabCode, geoReady])

  // Apply dynamic choropleth styling whenever dataByCode / selection changes
  useEffect(() => {
    const provLayer = provLayerRef.current
    const kabLayer = kabLayerRef.current
    if (!provLayer || !kabLayer) return

    const isProvView = !selectedProvCode
    const activeProv = selectedProvCode.padStart(2, '0')
    const activeKab = selectedKabCode.padStart(4, '0')

    provLayer.setStyle((feature) => {
      const code = String(feature.get('id_provinsi') || '').padStart(2, '0')
      if (!isProvView) {
        const isChosen = code === activeProv
        return new Style({
          fill: new Fill({ color: isChosen ? 'rgba(225, 251, 250, 0.22)' : 'rgba(241, 245, 249, 0.45)' }),
          stroke: new Stroke({
            color: isChosen ? '#0d6b67' : '#cbd5e1',
            width: isChosen ? 1.6 : 0.7,
          }),
        })
      }
      const datum = dataByCode[code]
      const fillHex = datum?.color || '#e4e5e7'
      return new Style({
        fill: new Fill({ color: hexToRgba(fillHex, datum ? 0.78 : 0.45) }),
        stroke: new Stroke({ color: '#ffffff', width: 1.1 }),
      })
    })

    kabLayer.setStyle((feature) => {
      if (isProvView) return undefined
      const code = String(feature.get('kode_kab') || '').padStart(4, '0')
      const datum = dataByCode[code]
      const isSelected = Boolean(selectedKabCode) && code === activeKab
      const fillHex = datum?.color || '#e4e5e7'
      return new Style({
        fill: new Fill({ color: hexToRgba(fillHex, datum ? (isSelected ? 0.92 : 0.8) : 0.45) }),
        stroke: new Stroke({
          color: isSelected ? '#141313' : '#ffffff',
          width: isSelected ? 2.6 : 1.1,
        }),
      })
    })
  }, [dataByCode, selectedProvCode, selectedKabCode, geoReady])

  const zoomBy = (delta: number) => {
    const view = mapRef.current?.getView()
    if (!view) return
    const cur = view.getZoom() ?? INDONESIA_ZOOM
    view.animate({ zoom: Math.max(3.6, Math.min(13, cur + delta)), duration: 180 })
  }

  const resetViewport = () => {
    const view = mapRef.current?.getView()
    if (!view) return
    if (selectedProvCode && kabSrcRef.current && kabSrcRef.current.getFeatures().length > 0) {
      const ext = createEmpty()
      kabSrcRef.current.getFeatures().forEach((f) => {
        const g = f.getGeometry()
        if (g) extend(ext, g.getExtent())
      })
      if (!isEmpty(ext)) {
        view.fit(ext, { padding: [42, 42, 42, 42], duration: 300, maxZoom: 9.8 })
        return
      }
    }
    view.animate({ center: fromLonLat(INDONESIA_CENTER), zoom: INDONESIA_ZOOM, duration: 280 })
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border border-[#e4e5e7] bg-[#eef5f6]"
      style={{ height: `${height}px` }}
      data-testid="pemetaan-risiko-map"
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-Left Zoom & Back to National Controls */}
      <div className="absolute left-3 top-3 z-10 flex items-start gap-2">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => zoomBy(1)}
            aria-label="Perbesar peta"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e5e7] bg-white/95 text-[#141313] shadow-xs transition hover:bg-[#f7f8f9]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(-1)}
            aria-label="Perkecil peta"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e5e7] bg-white/95 text-[#141313] shadow-xs transition hover:bg-[#f7f8f9]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetViewport}
            aria-label="Posisikan ulang peta"
            title="Posisikan ulang peta"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e5e7] bg-white/95 text-[#62686f] shadow-xs transition hover:bg-[#f7f8f9] hover:text-[#141313]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {selectedProvCode && !lockedProv && (
          <button
            type="button"
            onClick={onResetNational}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6eeee] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#0d6b67] shadow-xs transition hover:bg-[#e1fbfa]"
            data-testid="map-back-national"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Nasional
          </button>
        )}
      </div>

      {/* Top-Right Hover Detail Card */}
      {hovered && (
        <div className="pointer-events-none absolute right-3 top-3 z-10 w-[250px] space-y-1.5 rounded-xl border border-[#e4e5e7] bg-white/95 p-3 text-xs shadow-md backdrop-blur-xs">
          <div className="flex items-start justify-between gap-2 border-b border-[#f1f2f3] pb-1.5">
            <span className="font-bold text-[#141313]">{hovered.name}</span>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: hovered.badgeColor }}
            >
              {hovered.badgeText}
            </span>
          </div>
          <p className="text-[11.5px] font-semibold text-[#141313]">{hovered.primaryStat}</p>
          {hovered.details.length > 0 && (
            <div className="space-y-0.5 border-t border-[#f1f2f3] pt-1.5 text-[11px] text-[#62686f]">
              {hovered.details.slice(0, 5).map((d, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <span className="truncate">{d.label}</span>
                  <strong className="shrink-0 tabular-nums text-[#141313]">{d.value}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom-Left Floating Legend */}
      <div className="absolute bottom-3 left-3 z-10 rounded-xl border border-[#e4e5e7] bg-white/95 px-3.5 py-2.5 shadow-xs backdrop-blur-xs">
        <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#62686f]">
          {selectedProvCode ? 'Legenda Risiko Kab/Kota' : 'Legenda Risiko Provinsi'}
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px]">
          {legend.map((item) => (
            <div key={item.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 shrink-0 rounded-xs border border-black/10"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium text-[#141313]">{item.label}</span>
              {item.count !== undefined && (
                <span className="font-mono text-[10.5px] font-semibold text-[#62686f]">
                  ({item.count})
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-Right Quick Interaction Hint */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden rounded-lg border border-[#e4e5e7] bg-white/90 px-2.5 py-1 text-[11px] text-[#62686f] sm:block">
        {selectedProvCode
          ? 'Klik wilayah Kab/Kota untuk melihat profil risiko rinci'
          : 'Klik provinsi pada peta atau pilih dropdown Provinsi untuk drilldown Kab/Kota'}
      </div>
    </div>
  )
}
