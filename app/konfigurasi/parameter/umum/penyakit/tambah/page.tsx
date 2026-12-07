import { Suspense } from 'react'
import ParameterPenyakitFormView from '@/components/konfigurasi/ParameterPenyakitFormView'

export default function TambahParameterPenyakitPage() {
  return (
    <Suspense fallback={<div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">Memuat formulir...</div>}>
      <ParameterPenyakitFormView mode="create" />
    </Suspense>
  )
}
