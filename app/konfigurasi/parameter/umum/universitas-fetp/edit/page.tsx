import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { UNIVERSITAS_FETP_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumUniversitasFetpEditPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir edit Universitas FETP...
        </div>
      }
    >
      <ParameterSimpleFormView config={UNIVERSITAS_FETP_CONFIG} mode="edit" />
    </Suspense>
  )
}
