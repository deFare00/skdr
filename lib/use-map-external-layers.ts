'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type OlMap from 'ol/Map'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import TileArcGISRest from 'ol/source/TileArcGISRest'
import OSM from 'ol/source/OSM'
import XYZ from 'ol/source/XYZ'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'
import { WindLayer } from 'ol-wind'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import {
  BNPB_LAYER_DEFS,
  INITIAL_EXTERNAL_LAYER_STATUSES,
  type BnpbLayerKey,
  type ExternalLayerStatuses,
  type ExternalOverlayHover,
  type MapLayerConfig,
} from '@/lib/map-layer-settings'
import type { MeteoLayerPoint } from '@/app/api/layers/meteo/route'
import type { BmkgQuakePoint } from '@/app/api/layers/bmkg/route'
import type { FirmsHotspotPoint } from '@/app/api/layers/firms/route'

function aqiBadgeColor(aqi: number): string {
  if (aqi <= 50) return '#047b5d'
  if (aqi <= 100) return '#d97706'
  if (aqi <= 150) return '#f3511b'
  return '#d93025'
}

function weatherBadgeColor(precip: number, temp: number): string {
  if (precip >= 6) return '#1e81e8'
  if (precip >= 1) return '#0ea5e9'
  if (temp >= 32) return '#f88000'
  return '#16b3ac'
}

function quakeBadgeColor(mag: number): string {
  if (mag >= 5.5) return '#c50a24'
  if (mag >= 4.8) return '#f3511b'
  return '#d97706'
}

