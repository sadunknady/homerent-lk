import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/my-ads', '/signin'],
    },
    sitemap: 'https://homerent.lk/sitemap.xml',
  };
}