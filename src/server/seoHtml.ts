import { Request } from 'express';
import { db } from '../db/index';
import { blogs, settings } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import {
  CANONICAL_SITE_URL,
  DEFAULT_OG_IMAGE,
  EDITORIAL_BLOG_ARTICLES,
  PAGE_SEO_REGISTRY,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
  SeoConfig,
  TELEGRAM_URL,
  VISIBLE_FAQ_ITEMS,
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
  '/login': { key: 'login', breadcrumbName: 'Login' },
  '/faq': { key: 'faq', breadcrumbName: 'FAQ' },
  '/child-panels': { key: 'child-panels', breadcrumbName: 'Child Panels' },
  '/affiliates': { key: 'affiliates', breadcrumbName: 'Affiliates' },
  '/terms': { key: 'terms', breadcrumbName: 'Terms of Service' },
  '/privacy': { key: 'privacy', breadcrumbName: 'Privacy Policy' },
};

const PRIVATE_SPA_PREFIXES = [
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

function escapeHtmlText(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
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

let cachedPublishedBlogs: Array<{ slug: string; title: string; excerpt: string }> = [];
let cachedPublishedBlogsAt = 0;

async function getCachedPublishedBlogsForSsr() {
  const now = Date.now();
  if (now - cachedPublishedBlogsAt < 60_000) {
    return cachedPublishedBlogs;
  }
  try {
    const rows = await db
      .select({
        id: blogs.id,
        title: blogs.title,
        slug: blogs.slug,
        content: blogs.content,
      })
      .from(blogs)
      .where(eq(blogs.status, 'published'))
      .orderBy(desc(blogs.createdAt))
      .limit(12);

    cachedPublishedBlogs = rows.map((b) => ({
      slug: (b.slug || String(b.id)).trim(),
      title: b.title,
      excerpt: b.content.replace(/\s+/g, ' ').trim().slice(0, 170),
    }));
    cachedPublishedBlogsAt = Date.now();
  } catch {
    // fallback safely to cached / editorial articles
  }
  return cachedPublishedBlogs;
}

function buildSsrBodyHtml(
  normalizedPath: string,
  seoConfig: SeoConfig,
  matchedArticle: {
    slug: string;
    title: string;
    excerpt?: string;
    content?: string;
    author?: string;
    category?: string;
  } | null,
  blogListingItems: Array<{ slug: string; title: string; excerpt: string }>
): string {
  if (seoConfig.noIndex) {
    return '';
  }

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/services', label: 'Services' },
    { href: '/blog', label: 'Blog' },
    { href: '/about', label: 'About Us' },
    { href: '/contact', label: 'Contact Us' },
    { href: '/api-docs', label: 'API Documentation' },
    { href: '/login', label: 'Login' },
    { href: '/faq', label: 'FAQ' },
  ];

  const headerHtml = `<header style="max-width:1100px;margin:0 auto;padding:16px 20px;border-bottom:1px solid #EAE3D2;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:#FFFDF9;color:#1c1917;">
    <a href="/" style="font-weight:800;font-size:18px;color:#dc2626;text-decoration:none;">YouthSMM</a>
    <nav aria-label="Primary Navigation" style="display:flex;flex-wrap:wrap;gap:14px;font-size:14px;">
      ${navLinks.map((l) => `<a href="${l.href}" style="color:#44403c;text-decoration:none;font-weight:600;">${escapeHtmlText(l.label)}</a>`).join('')}
    </nav>
  </header>`;

  const footerHtml = `<footer style="max-width:1100px;margin:24px auto 0;padding:24px 20px;border-top:1px solid #EAE3D2;color:#57534e;font-size:13px;background:#FFFDF9;">
    <nav aria-label="Footer Navigation" style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:12px;">
      <a href="/services">Services</a>
      <a href="/blog">Blog</a>
      <a href="/about">About Us</a>
      <a href="/contact">Contact Us</a>
      <a href="/api-docs">API Documentation</a>
      <a href="/login">Login</a>
      <a href="/faq">FAQ</a>
      <a href="/child-panels">Child Panels</a>
      <a href="/affiliates">Affiliates</a>
      <a href="/terms">Terms of Service</a>
      <a href="/privacy">Privacy Policy</a>
    </nav>
    <p>&copy; 2026 YouthSMM. All rights reserved.</p>
  </footer>`;

  let mainContent = '';

  if (matchedArticle) {
    const paragraphs = (matchedArticle.content || matchedArticle.excerpt || '')
      .split(/\n+/)
      .filter((p) => p.trim().length > 0)
      .slice(0, 12)
      .map((p) => `<p style="margin:0 0 12px;line-height:1.65;">${escapeHtmlText(p)}</p>`)
      .join('');
    mainContent = `<article>
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <span>${escapeHtmlText(matchedArticle.title)}</span></nav>
      <h1 style="font-size:28px;margin:12px 0;">${escapeHtmlText(matchedArticle.title)}</h1>
      <p style="color:#57534e;font-size:14px;">By ${escapeHtmlText(matchedArticle.author || 'YouthSMM Editorial Team')} &middot; ${escapeHtmlText(matchedArticle.category || 'Creator Growth')}</p>
      <div>${paragraphs}</div>
    </article>`;
  } else if (normalizedPath === '/blog') {
    const articlesHtml = blogListingItems
      .map(
        (art) => `<article style="padding:14px 0;border-bottom:1px solid #EAE3D2;">
          <h2 style="font-size:18px;margin:0 0 6px;"><a href="/blog/${encodeHtmlUriComponent(art.slug)}" style="color:#1c1917;text-decoration:none;">${escapeHtmlText(art.title)}</a></h2>
          <p style="margin:0;color:#57534e;">${escapeHtmlText(art.excerpt)}</p>
        </article>`
      )
      .join('');
    mainContent = `<h1>Creator Growth Guides &amp; Algorithm Blog</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <section aria-label="Published Articles">${articlesHtml}</section>`;
  } else if (normalizedPath === '/services') {
    mainContent = `<h1>Services &amp; Wholesale SMM Pricing Catalog</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Supported Social Media Platforms</h2>
      <p>Automated Instagram followers and Reels views, YouTube watch-time and subscribers, Telegram channel members, Facebook page engagement, TikTok views, and Spotify growth campaigns.</p>
      <h2>Reseller Features</h2>
      <p>Wholesale per-1K rates, instant automated order routing, minimum and maximum quantity transparency, refill-eligible packages, and API v2 compatibility.</p>`;
  } else if (normalizedPath === '/about') {
    mainContent = `<h1>About YouthSMM — Creator Growth Engine Since 2022</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>What is YouthSMM?</h2>
      <p>YouthSMM is an automated Social Media Marketing (SMM) platform empowering creators, influencers, agencies, and resellers since 2022 with instant delivery, wholesale pricing, and password-free safety.</p>
      <h2>Key Capabilities</h2>
      <p>2,400+ active social growth services, instant UPI QR and crypto wallet deposits, turnkey Child Panels, and dedicated 24/7 customer support.</p>`;
  } else if (normalizedPath === '/contact') {
    mainContent = `<h1>Contact Us &amp; 24/7 Support Desk</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Direct Support Channels</h2>
      <ul>
        <li>WhatsApp Support Desk: ${escapeHtmlText(SUPPORT_PHONE)}</li>
        <li>Telegram Channel: <a href="${escapeHtmlAttr(TELEGRAM_URL)}">@securesmmtursted</a></li>
        <li>Email: <a href="mailto:${escapeHtmlAttr(SUPPORT_EMAIL)}">${escapeHtmlText(SUPPORT_EMAIL)}</a></li>
      </ul>`;
  } else if (normalizedPath === '/api-docs') {
    mainContent = `<h1>API v2 Documentation for Resellers &amp; Developers</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Available REST API Endpoints</h2>
      <p>Connect your custom panel or automation script to /api/v2 for listing active services, placing automated orders (action=add), checking order progress (action=status), and verifying account balance (action=balance).</p>`;
  } else if (normalizedPath === '/login') {
    mainContent = `<h1>Login &amp; Sign In to YouthSMM</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Access Your Reseller Workspace</h2>
      <p>Sign in with your email and password or Google account to place new orders, fund your wallet via instant UPI QR or Binance Pay, track live delivery status, and generate your API key.</p>`;
  } else if (normalizedPath === '/faq') {
    const faqHtml = VISIBLE_FAQ_ITEMS.map(
      (f) => `<section style="margin-bottom:14px;"><h2>${escapeHtmlText(f.question)}</h2><p>${escapeHtmlText(f.answer)}</p></section>`
    ).join('');
    mainContent = `<h1>Frequently Asked Questions &amp; Order Help</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      ${faqHtml}`;
  } else if (normalizedPath === '/child-panels') {
    mainContent = `<h1>White-Label Reseller Child Panels Setup</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Launch Your Own SMM Storefront</h2>
      <p>Connect a custom domain to YouthSMM with automated service syncing, custom profit markups, and built-in UPI and crypto billing.</p>`;
  } else if (normalizedPath === '/affiliates') {
    mainContent = `<h1>Affiliate Partner Program — Lifetime Payouts</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Earn Lifetime Referral Commissions</h2>
      <p>Share your unique YouthSMM referral link and earn 5% to 10% lifetime commissions on deposits from referred creators and agencies.</p>`;
  } else if (normalizedPath === '/terms') {
    mainContent = `<h1>Terms of Service &amp; Order Refund Policy</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Order &amp; Refill Guidelines</h2>
      <p>Ensure target accounts remain public during active campaigns. Wallet credits and refill-eligible services operate under standard automated verification rules.</p>`;
  } else if (normalizedPath === '/privacy') {
    mainContent = `<h1>Privacy Policy &amp; User Data Protection</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Account &amp; Payment Security</h2>
      <p>YouthSMM never requests social media passwords and stores encrypted authentication and wallet records with strict data protection standards.</p>`;
  } else {
    mainContent = `<h1>Grow Smarter With YouthSMM — Powerful Social Media Solutions</h1>
      <p>${escapeHtmlText(seoConfig.description)}</p>
      <h2>Explore YouthSMM Pages</h2>
      <ul>
        <li><a href="/services">Services &amp; Wholesale SMM Pricing</a></li>
        <li><a href="/blog">Blog &amp; Creator Growth Guides</a></li>
        <li><a href="/about">About Us — Creator Growth Engine Since 2022</a></li>
        <li><a href="/contact">Contact Us &amp; 24/7 Support Desk</a></li>
        <li><a href="/api-docs">API v2 Documentation</a></li>
        <li><a href="/login">Login &amp; Reseller Portal Sign In</a></li>
      </ul>`;
  }

  return `<div style="min-height:100vh;background:#FAF7EE;color:#1c1917;font-family:Inter,system-ui,sans-serif;">
    ${headerHtml}
    <main style="max-width:1100px;margin:0 auto;padding:28px 20px;">${mainContent}</main>
    ${footerHtml}
  </div>`;
}

function encodeHtmlUriComponent(val: string): string {
  return escapeHtmlAttr(encodeURIComponent(val));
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
  let blogListingItems: Array<{ slug: string; title: string; excerpt: string }> = [];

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
    if (normalizedPath === '/blog') {
      const dbBlogs = await getCachedPublishedBlogsForSsr();
      const seen = new Set(dbBlogs.map((d) => d.slug));
      blogListingItems = [
        ...dbBlogs,
        ...EDITORIAL_BLOG_ARTICLES.filter((a) => !seen.has(a.slug)).map((a) => ({
          slug: a.slug,
          title: a.title,
          excerpt: a.excerpt,
        })),
      ];
    }
  } else if (normalizedPath.startsWith('/blog/')) {
    const slugParam = decodeURIComponent(rawPath.replace(/^\/blog\//i, '').replace(/\/+$/, ''));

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

  // Inject route-specific semantic SSR body content inside <div id="root"> so crawlers see unique H1, content & links immediately
  const ssrBodyHtml = buildSsrBodyHtml(normalizedPath, seoConfig, matchedArticle, blogListingItems);
  if (ssrBodyHtml && /<div\s+id=["']root["']\s*><\/div>/i.test(html)) {
    html = html.replace(/<div\s+id=["']root["']\s*><\/div>/i, `<div id="root">${ssrBodyHtml}</div>`);
  }

  return { statusCode, noIndex, html };
}
