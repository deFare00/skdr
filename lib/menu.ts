import {
  Hospital,
  Building2,
  Home,
  Radio,
  Database,
  Activity,
  Search,
  MapPin,
  AlertTriangle,
  Users,
  Tags,
  BookText,
  ShieldCheck,
  Languages,
  Braces,
  Cpu,
  FileText,
  FileSpreadsheet,
  Settings,
  History,
  Stethoscope,
  ClipboardCheck,
  Utensils,
  Globe2,
  Tv,
  LayoutDashboard,
  SlidersHorizontal,
  Layers,
  Folder,
  BarChart3,
  LineChart,
  PieChart,
  Shield,
  CheckCircle2,
  Bookmark,
  Compass,
  Bell,
  Flame,
  CloudSun,
  Eye,
  Circle,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Waypoints,
  Clock,
  TrendingUp,
  Bug,
  FolderTree,
  FilePlus,
  Key,
  Lock,
  Sparkles,
  Share2,
  Calendar,
  Smartphone,
  MessageSquare,
  ScanSearch,
  Image as ImageIcon,
  HelpCircle,
  Phone,
  BookOpen,
  Siren,
  Newspaper,
  School,
  FlaskConical,
  Warehouse,
  Sliders,
  Map,
  PawPrint,
} from 'lucide-react'
import { toSidebarSubItems } from '@/lib/parameter-menu'

// Icon registry for serializable navigation configurations
export const MENU_ICON_MAP: Record<string, any> = {
  Hospital,
  Building2,
  Home,
  Radio,
  Database,
  Activity,
  Search,
  MapPin,
  AlertTriangle,
  Users,
  Tags,
  BookText,
  ShieldCheck,
  Languages,
  Braces,
  Cpu,
  FileText,
  FileSpreadsheet,
  Settings,
  History,
  Stethoscope,
  ClipboardCheck,
  Utensils,
  Globe2,
  Tv,
  LayoutDashboard,
  SlidersHorizontal,
  Layers,
  Folder,
  BarChart3,
  LineChart,
  PieChart,
  Shield,
  CheckCircle2,
  Bookmark,
  Compass,
  Bell,
  Flame,
  CloudSun,
  Eye,
  ExternalLink,
  Waypoints,
  Clock,
  TrendingUp,
  Bug,
  FolderTree,
  FilePlus,
  Key,
  Lock,
  Sparkles,
  Share2,
  Calendar,
  Smartphone,
  MessageSquare,
  ScanSearch,
  Image: ImageIcon,
  HelpCircle,
  Phone,
  BookOpen,
  Siren,
  Newspaper,
  School,
  FlaskConical,
  Warehouse,
  Sliders,
  Map,
  PawPrint,
}

export function resolveMenuIcon(name?: string) {
  if (!name) return Circle
  return MENU_ICON_MAP[name] || Circle
}

export type SidebarSubItemConfig = {
  id: string
  label: string
  labelKey?: string
  href: string
  icon?: string
  order?: number
  enabled: boolean
  targetRoles?: string[]
  badge?: string
  description?: string
  subItems?: SidebarSubItemConfig[]
}

export type SidebarItemConfig = {
  id: string
  label: string
  labelKey?: string
  href?: string
  icon?: string
  order?: number
  enabled: boolean
  targetRoles?: string[]
  badge?: string
  description?: string
  source?: string
  openInNewTab?: boolean
  subItems?: SidebarSubItemConfig[]
}

export type NavArea = 'home' | 'dashboard' | 'tatakelola'

export type SidebarGroupConfig = {
  id: string
  title: string
  titleKey?: string
  order?: number
  enabled: boolean
  targetRoles?: string[]
  area?: NavArea
  requiresAuth?: boolean
  permission?: string
  items: SidebarItemConfig[]
}

export type SidebarItem = {
  id?: string
  label: string
  labelKey?: string
  icon: any
  iconName?: string
  href?: string
  url?: string
  external?: boolean
  order?: number
  enabled?: boolean
  badge?: string
  description?: string
  source?: string
  openInNewTab?: boolean
  subItems?: SidebarItem[]
}

