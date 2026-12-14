import { notFound } from 'next/navigation'
import ParameterUnderDevelopmentView from '@/components/konfigurasi/ParameterUnderDevelopmentView'
import { ALL_PARAMETER_ITEMS, findParameterItem } from '@/lib/parameter-menu'

export function generateStaticParams() {
  return ALL_PARAMETER_ITEMS.filter((item) => item.underDevelopment).map((item) => ({
    domain: item.domain,
    slug: item.slug,
  }))
}

export default async function ParameterPlaceholderPage({
  params,
}: {
  params: Promise<{ domain: string; slug: string }>
}) {
  const { domain, slug } = await params
  const item = findParameterItem(domain, slug)
  if (!item || !item.underDevelopment) {
    notFound()
  }
  return <ParameterUnderDevelopmentView item={item} />
}