export function useMapExternalLayers({
  mapRef,
  baseLayerRef,
  mapReady,
  config,
}: {
  mapRef: React.MutableRefObject<OlMap | null>
  baseLayerRef: React.MutableRefObject<TileLayer<any> | null>
  mapReady: boolean
  config: MapLayerConfig
}) {
  const bnpbLayersRef = useRef<Partial<Record<BnpbLayerKey, TileLayer<TileArcGISRest>>>>({})
  const weatherLayerRef = useRef<VectorLayer<VectorSource> | null>(null)
  const aqiLayerRef = useRef<VectorLayer<VectorSource> | null>(null)
  const bmkgLayerRef = useRef<VectorLayer<VectorSource> | null>(null)
  const firmsLayerRef = useRef<VectorLayer<VectorSource> | null>(null)
  const windLayerRef = useRef<any>(null)

  const meteoLoadedRef = useRef(false)
  const bmkgLoadedRef = useRef(false)
  const firmsLoadedRef = useRef(false)

  const [statuses, setStatuses] = useState<ExternalLayerStatuses>(INITIAL_EXTERNAL_LAYER_STATUSES)

  // Attach vector overlay layers once map is ready
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const weatherLayer = new VectorLayer({
      source: new VectorSource(),
      zIndex: 14,
      visible: false,
      style: (feat) => {
        const pt = feat.get('payload') as MeteoLayerPoint | undefined
        if (!pt) return undefined
        const color = weatherBadgeColor(pt.precipitation_mm, pt.temperature_c)
        const hasRain = pt.precipitation_mm >= 1
        return [
          ...(hasRain
            ? [
                new Style({
                  image: new CircleStyle({
                    radius: 17,
                    fill: new Fill({ color: 'rgba(30, 129, 232, 0.22)' }),
                    stroke: new Stroke({ color: '#1e81e8', width: 1.2, lineDash: [3, 2] }),
                  }),
                }),
              ]
            : []),
          new Style({
            image: new CircleStyle({
              radius: 12,
              fill: new Fill({ color }),
              stroke: new Stroke({ color: '#ffffff', width: 1.6 }),
            }),
            text: new Text({
              text: `${Math.round(pt.temperature_c)}°`,
              fill: new Fill({ color: '#ffffff' }),
              font: '700 10px Manrope, sans-serif',
            }),
          }),
        ]
      },
    })

    const aqiLayer = new VectorLayer({
      source: new VectorSource(),
      zIndex: 15,
      visible: false,
      style: (feat) => {
        const pt = feat.get('payload') as MeteoLayerPoint | undefined
        if (!pt) return undefined
        const color = aqiBadgeColor(pt.us_aqi)
        return new Style({
          image: new CircleStyle({
            radius: 12.5,
            fill: new Fill({ color }),
            stroke: new Stroke({ color: '#ffffff', width: 1.8 }),
          }),
          text: new Text({
            text: String(pt.us_aqi),
            fill: new Fill({ color: '#ffffff' }),
            font: '700 9.5px Manrope, sans-serif',
          }),
        })
      },
    })

    const firmsLayer = new VectorLayer({
      source: new VectorSource(),
      zIndex: 16,
      visible: false,
      style: (feat) => {
        const pt = feat.get('payload') as FirmsHotspotPoint | undefined
        if (!pt) return undefined
        const radius = pt.frp >= 35 ? 9 : pt.frp >= 22 ? 7.5 : 6
        const fill = pt.confidence === 'high' ? '#dc2626' : pt.confidence === 'nominal' ? '#f97316' : '#f59e0b'
        return [
          new Style({
            image: new CircleStyle({
              radius: radius + 5,
              fill: new Fill({ color: 'rgba(249, 115, 22, 0.28)' }),
            }),
          }),
          new Style({
            image: new CircleStyle({
              radius,
              fill: new Fill({ color: fill }),
              stroke: new Stroke({ color: '#fef08a', width: 1.6 }),
            }),
          }),
        ]
      },
    })

    const bmkgLayer = new VectorLayer({
      source: new VectorSource(),
      zIndex: 17,
      visible: false,
      style: (feat) => {
        const q = feat.get('payload') as BmkgQuakePoint | undefined
        if (!q) return undefined
        const color = quakeBadgeColor(q.magnitude)
        const radius = Math.max(11, Math.min(18, 6 + q.magnitude * 1.8))
        return [
          new Style({
            image: new CircleStyle({
              radius: radius + 7,
              fill: new Fill({ color: 'rgba(217, 48, 37, 0.16)' }),
              stroke: new Stroke({ color, width: 1.2, lineDash: [4, 3] }),
            }),
          }),
          new Style({
            image: new CircleStyle({
              radius,
              fill: new Fill({ color }),
              stroke: new Stroke({ color: '#ffffff', width: 1.8 }),
            }),
            text: new Text({
              text: `M${q.magnitude.toFixed(1)}`,
              fill: new Fill({ color: '#ffffff' }),
              font: '700 9.5px Manrope, sans-serif',
            }),
          }),
        ]
      },
    })

    weatherLayerRef.current = weatherLayer
    aqiLayerRef.current = aqiLayer
    firmsLayerRef.current = firmsLayer
    bmkgLayerRef.current = bmkgLayer

    map.addLayer(weatherLayer)
    map.addLayer(aqiLayer)
    map.addLayer(firmsLayer)
    map.addLayer(bmkgLayer)

    return () => {
      map.removeLayer(weatherLayer)
      map.removeLayer(aqiLayer)
      map.removeLayer(firmsLayer)
      map.removeLayer(bmkgLayer)
      Object.values(bnpbLayersRef.current).forEach((l) => {
        if (l) map.removeLayer(l)
      })
      bnpbLayersRef.current = {}
      if (windLayerRef.current) {
        try {
          windLayerRef.current.stop?.()
          map.removeLayer(windLayerRef.current)
        } catch {}
        windLayerRef.current = null
      }
      meteoLoadedRef.current = false
      bmkgLoadedRef.current = false
      firmsLoadedRef.current = false
    }
  }, [mapReady, mapRef])

  // Sync Basemap selection
  useEffect(() => {
    const base = baseLayerRef.current
    if (!base || !mapReady) return
    if (config.basemap === 'none') {
      base.setVisible(false)
      return
    }
    base.setVisible(true)
    if (config.basemap === 'satellite') {
      base.setSource(
        new XYZ({
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          crossOrigin: 'anonymous',
        }),
      )
      base.setOpacity(0.95)
    } else if (config.basemap === 'osm') {
      base.setSource(
        new OSM({
          url: `${PUBLIC_BASE_PATH}/osm-tiles/{z}/{x}/{y}.png`,
          crossOrigin: 'anonymous',
        }),
      )
      base.setOpacity(1)
    } else {
      // SATUSEHAT Light (clean muted cartography)
      base.setSource(
        new OSM({
          url: `${PUBLIC_BASE_PATH}/osm-tiles/{z}/{x}/{y}.png`,
          crossOrigin: 'anonymous',
        }),
      )
      base.setOpacity(0.68)
    }
  }, [config.basemap, mapReady, baseLayerRef])

  // Sync BNPB InaRISK ArcGIS REST layers (lazy attach on first activation)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    for (const def of BNPB_LAYER_DEFS) {
      const enabled = Boolean(config.bnpb[def.key])
      let layer = bnpbLayersRef.current[def.key]
      if (enabled && !layer) {
        layer = new TileLayer({
          source: new TileArcGISRest({
            url: def.url,
            params: { transparent: true },
            crossOrigin: 'anonymous',
          }),
          zIndex: def.zIndex,
          opacity: config.bnpbOpacity,
          visible: true,
        })
        bnpbLayersRef.current[def.key] = layer
        map.addLayer(layer)
      } else if (layer) {
        layer.setVisible(enabled)
        layer.setOpacity(config.bnpbOpacity)
      }
    }
  }, [config.bnpb, config.bnpbOpacity, mapReady, mapRef])

  // Sync Open-Meteo (Weather + Air Quality)
  useEffect(() => {
    if (!mapReady) return
    weatherLayerRef.current?.setVisible(config.meteoWeather)
    aqiLayerRef.current?.setVisible(config.meteoAqi)

    if (!config.meteoWeather && !config.meteoAqi) return
    if (meteoLoadedRef.current) return

    let cancelled = false
    meteoLoadedRef.current = true
    setStatuses((prev) => ({
      ...prev,
      meteoWeather: config.meteoWeather ? { state: 'loading' } : prev.meteoWeather,
      meteoAqi: config.meteoAqi ? { state: 'loading' } : prev.meteoAqi,
    }))

    void fetch(`${PUBLIC_BASE_PATH}/api/layers/meteo`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return
        if (!json || !Array.isArray(json.points)) {
          meteoLoadedRef.current = false
          setStatuses((prev) => ({
            ...prev,
            meteoWeather: { state: 'error' },
            meteoAqi: { state: 'error' },
          }))
          return
        }
        const points = json.points as MeteoLayerPoint[]
        const weatherFeats = points.map(
          (pt) =>
            new Feature({
              geometry: new Point(fromLonLat([pt.lng, pt.lat])),
              overlayKind: 'meteoWeather',
              payload: pt,
            }),
        )
        const aqiFeats = points.map(
          (pt) =>
            new Feature({
              geometry: new Point(fromLonLat([pt.lng + 0.18, pt.lat - 0.15])),
              overlayKind: 'meteoAqi',
              payload: pt,
            }),
        )
        weatherLayerRef.current?.getSource()?.clear()
        weatherLayerRef.current?.getSource()?.addFeatures(weatherFeats)
        aqiLayerRef.current?.getSource()?.clear()
        aqiLayerRef.current?.getSource()?.addFeatures(aqiFeats)

        setStatuses((prev) => ({
          ...prev,
          meteoWeather: {
            state: json.weather_source === 'live' ? 'live' : 'fallback',
            count: points.length,
            updatedAt: json.fetched_at,
          },
          meteoAqi: {
            state: json.aqi_source === 'live' ? 'live' : 'fallback',
            count: points.length,
            updatedAt: json.fetched_at,
          },
        }))
      })
      .catch(() => {
        if (cancelled) return
        meteoLoadedRef.current = false
        setStatuses((prev) => ({
          ...prev,
          meteoWeather: { state: 'error' },
          meteoAqi: { state: 'error' },
        }))
      })

    return () => {
      cancelled = true
    }
  }, [config.meteoWeather, config.meteoAqi, mapReady])

  // Sync BMKG TEWS Earthquakes
  useEffect(() => {
    if (!mapReady) return
    bmkgLayerRef.current?.setVisible(config.bmkgQuakes)
    if (!config.bmkgQuakes || bmkgLoadedRef.current) return

    let cancelled = false
    bmkgLoadedRef.current = true
    setStatuses((prev) => ({ ...prev, bmkgQuakes: { state: 'loading' } }))

    void fetch(`${PUBLIC_BASE_PATH}/api/layers/bmkg`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return
        if (!json || !Array.isArray(json.quakes)) {
          bmkgLoadedRef.current = false
          setStatuses((prev) => ({ ...prev, bmkgQuakes: { state: 'error' } }))
          return
        }
        const quakes = json.quakes as BmkgQuakePoint[]
        const feats = quakes.map(
          (q) =>
            new Feature({
              geometry: new Point(fromLonLat([q.lng, q.lat])),
              overlayKind: 'bmkgQuakes',
              payload: q,
            }),
        )
        bmkgLayerRef.current?.getSource()?.clear()
        bmkgLayerRef.current?.getSource()?.addFeatures(feats)
        setStatuses((prev) => ({
          ...prev,
          bmkgQuakes: {
            state: json.source === 'live' ? 'live' : 'fallback',
            count: quakes.length,
            updatedAt: json.fetched_at,
          },
        }))
      })
      .catch(() => {
        if (cancelled) return
        bmkgLoadedRef.current = false
        setStatuses((prev) => ({ ...prev, bmkgQuakes: { state: 'error' } }))
      })

    return () => {
      cancelled = true
    }
  }, [config.bmkgQuakes, mapReady])

  // Sync NASA FIRMS Hotspots
  useEffect(() => {
    if (!mapReady) return
    firmsLayerRef.current?.setVisible(config.nasaFirms)
    if (!config.nasaFirms || firmsLoadedRef.current) return

    let cancelled = false
    firmsLoadedRef.current = true
    setStatuses((prev) => ({ ...prev, nasaFirms: { state: 'loading' } }))

    void fetch(`${PUBLIC_BASE_PATH}/api/layers/firms`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return
        if (!json || !Array.isArray(json.hotspots)) {
          firmsLoadedRef.current = false
          setStatuses((prev) => ({ ...prev, nasaFirms: { state: 'error' } }))
          return
        }
        const hotspots = json.hotspots as FirmsHotspotPoint[]
        const feats = hotspots.map(
          (h) =>
            new Feature({
              geometry: new Point(fromLonLat([h.lng, h.lat])),
              overlayKind: 'nasaFirms',
              payload: h,
            }),
        )
        firmsLayerRef.current?.getSource()?.clear()
        firmsLayerRef.current?.getSource()?.addFeatures(feats)
        setStatuses((prev) => ({
          ...prev,
          nasaFirms: {
            state: json.source === 'live' ? 'live' : 'fallback',
            count: hotspots.length,
            updatedAt: json.fetched_at,
          },
        }))
      })
      .catch(() => {
        if (cancelled) return
        firmsLoadedRef.current = false
        setStatuses((prev) => ({ ...prev, nasaFirms: { state: 'error' } }))
      })

    return () => {
      cancelled = true
    }
  }, [config.nasaFirms, mapReady])

  // Sync NOAA GFS Wind Flow (ol-wind WindLayer)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    if (windLayerRef.current) {
      windLayerRef.current.setVisible?.(config.windFlow)
      if (config.windFlow) windLayerRef.current.start?.()
      else windLayerRef.current.stop?.()
      return
    }
    if (!config.windFlow) return

    let cancelled = false
    setStatuses((prev) => ({ ...prev, windFlow: { state: 'loading' } }))

    void (async () => {
      try {
        const res = await fetch(`${PUBLIC_BASE_PATH}/wind-data`)
        if (!res.ok || cancelled) {
          if (!cancelled) setStatuses((prev) => ({ ...prev, windFlow: { state: 'error' } }))
          return
        }
        const windSource = res.headers.get('x-wind-source') === 'live' ? 'live' : 'fallback'
        const windData = await res.json()
        if (cancelled || !Array.isArray(windData)) return

        const layer = new WindLayer(windData as any, {
          zIndex: 18,
          windOptions: {
            velocityScale: 0.015,
            paths: 320,
            colorScale: [
              'rgb(13, 107, 103)',
              'rgb(22, 179, 172)',
              'rgb(30, 129, 232)',
              'rgb(217, 119, 6)',
              'rgb(243, 81, 27)',
              'rgb(197, 10, 36)',
            ],
            lineWidth: 2,
            generateParticleOption: true,
          },
          fieldOptions: { wrapX: true },
        } as any)

        map.addLayer(layer as any)
        windLayerRef.current = layer
        layer.setVisible?.(true)
        ;(layer as any).start?.()
        setStatuses((prev) => ({
          ...prev,
          windFlow: { state: windSource, updatedAt: new Date().toISOString() },
        }))
      } catch {
        if (!cancelled) setStatuses((prev) => ({ ...prev, windFlow: { state: 'error' } }))
      }
    })()

    return () => {
      cancelled = true
    }
  }, [config.windFlow, mapReady, mapRef])

  // Unified pixel inspector for external point overlays
  const inspectExternalPixel = useCallback(
    (pixel: number[]): ExternalOverlayHover | null => {
      const map = mapRef.current
      if (!map) return null
      const overlayLayers = new Set<any>(
        [bmkgLayerRef.current, firmsLayerRef.current, aqiLayerRef.current, weatherLayerRef.current].filter(
          Boolean,
        ),
      )

      let result: ExternalOverlayHover | null = null
      map.forEachFeatureAtPixel(
        pixel,
        (feat) => {
          if (result) return
          const kind = feat.get('overlayKind') as string | undefined
          const payload = feat.get('payload')
          if (!kind || !payload) return

          if (kind === 'bmkgQuakes') {
            const q = payload as BmkgQuakePoint
            result = {
              source: 'BMKG TEWS',
              title: q.wilayah,
              badgeText: `M ${q.magnitude.toFixed(1)}`,
              badgeColor: quakeBadgeColor(q.magnitude),
              primaryStat: `${q.tanggal} · ${q.jam} · Kedalaman ${q.depth_km}`,
              details: [
                { label: 'Kategori', value: q.category === 'dirasakan' ? 'Dirasakan' : 'M ≥ 5.0 Terkini' },
                { label: 'Potensi', value: q.potensi },
                ...(q.dirasakan && q.dirasakan !== '-' ? [{ label: 'Dirasakan', value: q.dirasakan }] : []),
                { label: 'Koordinat', value: `${q.lat.toFixed(2)}, ${q.lng.toFixed(2)}` },
              ],
            }
          } else if (kind === 'nasaFirms') {
            const h = payload as FirmsHotspotPoint
            result = {
              source: 'NASA FIRMS',
              title: h.region,
              badgeText: h.confidence === 'high' ? 'TINGGI' : h.confidence === 'nominal' ? 'NOMINAL' : 'RENDAH',
              badgeColor: h.confidence === 'high' ? '#d93025' : '#f3511b',
              primaryStat: `FRP ${h.frp.toFixed(1)} MW · Suhu Kecerahan ${h.brightness.toFixed(1)} K`,
              details: [
                { label: 'Satelit', value: h.satellite },
                { label: 'Akuisisi', value: `${h.acq_date} ${h.acq_time}`.trim() },
                { label: 'Koordinat', value: `${h.lat.toFixed(2)}, ${h.lng.toFixed(2)}` },
              ],
            }
          } else if (kind === 'meteoAqi') {
            const p = payload as MeteoLayerPoint
            result = {
              source: 'Open-Meteo Kualitas Udara',
              title: p.provinsi,
              badgeText: `AQI ${p.us_aqi}`,
              badgeColor: aqiBadgeColor(p.us_aqi),
              primaryStat: `Kategori: ${p.aqi_category}`,
              details: [
                { label: 'Partikulat PM2.5', value: `${p.pm2_5} µg/m³` },
                { label: 'Suhu / Kelembapan', value: `${p.temperature_c}°C · ${p.humidity_pct}%` },
                { label: 'Risiko ISPA', value: p.us_aqi > 100 ? 'Perlu Waspada' : 'Normal' },
              ],
            }
          } else if (kind === 'meteoWeather') {
            const p = payload as MeteoLayerPoint
            result = {
              source: 'Open-Meteo Cuaca',
              title: p.provinsi,
              badgeText: `${p.temperature_c}°C`,
              badgeColor: weatherBadgeColor(p.precipitation_mm, p.temperature_c),
              primaryStat: `${p.weather_label} · Curah Hujan ${p.precipitation_mm} mm`,
              details: [
                { label: 'Kelembapan Relatif', value: `${p.humidity_pct}%` },
                { label: 'Kecepatan Angin', value: `${p.wind_speed_kmh} km/j` },
                { label: 'PM2.5 / AQI', value: `${p.pm2_5} µg/m³ (AQI ${p.us_aqi})` },
              ],
            }
          }
        },
        {
          layerFilter: (l) => overlayLayers.has(l),
          hitTolerance: 6,
        },
      )
      return result
    },
    [mapRef],
  )

  return { statuses, inspectExternalPixel }
}
