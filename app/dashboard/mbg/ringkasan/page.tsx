'use client'

import Link from 'next/link'
import { AlertTriangle, ClipboardCheck, ExternalLink, LayoutDashboard } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import DashboardMbgView from '@/components/dashboard/DashboardMbgView'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function DasborMbgRingkasanPage() {
  const { user } = useAuth()
  const scope = user?.scope || null

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="dashboard-mbg-page">
      <PageHeader
        eyebrow={scope ? `Program MBG · ${scope.label}` : 'Program MBG · Nasional'}
        title={scope ? `Dashboard MBG · ${scope.label}` : 'Dashboard MBG'}
        subtitle="Pemantauan indikator Kerpang MBG, Rekap SLHS, serta visualisasi analisis kejadian, kasus, dan kematian keracunan pangan Program MBG."
        meta={
          scope ? (
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              Cakupan Akun: {scope.level === 'kabkota' ? `${scope.kabkota_name} (${scope.province_name})` : scope.label}
            </TtdkBadge>
          ) : undefined
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/dashboard/mbg/keracunan" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Analisa Keracunan
              </TtdkButton>
            </Link>
            <Link href="/dashboard/mbg/pengawasan" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Pengawasan Gizi
              </TtdkButton>
            </Link>
            <Link href="/keracunan-mbg" className="inline-flex">
              <TtdkButton
                type="button"
                variant="primary"
                appearance="soft"
                size="sm"
                rounded="lg"
                iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Form Keracunan
              </TtdkButton>
            </Link>
            <Link href="/dashboard" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Dashboard SKDR
              </TtdkButton>
            </Link>
          </div>
        }
      />

      <DashboardMbgView />
    </div>
  )
}
