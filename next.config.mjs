/** @type {import('next').NextConfig} */
const isStaticExport = process.env.OUTPUT_MODE === 'export';

const nextConfig = {
  reactStrictMode: false,
  compress: true,
  poweredByHeader: false,
  ...(isStaticExport ? { output: 'export', images: { unoptimized: true } } : {}),

  // Package import optimization
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'axios',
      'qrcode',
      'html5-qrcode',
    ],
  },

  ...(!isStaticExport
    ? {
        async headers() {
          return [
            {
              source: '/:path*',
              headers: [
                {
                  key: 'X-Frame-Options',
                  value: 'DENY',
                },
                {
                  key: 'X-Content-Type-Options',
                  value: 'nosniff',
                },
                {
                  key: 'Permissions-Policy',
                  value: 'camera=(self), microphone=()',
                },
              ],
            },
          ];
        },
        async rewrites() {
          return [
            {
              source: '/api/:path*',
              destination: `${(process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/$/, '')}/api/:path*`,
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
