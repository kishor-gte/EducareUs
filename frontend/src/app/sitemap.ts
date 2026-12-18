import type { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://educareus.in';
  const staticRoutes = [
    '',
    '/colleges',
    '/universities',
    '/courses',
    '/streams',
    '/pathways',
    '/pathways/after-10th',
    '/pathways/after-12th',
    '/pathways/after-graduation',
    '/exams',
    '/blogs',
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.7,
  }));

  try {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';
    const res = await fetch(`${apiBase}/public/cms/sitemap`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: {
          pages?: Array<{ slug: string; updatedAt: string }>;
          blogs?: Array<{ slug: string; updatedAt: string }>;
          hasPublishedFaqs?: boolean;
        };
      };
      const data = json?.data;
      for (const p of data?.pages ?? []) {
        entries.push({
          url: `${baseUrl}/${p.slug}`,
          lastModified: new Date(p.updatedAt),
          changeFrequency: 'monthly',
          priority: 0.6,
        });
      }
      for (const b of data?.blogs ?? []) {
        entries.push({
          url: `${baseUrl}/blogs/${b.slug}`,
          lastModified: new Date(b.updatedAt),
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
      if (data?.hasPublishedFaqs) {
        entries.push({
          url: `${baseUrl}/faqs`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.6,
        });
      }
    }
  } catch {
    // Fallback gracefully to static routes if backend is unreachable at build time
  }

  return entries;
}
