import type { SidebarSubItemConfig } from '@/lib/menu'

export type ParameterDomainSlug = 'umum' | 'ibs' | 'ebs' | 'mbg' | 'zoonosis'

export interface ParameterCatalogItem {
  id: string
  label: string
  slug: string
  domain: ParameterDomainSlug
  domainLabel: string
  href: string
  icon: string
  order: number
  underDevelopment: boolean
}

const DOMAIN_META: Record<ParameterDomainSlug, { label: string; icon: string }> = {
  umum: { label: 'Umum', icon: 'Settings' },
  ibs: { label: 'IBS', icon: 'FileSpreadsheet' },
  ebs: { label: 'EBS', icon: 'Radio' },
  mbg: { label: 'MBG', icon: 'Utensils' },
  zoonosis: { label: 'Zoonosis', icon: 'Bug' },
}

const item = (
  domain: ParameterDomainSlug,
  order: number,
  slug: string,
  label: string,
  icon: string,
  underDevelopment = true
): ParameterCatalogItem => ({
  id: `sub_param_${domain}_${slug.replace(/-/g, '_')}`,
  label,
  slug,
  domain,
  domainLabel: DOMAIN_META[domain].label,
  href: `/konfigurasi/parameter/${domain}/${slug}`,
  icon,
  order,
  underDevelopment,
})

export const PARAMETER_CATALOG: Record<ParameterDomainSlug, ParameterCatalogItem[]> = {
  umum: [
    item('umum', 1, 'alert-type', 'Alert Type', 'AlertTriangle', false),
    item('umum', 2, 'parameter-type', 'Parameter Type', 'Tags', false),
    item('umum', 3, 'parameter-alert', 'Parameter Alert', 'Bell', false),
    item('umum', 4, 'penyakit', 'Penyakit', 'Stethoscope', false),
    item('umum', 5, 'tahun', 'Tahun', 'Calendar', false),
    item('umum', 6, 'jenis-unit-pelapor', 'Jenis Unit Pelapor', 'Building2', false),
    item('umum', 7, 'universitas-fetp', 'Universitas FETP', 'BookOpen', false),
    item('umum', 8, 'peminatan-fetp', 'Peminatan FETP', 'Compass', false),
    item('umum', 9, 'criteria-alert', 'Criteria Alert', 'SlidersHorizontal', false),
    item('umum', 10, 'warna-grafik-dashboard-2', 'Warna Grafik Dashboard 2', 'PieChart', false),
  ],
  ibs: [
    item('ibs', 1, 'jenis-pekerjaan', 'Jenis Pekerjaan', 'Users', false),
    item('ibs', 2, 'diagnosa', 'Diagnosa', 'Stethoscope'),
    item('ibs', 3, 'hasil-laboratorium', 'Hasil Laboratorium', 'FlaskConical'),
    item('ibs', 4, 'keadaan-akhir', 'Keadaan Akhir', 'Activity'),
    item('ibs', 5, 'status-imunisasi', 'Status Imunisasi', 'ShieldCheck'),
    item('ibs', 6, 'tempat-berobat', 'Tempat Berobat', 'Hospital'),
    item('ibs', 7, 'jenis-sample', 'Jenis Sample', 'FlaskConical'),
    item('ibs', 8, 'kondisi-sample', 'Kondisi Sample', 'ClipboardCheck'),
    item('ibs', 9, 'metode-pemeriksaan-lab', 'Metode Pemeriksaan Lab', 'ScanSearch'),
    item('ibs', 10, 'profesi', 'Profesi', 'Users'),
    item('ibs', 11, 'pengobatan', 'Pengobatan', 'Stethoscope'),
    item('ibs', 12, 'golongan', 'Golongan', 'Layers'),
    item('ibs', 13, 'jenis-pemeriksaan', 'Jenis Pemeriksaan', 'ClipboardCheck'),
    item('ibs', 14, 'tata-laksana', 'Tata Laksana', 'BookText'),
  ],
  ebs: [
    item('ebs', 1, 'status-kontak', 'Status Kontak', 'Users'),
    item('ebs', 2, 'status-rumor', 'Status Rumor', 'Radio'),
    item('ebs', 3, 'sumber-laporan', 'Sumber Laporan', 'Newspaper'),
    item('ebs', 4, 'laporan', 'Laporan', 'FileText'),
    item('ebs', 5, 'jenis-verifikasi', 'Jenis Verifikasi', 'CheckCircle2'),
    item('ebs', 6, 'tgc-2', 'TGC 2', 'Siren'),
    item('ebs', 7, 'kasus-tambahan', 'Kasus Tambahan', 'FilePlus'),
    item('ebs', 8, 'investigasi-faktor-risiko', 'Investigasi Faktor Risiko', 'Search'),
    item('ebs', 9, 'mobilisasi-tim-tgc', 'Mobilisasi Tim TGC', 'Users'),
  ],
  mbg: [
    item('mbg', 1, 'gejala-mbg', 'Gejala MBG', 'AlertTriangle'),
    item('mbg', 2, 'sop-mbg', 'SOP MBG', 'ClipboardCheck'),
  ],
  zoonosis: [
    item('zoonosis', 1, 'sumber-air', 'Sumber Air', 'CloudSun'),
    item('zoonosis', 2, 'kategori-sample-lab', 'Kategori Sample Lab', 'FlaskConical'),
    item('zoonosis', 3, 'zoonosis', 'Zoonosis', 'Bug'),
  ],
}

export const ALL_PARAMETER_ITEMS: ParameterCatalogItem[] = [
  ...PARAMETER_CATALOG.umum,
  ...PARAMETER_CATALOG.ibs,
  ...PARAMETER_CATALOG.ebs,
  ...PARAMETER_CATALOG.mbg,
  ...PARAMETER_CATALOG.zoonosis,
]

export function findParameterItem(domain: string, slug: string): ParameterCatalogItem | null {
  const d = domain as ParameterDomainSlug
  const list = PARAMETER_CATALOG[d]
  if (!list) return null
  return list.find((entry) => entry.slug === slug) || null
}

export function toSidebarSubItems(domain: ParameterDomainSlug): SidebarSubItemConfig[] {
  return PARAMETER_CATALOG[domain].map((entry) => ({
    id: entry.id,
    label: entry.label,
    href: entry.href,
    icon: entry.icon,
    order: entry.order,
    enabled: true,
  }))
}
