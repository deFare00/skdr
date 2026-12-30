import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { UNIVERSITAS_FETP_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumUniversitasFetpTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Universitas FETP...
        </div>
      }
    >
      <ParameterSimpleFormView config={UNIVERSITAS_FETP_CONFIG} mode="create" />
    </Suspense>
  )
}
