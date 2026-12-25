import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://bunkwise.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    '',
    '/calculator',
    '/login',
    '/onboarding',
    '/dashboard',
    '/subjects',
    '/aggregate',
    '/planner',
    '/calendar',
    '/vault',
    '/settings',
  ];

  const lastModified = new Date();
  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
    changeFrequency: route === '' || route === '/calculator' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/calculator' ? 0.9 : 0.7,
  }));
}
