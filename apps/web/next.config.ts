import path from 'node:path';
import type { NextConfig } from 'next';

const workspaceRoot = path.resolve(process.cwd(), '../..');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['node:sqlite'],
  turbopack: {},
  typescript: { ignoreBuildErrors: false },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'picsum.photos', port: '', pathname: '/**' }],
  },
  output: 'standalone',
  outputFileTracingRoot: workspaceRoot,
  outputFileTracingIncludes: {
    '/*': ['../../database/migrations/**/*.sql', '../../schemas/**/*.json'],
  },
  transpilePackages: ['motion'],
  webpack: (config, { dev }) => {
    if (dev && process.env.DISABLE_HMR === 'true') config.watchOptions = { ignored: /.*/ };
    return config;
  },
};

export default nextConfig;
