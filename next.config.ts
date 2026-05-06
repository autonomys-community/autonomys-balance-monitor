import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  webpack: (config) => {
    // polkadot/api uses these optionally but they're not needed in serverless
    config.externals.push('pino-pretty', 'lokijs', 'encoding')
    return config
  },
}

export default nextConfig
