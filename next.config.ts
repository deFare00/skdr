import type { NextConfig } from 'next'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
const backendUrl = (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:8091').replace(/\/$/, '')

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
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
      {
        source: '/api/auth/:path*',
        destination: `${backendUrl}/api/auth/:path*`,
      },
      {
        source: '/map-layers/:path*',
        destination: `${backendUrl}/map-layers/:path*`,
      },
    ]
  },
}

export default nextConfig
