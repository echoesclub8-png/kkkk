import { Request } from 'express';
import { db } from '../db/index';
import { blogs, settings } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import {
  CANONICAL_SITE_URL,
  DEFAULT_OG_IMAGE,
  EDITORIAL_BLOG_ARTICLES,
  PAGE_SEO_REGISTRY,
  SeoConfig,
  buildCanonicalUrl,
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateCoreSchemaNodes,
  generateFaqSchema,
  getBlogArticleSeo,
} from '../utils/seo';
import { getCanonicalBaseUrl } from './sitemap';

export interface ResolvedSeoHtml {
  statusCode: number;
  noIndex: boolean;
  html: string;
}

const PUBLIC_ROUTE_MAP: Record<string, { key: string; breadcrumbName?: string }> = {
  '/': { key: 'home' },
  '/services': { key: 'services', breadcrumbName: 'Services' },
  '/api-docs': { key: 'api-docs', breadcrumbName: 'API Documentation' },
  '/blog': { key: 'blog', breadcrumbName: 'Blog' },
  '/about': { key: 'about', breadcrumbName: 'About Us' },
  '/contact': { key: 'contact', breadcrumbName: 'Contact Us' },
  '/faq': { key: 'faq', breadcrumbName: 'FAQ' },
  '/child-panels': { key: 'child-panels', breadcrumbName: 'Child Panels' },
  '/affiliates': { key: 'affiliates', breadcrumbName: 'Affiliates' },
  '/terms': { key: 'terms', breadcrumbName: 'Terms of Service' },
  '/privacy': { key: 'privacy', breadcrumbName: 'Privacy Policy' },
};

const PRIVATE_SPA_PREFIXES = [
  '/login',
  '/register',
  '/signin',
  '/signup',
  '/dashboard',
  '/admin',
  '/account',
  '/wallet',
  '/orders',
  '/tickets',
  '/settings',
  '/profile',
  '/bharatpe_api',
  '/bharatpe-api',
  '/auth',
];

