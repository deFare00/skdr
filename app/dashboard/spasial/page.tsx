'use client'

import Link from 'next/link'
import { BarChart3, LayoutDashboard } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import DashboardPemetaanRisikoView from '@/components/dashboard/DashboardPemetaanRisikoView'
import { TtdkBadge, TtdkButton } from '@/components/ui/Satusehat'
import { useAuth } from '@/lib/skdr-auth'

export default function SpasialPage() {
  const { user } = useAuth()
  const scope = user?.scope || null

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="limited-spasial">
      <PageHeader
        eyebrow={scope ? `Pemetaan Risiko · ${scope.label}` : 'Pemetaan Risiko · Nasional'}
        title={scope ? `Pemetaan Risiko · ${scope.label}` : 'Pemetaan Risiko'}
        subtitle="Pemetaan risiko Penyakit Infeksi Emerging (PIE) Kemenkes dan surveilans spasial SKDR dengan filter dinamis Provinsi, Kab/Kota, penyakit, tingkat risiko, serta drilldown peta interaktif."
        meta={
          scope ? (
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              Cakupan Akun: {scope.level === 'kabkota' ? `${scope.kabkota_name} (${scope.province_name})` : scope.label}
            </TtdkBadge>
          ) : undefined
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/dashboard/matriks-analisa" className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                iconLeft={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Matriks Analisa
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

      <DashboardPemetaanRisikoView />
    </div>
  )
}
