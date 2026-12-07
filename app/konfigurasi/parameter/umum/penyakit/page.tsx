import { Suspense } from 'react'
import ParameterPenyakitView from '@/components/konfigurasi/ParameterPenyakitView'

export default function ParameterUmumPenyakitPage() {
  return (
    <Suspense fallback={<div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">Memuat parameter penyakit...</div>}>
      <ParameterPenyakitView />
    </Suspense>
  )
}
