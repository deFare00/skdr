import { Suspense } from 'react'
import ParameterJenisUnitPelaporView from '@/components/konfigurasi/ParameterJenisUnitPelaporView'

export default function ParameterUmumJenisUnitPelaporPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Jenis Unit Pelapor...
        </div>
      }
    >
      <ParameterJenisUnitPelaporView />
    </Suspense>
  )
}
