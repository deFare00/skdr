import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { CRITERIA_ALERT_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumCriteriaAlertTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Criteria Alert...
        </div>
      }
    >
      <ParameterSimpleFormView config={CRITERIA_ALERT_CONFIG} mode="create" />
    </Suspense>
  )
}
