import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: false, // Keep TypeScript errors as they are critical
  },
  // Fix Turbopack timeout issues (using stable Turbopack config)
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
  // Optimize build performance (swcMinify is now default in Next.js 15)
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  // Increase timeout for builds
  staticPageGenerationTimeout: 120,
  // Optimize images
  images: {
    domains: [],
    unoptimized: true, // Disable image optimization to prevent timeout
  },
};

export default nextConfig;