export type SidebarGroup = {
  id?: string
  title: string
  titleKey?: string
  order?: number
  enabled?: boolean
  area?: NavArea
  requiresAuth?: boolean
  permission?: string
  items: SidebarItem[]
}

const it = (
  id: string,
  label: string,
  href: string,
  icon: string,
  order: number,
  extra: Partial<SidebarItemConfig> = {},
): SidebarItemConfig => ({ id, label, href, icon, order, enabled: true, ...extra })

export const DASBOR_SKDR_SUB_ITEMS: SidebarSubItemConfig[] = [
  {
    id: 'mod_skdr_ringkasan',
    label: 'Ringkasan Utama (IBS & EBS)',
    href: '/dashboard/skdr/ringkasan',
    icon: 'LayoutDashboard',
    order: 1,
    enabled: true,
  },
  {
    id: 'mod_skdr_tren',
    label: 'Tren Penyakit (IBS)',
    href: '/dashboard/skdr/tren',
    icon: 'TrendingUp',
    order: 2,
    enabled: true,
  },
  {
    id: 'mod_skdr_distribusi',
    label: 'Distribusi & Demografi',
    href: '/dashboard/skdr/distribusi',
    icon: 'Users',
    order: 3,
    enabled: true,
  },
  {
    id: 'mod_skdr_717',
    label: 'WHO 7-1-7 & Kinerja EBS',
    href: '/dashboard/skdr/717',
    icon: 'Clock',
    order: 4,
    enabled: true,
  },
  {
    id: 'mod_skdr_deteksi',
    label: 'Deteksi Outbreak & Iklim',
    href: '/dashboard/skdr/deteksi',
    icon: 'Activity',
    order: 5,
    enabled: true,
  },
  {
    id: 'mod_skdr_buletin',
    label: 'Buletin & Infografis',
    href: '/dashboard/skdr/buletin',
    icon: 'FileText',
    order: 6,
    enabled: true,
  },
]

export const DASBOR_MBG_SUB_ITEMS: SidebarSubItemConfig[] = [
  {
    id: 'mod_dasbor_mbg_ringkasan',
    label: 'Ringkasan Eksekutif',
    href: '/dashboard/mbg/ringkasan',
    icon: 'LayoutDashboard',
    order: 1,
    enabled: true,
  },
  {
    id: 'mod_dasbor_mbg_keracunan',
    label: 'Keracunan Pangan',
    href: '/dashboard/mbg/keracunan',
    icon: 'AlertTriangle',
    order: 2,
    enabled: true,
  },
  {
    id: 'mod_dasbor_mbg_pengawasan',
    label: 'Pengawasan Gizi',
    href: '/dashboard/mbg/pengawasan',
    icon: 'ClipboardCheck',
    order: 3,
    enabled: true,
  },
]

export const DASBOR_ZOONOSIS_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_zoonosis_general', label: 'Zoonosis General', href: '/dasbor/zoonosis-general', icon: 'LayoutDashboard', order: 1, enabled: true },
  { id: 'sub_zoonosis_lite', label: 'Zoonosis Lite', href: '/dasbor/zoonosis-lite', icon: 'Activity', order: 2, enabled: true },
  { id: 'sub_zoonosis_new', label: 'Zoonosis (New)', href: '/dasbor/zoonosis-new', icon: 'Sparkles', order: 3, enabled: true },
  { id: 'sub_kategori_pd3i', label: 'PD3I', href: '/dasbor/kategori/pd3i', icon: 'Shield', order: 4, enabled: true },
  { id: 'sub_kategori_tular_vektor', label: 'Tular Vektor', href: '/dasbor/kategori/tular-vektor', icon: 'Bug', order: 5, enabled: true },
  { id: 'sub_kategori_menular_langsung', label: 'Menular Langsung', href: '/dasbor/kategori/menular-langsung', icon: 'Users', order: 6, enabled: true },
  { id: 'sub_kategori_tular_makanan_air', label: 'Tular Makanan & Air', href: '/dasbor/kategori/tular-makanan-air', icon: 'Layers', order: 7, enabled: true },
  { id: 'sub_kategori_pie', label: 'PIE', href: '/dasbor/kategori/pie', icon: 'AlertTriangle', order: 8, enabled: true },
]

