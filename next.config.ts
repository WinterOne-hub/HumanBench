import type { NextConfig } from 'next';
const config: NextConfig = {
  devIndicators: false,
  ...(process.env.NEXT_PUBLIC_HB_REPO && process.env.NEXT_PUBLIC_HB_AUTH !== '1'
    ? {
        output: 'export' as const,
        trailingSlash: true,
        basePath: process.env.NEXT_PUBLIC_HB_BASE || '',
        images: { unoptimized: true },
      }
    : {}),
};
export default config;
