import { Suspense } from 'react'
import ParameterTahunFormView from '@/components/konfigurasi/ParameterTahunFormView'

export default function ParameterUmumTahunTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah parameter Tahun...
        </div>
      }
    >
      <ParameterTahunFormView mode="create" />
    </Suspense>
  )
}
