import { Suspense } from 'react'
import ParameterAlertTypeView from '@/components/konfigurasi/ParameterAlertTypeView'

export default function ParameterUmumAlertTypePage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Alert Type...
        </div>
      }
    >
      <ParameterAlertTypeView />
    </Suspense>
  )
}
