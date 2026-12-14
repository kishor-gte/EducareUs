import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/'],
        disallow: [
          '/student/',
          '/admin/',
          '/login',
          '/register',
          '/verify-otp',
          '/verify-email',
          '/forgot-password',
          '/reset-password',
        ],
      },
    ],
    sitemap: 'https://educareus.in/sitemap.xml',
  };
}
