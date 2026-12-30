import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { CRITERIA_ALERT_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumCriteriaAlertEditPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir edit Criteria Alert...
        </div>
      }
    >
      <ParameterSimpleFormView config={CRITERIA_ALERT_CONFIG} mode="edit" />
    </Suspense>
  )
}
