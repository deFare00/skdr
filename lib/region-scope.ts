export type RegionScopeLevel = 'provinsi' | 'kabkota'

export interface UserRegionScope {
  level: RegionScopeLevel
  province_id: number
  province_code: string
  province_name: string
  kabkota_id?: number
  kabkota_name?: string
  kemendagri_code?: string
  mapCenter: [number, number]
  mapZoom: number
  label: string
}

export const REGION_SCOPE_BY_USERNAME: Record<string, UserRegionScope> = {
  provdki: {
    level: 'provinsi',
    province_id: 11,
    province_code: '31',
    province_name: 'DKI Jakarta',
    mapCenter: [106.8456, -6.18],
    mapZoom: 10.5,
    label: 'Provinsi DKI Jakarta',
  },
  kotajakartabarat: {
    level: 'kabkota',
    province_id: 11,
    province_code: '31',
    province_name: 'DKI Jakarta',
    kabkota_id: 158,
    kabkota_name: 'Kota Administrasi Jakarta Barat',
    kemendagri_code: '31.73',
    mapCenter: [106.7483, -6.1654],
    mapZoom: 12,
    label: 'Kota Administrasi Jakarta Barat',
  },
}

export function getUserRegionScope(username?: string | null): UserRegionScope | null {
  const key = String(username || '').trim().toLowerCase()
  return key ? REGION_SCOPE_BY_USERNAME[key] ?? null : null
}

export interface KabKotaSeed {
  id: number
  code: string
  name: string
  latitude: number
  longitude: number
}

export const DKI_KABKOTA_META: KabKotaSeed[] = [
  { id: 155, code: '31.01', name: 'Administrasi Kepulauan Seribu', latitude: -5.71903, longitude: 106.582278 },
  { id: 158, code: '31.73', name: 'Kota Administrasi Jakarta Barat', latitude: -6.165375, longitude: 106.748303 },
  { id: 156, code: '31.71', name: 'Kota Administrasi Jakarta Pusat', latitude: -6.181154, longitude: 106.835194 },
  { id: 159, code: '31.74', name: 'Kota Administrasi Jakarta Selatan', latitude: -6.272679, longitude: 106.810057 },
  { id: 160, code: '31.75', name: 'Kota Administrasi Jakarta Timur', latitude: -6.255004, longitude: 106.900687 },
  { id: 157, code: '31.72', name: 'Kota Administrasi Jakarta Utara', latitude: -6.127259, longitude: 106.866761 },
]

export const JAKBAR_KECAMATAN_META: { name: string; latitude: number; longitude: number }[] = [
  { name: 'Cengkareng', latitude: -6.1449, longitude: 106.7316 },
  { name: 'Grogol Petamburan', latitude: -6.1667, longitude: 106.7873 },
  { name: 'Kali Deres', latitude: -6.1356, longitude: 106.7019 },
  { name: 'Kebon Jeruk', latitude: -6.1912, longitude: 106.7704 },
  { name: 'Kembangan', latitude: -6.1959, longitude: 106.7376 },
  { name: 'Palmerah', latitude: -6.1897, longitude: 106.7942 },
  { name: 'Taman Sari', latitude: -6.1476, longitude: 106.8178 },
  { name: 'Tambora', latitude: -6.1469, longitude: 106.8012 },
]
