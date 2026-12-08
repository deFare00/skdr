import type { NextConfig } from 'next'

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '')
const backendUrl = (process.env.BACKEND_INTERNAL_URL || '').replace(/\/$/, '')

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  transpilePackages: ['@ttdk-design-system/library-react'],
  typescript: {
    // @ttdk-design-system/library-react exports uncompiled .tsx source files with internal TS checks;
    // application code in this repo is checked directly via `npm run typecheck` (`tsc --noEmit`).
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    if (!basePath) return []
    return [
      {
        source: '/',
        destination: basePath,
        basePath: false,
        permanent: false,
      },
    ]
  },
  async rewrites() {
    if (!backendUrl) return []
    return [
      {
        source: '/map-layers/:path*',
        destination: `${backendUrl}/map-layers/:path*`,
      },
    ]
  },
}

export default nextConfig
