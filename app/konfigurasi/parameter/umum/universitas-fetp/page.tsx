import { Suspense } from 'react'
import ParameterSimpleListView from '@/components/konfigurasi/ParameterSimpleListView'
import { UNIVERSITAS_FETP_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumUniversitasFetpPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat parameter Universitas FETP...
        </div>
      }
    >
      <ParameterSimpleListView config={UNIVERSITAS_FETP_CONFIG} />
    </Suspense>
  )
}
