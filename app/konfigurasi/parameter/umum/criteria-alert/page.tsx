import { Suspense } from 'react'
import ParameterSimpleListView from '@/components/konfigurasi/ParameterSimpleListView'
import { CRITERIA_ALERT_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumCriteriaAlertPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Criteria Alert...
        </div>
      }
    >
      <ParameterSimpleListView config={CRITERIA_ALERT_CONFIG} />
    </Suspense>
  )
}
