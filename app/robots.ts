import type { MetadataRoute } from 'next'
import { absoluteUrl, siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Nothing behind these is public, and crawling them only wastes budget.
        disallow: ['/api/', '/*/admin', '/*/login'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: siteUrl,
  }
}
