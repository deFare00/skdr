import { Suspense } from 'react'
import ParameterSimpleListView from '@/components/konfigurasi/ParameterSimpleListView'
import { JENIS_PEKERJAAN_CONFIG } from '@/lib/parameter-simple'

export default function ParameterIbsJenisPekerjaanPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Jenis Pekerjaan...
        </div>
      }
    >
      <ParameterSimpleListView config={JENIS_PEKERJAAN_CONFIG} />
    </Suspense>
  )
}
