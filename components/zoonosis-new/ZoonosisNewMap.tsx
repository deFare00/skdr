'use client'
// Interactive multi-level OpenLayers 10 map for Dasbor Zoonosis (New)
// Integrates /boundaries, /map-counts (level 1-4), /map-cases, /map-ebs-alerts, and /clusters

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import OlMap from 'ol/Map'
import View from 'ol/View'
import Overlay from 'ol/Overlay'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Cluster from 'ol/source/Cluster'
import OSM from 'ol/source/OSM'
import XYZ from 'ol/source/XYZ'
import GeoJSON from 'ol/format/GeoJSON'
import Feature, { type FeatureLike } from 'ol/Feature'
import Point from 'ol/geom/Point'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'
import { fromLonLat } from 'ol/proj'
import { createEmpty, extend, isEmpty } from 'ol/extent'
import 'ol/ol.css'
import {
  AlertTriangle,
  Crosshair,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react'
import { TtdkAlert, TtdkButton, TtdkCheckbox, TtdkSelectbox } from '@/components/ui/Satusehat'
import { PUBLIC_BASE_PATH } from '@/lib/public-path'
import {
  type ClusterItem,
  type MapCasePoint,
  type MapCountDict,
  type MapCountListPoint,
  type MapEbsAlertPoint,
  type ZoonosisMetadata,
  type ZoonosisNewFilters,
  nf,
  qsFrom,
  toNum,
  zFetch,
} from '@/lib/zoonosis-new-api'

type BaseMap = 'light' | 'osm' | 'satellite' | 'none'
type MapLevel = 1 | 2 | 3 | 4

type PopupState =
  | { kind: 'area'; kode: string; nama: string; id: number; n: number; level: number }
  | { kind: 'agg'; pt: MapCountListPoint; level: number }
  | { kind: 'case'; pt: MapCasePoint }
  | { kind: 'ebs'; pt: MapEbsAlertPoint }
  | { kind: 'cluster'; cl: ClusterItem }
  | { kind: 'cluster-group'; count: number; items: Array<{ label: string; sub?: string }> }

function baseTileSource(b: BaseMap) {
  if (b === 'satellite') {
    return new XYZ({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      crossOrigin: 'anonymous',
      attributions: 'Esri',
    })
  }
  return new OSM({ url: `${PUBLIC_BASE_PATH}/osm-tiles/{z}/{x}/{y}.png`, crossOrigin: 'anonymous' })
}

function choroFillColor(n: number, maxN: number, alpha: number): string {
  if (n <= 0) return `rgba(241, 245, 249, ${(alpha * 0.65).toFixed(2)})`
  const ratio = maxN > 0 ? n / maxN : 0
  if (ratio >= 0.75) return `rgba(185, 28, 28, ${alpha.toFixed(2)})`
  if (ratio >= 0.45) return `rgba(234, 88, 12, ${alpha.toFixed(2)})`
  if (ratio >= 0.2) return `rgba(245, 158, 11, ${alpha.toFixed(2)})`
  return `rgba(22, 179, 172, ${alpha.toFixed(2)})`
}

export default function ZoonosisNewMap({
  metadata,
  filters,
  clusters,
  onSelectProvince,
  onSelectCity,
  refreshKey,
}: {
  metadata: ZoonosisMetadata | null
  filters: ZoonosisNewFilters
  clusters: ClusterItem[]
  onSelectProvince: (idProp: string) => void
  onSelectCity: (idKota: string) => void
  refreshKey: number
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const mapElRef = useRef<HTMLDivElement>(null)
  const [popNode] = useState<HTMLDivElement | null>(() =>
    typeof document !== 'undefined' ? document.createElement('div') : null,
  )

  const [mapDisease, setMapDisease] = useState<string>(filters.id_penyakit || '8')
  const [mapDiagnosa, setMapDiagnosa] = useState<string>(
    filters.id_penyakit && filters.id_penyakit !== '8'
      ? '0'
      : filters.diagnosa_no !== '0' && filters.diagnosa_no
        ? filters.diagnosa_no
        : '31',
  )
  const [mapLevel, setMapLevel] = useState<MapLevel>(1)
  const [baseMap, setBaseMap] = useState<BaseMap>('osm')
  const [showChoro, setShowChoro] = useState(true)
  const [showCases, setShowCases] = useState(true)
  const [showEbsAlerts, setShowEbsAlerts] = useState(true)
  const [showClusters, setShowClusters] = useState(true)
  const [choroOpacity, setChoroOpacity] = useState(0.78)
  const [fs, setFs] = useState(false)

  const [boundaries, setBoundaries] = useState<any>(null)
  const [countsDict, setCountsDict] = useState<MapCountDict>({})
  const [countsList, setCountsList] = useState<MapCountListPoint[]>([])
  const [mapCases, setMapCases] = useState<MapCasePoint[]>([])
  const [ebsAlerts, setEbsAlerts] = useState<MapEbsAlertPoint[]>([])
  const [loading, setLoading] = useState(false)
  const [errMsg, setErrMsg] = useState<string | null>(null)
  const [popup, setPopup] = useState<PopupState | null>(null)

  // Keep map disease/level aligned when global filter changes
  useEffect(() => {
    if (filters.id_penyakit) {
      setMapDisease(filters.id_penyakit)
      if (filters.id_penyakit === '8') {
        setMapDiagnosa(filters.diagnosa_no && filters.diagnosa_no !== '0' ? filters.diagnosa_no : '31')
      } else {
        setMapDiagnosa('0')
      }
    }
  }, [filters.id_penyakit, filters.diagnosa_no])

  useEffect(() => {
    if (toNum(filters.id_kota) > 0) setMapLevel(3)
    else if (toNum(filters.id_prop) > 0) setMapLevel(2)
    else setMapLevel(1)
  }, [filters.id_prop, filters.id_kota])

  const loadMapData = useCallback(async () => {
    const controller = new AbortController()
    setLoading(true)
    setErrMsg(null)
    try {
      const effectiveDiag = mapDisease === '8' ? mapDiagnosa : '0'
      const boundaryLevel = mapLevel === 1 ? 0 : mapLevel === 2 ? 1 : toNum(filters.id_prop) > 0 ? 1 : 0
      const bQs = qsFrom({
        level: boundaryLevel,
        id_prop: boundaryLevel === 1 ? filters.id_prop || '0' : '0',
        id_kota: '0',
        id_distrik: '0',
      })
      const cQs = qsFrom({
        tgl1: filters.tgl1,
        tgl2: filters.tgl2,
        id_prop: filters.id_prop || '0',
        id_kota: filters.id_kota || '0',
        id_penyakit: mapDisease,
        diagnosa_no: effectiveDiag,
        status: filters.status,
        level: mapLevel,
      })
      const caseQs = qsFrom({
        tgl1: filters.tgl1,
        tgl2: filters.tgl2,
        id_prop: filters.id_prop || '0',
        id_kota: filters.id_kota || '0',
        id_penyakit: mapDisease,
        diagnosa_no: effectiveDiag,
        status: filters.status,
      })
      const ebsQs = qsFrom({
        tgl1: filters.tgl1,
        tgl2: filters.tgl2,
        id_prop: filters.id_prop || '0',
        id_kota: filters.id_kota || '0',
        id_penyakit: mapDisease,
      })

      const [bRes, cntRes, casRes, ebsRes] = await Promise.allSettled([
        zFetch<any>(`/boundaries?${bQs}`, controller.signal),
        zFetch<MapCountDict | MapCountListPoint[]>(`/map-counts?${cQs}`, controller.signal),
        zFetch<MapCasePoint[]>(`/map-cases?${caseQs}`, controller.signal),
        zFetch<MapEbsAlertPoint[]>(`/map-ebs-alerts?${ebsQs}`, controller.signal),
      ])

      if (bRes.status === 'fulfilled') setBoundaries(bRes.value)
      if (cntRes.status === 'fulfilled') {
        const val = cntRes.value
        if (Array.isArray(val)) {
          setCountsList(val)
          setCountsDict({})
        } else if (val && typeof val === 'object') {
          setCountsDict(val as MapCountDict)
          setCountsList([])
        } else {
          setCountsDict({})
          setCountsList([])
        }
      }
      if (casRes.status === 'fulfilled') setMapCases(Array.isArray(casRes.value) ? casRes.value : [])
      if (ebsRes.status === 'fulfilled') setEbsAlerts(Array.isArray(ebsRes.value) ? ebsRes.value : [])

      const firstBad = [bRes, cntRes, casRes, ebsRes].find((r) => r.status === 'rejected') as
        | PromiseRejectedResult
        | undefined
      if (firstBad && bRes.status === 'rejected' && cntRes.status === 'rejected') {
        setErrMsg(firstBad.reason?.message || 'Gagal memuat lapisan peta API Zoonosis')
      }
    } finally {
      setLoading(false)
    }
    return () => controller.abort()
  }, [
    filters.tgl1,
    filters.tgl2,
    filters.id_prop,
    filters.id_kota,
    filters.status,
    mapDisease,
    mapDiagnosa,
    mapLevel,
    refreshKey,
  ])

  useEffect(() => {
    void loadMapData()
  }, [loadMapData])

  // OpenLayers instance setup
  const mapRef = useRef<OlMap | null>(null)
  const tileRef = useRef<TileLayer<any> | null>(null)
  const choroSrc = useRef(new VectorSource())
  const aggSrc = useRef(new VectorSource())
  const casesSrc = useRef(new VectorSource())
  const casesClusterSrc = useRef(new Cluster({ distance: 34, minDistance: 12, source: casesSrc.current }))
  const ebsSrc = useRef(new VectorSource())
  const ebsClusterSrc = useRef(new Cluster({ distance: 36, minDistance: 12, source: ebsSrc.current }))
  const clusSrc = useRef(new VectorSource())

  const choroLayer = useRef<VectorLayer<any> | null>(null)
  const aggLayer = useRef<VectorLayer<any> | null>(null)
  const casesLayer = useRef<VectorLayer<any> | null>(null)
  const ebsLayer = useRef<VectorLayer<any> | null>(null)
  const clusLayer = useRef<VectorLayer<any> | null>(null)
  const overlayRef = useRef<Overlay | null>(null)

  const maxDictCount = useMemo(() => {
    const vals = Object.values(countsDict).map((x) => toNum(x.n))
    return vals.length ? Math.max(...vals, 1) : 1
  }, [countsDict])

  const dictLookupRef = useRef<{ dict: MapCountDict; maxN: number; opacity: number; level: number }>({
    dict: {},
    maxN: 1,
    opacity: 0.78,
    level: 1,
  })
  dictLookupRef.current = { dict: countsDict, maxN: maxDictCount, opacity: choroOpacity, level: mapLevel }

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return

    const tile = new TileLayer({
      source: baseTileSource('osm'),
      zIndex: 0,
      className: 'zoonosis-base-tile',
    })
    tileRef.current = tile

    const cLayer = new VectorLayer({
      source: choroSrc.current,
      zIndex: 1,
      className: 'zoonosis-vec-choro',
      style: (feat: FeatureLike) => {
        const { dict, maxN, opacity } = dictLookupRef.current
        const kode = String(feat.get('kode') || '')
        const entry = dict[kode]
        const n = entry ? toNum(entry.n) : 0
        return new Style({
          fill: new Fill({ color: choroFillColor(n, maxN, opacity) }),
          stroke: new Stroke({ color: n > 0 ? '#0f172a' : '#94a3b8', width: n > 0 ? 1.15 : 0.7 }),
        })
      },
    })
    choroLayer.current = cLayer

    const aLayer = new VectorLayer({
      source: aggSrc.current,
      zIndex: 2,
      className: 'zoonosis-vec-agg',
      style: (feat: FeatureLike) => {
        const n = toNum(feat.get('n'))
        const radius = Math.max(5, Math.min(20, 5 + Math.sqrt(Math.max(n, 0)) * 2.2))
        return new Style({
          image: new CircleStyle({
            radius,
            fill: new Fill({ color: n > 0 ? 'rgba(13, 107, 103, 0.86)' : 'rgba(148, 163, 184, 0.45)' }),
            stroke: new Stroke({ color: '#ffffff', width: 1.5 }),
          }),
          text: n > 0
            ? new Text({
                text: String(n),
                fill: new Fill({ color: '#ffffff' }),
                font: '700 10px Manrope, sans-serif',
              })
            : undefined,
        })
      },
    })
    aggLayer.current = aLayer

    const csLayer = new VectorLayer({
      source: casesClusterSrc.current,
      zIndex: 3,
      className: 'zoonosis-vec-cases',
      style: (feat: FeatureLike) => {
        const inner = (feat.get('features') as Feature[] | undefined) || []
        const len = inner.length
        const r = len > 1 ? Math.min(18, 8 + Math.sqrt(len) * 2) : 6
        return new Style({
          image: new CircleStyle({
            radius: r,
            fill: new Fill({ color: '#0284c7' }),
            stroke: new Stroke({ color: '#ffffff', width: 1.8 }),
          }),
          text:
            len > 1
              ? new Text({
                  text: String(len),
                  fill: new Fill({ color: '#ffffff' }),
                  font: '700 10px Manrope, sans-serif',
                })
              : undefined,
        })
      },
    })
    casesLayer.current = csLayer

    const ebLayer = new VectorLayer({
      source: ebsClusterSrc.current,
      zIndex: 4,
      className: 'zoonosis-vec-ebs',
      style: (feat: FeatureLike) => {
        const inner = (feat.get('features') as Feature[] | undefined) || []
        const len = inner.length
        const r = len > 1 ? Math.min(19, 8 + Math.sqrt(len) * 2) : 6.5
        return new Style({
          image: new CircleStyle({
            radius: r,
            fill: new Fill({ color: '#ea580c' }),
            stroke: new Stroke({ color: '#ffffff', width: 1.8 }),
          }),
          text:
            len > 1
              ? new Text({
                  text: String(len),
                  fill: new Fill({ color: '#ffffff' }),
                  font: '700 10px Manrope, sans-serif',
                })
              : undefined,
        })
      },
    })
    ebsLayer.current = ebLayer

    const kLayer = new VectorLayer({
      source: clusSrc.current,
      zIndex: 5,
      className: 'zoonosis-vec-clus',
      style: () =>
        new Style({
          image: new CircleStyle({
            radius: 10,
            fill: new Fill({ color: 'rgba(220, 38, 38, 0.9)' }),
            stroke: new Stroke({ color: '#fef08a', width: 2.5 }),
          }),
          text: new Text({
            text: 'KLB',
            fill: new Fill({ color: '#ffffff' }),
            font: '800 8px Manrope, sans-serif',
          }),
        }),
    })
    clusLayer.current = kLayer

    const ov = new Overlay({
      element: popNode || undefined,
      positioning: 'bottom-center',
      offset: [0, -10],
      stopEvent: true,
    })
    overlayRef.current = ov

    const m = new OlMap({
      target: mapElRef.current,
      layers: [tile, cLayer, aLayer, csLayer, ebLayer, kLayer],
      overlays: [ov],
      view: new View({
        center: fromLonLat([118, -2.5]),
        zoom: 4.3,
        minZoom: 3.2,
        maxZoom: 16,
      }),
    })

    m.on('singleclick', (evt) => {
      let handled = false
      m.forEachFeatureAtPixel(
        evt.pixel,
        (feat, layer) => {
          if (handled) return true
          if (layer === clusLayer.current) {
            const cl = feat.get('clusterObj') as ClusterItem | undefined
            if (cl) {
              setPopup({ kind: 'cluster', cl })
              ov.setPosition(evt.coordinate)
              handled = true
              return true
            }
          }
          if (layer === casesLayer.current) {
            const inner = (feat.get('features') as Feature[] | undefined) || []
            if (inner.length === 1) {
              setPopup({ kind: 'case', pt: inner[0].get('caseObj') as MapCasePoint })
            } else {
              setPopup({
                kind: 'cluster-group',
                count: inner.length,
                items: inner.slice(0, 6).map((x) => {
                  const pt = x.get('caseObj') as MapCasePoint
                  return { label: pt.no_pe, sub: `${pt.unit_pelapor || '-'} · ${pt.tgl_laporan}` }
                }),
              })
            }
            ov.setPosition(evt.coordinate)
            handled = true
            return true
          }
          if (layer === ebsLayer.current) {
            const inner = (feat.get('features') as Feature[] | undefined) || []
            if (inner.length === 1) {
              setPopup({ kind: 'ebs', pt: inner[0].get('ebsObj') as MapEbsAlertPoint })
            } else {
              setPopup({
                kind: 'cluster-group',
                count: inner.length,
                items: inner.slice(0, 6).map((x) => {
                  const pt = x.get('ebsObj') as MapEbsAlertPoint
                  return { label: pt.unit, sub: `${pt.kota} · ${pt.kasus_belum} kasus belum PE` }
                }),
              })
            }
            ov.setPosition(evt.coordinate)
            handled = true
            return true
          }
          if (layer === aggLayer.current) {
            const pt = feat.get('aggObj') as MapCountListPoint | undefined
            if (pt) {
              setPopup({ kind: 'agg', pt, level: dictLookupRef.current.level })
              ov.setPosition(evt.coordinate)
              handled = true
              return true
            }
          }
          if (layer === choroLayer.current) {
            const kode = String(feat.get('kode') || '')
            const nama = String(feat.get('nama') || kode)
            const entry = dictLookupRef.current.dict[kode]
            setPopup({
              kind: 'area',
              kode,
              nama: entry?.nama || nama,
              id: entry ? toNum(entry.id) : 0,
              n: entry ? toNum(entry.n) : 0,
              level: dictLookupRef.current.level,
            })
            ov.setPosition(evt.coordinate)
            handled = true
            return true
          }
          return false
        },
        { hitTolerance: 6 },
      )
      if (!handled) {
        setPopup(null)
        ov.setPosition(undefined)
      }
    })

    m.on('pointermove', (evt) => {
      if (evt.dragging) return
      const hit = m.hasFeatureAtPixel(evt.pixel, { hitTolerance: 5 })
      const targetEl = m.getTargetElement()
      if (targetEl) targetEl.style.cursor = hit ? 'pointer' : ''
    })

    mapRef.current = m
    return () => {
      m.setTarget(undefined)
      mapRef.current = null
    }
  }, [popNode])

  // Sync basemap & CSS desaturation for 'light'
  useEffect(() => {
    if (!tileRef.current) return
    if (baseMap === 'none') {
      tileRef.current.setVisible(false)
    } else {
      tileRef.current.setVisible(true)
      tileRef.current.setSource(baseTileSource(baseMap))
    }
  }, [baseMap])

  // Sync boundaries GeoJSON & choro style refresh
  useEffect(() => {
    choroSrc.current.clear()
    if (!boundaries || !boundaries.features) return
    const fmt = new GeoJSON()
    const features = fmt.readFeatures(boundaries, {
      dataProjection: 'EPSG:4326',
      featureProjection: 'EPSG:3857',
    })
    choroSrc.current.addFeatures(features)
    if (mapRef.current && features.length > 0 && toNum(filters.id_prop) > 0) {
      const ext = createEmpty()
      for (const f of features) {
        const g = f.getGeometry()
        if (g) extend(ext, g.getExtent())
      }
      if (!isEmpty(ext)) {
        mapRef.current.getView().fit(ext, { padding: [36, 36, 36, 36], duration: 350, maxZoom: 11 })
      }
    }
  }, [boundaries, filters.id_prop])

  useEffect(() => {
    choroLayer.current?.setVisible(showChoro)
    choroLayer.current?.changed()
  }, [showChoro, countsDict, choroOpacity])

  // Sync aggregate level 3 / 4 markers
  useEffect(() => {
    aggSrc.current.clear()
    if (mapLevel >= 3 && countsList.length > 0) {
      const feats: Feature[] = []
      for (const pt of countsList) {
        const lat = toNum(pt.lat)
        const lng = toNum(pt.lng)
        if (!lat && !lng) continue
        const f = new Feature({ geometry: new Point(fromLonLat([lng, lat])) })
        f.set('n', toNum(pt.n))
        f.set('aggObj', pt)
        feats.push(f)
      }
      aggSrc.current.addFeatures(feats)
      aggLayer.current?.setVisible(true)
    } else {
      aggLayer.current?.setVisible(false)
    }
  }, [countsList, mapLevel])

  // Sync PE individual map cases
  useEffect(() => {
    casesSrc.current.clear()
    const feats: Feature[] = []
    for (const pt of mapCases) {
      const lat = toNum(pt.lat)
      const lng = toNum(pt.lng)
      if (!lat && !lng) continue
      const f = new Feature({ geometry: new Point(fromLonLat([lng, lat])) })
      f.set('caseObj', pt)
      feats.push(f)
    }
    casesSrc.current.addFeatures(feats)
    casesLayer.current?.setVisible(showCases)
  }, [mapCases, showCases])

  // Sync unlinked EBS alert points
  useEffect(() => {
    ebsSrc.current.clear()
    const feats: Feature[] = []
    for (const pt of ebsAlerts) {
      const lat = toNum(pt.lat)
      const lng = toNum(pt.lng)
      if (!lat && !lng) continue
      const f = new Feature({ geometry: new Point(fromLonLat([lng, lat])) })
      f.set('ebsObj', pt)
      feats.push(f)
    }
    ebsSrc.current.addFeatures(feats)
    ebsLayer.current?.setVisible(showEbsAlerts)
  }, [ebsAlerts, showEbsAlerts])

  // Sync cluster points
  useEffect(() => {
    clusSrc.current.clear()
    const feats: Feature[] = []
    for (const cl of clusters) {
      const lat = toNum(cl.lat)
      const lng = toNum(cl.lng)
      if (!lat && !lng) continue
      const f = new Feature({ geometry: new Point(fromLonLat([lng, lat])) })
      f.set('clusterObj', cl)
      feats.push(f)
    }
    clusSrc.current.addFeatures(feats)
    clusLayer.current?.setVisible(showClusters)
  }, [clusters, showClusters])

  // Fullscreen listener
  useEffect(() => {
    const fn = () => setFs(document.fullscreenElement === wrapRef.current && !!wrapRef.current)
    document.addEventListener('fullscreenchange', fn)
    return () => document.removeEventListener('fullscreenchange', fn)
  }, [])

  const fitIndonesia = () => {
    overlayRef.current?.setPosition(undefined)
    setPopup(null)
    mapRef.current?.getView().animate({ center: fromLonLat([118, -2.5]), zoom: 4.3, duration: 350 })
  }

  const rankedAreas = useMemo(() => {
    if (mapLevel >= 3) {
      return [...countsList]
        .sort((a, b) => toNum(b.n) - toNum(a.n))
        .slice(0, 15)
        .map((x) => ({ key: x.id, label: x.nama, sub: x.kode_depdagri || '', n: toNum(x.n), id: toNum(x.id) }))
    }
    return Object.entries(countsDict)
      .map(([kode, v]) => ({ key: kode, label: v.nama, sub: `Kode ${kode}`, n: toNum(v.n), id: toNum(v.id) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 15)
  }, [countsDict, countsList, mapLevel])

  const diseases = metadata?.penyakit || {
    '8': { nama: 'GHPR / Rabies', singkat: 'GHPR' },
    '11': { nama: 'Avian Influenza / Flu Burung', singkat: 'Avian Flu' },
    '14': { nama: 'Anthraks', singkat: 'Anthraks' },
    '26': { nama: 'Leptospirosis', singkat: 'Lepto' },
  }

  return (
    <section
      ref={wrapRef}
      className={`rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden ${fs ? 'p-4' : ''}`}
      data-testid="zoonosis-new-map"
    >
      {/* Map Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Peta Sebaran Zoonosis Multi-Level & Alert EBS Belum Ber-PE
            </h2>
            <p className="text-xs text-slate-500">
              Menggunakan endpoint{' '}
              <code className="font-mono text-[11px]">/boundaries</code>,{' '}
              <code className="font-mono text-[11px]">/map-counts</code>,{' '}
              <code className="font-mono text-[11px]">/map-cases</code>, &{' '}
              <code className="font-mono text-[11px]">/map-ebs-alerts</code>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Disease focus for map */}
          <select
            value={mapDisease}
            onChange={(e) => {
              const v = e.target.value
              setMapDisease(v)
              if (v !== '8') setMapDiagnosa('0')
              else if (mapDiagnosa === '0') setMapDiagnosa('31')
            }}
            aria-label="Penyakit Peta"
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-primary"
          >
            {Object.entries(diseases).map(([id, meta]) => (
              <option key={id} value={id}>
                {meta.nama}
              </option>
            ))}
          </select>

          {mapDisease === '8' && (
            <select
              value={mapDiagnosa}
              onChange={(e) => setMapDiagnosa(e.target.value)}
              aria-label="Sub-Diagnosa GHPR/Rabies"
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-primary"
            >
              <option value="31">Rabies (31)</option>
              <option value="18">GHPR (18)</option>
              <option value="0">Semua (GHPR + Rabies)</option>
            </select>
          )}

          {/* Level selector */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
            {([
              [1, 'Provinsi'],
              [2, 'Kab/Kota'],
              [3, 'Kecamatan'],
              [4, 'Unit'],
            ] as [MapLevel, string][]).map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setMapLevel(lvl)}
                className={`rounded-md px-2.5 py-1 transition ${
                  mapLevel === lvl ? 'bg-primary text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            onClick={() => void loadMapData()}
            disabled={loading}
            loading={loading}
            iconLeft={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Muat Ulang
          </TtdkButton>
        </div>
      </div>

      {errMsg && (
        <div className="mx-5 mt-3">
          <TtdkAlert variant="warning" appearance="soft" description={errMsg} />
        </div>
      )}

      {/* Map Grid: Canvas (left) + Layers & Ranking Sidebar (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative h-[520px] w-full bg-slate-100">
          <div
            ref={mapElRef}
            className={`h-full w-full ${baseMap === 'light' ? '[&_.zoonosis-base-tile]:opacity-60 [&_.zoonosis-base-tile]:saturate-75' : ''}`}
          />

          {/* Loading overlay */}
          {loading && (
            <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Memuat lapisan peta...
            </div>
          )}

          {/* Top-right map action buttons */}
          <div className="absolute right-3 top-3 z-10 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-md">
            <button
              type="button"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen?.()
                else void wrapRef.current?.requestFullscreen?.()
              }}
              title={fs ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-50 hover:text-primary"
            >
              {fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={fitIndonesia}
              title="Reset Posisi Peta"
              className="flex h-8 w-8 items-center justify-center border-t border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-primary"
            >
              <Crosshair className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom-left compact Legend */}
          <div className="absolute bottom-3 left-3 z-10 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-xs space-y-1">
            <div className="font-bold text-slate-800">Legenda Lapisan</div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#16B3AC]" /> Rendah
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Sedang
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-red-700" /> Tinggi
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Kasus PE ({nf(mapCases.length)})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> Alert EBS Belum PE ({nf(ebsAlerts.length)})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600 ring-1 ring-yellow-300" /> Klaster ({nf(clusters.length)})
              </span>
            </div>
          </div>

          {/* OpenLayers Portal Popup */}
          {popNode &&
            popup &&
            createPortal(
              <div className="min-w-[230px] max-w-[300px] rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl">
                <div className="mb-1.5 flex items-start justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <span className="font-bold text-slate-900">
                    {popup.kind === 'area'
                      ? popup.nama
                      : popup.kind === 'agg'
                        ? popup.pt.nama
                        : popup.kind === 'case'
                          ? popup.pt.no_pe
                          : popup.kind === 'ebs'
                            ? popup.pt.unit
                            : popup.kind === 'cluster'
                              ? popup.cl.nama_cluster
                              : `${popup.count} Titik di Lokasi Ini`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPopup(null)
                      overlayRef.current?.setPosition(undefined)
                    }}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {popup.kind === 'area' && (
                  <div className="space-y-1.5">
                    <div className="text-slate-600">
                      Kode Depdagri: <b className="font-mono text-slate-800">{popup.kode}</b>
                    </div>
                    <div className="text-slate-600">
                      Jumlah Kasus: <b className="text-primary text-sm">{nf(popup.n)}</b>
                    </div>
                    {popup.id > 0 && popup.level === 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProvince(String(popup.id))
                          setPopup(null)
                          overlayRef.current?.setPosition(undefined)
                        }}
                        className="mt-1 w-full rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary-dark"
                      >
                        Telusuri Kab/Kota Provinsi Ini
                      </button>
                    )}
                    {popup.id > 0 && popup.level === 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCity(String(popup.id))
                          setPopup(null)
                          overlayRef.current?.setPosition(undefined)
                        }}
                        className="mt-1 w-full rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary-dark"
                      >
                        Saring & Lihat Kecamatan/Unit
                      </button>
                    )}
                  </div>
                )}

                {popup.kind === 'agg' && (
                  <div className="space-y-1 text-slate-600">
                    <div>
                      Level: <b>{popup.level === 3 ? 'Kecamatan' : 'Unit Pelapor'}</b>
                    </div>
                    {popup.pt.kode_depdagri && (
                      <div>
                        Kode: <span className="font-mono">{popup.pt.kode_depdagri}</span>
                      </div>
                    )}
                    <div>
                      Jumlah Kasus: <b className="text-primary">{nf(popup.pt.n)}</b>
                    </div>
                  </div>
                )}

                {popup.kind === 'case' && (
                  <div className="space-y-1 text-slate-600">
                    <div>
                      Tanggal Laporan: <b className="text-slate-800">{popup.pt.tgl_laporan}</b>
                    </div>
                    <div>
                      Unit: <b className="text-slate-800">{popup.pt.unit_pelapor || '-'}</b>
                    </div>
                    <div>
                      Wilayah: {popup.pt.nama_kec || '-'}, {popup.pt.kota_domisili || '-'}
                    </div>
                  </div>
                )}

                {popup.kind === 'ebs' && (
                  <div className="space-y-1 text-slate-600">
                    <div>
                      Wilayah: <b className="text-slate-800">{popup.pt.kota}</b> ({popup.pt.propinsi})
                    </div>
                    <div>Kecamatan: {popup.pt.kecamatan}</div>
                    <div>
                      Laporan EBS: <b>{nf(popup.pt.laporan)}</b> | Kasus Belum PE:{' '}
                      <b className="text-orange-600">{nf(popup.pt.kasus_belum)}</b>
                    </div>
                    <div>Update Terakhir: {popup.pt.tgl_terakhir}</div>
                  </div>
                )}

                {popup.kind === 'cluster' && (
                  <div className="space-y-1 text-slate-600">
                    <div>
                      No Klaster: <b className="font-mono text-slate-800">{popup.cl.no_cluster}</b>
                    </div>
                    <div>Penyakit: {popup.cl.nama_penyakit}</div>
                    <div>
                      Kasus: <b>{nf(popup.cl.kasus)}</b> | Terpapar: <b>{nf(popup.cl.jumlah_terpapar)}</b> |
                      Meninggal: <b className="text-rose-600">{nf(popup.cl.meninggal)}</b>
                    </div>
                    <div>Status: {popup.cl.status_otomatis || popup.cl.status_label}</div>
                  </div>
                )}

                {popup.kind === 'cluster-group' && (
                  <ul className="max-h-40 space-y-1 overflow-y-auto text-[11px] text-slate-600">
                    {popup.items.map((it, idx) => (
                      <li key={idx} className="rounded bg-slate-50 px-2 py-1">
                        <div className="font-bold text-slate-800">{it.label}</div>
                        {it.sub && <div className="text-slate-500">{it.sub}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>,
              popNode,
            )}
        </div>

        {/* Right Dock: Layer Settings + Top Wilayah Ranking */}
        <aside className="flex h-[520px] flex-col border-t border-slate-200 bg-slate-50/70 lg:border-l lg:border-t-0">
          <div className="border-b border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Layers className="h-3.5 w-3.5 text-primary" /> Pengaturan Lapisan
              </span>
              <div className="w-36">
                <TtdkSelectbox
                  size="sm"
                  value={baseMap}
                  options={[
                    { value: 'osm', label: 'OSM Berwarna' },
                    { value: 'light', label: 'Peta Lembut' },
                    { value: 'satellite', label: 'Satelit Esri' },
                    { value: 'none', label: 'Tanpa Peta Dasar' },
                  ]}
                  onChange={(v) => setBaseMap(String(v) as BaseMap)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="rounded-lg border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2 py-1.5">
                <TtdkCheckbox size="sm" checked={showChoro} onChange={(c) => setShowChoro(c)} label="Arsiran Wilayah" />
              </div>
              <div className="rounded-lg border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2 py-1.5">
                <TtdkCheckbox size="sm" checked={showCases} onChange={(c) => setShowCases(c)} label={`Titik PE (${nf(mapCases.length)})`} />
              </div>
              <div className="rounded-lg border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2 py-1.5">
                <TtdkCheckbox size="sm" checked={showEbsAlerts} onChange={(c) => setShowEbsAlerts(c)} label={`Alert EBS (${nf(ebsAlerts.length)})`} />
              </div>
              <div className="rounded-lg border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)] px-2 py-1.5">
                <TtdkCheckbox size="sm" checked={showClusters} onChange={(c) => setShowClusters(c)} label={`Klaster (${nf(clusters.length)})`} />
              </div>
            </div>

            {showChoro && (
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="font-semibold">Opasitas</span>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={choroOpacity}
                  onChange={(e) => setChoroOpacity(Number(e.target.value))}
                  className="h-1 flex-1 accent-primary"
                />
                <span className="w-8 text-right font-mono">{Math.round(choroOpacity * 100)}%</span>
              </div>
            )}
          </div>

          {/* Ranking list */}
          <div className="flex-1 overflow-y-auto p-3.5">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <span>Peringkat Wilayah ({mapLevel === 1 ? 'Provinsi' : mapLevel === 2 ? 'Kab/Kota' : mapLevel === 3 ? 'Kecamatan' : 'Unit'})</span>
              <span>Kasus</span>
            </div>
            {rankedAreas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
                Tidak ada sebaran wilayah pada filter aktif.
              </div>
            ) : (
              <div className="space-y-1.5">
                {rankedAreas.map((r, idx) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => {
                      if (mapLevel === 1 && r.id > 0) onSelectProvince(String(r.id))
                      else if (mapLevel === 2 && r.id > 0) onSelectCity(String(r.id))
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-left text-xs transition hover:border-primary/40 hover:bg-primary/5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold text-slate-800">
                        {idx + 1}. {r.label}
                      </div>
                      {r.sub && <div className="text-[10px] text-slate-400">{r.sub}</div>}
                    </div>
                    <span className="shrink-0 rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-extrabold text-primary">
                      {nf(r.n)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {ebsAlerts.length > 0 && (
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-orange-700">
                  <ShieldAlert className="h-3.5 w-3.5" /> Top Unit EBS Belum Ber-PE
                </div>
                {ebsAlerts.slice(0, 5).map((eb, i) => (
                  <div
                    key={`${eb.id_puskesmas}-${i}`}
                    className="rounded-lg border border-orange-200/80 bg-orange-50/60 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="truncate">{eb.unit}</span>
                      <span className="shrink-0 font-mono text-orange-700">{nf(eb.kasus_belum)} kss</span>
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {eb.kota}, {eb.propinsi} · {nf(eb.laporan)} lap
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
