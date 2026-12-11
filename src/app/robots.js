import { getAppConfig } from '@/lib/env';

export default function robots() {
  const { appUrl } = getAppConfig();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/account/', '/api/', '/blog/preview/'],
      },
    ],
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
