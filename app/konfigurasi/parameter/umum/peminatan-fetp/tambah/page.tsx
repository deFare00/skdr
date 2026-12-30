import { Suspense } from 'react'
import ParameterSimpleFormView from '@/components/konfigurasi/ParameterSimpleFormView'
import { PEMINATAN_FETP_CONFIG } from '@/lib/parameter-simple'

export default function ParameterUmumPeminatanFetpTambahPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat formulir tambah Peminatan FETP...
        </div>
      }
    >
      <ParameterSimpleFormView config={PEMINATAN_FETP_CONFIG} mode="create" />
    </Suspense>
  )
}
