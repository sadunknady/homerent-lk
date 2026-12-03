import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://homerent.lk';

  // Static pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/post-ad`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  // Dynamic property pages from Supabase
  try {
    const { data: properties } = await supabase
      .from('properties')
      .select('id, created_at')
      .order('created_at', { ascending: false });

    const propertyRoutes: MetadataRoute.Sitemap = (properties || []).map((prop) => ({
      url: `${baseUrl}/property/${prop.id}`,
      lastModified: prop.created_at ? new Date(prop.created_at) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    }));

    return [...staticRoutes, ...propertyRoutes];
  } catch (error) {
    return staticRoutes;
  }
}