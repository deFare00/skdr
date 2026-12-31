'use client'
import { use } from 'react'
import { useSearchParams } from 'next/navigation'
import SlhsWizard from '@/components/program-mbg/SlhsWizard'

export default function LabSlhsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const sp = useSearchParams()
  return <SlhsWizard id={Number(id)} viewOnly={sp.get('mode') === 'lihat'} />
}
