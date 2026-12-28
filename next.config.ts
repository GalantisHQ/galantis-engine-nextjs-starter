import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  // One copy for all routes, so they share the cache in memory while you develop.
  serverExternalPackages: ['@vercel/functions'],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    },
  ],
}

export default config
