import { Suspense } from 'react'
import ParameterWarnaGrafikFormView from '@/components/konfigurasi/ParameterWarnaGrafikFormView'

export default function ParameterUmumWarnaGrafikEditPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir edit Warna Grafik Dashboard 2...
        </div>
      }
    >
      <ParameterWarnaGrafikFormView mode="edit" />
    </Suspense>
  )
}