function escapeHtmlAttr(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMetaByName(html: string, name: string, content: string): string {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(
    `<meta\\s+[^>]*name=["']${name}["'][^>]*\\/?>`,
    'i'
  );
  const tag = `<meta name="${name}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `  ${tag}\n  </head>`);
}

function replaceMetaByProperty(html: string, property: string, content: string): string {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(
    `<meta\\s+[^>]*property=["']${property}["'][^>]*\\/?>`,
    'i'
  );
  const tag = `<meta property="${property}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `  ${tag}\n  </head>`);
}

let cachedWebsiteUrl: string | undefined;
let cachedWebsiteUrlAt = 0;
let inFlightWebsiteUrlPromise: Promise<string | undefined> | null = null;

async function getCachedWebsiteUrl(): Promise<string | undefined> {
  const now = Date.now();
  if (now - cachedWebsiteUrlAt < 60_000) {
    return cachedWebsiteUrl;
  }
  if (!inFlightWebsiteUrlPromise) {
    inFlightWebsiteUrlPromise = db
      .select()
      .from(settings)
      .where(eq(settings.key, 'websiteUrl'))
      .limit(1)
      .then((rows) => {
        cachedWebsiteUrl = rows.length > 0 && rows[0].value ? rows[0].value : undefined;
        cachedWebsiteUrlAt = Date.now();
        return cachedWebsiteUrl;
      })
      .catch(() => cachedWebsiteUrl)
      .finally(() => {
        inFlightWebsiteUrlPromise = null;
      });
  }
  return inFlightWebsiteUrlPromise;
}

export async function renderSeoHtml(req: Request, templateHtml: string): Promise<ResolvedSeoHtml> {
  const rawPath = (req.originalUrl || req.url || req.path || '/').split('?')[0];
  const normalizedPath = rawPath === '/' ? '/' : rawPath.toLowerCase().replace(/\/+$/, '');

  const customDomain = await getCachedWebsiteUrl();

  // In production or custom domain use resolved canonical URL; default cleanly to CANONICAL_SITE_URL
  const detectedBase = getCanonicalBaseUrl(req, customDomain);
  const siteUrl = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(detectedBase)
    ? CANONICAL_SITE_URL
    : detectedBase;

  let statusCode = 200;
  let seoConfig: SeoConfig = PAGE_SEO_REGISTRY.home;
  const schemaGraph: any[] = [...generateCoreSchemaNodes(siteUrl, normalizedPath === '/')];

  if (normalizedPath in PUBLIC_ROUTE_MAP) {
    const entry = PUBLIC_ROUTE_MAP[normalizedPath];
    seoConfig = PAGE_SEO_REGISTRY[entry.key] || PAGE_SEO_REGISTRY.home;
    if (entry.breadcrumbName) {
      const bc = generateBreadcrumbSchema(entry.breadcrumbName, normalizedPath, siteUrl);
      const { ['@context']: _ctx, ...bcNode } = bc;
      schemaGraph.push(bcNode);
    }
    if (normalizedPath === '/' || normalizedPath === '/faq') {
      const faq = generateFaqSchema();
      const { ['@context']: _ctx, ...faqNode } = faq;
      schemaGraph.push(faqNode);
    }
  } else if (normalizedPath.startsWith('/blog/')) {
    const slugParam = decodeURIComponent(rawPath.replace(/^\/blog\//i, '').replace(/\/+$/, ''));
    let matchedArticle: {
      slug: string;
      title: string;
      seoTitle?: string;
      excerpt?: string;
      content?: string;
      publishedIso?: string;
      modifiedIso?: string;
      author?: string;
      category?: string;
      keywords?: string;
      coverImage?: string;
    } | null = null;

    // 1. Check built-in editorial articles
    const staticMatch = EDITORIAL_BLOG_ARTICLES.find((a) => a.slug === slugParam);
    if (staticMatch) {
      matchedArticle = staticMatch;
    } else {
      // 2. Check published blogs in PostgreSQL
      try {
        const isNumericId = /^\d+$/.test(slugParam);
        const rows = await db
          .select({
            id: blogs.id,
            title: blogs.title,
            slug: blogs.slug,
            content: blogs.content,
            coverImage: blogs.coverImage,
            createdAt: blogs.createdAt,
            updatedAt: blogs.updatedAt,
          })
          .from(blogs)
          .where(
            and(
              eq(blogs.status, 'published'),
              isNumericId ? eq(blogs.id, parseInt(slugParam, 10)) : eq(blogs.slug, slugParam)
            )
          )
          .limit(1);

        if (rows.length > 0) {
          const b = rows[0];
          const cleanSlug = (b.slug || String(b.id)).trim();
          matchedArticle = {
            slug: cleanSlug,
            title: b.title,
            excerpt: b.content.replace(/\s+/g, ' ').trim().slice(0, 160),
            content: b.content,
            publishedIso: b.createdAt ? new Date(b.createdAt).toISOString() : undefined,
            modifiedIso: b.updatedAt ? new Date(b.updatedAt).toISOString() : undefined,
            category: 'Tutorial & Guide',
            coverImage: b.coverImage || undefined,
          };
        }
      } catch (err) {
        console.warn('[SEO HTML] Blog lookup warning:', err);
      }
    }

    if (matchedArticle) {
      seoConfig = getBlogArticleSeo(matchedArticle, siteUrl);
      const bc = generateBreadcrumbSchema(
        [
          { name: 'Blog', path: '/blog' },
          { name: matchedArticle.title, path: `/blog/${matchedArticle.slug}` },
        ],
        undefined,
        siteUrl
      );
      const { ['@context']: _bcCtx, ...bcNode } = bc;
      const art = generateArticleSchema(matchedArticle, siteUrl);
      const { ['@context']: _artCtx, ...artNode } = art;
      schemaGraph.push(bcNode, artNode);
    } else {
      statusCode = 404;
      seoConfig = PAGE_SEO_REGISTRY.notFound;
    }
  } else if (
    PRIVATE_SPA_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
    )
  ) {
    statusCode = 200;
    const key =
      normalizedPath.startsWith('/admin')
        ? 'admin'
        : normalizedPath.startsWith('/dashboard')
        ? 'dashboard'
        : normalizedPath.includes('bharatpe')
        ? 'bharatpe-api'
        : normalizedPath.startsWith('/register') || normalizedPath.startsWith('/signup')
        ? 'register'
        : 'login';
    seoConfig = PAGE_SEO_REGISTRY[key] || PAGE_SEO_REGISTRY.auth;
  } else {
    // True 404 status code prevents Google Soft 404 indexing problems
    statusCode = 404;
    seoConfig = PAGE_SEO_REGISTRY.notFound;
  }

  const noIndex = Boolean(seoConfig.noIndex);
  const canonicalUrl = buildCanonicalUrl(seoConfig.canonicalPath || '/', siteUrl);
  const robotsContent = noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const image = seoConfig.image || DEFAULT_OG_IMAGE;

  let html = templateHtml;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seoConfig.title)}</title>`);

  // Replace canonical link
  if (/<link\s+[^>]*rel=["']canonical["'][^>]*\/?>/i.test(html)) {
    html = html.replace(
      /<link\s+[^>]*rel=["']canonical["'][^>]*\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  } else {
    html = html.replace('</head>', `  <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />\n  </head>`);
  }

  // Replace standard SEO meta tags
  html = replaceMetaByName(html, 'description', seoConfig.description);
  if (seoConfig.keywords && !noIndex) {
    html = replaceMetaByName(html, 'keywords', seoConfig.keywords);
  }
  html = replaceMetaByName(html, 'robots', robotsContent);
  html = replaceMetaByName(html, 'googlebot', robotsContent);
  html = replaceMetaByName(html, 'bingbot', robotsContent);

  // Replace Open Graph meta tags
  html = replaceMetaByProperty(html, 'og:type', seoConfig.ogType || 'website');
  html = replaceMetaByProperty(html, 'og:url', canonicalUrl);
  html = replaceMetaByProperty(html, 'og:title', seoConfig.title);
  html = replaceMetaByProperty(html, 'og:description', seoConfig.description);
  html = replaceMetaByProperty(html, 'og:image', image);
  html = replaceMetaByProperty(html, 'og:image:secure_url', image);
  html = replaceMetaByProperty(html, 'og:image:alt', seoConfig.title);

  // Replace Twitter Card meta tags
  html = replaceMetaByName(html, 'twitter:url', canonicalUrl);
  html = replaceMetaByName(html, 'twitter:title', seoConfig.title);
  html = replaceMetaByName(html, 'twitter:description', seoConfig.description);
  html = replaceMetaByName(html, 'twitter:image', image);
  html = replaceMetaByName(html, 'twitter:image:alt', seoConfig.title);

  // Inject route-accurate JSON-LD structured data (omit for noIndex/404 pages)
  const ldJsonBlock = noIndex
    ? ''
    : `<script id="youthsmm-ssr-ldjson" type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': schemaGraph,
      })}</script>`;

  html = html.replace(/<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
  if (ldJsonBlock) {
    html = html.replace('</head>', `  ${ldJsonBlock}\n  </head>`);
  }

  return { statusCode, noIndex, html };
}
