import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { JENIS_PEKERJAAN_CONFIG } from '@/lib/parameter-simple'

export default function ParameterIbsJenisPekerjaanTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Jenis Pekerjaan...
        </div>
      }
    >
      <ParameterSimpleFormView config={JENIS_PEKERJAAN_CONFIG} mode="create" />
    </Suspense>
  )
}
