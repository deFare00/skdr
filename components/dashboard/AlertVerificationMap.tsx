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
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import type { PetaVerifikasiItem } from '@/components/dasbor-menu/KinerjaView'

const INDONESIA_CENTER = [118.0, -2.2] as const
const DEFAULT_ZOOM = 4.2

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
  height = 340,
}: {
  points: PetaVerifikasiItem[]
  selectedProv: string | null
  onSelectProv: (prov: string | null) => void
  focusCenter?: [number, number]
  focusZoom?: number
  entityLabel?: string
  height?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<OlMap | null>(null)
  const pointsSourceRef = useRef<VectorSource | null>(null)
  const [hovered, setHovered] = useState<PetaVerifikasiItem | null>(null)
  const [mapReady, setMapReady] = useState(false)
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
      className: 'skdr-satusehat-osm',
    })

    const boundarySource = new VectorSource({
      url: `${PUBLIC_BASE_PATH}/data/indonesia-38-provinces.geojson`,
      format: new GeoJSON(),
    })

    const boundaryLayer = new VectorLayer({
      source: boundarySource,
      style: new Style({
        fill: new Fill({ color: 'rgba(255, 255, 255, 0.26)' }),
        stroke: new Stroke({ color: '#b8edea', width: 1 }),
      }),
    })

    const rawSource = new VectorSource()
    pointsSourceRef.current = rawSource

    const clusterSource = new Cluster({
      distance: 42,
      minDistance: 24,
      source: rawSource,
    })

    const styleCache: Record<string, Style[]> = {}

    const clusterLayer = new VectorLayer({
      source: clusterSource,
      style: (feature) => {
        const clustered = feature.get('features') as Feature[]
        if (!clustered || clustered.length === 0) return undefined

        const sumTotal = clustered.reduce(
          (acc, f) => acc + Number(f.get('total_alert') || 0),
          0,
        )
        const isSingle = clustered.length === 1
        const singleProv = isSingle ? (clustered[0].get('provinsi') as string) : ''
        const isSelected = Boolean(selectedProv && isSingle && singleProv === selectedProv)
        const palette = clusterPalette(sumTotal)

        const radius =
          sumTotal >= 500 ? 22 : sumTotal >= 100 ? 19 : sumTotal >= 10 ? 16 : 14
        const key = `${sumTotal}-${isSelected}-${radius}`
        if (styleCache[key]) return styleCache[key]

        const styles = [
          new Style({
            image: new CircleStyle({
              radius: radius + 6,
              fill: new Fill({ color: isSelected ? 'rgba(13, 107, 103, 0.32)' : palette.halo }),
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

    map.on('pointermove', (evt) => {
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
          setHovered({
            provinsi: `${sub.length} Wilayah Terklaster`,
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
        onSelectProv(null)
        return
      }
      const sub = hit.get('features') as Feature[] | undefined
      if (!sub || sub.length === 0) return
      if (sub.length === 1) {
        const p = sub[0].get('provinsi') as string
        onSelectProv(selectedProv === p ? null : p)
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

    mapRef.current = map
    setMapReady(true)

    return () => {
      map.setTarget(undefined)
      mapRef.current = null
      pointsSourceRef.current = null
    }
  }, [])

  // Sync features when data updates
  useEffect(() => {
    const src = pointsSourceRef.current
    if (!src || !mapReady) return
    src.clear()
    const valid = points.filter((p) => (p.total_alert || 0) > 0 && p.latitude && p.longitude)
    const features = valid.map((p) => {
      const f = new Feature({
        geometry: new Point(fromLonLat([p.longitude, p.latitude])),
        provinsi: p.provinsi,
        total_alert: p.total_alert,
        terverifikasi: p.terverifikasi,
        belum_verifikasi: p.belum_verifikasi,
        rawItem: p,
      })
      return f
    })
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
  }, [mapReady, baseCenter[0], baseCenter[1], baseZoom, selectedProv])

  // Smoothly pan when province/region selected from chart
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

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-[#e4e5e7] bg-[#e9f2f7]"
      style={{ height: `${height}px` }}
    >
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
          title="Tampilkan seluruh Indonesia"
          className="flex h-7 w-7 items-center justify-center text-[#62686f] transition hover:bg-[#f7f8f9] hover:text-[#141313]"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>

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
              Terverifikasi: <strong>{activeItem.terverifikasi.toLocaleString('id-ID')}</strong>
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
  )
}
