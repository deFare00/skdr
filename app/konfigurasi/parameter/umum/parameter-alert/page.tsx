import { Suspense } from 'react'
import ParameterAlertView from '@/components/konfigurasi/ParameterAlertView'

export default function ParameterUmumParameterAlertPage() {
  return (
    <Suspense
      fallback={
        <div className="skdr-page px-4 py-6 sm:px-8 text-sm text-slate-500">
          Memuat konfigurasi Parameter Alert...
        </div>
      }
    >
      <ParameterAlertView />
    </Suspense>
  )
}
