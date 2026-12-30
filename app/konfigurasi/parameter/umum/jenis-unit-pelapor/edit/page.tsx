import { Suspense } from 'react'
import ParameterJenisUnitPelaporFormView from '@/components/konfigurasi/ParameterJenisUnitPelaporFormView'

export default function ParameterUmumJenisUnitPelaporEditPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir edit Jenis Unit Pelapor...
        </div>
      }
    >
      <ParameterJenisUnitPelaporFormView mode="edit" />
    </Suspense>
  )
}
