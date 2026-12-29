import { Suspense } from 'react'
import ParameterTypeFormView from '@/components/konfigurasi/ParameterTypeFormView'

export default function ParameterUmumParameterTypeTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Alert Parameter Type...
        </div>
      }
    >
      <ParameterTypeFormView mode="create" />
    </Suspense>
  )
}
