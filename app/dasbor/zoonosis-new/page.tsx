'use client'

import Link from 'next/link'
import { Bug, FileText, LayoutDashboard, Waypoints } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import DashboardZoonosisView from '@/components/dashboard/DashboardZoonosisView'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function DasborZoonosisNewPage() {
  const { user } = useAuth()
  const scope = user?.scope || null

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="dashboard-zoonosis-page">
      <PageHeader
        eyebrow={scope ? `Surveilans Zoonosis · ${scope.label}` : 'Surveilans Zoonosis · Nasional'}
        title={scope ? `Dashboard Zoonosis · ${scope.label}` : 'Dashboard Zoonosis'}
        subtitle="Rabies · Flu Burung · Antraks · Leptospirosis — ringkasan kasus, CFR, kelengkapan Form PE, laboratorium, ketepatan respons 7-1-7, tren, peta sebaran, dan klaster."
        meta={
          scope ? (
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              Cakupan Akun: {scope.level === 'kabkota' ? `${scope.kabkota_name} (${scope.province_name})` : scope.label}
            </TtdkBadge>
          ) : undefined
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/dasbor/zoonosis-lite" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<Bug className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Zoonosis Lite
              </TtdkButton>
            </Link>
            <Link href="/pe" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Form PE
              </TtdkButton>
            </Link>
            <Link href="/klaster" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<Waypoints className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Klaster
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

      <DashboardZoonosisView />
    </div>
  )
}
