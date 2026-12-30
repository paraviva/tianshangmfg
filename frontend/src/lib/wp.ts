import siteSeed from '../data/site.json';
import industriesSeed from '../data/industries.json';
import productsSeed from '../data/products.json';
import casesSeed from '../data/cases.json';
import newsSeed from '../data/news.json';
import pagesSeed from '../data/pages.json';

export interface SiteInfo {
  locale: string;
  brand: Record<string, any>;
  contact: Record<string, any>;
}

export interface Product {
  slug: string;
  title: string;
  sourceTitle?: string;
  category: string;
  material: string;
  summary: string;
  features: string[];
  applications: string[];
  image: string;
  gallery: string[];
  sourceUrl?: string;
  locale: string;
}

export interface Industry {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  eyebrow: string;
  hero: string;
  summary: string;
  materials: string[];
  applications: string[];
  image: string;
  faq: { q: string; a: string }[];
  locale: string;
}

export interface ProjectCase {
  slug: string;
  title: string;
  sourceTitle?: string;
  sector: string;
  image: string;
  summary: string;
  locale: string;
}

export interface NewsItem {
  slug: string;
  title: string;
  category: string;
  date: string;
  excerpt: string;
  body: string[];
  image: string;
  sourceUrl?: string;
  locale: string;
}

export interface Content {
  site: SiteInfo;
  products: Product[];
  industries: Industry[];
  cases: ProjectCase[];
  news: NewsItem[];
  pages: Record<string, any>;
  source: 'wordpress' | 'seed';
}

const ALL_QUERY = `
query Echo5FAllContent {
  siteSettings {
    shortName exporter manufacturer tagline description founded
    certificationsJson contactStatus exportEmail whatsapp phone contactPerson
    officeAddress factoryLocation responseSla
  }
  tsProducts(first: 100) {
    nodes {
      slug title category material summary features applications image gallery sourceUrl locale
    }
  }
  tsIndustries(first: 100) {
    nodes {
      slug title shortTitle eyebrow hero summary materials applications image faqJson locale
    }
  }
  tsCases(first: 100) {
    nodes { slug title sector image summary locale }
  }
  tsNewsItems(first: 100) {
    nodes { slug title excerpt date body image sourceUrl locale }
  }
  tsPages(first: 100) {
    nodes { slug title contentJson locale }
  }
}`;

async function fetchGraphQL(): Promise<Content | null> {
  const endpoint = process.env.WP_GRAPHQL_URL;
  if (!endpoint) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.WP_GRAPHQL_TOKEN) {
      headers.Authorization = `Bearer ${process.env.WP_GRAPHQL_TOKEN}`;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: ALL_QUERY }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const d = json?.data;
    if (!d || !Array.isArray(d.tsProducts?.nodes)) return null;

    const s = d.siteSettings ?? {};
    const site: SiteInfo = {
      locale: 'en',
      brand: {
        ...siteSeed.brand,
        shortName: s.shortName || siteSeed.brand.shortName,
        exporter: s.exporter || siteSeed.brand.exporter,
        manufacturer: s.manufacturer || siteSeed.brand.manufacturer,
        tagline: s.tagline || siteSeed.brand.tagline,
        description: s.description || siteSeed.brand.description,
        certifications: s.certificationsJson ? JSON.parse(s.certificationsJson) : siteSeed.brand.certifications,
      },
      contact: {
        ...siteSeed.contact,
        status: s.contactStatus || siteSeed.contact.status,
        exportEmail: s.exportEmail || siteSeed.contact.exportEmail,
        whatsapp: s.whatsapp || siteSeed.contact.whatsapp,
        phone: s.phone || siteSeed.contact.phone,
        contactPerson: s.contactPerson || siteSeed.contact.contactPerson,
        officeAddress: s.officeAddress || siteSeed.contact.officeAddress,
        factoryLocation: s.factoryLocation || siteSeed.contact.factoryLocation,
        responseSla: s.responseSla || siteSeed.contact.responseSla,
      },
    };

    const en = (arr: any[]) => (arr ?? []).filter((x) => !x.locale || x.locale === 'en');
    const pages: Record<string, any> = {};
    for (const p of en(d.tsPages?.nodes ?? [])) {
      try {
        pages[p.slug] = JSON.parse(p.contentJson || '{}');
      } catch {
        pages[p.slug] = {};
      }
    }

    return {
      site,
      products: en(d.tsProducts.nodes).map((p) => ({
        slug: p.slug, title: p.title, category: p.category || 'architectural',
        material: p.material || '', summary: p.summary || '',
        features: p.features || [], applications: p.applications || [],
        image: p.image || '', gallery: p.gallery || [p.image],
        sourceUrl: p.sourceUrl, locale: p.locale || 'en',
      })),
      industries: en(d.tsIndustries?.nodes ?? []).map((i) => ({
        ...i,
        shortTitle: i.shortTitle || i.title,
        hero: i.hero || i.title,
        faq: i.faqJson ? JSON.parse(i.faqJson) : [],
      })),
      cases: en(d.tsCases?.nodes ?? []).map((c) => ({ ...c })),
      news: en(d.tsNewsItems?.nodes ?? []).map((n) => ({
        ...n, category: n.category || 'industry-insights', date: n.date || '',
      })),
      pages: Object.keys(pages).length ? pages : (pagesSeed as Record<string, any>),
      source: 'wordpress',
    };
  } catch {
    return null;
  }
}

let cached: Promise<Content> | null = null;

export function loadContent(): Promise<Content> {
  if (!cached) {
    cached = fetchGraphQL().then((wp) => {
      if (wp && wp.products.length > 0) return wp;
      return {
        site: siteSeed as SiteInfo,
        products: productsSeed as Product[],
        industries: industriesSeed as Industry[],
        cases: casesSeed as ProjectCase[],
        news: newsSeed as NewsItem[],
        pages: pagesSeed as Record<string, any>,
        source: 'seed',
      };
    });
  }
  return cached;
}
