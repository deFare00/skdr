'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, Construction } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { TtdkBadge, TtdkButton, TtdkCard, TtdkText } from '@/components/ui/Satusehat'
import type { ParameterCatalogItem } from '@/lib/parameter-menu'

export default function ParameterUnderDevelopmentView({
  item,
}: {
  item: ParameterCatalogItem
}) {
  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-under-development">
      <PageHeader
        eyebrow={`Konfigurasi · Parameter ${item.domainLabel}`}
        title={item.label}
        subtitle={`Pengaturan parameter ${item.label} pada kategori ${item.domainLabel}.`}
      />

      <TtdkCard
        variant="bordered"
        rounded="md"
        size="lg"
        className="bg-white"
      >
        <div className="mx-auto flex max-w-lg flex-col items-center gap-3 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fff3e0] text-[#b45309]">
            <Construction className="h-6 w-6" aria-hidden="true" />
          </div>

          <TtdkBadge variant="warning" appearance="soft" size="md" rounded="full" dot>
            {item.domainLabel}
          </TtdkBadge>

          <TtdkText as="h2" size="xl" weight="bold" className="text-[#141313]">
            Tahap Pengembangan
          </TtdkText>

          <p className="text-sm leading-relaxed text-[#62686f]">
            Halaman pengelolaan parameter <strong className="text-[#141313]">{item.label}</strong> (kategori{' '}
            <strong className="text-[#141313]">{item.domainLabel}</strong>) saat ini masih berada dalam tahap pengembangan.
          </p>

          <div className="pt-2">
            <Link href={`/konfigurasi/parameter/${item.domain}`} className="inline-flex">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="md"
                iconLeft={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Kembali ke Parameter {item.domainLabel}
              </TtdkButton>
            </Link>
          </div>
        </div>
      </TtdkCard>
    </div>
  )
}