export const FORM_PE_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_pe_daftar', label: 'Daftar PE', href: '/pe', icon: 'FileSpreadsheet', order: 1, enabled: true },
  { id: 'sub_pe_lepto', label: 'Leptospirosis', href: '/pe/lepto', icon: 'FileText', order: 2, enabled: true },
  { id: 'sub_pe_rabies', label: 'Rabies', href: '/pe/rabies', icon: 'FileText', order: 3, enabled: true },
  { id: 'sub_pe_antraks', label: 'Antraks', href: '/pe/antraks', icon: 'FileText', order: 4, enabled: true },
  { id: 'sub_pe_ai', label: 'Flu Burung', href: '/pe/ai', icon: 'FileText', order: 5, enabled: true },
]

export const UMUM_SUB_ITEMS: SidebarSubItemConfig[] = toSidebarSubItems('umum')
export const IBS_SUB_ITEMS: SidebarSubItemConfig[] = toSidebarSubItems('ibs')
export const EBS_SUB_ITEMS: SidebarSubItemConfig[] = toSidebarSubItems('ebs')
export const MBG_SUB_ITEMS: SidebarSubItemConfig[] = toSidebarSubItems('mbg')
export const ZOONOSIS_SUB_ITEMS: SidebarSubItemConfig[] = toSidebarSubItems('zoonosis')

export const PARAMETER_SUB_ITEMS: SidebarSubItemConfig[] = [
  {
    id: 'sub_param_umum',
    label: 'Umum',
    href: '/konfigurasi/parameter/umum',
    icon: 'Settings',
    order: 1,
    enabled: true,
    subItems: UMUM_SUB_ITEMS,
  },
  {
    id: 'sub_param_ibs',
    label: 'IBS',
    href: '/konfigurasi/parameter/ibs',
    icon: 'FileSpreadsheet',
    order: 2,
    enabled: true,
    subItems: IBS_SUB_ITEMS,
  },
  {
    id: 'sub_param_ebs',
    label: 'EBS',
    href: '/konfigurasi/parameter/ebs',
    icon: 'Radio',
    order: 3,
    enabled: true,
    subItems: EBS_SUB_ITEMS,
  },
  {
    id: 'sub_param_mbg',
    label: 'MBG',
    href: '/konfigurasi/parameter/mbg',
    icon: 'Utensils',
    order: 4,
    enabled: true,
    subItems: MBG_SUB_ITEMS,
  },
  {
    id: 'sub_param_zoonosis',
    label: 'Zoonosis',
    href: '/konfigurasi/parameter/zoonosis',
    icon: 'Bug',
    order: 5,
    enabled: true,
    subItems: ZOONOSIS_SUB_ITEMS,
  },
]

export const KONFIGURASI_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_konfig_wilayah', label: 'Wilayah', href: '/konfigurasi/wilayah', icon: 'Map', order: 1, enabled: true },
  {
    id: 'sub_konfig_parameter',
    label: 'Parameter',
    href: '#',
    icon: 'Sliders',
    order: 2,
    enabled: true,
    subItems: PARAMETER_SUB_ITEMS,
  },
]

export const SKDR_EBS_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_ebs_formulir', label: 'Formulir EBS', href: '/ebs/laporan', icon: 'FilePlus', order: 1, enabled: true },
  { id: 'sub_ebs_analisa_new', label: 'Analisa EBS New', href: '/dasbor/ebs-ibs', icon: 'BarChart3', order: 2, enabled: true },
  { id: 'sub_ebs_alert_hewan', label: 'Alert Hewan (SIZE)', href: '/ebs/alert-hewan', icon: 'PawPrint', order: 3, enabled: true },
]

export const SKDR_IBS_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_ibs_agregat', label: 'Data Agregat', href: '/ibs/laporan', icon: 'FileSpreadsheet', order: 1, enabled: true },
  { id: 'sub_ibs_entri', label: 'Entri Data Agregat', href: '/ibs/laporan/baru', icon: 'FilePlus', order: 2, enabled: true },
  { id: 'sub_ibs_analisa', label: 'Analisa Data', href: '/dashboard/skdr/tren', icon: 'TrendingUp', order: 3, enabled: true },
  { id: 'sub_ibs_individu', label: 'Form Individu Agregat', href: '/ibs/individu', icon: 'Stethoscope', order: 4, enabled: true },
  { id: 'sub_ibs_mobile', label: 'SKDR - Mobile', href: '/ibs/mobile', icon: 'Smartphone', order: 5, enabled: true },
]

