import { Suspense } from 'react'
import ParameterTahunView from '@/components/konfigurasi/ParameterTahunView'

export default function ParameterUmumTahunPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Tahun...
        </div>
      }
    >
      <ParameterTahunView />
    </Suspense>
  )
}
