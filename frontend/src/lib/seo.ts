import { LOCALES, localizedPath } from '../i18n/config';

export function absUrl(path: string, site: string | undefined): string {
  const base = site || 'https://example.com';
  return new URL(path.replace(/^\/+/, ''), base.endsWith('/') ? base : base + '/').toString();
}

export function pageUrl(lang: string, path: string, site: string | undefined): string {
  return absUrl(localizedPath(lang, path), site);
}

export function getAlternates(lang: string, path: string, site: string | undefined) {
  return LOCALES.map((l) => ({
    hreflang: l.hreflang,
    href: pageUrl(l.code, path, site),
    current: l.code === lang,
  }));
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function organizationSchema(site: { brand: any; contact: any }, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.brand.exporter,
    alternateName: site.brand.shortName,
    url: siteUrl,
    description: site.brand.description,
    foundingDate: String(site.brand.founded),
    email: site.contact.exportEmail?.startsWith('PLACEHOLDER') ? undefined : site.contact.exportEmail,
    telephone: site.contact.phone?.startsWith('PLACEHOLDER') ? undefined : site.contact.phone,
    address: site.contact.officeAddress?.startsWith('PLACEHOLDER')
      ? undefined
      : { '@type': 'PostalAddress', streetAddress: site.contact.officeAddress },
    makesOffer: {
      '@type': 'Offer',
      itemOffered: { '@type': 'Product', name: site.brand.shortName + ' Rubber Sealing Profiles' },
      seller: { '@type': 'Organization', name: site.brand.manufacturer },
    },
  };
}

export function websiteSchema(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: siteUrl,
    name: 'Tianshang Rubber Sealing Solutions',
    inLanguage: ['en', 'es', 'de', 'pt', 'fr', 'ar', 'ru', 'ja', 'ko', 'it', 'tr', 'vi', 'id', 'th'],
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function productSchema(product: any, url: string, imageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.summary,
    image: imageUrl,
    sku: product.slug,
    category: product.category,
    material: product.material,
    brand: { '@type': 'Brand', name: 'Tianshang' },
    manufacturer: { '@type': 'Organization', name: 'Hebei Tianshang Rubber & Plastic Products Co., Ltd.' },
    url,
  };
}

export function articleSchema(item: any, url: string, imageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.title,
    description: item.excerpt,
    datePublished: item.date,
    image: imageUrl,
    url,
    author: { '@type': 'Organization', name: 'Chengdu Paerfei Trading Co., Ltd.' },
    publisher: { '@type': 'Organization', name: 'Tianshang Export' },
    inLanguage: 'en',
  };
}

export function faqSchema(faq: { q: string; a: string }[]) {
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

export function itemListSchema(name: string, items: { name: string; url: string; image?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: item.url,
      image: item.image,
    })),
  };
}

export function stripTrailing(s: string): string {
  return s.replace(/\/+$/, '');
}

