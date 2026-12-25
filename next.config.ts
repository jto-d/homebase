import type { NextConfig } from 'next'

const ONE_YEAR = 365 * 24 * 60 * 60

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: { staleTimes: { dynamic: ONE_YEAR, static: ONE_YEAR } },
}

export default nextConfig
