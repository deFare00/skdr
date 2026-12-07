'use client'

import React from 'react'
import { LandingShell } from '@/components/landing/LandingShell'
import LandingHero from '@/components/landing/LandingHero'
import LandingStats from '@/components/landing/LandingStats'
import LandingAbout from '@/components/landing/LandingAbout'

export default function LandingPage() {
  return (
    <LandingShell>
      <div data-testid="skdr-landing-page">
        <LandingHero />
        <LandingStats />
        <LandingAbout />
      </div>
    </LandingShell>
  )
}