export const PROGRAM_MBG_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_mbg_keracunan', label: 'Keracunan Pangan MBG', href: '/keracunan-mbg', icon: 'AlertTriangle', order: 1, enabled: true },
  { id: 'sub_mbg_lab_slhs', label: 'Pemeriksaan Lab SLHS', href: '/program-mbg/lab-slhs', icon: 'FlaskConical', order: 2, enabled: true },
  { id: 'sub_mbg_dashboard', label: 'Dashboard MBG', href: '/dashboard/mbg/ringkasan', icon: 'LayoutDashboard', order: 3, enabled: true },
  { id: 'sub_mbg_sppg', label: 'SPPG', href: '/program-mbg/sppg', icon: 'Warehouse', order: 4, enabled: true },
  { id: 'sub_mbg_sekolah', label: 'Sekolah', href: '/program-mbg/sekolah', icon: 'School', order: 5, enabled: true },
]

export const BANTUAN_SUB_ITEMS: SidebarSubItemConfig[] = [
  { id: 'sub_bantuan_kontak', label: 'Kontak', href: '/bantuan/kontak', icon: 'Phone', order: 1, enabled: true },
  { id: 'sub_bantuan_petunjuk', label: 'Petunjuk Penggunaan', href: '/dokumentasi', icon: 'BookOpen', order: 2, enabled: true },
]

/** Exact 14-item SKDR sidebar menu matching requested SATUSEHAT hierarchy. */
export const DEFAULT_NAVIGATION_CONFIG: SidebarGroupConfig[] = [
  {
    id: 'grp_nav_utama',
    title: 'Navigasi Utama',
    order: 1,
    enabled: true,
    area: 'dashboard',
    items: [
      it('mod_dashboard', 'Dashboard', '/dashboard-skdr', 'LayoutDashboard', 1, {
        description: 'Ringkasan dan komando utama dasbor surveilans SKDR Indonesia',
        openInNewTab: true,
      }),
      it('mod_konfigurasi', 'Konfigurasi', '#', 'Settings', 2, {
        subItems: KONFIGURASI_SUB_ITEMS,
        description: 'Pengaturan wilayah administratif dan parameter modul SKDR',
      }),
      it('mod_skdr_ebs', 'SKDR EBS', '#', 'Radio', 3, {
        subItems: SKDR_EBS_SUB_ITEMS,
        description: 'Event-Based Surveillance: formulir sinyal, analisa EBS, dan Alert Hewan (SIZE)',
      }),
      it('mod_skdr_ibs', 'SKDR IBS', '#', 'FileSpreadsheet', 4, {
        subItems: SKDR_IBS_SUB_ITEMS,
        description: 'Indicator-Based Surveillance: data agregat, entri mingguan, analisa, dan mobile',
      }),
      it('mod_tgc', 'TGC', '/tgc', 'Users', 5, {
        description: 'Koordinasi Tim Gerak Cepat (TGC) dan Penyelidikan Epidemiologi (Form PE)',
      }),
      it('mod_program_mbg', 'Program MBG', '#', 'Utensils', 6, {
        subItems: PROGRAM_MBG_SUB_ITEMS,
        description: 'Keracunan pangan, pemeriksaan lab SLHS, dasbor, SPPG, dan sekolah MBG',
      }),
      it('mod_wa_gateway', 'WhatsApp Gateway', '/whatsapp-gateway', 'MessageSquare', 7, {
        description: 'Kanal notifikasi peringatan dini dan integrasi pesan cepat KLB',
      }),
      it('mod_skrining_skdr', 'Skrining SKDR', '/skrining', 'ScanSearch', 8, {
        description: 'Skrining dan triase sinyal kewaspadaan dini penyakit potensial KLB',
      }),
      it('mod_integrasi', 'Integrasi', '/integrasi', 'Share2', 9, {
        description: 'Sinkronisasi lintas data EBS, BNPB, FIRMS, Flight Connect, dan Satwa Liar',
      }),
      it('mod_buletin_skdr', 'Buletin SKDR', '/dashboard/skdr/buletin', 'FileText', 10, {
        description: 'Publikasi buletin epidemiologi mingguan SKDR nasional dan daerah',
      }),
      it('mod_infografis', 'Infografis', '/infografis', 'Image', 11, {
        description: 'Visualisasi infografis digital ketahanan surveilans dan penyakit prioritas',
      }),
      it('mod_bantuan', 'Bantuan', '#', 'HelpCircle', 12, {
        subItems: BANTUAN_SUB_ITEMS,
        description: 'Kontak dukungan resmi Kemenkes RI dan petunjuk penggunaan sistem',
      }),
      it('mod_situasi_khusus', 'Situasi Khusus SKDR', '/situasi-khusus', 'Siren', 13, {
        description: 'Pemantauan kewaspadaan kejadian luar biasa, bencana, dan situasi khusus nasional',
      }),
      it('mod_media_monitoring', 'Media Monitoring', '/media-monitoring', 'Newspaper', 14, {
        description: 'Pemantauan berita media, rumor daring, dan statistik crawling EBS',
      }),
    ],
  },
]

