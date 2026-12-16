'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import OlMap from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import OSM from 'ol/source/OSM'
import GeoJSON from 'ol/format/GeoJSON'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'
import 'ol/ol.css'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import type { ClusterItem, MapCountDict, MapCountListPoint } from '@/lib/zoonosis-new-api'

const INDONESIA_CENTER: [number, number] = [118.0, -2.2]
const DEFAULT_ZOOM = 4.0

export interface ZoonosisMiniMapProps {
  mode: 'choropleth' | 'points' | 'clusters'
  accentHex: string
  countsDict?: MapCountDict
  pointsList?: MapCountListPoint[]
  clusters?: ClusterItem[]
  height?: number
  focusCenter?: [number, number]
  focusZoom?: number
  onSelectCluster?: (cl: ClusterItem) => void
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return `rgba(22, 179, 172, ${alpha})`
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default function ZoonosisMiniMap({
  mode,
  accentHex,
  countsDict,
  pointsList,
  clusters,
  height = 250,
  focusCenter,
  focusZoom,
  onSelectCluster,
}: ZoonosisMiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<OlMap | null>(null)
  const boundaryLayerRef = useRef<VectorLayer<any> | null>(null)
  const pointsSrcRef = useRef<VectorSource | null>(null)
  const [hovered, setHovered] = useState<{ title: string; subtitle: string } | null>(null)

  const baseCenter = focusCenter || INDONESIA_CENTER
  const baseZoom = focusZoom || DEFAULT_ZOOM

  const maxDictVal = useMemo(() => {
    if (!countsDict) return 1
    const vals = Object.values(countsDict).map((v) => Number(v?.n || 0))
    return Math.max(1, ...vals)
  }, [countsDict])

  const maxPtVal = useMemo(() => {
    if (!pointsList?.length) return 1
    return Math.max(1, ...pointsList.map((p) => Number(p.n || 0)))
  }, [pointsList])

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
        fill: new Fill({ color: 'rgba(241, 245, 249, 0.35)' }),
        stroke: new Stroke({ color: '#cbd5e1', width: 0.9 }),
      }),
    })
    boundaryLayerRef.current = boundaryLayer

    const pointsSrc = new VectorSource()
    pointsSrcRef.current = pointsSrc

    const pointsLayer = new VectorLayer({
      source: pointsSrc,
      style: (feature) => {
        const val = Number(feature.get('value') || 0)
        const radius = Number(feature.get('radius') || 10)
        const fillHex = String(feature.get('color') || accentHex)
        const label = String(feature.get('shortLabel') || (val > 0 ? val.toLocaleString('id-ID') : ''))
        return [
          new Style({
            image: new CircleStyle({
              radius: radius + 4,
              fill: new Fill({ color: hexToRgba(fillHex, 0.22) }),
            }),
          }),
          new Style({
            image: new CircleStyle({
              radius,
              fill: new Fill({ color: fillHex }),
              stroke: new Stroke({ color: '#ffffff', width: 1.5 }),
            }),
            text:
              label && radius >= 9
                ? new Text({
                    text: label,
                    fill: new Fill({ color: '#ffffff' }),
                    font: '600 9.5px "Plus Jakarta Sans", system-ui, sans-serif',
                  })
                : undefined,
          }),
        ]
      },
    })

    const map = new OlMap({
      target: containerRef.current,
      controls: [],
      layers: [osmLayer, boundaryLayer, pointsLayer],
      view: new View({
        center: fromLonLat(baseCenter),
        zoom: baseZoom,
        minZoom: 3.4,
        maxZoom: 13,
      }),
    })

    map.on('pointermove', (evt) => {
      if (evt.dragging) return
      let found: { title: string; subtitle: string } | null = null
      map.forEachFeatureAtPixel(evt.pixel, (feat) => {
        if (found) return
        const kind = feat.get('kind')
        if (kind === 'point' || kind === 'cluster') {
          found = {
            title: String(feat.get('title') || ''),
            subtitle: String(feat.get('subtitle') || ''),
          }
          return
        }
        const idProv = String(feat.get('id_provinsi') || '').padStart(2, '0')
        const provName = String(feat.get('provinsi') || '')
        if (provName) {
          const entry = countsDictRef.current?.[idProv]
          found = {
            title: entry?.nama || provName,
            subtitle: `${Number(entry?.n || 0).toLocaleString('id-ID')} kasus`,
          }
        }
      })
      setHovered(found)
      const targetEl = map.getTargetElement()
      if (targetEl) targetEl.style.cursor = found ? 'pointer' : ''
    })

    map.on('singleclick', (evt) => {
      if (!onSelectClusterRef.current) return
      map.forEachFeatureAtPixel(evt.pixel, (feat) => {
        if (feat.get('kind') === 'cluster') {
          const cl = feat.get('cluster') as ClusterItem | undefined
          if (cl) onSelectClusterRef.current?.(cl)
        }
      })
    })

    mapRef.current = map
    return () => {
      map.setTarget(undefined)
      mapRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const countsDictRef = useRef(countsDict)
  countsDictRef.current = countsDict

  const onSelectClusterRef = useRef(onSelectCluster)
  onSelectClusterRef.current = onSelectCluster

  // Update choropleth styling whenever countsDict changes
  useEffect(() => {
    const layer = boundaryLayerRef.current
    if (!layer) return
    layer.setStyle((feature) => {
      if (mode !== 'choropleth' || !countsDict) {
        return new Style({
          fill: new Fill({ color: 'rgba(241, 245, 249, 0.28)' }),
          stroke: new Stroke({ color: '#cbd5e1', width: 0.9 }),
        })
      }
      const code = String(feature.get('id_provinsi') || '').padStart(2, '0')
      const entry = countsDict[code]
      const n = Number(entry?.n || 0)
      if (n <= 0) {
        return new Style({
          fill: new Fill({ color: 'rgba(241, 245, 249, 0.45)' }),
          stroke: new Stroke({ color: '#cbd5e1', width: 0.9 }),
        })
      }
      const ratio = Math.min(1, Math.pow(n / maxDictVal, 0.45))
      const alpha = 0.22 + ratio * 0.62
      return new Style({
        fill: new Fill({ color: hexToRgba(accentHex, Number(alpha.toFixed(2))) }),
        stroke: new Stroke({ color: hexToRgba(accentHex, 0.85), width: 1.1 }),
      })
    })
  }, [mode, countsDict, maxDictVal, accentHex])

  // Update point/cluster features
  useEffect(() => {
    const src = pointsSrcRef.current
    if (!src) return
    src.clear()

    if (mode === 'points' && Array.isArray(pointsList)) {
      const feats = pointsList
        .filter((p) => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)) && Number(p.n) > 0)
        .map((p) => {
          const n = Number(p.n || 0)
          const r = Math.min(17, Math.max(7, 7 + Math.round(Math.sqrt(n / maxPtVal) * 10)))
          const f = new Feature({
            geometry: new Point(fromLonLat([Number(p.lng), Number(p.lat)])),
          })
          f.set('kind', 'point')
          f.set('value', n)
          f.set('radius', r)
          f.set('color', accentHex)
          f.set('shortLabel', n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))
          f.set('title', p.nama)
          f.set('subtitle', `${n.toLocaleString('id-ID')} kasus`)
          return f
        })
      src.addFeatures(feats)
    } else if (mode === 'clusters' && Array.isArray(clusters)) {
      const feats = clusters
        .filter((c) => c.lat != null && c.lng != null && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)))
        .map((c) => {
          const n = Number(c.kasus || 0)
          const isActive = String(c.status_label || '').toLowerCase().includes('aktif')
          const fillColor = isActive ? '#d93025' : '#f3a11e'
          const r = Math.min(18, Math.max(10, 9 + Math.round(Math.sqrt(Math.max(1, n)) * 1.1)))
          const f = new Feature({
            geometry: new Point(fromLonLat([Number(c.lng), Number(c.lat)])),
          })
          f.set('kind', 'cluster')
          f.set('cluster', c)
          f.set('value', n)
          f.set('radius', r)
          f.set('color', fillColor)
          f.set('shortLabel', String(n))
          f.set('title', `${c.nama_cluster} (${c.nama_penyakit})`)
          f.set('subtitle', `${c.kota}, ${c.propinsi} · ${n.toLocaleString('id-ID')} kasus · ${c.status_label}`)
          return f
        })
      src.addFeatures(feats)
    }
  }, [mode, pointsList, clusters, maxPtVal, accentHex])

  // Re-center if scope focus changes
  useEffect(() => {
    const view = mapRef.current?.getView()
    if (!view) return
    view.animate({
      center: fromLonLat(baseCenter),
      zoom: baseZoom,
      duration: 280,
    })
  }, [baseCenter[0], baseCenter[1], baseZoom]) // eslint-disable-line react-hooks/exhaustive-deps

  const zoomBy = (delta: number) => {
    const view = mapRef.current?.getView()
    if (!view) return
    const cur = view.getZoom() ?? baseZoom
    view.animate({ zoom: Math.max(3.4, Math.min(13, cur + delta)), duration: 180 })
  }

  const resetView = () => {
    const view = mapRef.current?.getView()
    if (!view) return
    view.animate({ center: fromLonLat(baseCenter), zoom: baseZoom, duration: 240 })
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-[#e4e5e7] bg-[#eef5f6]"
      style={{ height: `${height}px` }}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Compact SATUSEHAT zoom controls */}
      <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => zoomBy(1)}
          aria-label="Perbesar peta"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e4e5e7] bg-white/95 text-[#141313] shadow-xs transition hover:bg-[#f7f8f9]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(-1)}
          aria-label="Perkecil peta"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e4e5e7] bg-white/95 text-[#141313] shadow-xs transition hover:bg-[#f7f8f9]"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset tampilan peta"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e4e5e7] bg-white/95 text-[#62686f] shadow-xs transition hover:bg-[#f7f8f9] hover:text-[#141313]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Hover Tooltip Pill */}
      {hovered && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2 rounded-lg border border-[#e4e5e7] bg-white/95 px-3 py-1.5 text-[11.5px] shadow-sm backdrop-blur-xs">
          <span className="truncate font-semibold text-[#141313]">{hovered.title}</span>
          <span className="shrink-0 font-semibold tabular-nums" style={{ color: accentHex }}>
            {hovered.subtitle}
          </span>
        </div>
      )}
    </div>
  )
}
