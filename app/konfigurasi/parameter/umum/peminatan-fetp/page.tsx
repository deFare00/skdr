import { Suspense } from 'react'
import ParameterSimpleListView from '@/components/konfigurasi/ParameterSimpleListView'
import { PEMINATAN_FETP_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumPeminatanFetpPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Peminatan FETP...
        </div>
      }
    >
      <ParameterSimpleListView config={PEMINATAN_FETP_CONFIG} />
    </Suspense>
  )
}