export function normalizeDasborMbgMenu(config: SidebarGroupConfig[]): SidebarGroupConfig[] {
  return config
}

function mapSubItem(sub: SidebarSubItemConfig): SidebarItem {
  return {
    id: sub.id,
    label: sub.label,
    labelKey: sub.labelKey,
    icon: resolveMenuIcon(sub.icon),
    iconName: sub.icon,
    href: sub.href,
    order: sub.order,
    enabled: sub.enabled,
    badge: sub.badge,
    description: sub.description,
    subItems: sub.subItems
      ?.filter((c) => c.enabled !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map(mapSubItem),
  }
}

export function convertConfigToSidebarGroups(config: SidebarGroupConfig[]): SidebarGroup[] {
  return config
    .filter((grp) => grp.enabled)
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((grp) => ({
      id: grp.id,
      title: grp.title,
      titleKey: grp.titleKey,
      area: grp.area,
      requiresAuth: grp.requiresAuth,
      permission: grp.permission,
      items: (grp.items || [])
        .filter((item) => item.enabled)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((item) => ({
          id: item.id,
          label: item.label,
          labelKey: item.labelKey,
          icon: resolveMenuIcon(item.icon),
          iconName: item.icon,
          href: item.href,
          badge: item.badge,
          description: item.description,
          openInNewTab: item.openInNewTab,
          subItems: item.subItems
            ?.filter((sub) => sub.enabled)
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map(mapSubItem),
        })),
    }))
}

export function ensureBorderCountriesMenu(menu: SidebarGroupConfig[]): SidebarGroupConfig[] {
  return menu
}

export function ensureZoonosisLiteMenu(menu: SidebarGroupConfig[]): SidebarGroupConfig[] {
  return menu
}

/** Keeps Dashboard portal link and Konfigurasi -> Parameter -> (Umum, IBS, EBS, MBG, Zoonosis) synchronized even if DB navigation_menu is older. */
export function syncParameterNavigation(menu: SidebarGroupConfig[]): SidebarGroupConfig[] {
  return menu.map((grp) => ({
    ...grp,
    items: (grp.items || []).map((item) => {
      if (item.id === 'mod_dashboard') {
        return {
          ...item,
          href: '/dashboard-skdr',
          openInNewTab: true,
        }
      }
      if (item.id !== 'mod_konfigurasi') return item
      return {
        ...item,
        subItems: (item.subItems || []).map((sub) =>
          sub.id === 'sub_konfig_parameter' ? { ...sub, subItems: PARAMETER_SUB_ITEMS } : sub
        ),
      }
    }),
  }))
}

export const sidebarMenu: SidebarGroup[] = convertConfigToSidebarGroups(DEFAULT_NAVIGATION_CONFIG)

export const consoleMenu: SidebarGroup[] = []
