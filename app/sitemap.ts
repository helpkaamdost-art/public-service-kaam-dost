import type { MetadataRoute } from 'next';
import { TOOLS, SITE } from '@/lib/tools';
import { VARIANTS } from '@/lib/variants';

/**
 * Every page, generated from the same registries the pages themselves use — so
 * a tool or variant can never exist without appearing in the sitemap, or
 * linger in the sitemap after being removed.
 *
 * <p>Variants get the higher priority. They are the pages with a realistic
 * chance of ranking, because they match a whole query rather than competing on
 * a head term against sites with a decade of authority.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    {
      url: SITE.url,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...VARIANTS.map((variant) => ({
      url: `${SITE.url}/${variant.slug}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
    ...TOOLS.map((tool) => ({
      url: `${SITE.url}/tools/${tool.slug}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    {
      url: `${SITE.url}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];
}
