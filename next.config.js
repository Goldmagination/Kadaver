/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [],
  },
  experimental: {
    // File tracing does not pick up the Prisma engine for the sitemap route
    // (pages get it, metadata routes do not). The build-time sitemap is fine,
    // but every hourly regeneration on Vercel failed to load the engine and
    // cached a sitemap with no works or authors in it.
    outputFileTracingIncludes: {
      '/sitemap.xml': [
        './lib/generated/prisma/libquery_engine-*',
        './lib/generated/prisma/schema.prisma',
        './lib/generated/prisma/package.json',
      ],
    },
  },
}

module.exports = nextConfig
