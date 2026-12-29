import { Suspense } from 'react'
import ParameterTypeView from '@/components/konfigurasi/ParameterTypeView'

export default function ParameterUmumParameterTypePage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat Alert Parameter Type...
        </div>
      }
    >
      <ParameterTypeView />
    </Suspense>
  )
}
