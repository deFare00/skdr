'use client'

import { Suspense } from 'react'
import DashboardExecutiveView from '@/components/dashboard/DashboardExecutiveView'
import { SkeletonChart } from '@/components/ui/Skeleton'

export default function DashboardPortalZoonosisPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8">
          <SkeletonChart />
        </div>
      }
    >
      <DashboardExecutiveView portalMode activeModuleOverride="zoonosis" />
    </Suspense>
  )
}
