import { Suspense } from 'react'
import ParameterWarnaGrafikFormView from '@/components/konfigurasi/ParameterWarnaGrafikFormView'

export default function ParameterUmumWarnaGrafikTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Warna Grafik Dashboard 2...
        </div>
      }
    >
      <ParameterWarnaGrafikFormView mode="create" />
    </Suspense>
  )
}
