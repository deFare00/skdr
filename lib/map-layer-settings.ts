export type BaseMapKind = 'light' | 'osm' | 'satellite' | 'none'

export type BnpbLayerKey =
  | 'banjir'
  | 'gempa'
  | 'longsor'
  | 'karhutla'
  | 'kepadatan'
  | 'hillshade'

export interface MapLayerConfig {
  basemap: BaseMapKind
  primaryOpacity: number
  showBoundaries: boolean
  bnpbOpacity: number
  bnpb: Record<BnpbLayerKey, boolean>
  meteoWeather: boolean
  meteoAqi: boolean
  bmkgQuakes: boolean
  nasaFirms: boolean
  windFlow: boolean
}

export interface LayerRuntimeStatus {
  state: 'idle' | 'loading' | 'live' | 'fallback' | 'error'
  count?: number
  updatedAt?: string
}

export interface ExternalLayerStatuses {
  meteoWeather: LayerRuntimeStatus
  meteoAqi: LayerRuntimeStatus
  bmkgQuakes: LayerRuntimeStatus
  nasaFirms: LayerRuntimeStatus
  windFlow: LayerRuntimeStatus
}

export interface ExternalOverlayHover {
  source: 'Open-Meteo Cuaca' | 'Open-Meteo Kualitas Udara' | 'BMKG TEWS' | 'NASA FIRMS'
  title: string
  badgeText: string
  badgeColor: string
  primaryStat: string
  details: Array<{ label: string; value: string }>
}

export interface BnpbLayerDef {
  key: BnpbLayerKey
  label: string
  subtitle: string
  color: string
  url: string
  zIndex: number
}

export const BNPB_LAYER_DEFS: BnpbLayerDef[] = [
  {
    key: 'banjir',
    label: 'Bahaya Banjir',
    subtitle: 'InaRISK · Indeks bahaya banjir',
    color: '#1e81e8',
    url: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_banjir/ImageServer',
    zIndex: 6,
  },
  {
    key: 'gempa',
    label: 'Bahaya Gempa Bumi',
    subtitle: 'InaRISK · Zona guncangan seismik',
    color: '#d93025',
    url: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_gempabumi/ImageServer',
    zIndex: 7,
  },
  {
    key: 'longsor',
    label: 'Bahaya Tanah Longsor',
    subtitle: 'InaRISK · Kerentanan gerakan tanah',
    color: '#d97706',
    url: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_tanah_longsor/ImageServer',
    zIndex: 8,
  },
  {
    key: 'karhutla',
    label: 'Bahaya Karhutla',
    subtitle: 'InaRISK · Kebakaran hutan & lahan',
    color: '#f3511b',
    url: 'https://gis.bnpb.go.id/server/rest/services/inarisk/layer_bahaya_kebakaran_hutan_dan_lahan/ImageServer',
    zIndex: 9,
  },
  {
    key: 'kepadatan',
    label: 'Kepadatan Penduduk',
    subtitle: 'BNPB Basemap · Populasi 2020',
    color: '#7c3aed',
    url: 'https://gis.bnpb.go.id/server/rest/services/Basemap/Kepadatan_penduduk_2020/MapServer',
    zIndex: 5,
  },
  {
    key: 'hillshade',
    label: 'Hillshade Topografi',
    subtitle: 'BNPB Basemap · Relief elevasi',
    color: '#4a4f53',
    url: 'https://gis.bnpb.go.id/server/rest/services/Basemap/Indo_Hillshade/MapServer',
    zIndex: 4,
  },
]

export const DEFAULT_MAP_LAYER_CONFIG: MapLayerConfig = {
  basemap: 'light',
  primaryOpacity: 0.82,
  showBoundaries: true,
  bnpbOpacity: 0.62,
  bnpb: {
    banjir: false,
    gempa: false,
    longsor: false,
    karhutla: false,
    kepadatan: false,
    hillshade: false,
  },
  meteoWeather: false,
  meteoAqi: false,
  bmkgQuakes: false,
  nasaFirms: false,
  windFlow: false,
}

export const INITIAL_EXTERNAL_LAYER_STATUSES: ExternalLayerStatuses = {
  meteoWeather: { state: 'idle' },
  meteoAqi: { state: 'idle' },
  bmkgQuakes: { state: 'idle' },
  nasaFirms: { state: 'idle' },
  windFlow: { state: 'idle' },
}

export interface MapLayerPreset {
  id: 'banjir' | 'karhutla' | 'gempa' | 'reset'
  label: string
  description: string
  apply: (prev: MapLayerConfig) => MapLayerConfig
}

export const MAP_LAYER_PRESETS: MapLayerPreset[] = [
  {
    id: 'banjir',
    label: 'Banjir × Risiko',
    description: 'InaRISK Banjir + Open-Meteo Cuaca',
    apply: (prev) => ({
      ...DEFAULT_MAP_LAYER_CONFIG,
      basemap: prev.basemap,
      primaryOpacity: 0.72,
      bnpbOpacity: 0.65,
      bnpb: { ...DEFAULT_MAP_LAYER_CONFIG.bnpb, banjir: true },
      meteoWeather: true,
    }),
  },
  {
    id: 'karhutla',
    label: 'Karhutla × ISPA',
    description: 'NASA FIRMS + PM2.5 + Karhutla + Angin',
    apply: (prev) => ({
      ...DEFAULT_MAP_LAYER_CONFIG,
      basemap: prev.basemap,
      primaryOpacity: 0.72,
      bnpbOpacity: 0.58,
      bnpb: { ...DEFAULT_MAP_LAYER_CONFIG.bnpb, karhutla: true },
      meteoAqi: true,
      nasaFirms: true,
      windFlow: true,
    }),
  },
  {
    id: 'gempa',
    label: 'Gempa & Krisis',
    description: 'BMKG TEWS + InaRISK Gempa & Longsor',
    apply: (prev) => ({
      ...DEFAULT_MAP_LAYER_CONFIG,
      basemap: prev.basemap,
      primaryOpacity: 0.72,
      bnpbOpacity: 0.62,
      bnpb: { ...DEFAULT_MAP_LAYER_CONFIG.bnpb, gempa: true, longsor: true, hillshade: true },
      bmkgQuakes: true,
    }),
  },
  {
    id: 'reset',
    label: 'Reset',
    description: 'Matikan semua lapisan eksternal',
    apply: () => ({ ...DEFAULT_MAP_LAYER_CONFIG, bnpb: { ...DEFAULT_MAP_LAYER_CONFIG.bnpb } }),
  },
]

export function countActiveExternalLayers(cfg: MapLayerConfig): number {
  let count = 0
  for (const k of Object.keys(cfg.bnpb) as BnpbLayerKey[]) {
    if (cfg.bnpb[k]) count += 1
  }
  if (cfg.meteoWeather) count += 1
  if (cfg.meteoAqi) count += 1
  if (cfg.bmkgQuakes) count += 1
  if (cfg.nasaFirms) count += 1
  if (cfg.windFlow) count += 1
  return count
}
