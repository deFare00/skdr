import { Suspense } from 'react'
import ParameterAlertTypeFormView from '@/components/konfigurasi/ParameterAlertTypeFormView'

export default function ParameterUmumAlertTypeTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Alert Type...
        </div>
      }
    >
      <ParameterAlertTypeFormView mode="create" />
    </Suspense>
  )
}
