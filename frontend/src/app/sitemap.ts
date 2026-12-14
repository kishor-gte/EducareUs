import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://educareus.in';
  const routes = [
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
    '/careers',
    '/scholarships',
    '/about',
    '/contact',
    '/faq',
    '/privacy-policy',
    '/terms',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '' ? 1 : 0.7,
  }));
}
