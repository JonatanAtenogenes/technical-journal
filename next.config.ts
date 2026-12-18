import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Pin the project root explicitly. Without this, Next.js walks up the
  // directory tree, finds an unrelated lockfile in the home folder and
  // infers the wrong workspace root.
  turbopack: {
    root: __dirname,
  },
  allowedDevOrigins: ['192.168.100.213'],
  experimental: {
    serverActions: {
      // Image uploads go through server actions, capped at 1 MB by default.
      // Keep in sync with MAX_IMAGE_BYTES in lib/content/images/schema.ts.
      bodySizeLimit: '5mb',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'rswiujpwevbtztfhpzip.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default withNextIntl(nextConfig);
