'use client'

import { useEffect, useRef, useState } from 'react'
import { Crosshair, Loader2, MapPin, Search, Trash2 } from 'lucide-react'
import { TtdkBadge, TtdkButton, TtdkInput, ttdkToast } from '@/components/ui/Satusehat'
import 'ol/ol.css'

interface LocationPickerProps {
  lat: string | number | null | undefined
  lng: string | number | null | undefined
  disabled?: boolean
  invalid?: boolean
  onChange: (coords: { lat: string | null; lng: string | null }) => void
}

const DEFAULT_CENTER: [number, number] = [118.0, -2.5] // Indonesia center (lon, lat)
const DEFAULT_ZOOM = 4.4

function parseCoord(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null
  const s = String(v).trim().replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function parsePairInput(q: string): { lat: number; lng: number } | null {
  const m = q.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/)
  if (!m) return null
  const a = Number(m[1].replace(',', '.'))
  const b = Number(m[2].replace(',', '.'))
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  if (a >= -90 && a <= 90 && b >= -180 && b <= 180) return { lat: a, lng: b }
  return null
}

export default function LocationPickerField({ lat, lng, disabled, invalid, onChange }: LocationPickerProps) {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const markerSourceRef = useRef<any>(null)
  const olModulesRef = useRef<{ Feature: any; Point: any; fromLonLat: any; toLonLat: any } | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled

  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const [mapReady, setMapReady] = useState(false)

  const latNum = parseCoord(lat)
  const lngNum = parseCoord(lng)
  const hasPin = latNum !== null && lngNum !== null && latNum >= -90 && latNum <= 90 && lngNum >= -180 && lngNum <= 180

  useEffect(() => {
    let destroyed = false
    let mapInstance: any = null

    ;(async () => {
      if (!mapEl.current) return
      const [
        { default: OLMap },
        { default: View },
        { default: TileLayer },
        { default: OSM },
        { default: VectorLayer },
        { default: VectorSource },
        { default: Feature },
        { default: Point },
        { fromLonLat, toLonLat },
        { Style, Circle: CircleStyle, Fill, Stroke },
      ] = await Promise.all([
        import('ol/Map'),
        import('ol/View'),
        import('ol/layer/Tile'),
        import('ol/source/OSM'),
        import('ol/layer/Vector'),
        import('ol/source/Vector'),
        import('ol/Feature'),
        import('ol/geom/Point'),
        import('ol/proj'),
        import('ol/style'),
      ])

      if (destroyed || !mapEl.current) return

      olModulesRef.current = { Feature, Point, fromLonLat, toLonLat }
      const markerSource = new VectorSource()
      markerSourceRef.current = markerSource

      const markerLayer = new VectorLayer({
        source: markerSource,
        style: new Style({
          image: new CircleStyle({
            radius: 8,
            fill: new Fill({ color: '#16B3AC' }),
            stroke: new Stroke({ color: '#ffffff', width: 3 }),
          }),
        }),
      })

      const initCenter = hasPin ? fromLonLat([lngNum!, latNum!]) : fromLonLat(DEFAULT_CENTER)
      const initZoom = hasPin ? 14 : DEFAULT_ZOOM

      mapInstance = new OLMap({
        target: mapEl.current,
        layers: [new TileLayer({ source: new OSM() }), markerLayer],
        view: new View({ center: initCenter, zoom: initZoom }),
      })

      mapInstance.on('singleclick', (evt: any) => {
        if (disabledRef.current) return
        const [lon, la] = toLonLat(evt.coordinate)
        onChangeRef.current({ lat: la.toFixed(6), lng: lon.toFixed(6) })
      })

      mapRef.current = mapInstance
      setMapReady(true)
    })()

    return () => {
      destroyed = true
      if (mapInstance) {
        mapInstance.setTarget(undefined)
        mapRef.current = null
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync pin & view when lat/lng changes
  useEffect(() => {
    if (!mapReady || !mapRef.current || !markerSourceRef.current || !olModulesRef.current) return
    const { Feature, Point, fromLonLat } = olModulesRef.current
    const src = markerSourceRef.current
    src.clear()
    if (hasPin) {
      const coord = fromLonLat([lngNum!, latNum!])
      src.addFeature(new Feature({ geometry: new Point(coord) }))
      const view = mapRef.current.getView()
      view.animate({ center: coord, zoom: Math.max(view.getZoom() || 13, 13), duration: 250 })
    }
  }, [mapReady, hasPin, latNum, lngNum])

  const handleSearch = async () => {
    const q = query.trim()
    if (!q || disabled) return
    const direct = parsePairInput(q)
    if (direct) {
      onChange({ lat: direct.lat.toFixed(6), lng: direct.lng.toFixed(6) })
      ttdkToast.success(`Koordinat diterapkan: ${direct.lat.toFixed(5)}, ${direct.lng.toFixed(5)}`)
      return
    }
    setSearching(true)
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&q=${encodeURIComponent(q)}`
      const res = await fetch(url, { headers: { Accept: 'application/json' } })
      const items = await res.json()
      if (Array.isArray(items) && items.length > 0) {
        const la = Number(items[0].lat)
        const lo = Number(items[0].lon)
        onChange({ lat: la.toFixed(6), lng: lo.toFixed(6) })
        ttdkToast.success(`Lokasi ditemukan: ${String(items[0].display_name || q).slice(0, 60)}`)
      } else {
        ttdkToast.warning('Lokasi tidak ditemukan — coba ketik nama kelurahan/kecamatan atau tempel koordinat (mis. -6.2088, 106.8456)')
      }
    } catch {
      ttdkToast.error('Gagal mencari lokasi. Anda dapat mengklik peta langsung atau menempel koordinat Lat, Lng.')
    } finally {
      setSearching(false)
    }
  }

  const handleLocateMe = () => {
    if (disabled || typeof navigator === 'undefined' || !navigator.geolocation) {
      ttdkToast.warning('Browser tidak mendukung deteksi lokasi otomatis')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) })
        setLocating(false)
        ttdkToast.success('Koordinat perangkat berhasil diambil')
      },
      () => {
        setLocating(false)
        ttdkToast.warning('Izin lokasi ditolak atau tidak tersedia — silakan klik titik pada peta.')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  return (
    <div
      className={`space-y-2.5 rounded-[var(--ttdk-radius-md)] border p-3 ${
        invalid ? 'border-[var(--ttdk-color-red-500)] bg-[var(--ttdk-color-red-100)]/20' : 'border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-card)]'
      }`}
    >
      {/* Search bar & GPS controls */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[220px] flex-1">
            <TtdkInput
              size="sm"
              rounded="lg"
              block
              iconLeft={<Search className="h-3.5 w-3.5" />}
              value={query}
              placeholder="Cari alamat/wilayah atau tempel koordinat (mis. -6.2088, 106.8456)…"
              onChange={(e: any) => setQuery(e.target.value)}
              onKeyDown={(e: any) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSearch()
                }
              }}
            />
          </div>
          <TtdkButton
            type="button"
            variant="primary"
            appearance="soft"
            size="sm"
            rounded="md"
            loading={searching}
            onClick={handleSearch}
          >
            Cari Titik
          </TtdkButton>
          <TtdkButton
            type="button"
            variant="neutral"
            appearance="outline"
            size="sm"
            rounded="md"
            loading={locating}
            onClick={handleLocateMe}
            iconLeft={<Crosshair className="h-3.5 w-3.5" />}
          >
            Lokasi Saya
          </TtdkButton>
          {hasPin && (
            <TtdkButton
              type="button"
              variant="danger"
              appearance="ghost"
              size="sm"
              rounded="md"
              onClick={() => onChange({ lat: null, lng: null })}
              iconLeft={<Trash2 className="h-3.5 w-3.5" />}
            >
              Hapus Pin
            </TtdkButton>
          )}
        </div>
      )}

      {/* OpenStreetMap interactive canvas */}
      <div className="relative overflow-hidden rounded-[var(--ttdk-radius-sm)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)]">
        <div
          ref={mapEl}
          className="h-60 w-full cursor-crosshair"
          data-testid="individu-osm-map"
          aria-label="Peta OpenStreetMap pemilihan lokasi pasien"
        />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[var(--ttdk-bg-card)]/80 text-xs text-[var(--ttdk-text-icon-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--ttdk-brand-strong)]" />
            Memuat peta OpenStreetMap…
          </div>
        )}
        <div className="pointer-events-none absolute bottom-2 left-2">
          <TtdkBadge variant={hasPin ? 'primary' : 'neutral'} appearance="soft" size="sm" rounded="full">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MapPin className="h-3 w-3" />
              {hasPin ? `${latNum!.toFixed(5)}, ${lngNum!.toFixed(5)}` : 'Klik peta untuk menandai titik lokasi'}
            </span>
          </TtdkBadge>
        </div>
      </div>

      {/* Synced Latitude & Longitude inputs */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <TtdkInput
          type="text"
          size="sm"
          rounded="lg"
          block
          label="Latitude (Lintang)"
          optional
          disabled={disabled}
          value={lat ?? ''}
          placeholder="-6.208800"
          inputClass="tabular-nums"
          onChange={(e: any) => onChange({ lat: e.target.value.trim() || null, lng: lng != null ? String(lng) : null })}
        />
        <TtdkInput
          type="text"
          size="sm"
          rounded="lg"
          block
          label="Longitude (Bujur)"
          optional
          disabled={disabled}
          value={lng ?? ''}
          placeholder="106.845600"
          inputClass="tabular-nums"
          onChange={(e: any) => onChange({ lat: lat != null ? String(lat) : null, lng: e.target.value.trim() || null })}
        />
      </div>
    </div>
  )
}
