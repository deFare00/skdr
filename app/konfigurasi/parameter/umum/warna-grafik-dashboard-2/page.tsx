import { Suspense } from 'react'
import ParameterWarnaGrafikView from '@/components/konfigurasi/ParameterWarnaGrafikView'

export default function ParameterUmumWarnaGrafikPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Warna Grafik Dashboard 2...
        </div>
      }
    >
      <ParameterWarnaGrafikView />
    </Suspense>
  )
}
