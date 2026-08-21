import type { Metadata } from 'next';
import { SITE, type Tool } from './tools';
import type { ToolVariant } from './variants';

/** Page metadata for a top-level tool page. */
export function toolMetadata(tool: Tool): Metadata {
  const url = `${SITE.url}/tools/${tool.slug}`;
  return {
    title: tool.seoTitle,
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: tool.seoTitle,
      description: tool.description,
      url,
      type: 'website',
    },
  };
}

/**
 * Page metadata for a query-variant page.
 *
 * <p>Each variant is self-canonical, not canonicalised to its parent tool.
 * Pointing them all at the hub would tell Google to drop them from the index —
 * which defeats the point of having a page per query. They earn independence by
 * having genuinely different content, not by being near-duplicates with a
 * canonical tag papering over it.
 */
export function variantMetadata(variant: ToolVariant): Metadata {
  const url = `${SITE.url}/${variant.slug}`;
  return {
    title: variant.seoTitle,
    description: variant.metaDescription,
    keywords: variant.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: variant.seoTitle,
      description: variant.metaDescription,
      url,
      type: 'website',
    },
  };
}

/**
 * schema.org WebApplication markup, so Google understands the page is a working
 * tool rather than an article about one.
 */
export function toolJsonLd(tool: Tool) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.title,
    description: tool.description,
    url: `${SITE.url}/tools/${tool.slug}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
  };
}

export function variantJsonLd(variant: ToolVariant) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: variant.h1,
    description: variant.metaDescription,
    url: `${SITE.url}/${variant.slug}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
  };
}

/**
 * FAQPage markup. Google requires the answers to be visible on the page —
 * marking up text that only exists in the JSON-LD is a manual-action risk, so
 * this is always generated from the same array the page renders.
 */
export function faqJsonLd(faq: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function breadcrumbJsonLd(trail: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
