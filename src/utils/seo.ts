// Centralized Isomorphic SEO Metadata & Schema.org Engine for YouthSMM
// Shared between Server SSR HTML Injection, XML Sitemap, and Client SPA Navigation.

export interface SeoConfig {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  noIndex?: boolean;
  ogType?: string;
  image?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
}

export interface EditorialBlogArticle {
  id: number | string;
  slug: string;
  title: string;
  seoTitle: string;
  date: string;
  publishedIso: string;
  modifiedIso: string;
  readTime: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  keywords: string;
  coverImage?: string;
}

export const CANONICAL_SITE_URL = 'https://www.youthsmm.com';
export const CANONICAL_DOMAIN = 'www.youthsmm.com';
export const DEFAULT_OG_IMAGE = `${CANONICAL_SITE_URL}/favicon-512x512.png`;
export const SUPPORT_PHONE = '+91-8795005604';
export const SUPPORT_EMAIL = 'support@youthsmm.com';
export const TELEGRAM_URL = 'https://t.me/securesmmtursted';

export const DEFAULT_SEO_KEYWORDS =
  'youthsmm, youthsmm panel, smm panel india, automated social media marketing, instagram growth services, youtube watch hours, telegram channel growth, reseller smm api';

export const EDITORIAL_BLOG_ARTICLES: EditorialBlogArticle[] = [
  {
    id: 1,
    slug: 'how-to-maximize-organic-reach-with-smm-in-2026',
    title: 'How to Maximize Organic Reach with SMM in 2026',
    seoTitle: 'Maximize Organic Reach with SMM in 2026 | YouthSMM Blog',
    date: 'August 2026',
    publishedIso: '2026-08-15T09:00:00Z',
    modifiedIso: '2026-08-15T09:00:00Z',
    readTime: '4 min read',
    category: 'Strategy',
    author: 'YouthSMM Editorial Team',
    keywords: 'organic reach smm 2026, instagram reels growth strategy, youtube shorts momentum, youthsmm blog',
    excerpt:
      'Learn how combining steady social proof with consistent content pacing accelerates engagement across Instagram Reels and YouTube Shorts.',
    content: `Building early social proof gives recommendation systems clear engagement signals when pushing fresh posts onto Explore and Shorts feeds.

Key strategies for sustainable growth:
1. Natural Pacing & Gradual Volume: Spread views, likes, and interactions realistically across the first 24 hours after publishing.
2. High-Retention Delivery: Focus on retention-backed engagement services that complement watch-through signals instead of sudden artificial spikes.
3. Active Community Replies: Pair initial campaign momentum with fast replies in your comment section and clear calls to action to encourage genuine discussion.`,
  },
  {
    id: 2,
    slug: 'youtube-algorithm-essentials-watch-time-vs-click-through-rate',
    title: 'YouTube Algorithm Essentials: Watch-Time vs Click-Through Rate',
    seoTitle: 'YouTube Algorithm: Watch-Time vs CTR Guide | YouthSMM Blog',
    date: 'July 2026',
    publishedIso: '2026-07-20T09:00:00Z',
    modifiedIso: '2026-07-20T09:00:00Z',
    readTime: '5 min read',
    category: 'YouTube',
    author: 'YouthSMM Editorial Team',
    keywords: 'youtube algorithm 2026, watch time vs click through rate, youtube monetization views, creator growth guide',
    excerpt:
      'Understand how YouTube weighs Click-Through Rate against Average View Duration and why balanced channel signals matter for long-term reach.',
    content: `YouTube evaluates Click-Through Rate (CTR) alongside Average View Duration (AVD) to measure how well a video delivers on its title and thumbnail promise.

Best practices for scaling YouTube campaigns:
- Pair steady subscriber growth with high-retention video views so session quality stays balanced.
- Keep titles and thumbnails honest and focused so viewers stay past the critical first 30 seconds.
- Use drip-feed delivery pacing when promoting multi-day campaigns across newly launched channels.`,
  },
  {
    id: 3,
    slug: 'how-to-launch-a-profitable-reseller-panel-with-youthsmm-child-panels',
    title: 'How to Launch a Profitable Reseller Panel with YouthSMM Child Panels',
    seoTitle: 'Launch a Reseller SMM Child Panel Guide | YouthSMM Blog',
    date: 'June 2026',
    publishedIso: '2026-06-10T09:00:00Z',
    modifiedIso: '2026-06-10T09:00:00Z',
    readTime: '6 min read',
    category: 'Reseller',
    author: 'YouthSMM Editorial Team',
    keywords: 'smm child panel guide, white label smm reseller panel, start smm agency india, youthsmm reseller',
    excerpt:
      'A step-by-step roadmap to launching your own custom-domain SMM storefront with automated pricing margins and YouthSMM API routing.',
    content: `YouthSMM Child Panels offer an automated white-label foundation for entrepreneurs and digital marketing agencies launching their own branded panel.

Core capabilities included:
- Direct API synchronization with YouthSMM order status tracking and automated service updates.
- Custom currency display and flexible markup rules across categories.
- Built-in support for instant UPI QR top-ups and crypto gateways for your customers.
- Turnkey custom domain setup with SSL certificates handled for fast launch.`,
  },
];

export const VISIBLE_FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question: 'How fast are orders delivered?',
    answer:
      'Order delivery begins automatically within minutes for most services once payment is confirmed. Depending on network volume and the requested quantity, completion times can range from a few minutes to several hours for natural, gradual pacing. Exact estimated start times and speeds are listed in each individual service description in our catalog.',
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'We support a wide variety of instant, secure payment gateways including UPI (Google Pay, PhonePe, Paytm, BHIM), instant QR scanning, Binance Pay (USDT/crypto), TRC20 USDT, and direct cryptocurrency deposits. All transactions are securely processed via automated server-side verification.',
  },
  {
    question: 'Do you offer an API and child panels?',
    answer:
      'Yes! We provide a high-performance RESTful API for developers and resellers with instant order placement, status checks, and balance inquiries. We also offer fully hosted, turnkey Child Panels that connect directly to YouthSMM, enabling you to run your own branded SMM business with custom pricing.',
  },
  {
    question: 'Are the services safe for my accounts?',
    answer:
      'Our platform utilizes high-retention profiles, gradual delivery algorithms, and standard platform compliance practices designed to minimize risk. We never ask for your account passwords. Because third-party social media algorithms update regularly, we advise pacing large orders and selecting services with refill guarantees.',
  },
  {
    question: 'How does the affiliate program work?',
    answer:
      'Our affiliate program lets you earn generous lifetime commissions on every deposit made by users who sign up through your referral link. Tracking is automatic, and earnings are credited directly to your account balance for ordering services or requesting payouts once minimum withdrawal thresholds are met.',
  },
];

export const PRIMARY_SEO: SeoConfig = {
  title: 'YouthSMM — Automated Social Growth & Creator Panel',
  description:
    'Scale Instagram, YouTube, Telegram & Spotify effortlessly on YouthSMM. Wholesale creator rates, auto UPI wallet top-up, and live order tracking since 2022.',
  keywords: DEFAULT_SEO_KEYWORDS,
  canonicalPath: '/',
  noIndex: false,
  ogType: 'website',
  image: DEFAULT_OG_IMAGE,
};

export const PAGE_SEO_REGISTRY: Record<string, SeoConfig> = {
  home: PRIMARY_SEO,
  services: {
    title: 'Services & Wholesale SMM Pricing Catalog | YouthSMM',
    description:
      'Compare 2,400+ automated social media growth services for Instagram, YouTube, Telegram, TikTok & Spotify with live pricing, min/max limits, and speeds.',
    keywords:
      'youthsmm services, instagram followers pricing, youtube watch hours rates, telegram members service, smm pricing catalog india',
    canonicalPath: '/services',
    noIndex: false,
    ogType: 'website',
  },
  'api-docs': {
    title: 'API v2 Documentation for Resellers & Devs | YouthSMM',
    description:
      'Integrate YouthSMM REST API v2 to automate bulk SMM orders, fetch live service rates, check order status, and manage reseller wallet balances.',
    keywords:
      'youthsmm api documentation, smm panel rest api v2, automated reseller order api, child panel api examples',
    canonicalPath: '/api-docs',
    noIndex: false,
    ogType: 'website',
  },
  blog: {
    title: 'Creator Growth Guides & Algorithm Blog | YouthSMM',
    description:
      'Read practical playbooks covering Instagram Reels reach, YouTube watch-time vs CTR strategy, and scaling a reseller SMM business in 2026.',
    keywords:
      'youthsmm blog, social media marketing guides 2026, instagram reels reach tips, youtube watch time strategy, smm reseller guide',
    canonicalPath: '/blog',
    noIndex: false,
    ogType: 'website',
  },
  about: {
    title: 'About YouthSMM — Creator Growth Engine Since 2022',
    description:
      'Learn how YouthSMM empowers 10,000+ creators, marketers, and agencies since 2022 with automated order routing, refill protection, and UPI billing.',
    keywords:
      'about youthsmm, youthsmm since 2022, trusted smm panel india, automated social marketing infrastructure',
    canonicalPath: '/about',
    noIndex: false,
    ogType: 'website',
  },
  contact: {
    title: 'Contact Us & 24/7 Support Desk | YouthSMM',
    description:
      'Reach YouthSMM customer support 24/7 via WhatsApp (+91-8795005604), Telegram (@securesmmtursted), email, or priority workspace support tickets.',
    keywords:
      'contact youthsmm, youthsmm support whatsapp, smm customer service telegram, 24/7 order help',
    canonicalPath: '/contact',
    noIndex: false,
    ogType: 'website',
  },
  faq: {
    title: 'Frequently Asked Questions & Order Help | YouthSMM',
    description:
      'Get clear answers on YouthSMM order delivery speeds, automated UPI wallet deposits, refill guarantees, account safety, and reseller child panels.',
    keywords:
      'youthsmm faq, smm order delivery time, upi wallet payment help, refill guarantee guide',
    canonicalPath: '/faq',
    noIndex: false,
    ogType: 'website',
  },
  'child-panels': {
    title: 'White-Label Reseller Child Panels Setup | YouthSMM',
    description:
      'Launch your own branded SMM reseller website on a custom domain powered by YouthSMM automated API sync, custom profit margins, and UPI gateways.',
    keywords:
      'youthsmm child panel, white label smm website, start smm reseller panel india, custom domain smm storefront',
    canonicalPath: '/child-panels',
    noIndex: false,
    ogType: 'website',
  },
  affiliates: {
    title: 'Affiliate Partner Program — Lifetime Payouts | YouthSMM',
    description:
      'Join the YouthSMM affiliate program and earn 5% to 10% lifetime recurring commissions on every deposit made by creators and agencies you refer.',
    keywords:
      'youthsmm affiliate program, smm referral commission india, earn recurring digital marketing income',
    canonicalPath: '/affiliates',
    noIndex: false,
    ogType: 'website',
  },
  terms: {
    title: 'Terms of Service & Order Refund Policy | YouthSMM',
    description:
      'Review YouthSMM terms of service, order delivery estimates, refill eligibility guidelines, and wallet refund rules before launching campaigns.',
    keywords: 'youthsmm terms of service, smm order policy, refill and refund rules',
    canonicalPath: '/terms',
    noIndex: false,
    ogType: 'website',
  },
  privacy: {
    title: 'Privacy Policy & User Data Protection | YouthSMM',
    description:
      'Read how YouthSMM protects your email, transaction records, and campaign links using encrypted storage with strict zero data-sharing commitments.',
    keywords: 'youthsmm privacy policy, user account privacy, encrypted wallet security',
    canonicalPath: '/privacy',
    noIndex: false,
    ogType: 'website',
  },

  login: {
    title: 'Login & Sign In — Reseller Portal | YouthSMM',
    description:
      'Sign in to your YouthSMM account to place social media growth orders, manage auto UPI wallet deposits, track live progress, and access reseller API tools.',
    keywords: 'youthsmm login, youthsmm sign in, smm panel login, reseller account access',
    canonicalPath: '/login',
    noIndex: false,
    ogType: 'website',
  },
  register: {
    title: 'Create Account — Account Access | YouthSMM',
    description: 'Create a YouthSMM account to access creator growth packages.',
    canonicalPath: '/register',
    noIndex: true,
  },
  auth: {
    title: 'Account Access | YouthSMM',
    description: 'Access your YouthSMM workspace securely.',
    canonicalPath: '/login',
    noIndex: true,
  },
  dashboard: {
    title: 'Workspace Dashboard | YouthSMM',
    description: 'Manage your social growth campaigns, wallet balance, and support tickets.',
    canonicalPath: '/dashboard',
    noIndex: true,
  },
  admin: {
    title: 'Admin Console | YouthSMM',
    description: 'YouthSMM administrative control panel.',
    canonicalPath: '/admin',
    noIndex: true,
  },
  'bharatpe-api': {
    title: 'Payment Utility | YouthSMM',
    description: 'Internal payment lookup utility.',
    canonicalPath: '/bharatpe_API',
    noIndex: true,
  },
  notFound: {
    title: 'Page Not Found (404) | YouthSMM',
    description: 'The requested page could not be found on YouthSMM.',
    canonicalPath: '/',
    noIndex: true,
  },
};

export function normalizeCanonicalSiteUrl(siteUrl?: string): string {
  const raw = (siteUrl || CANONICAL_SITE_URL).trim().replace(/\/+$/, '');
  if (/^https?:\/\/youthsmm\.com$/i.test(raw)) {
    return CANONICAL_SITE_URL;
  }
  return raw;
}

export function buildCanonicalUrl(path = '/', siteUrl = CANONICAL_SITE_URL): string {
  const base = normalizeCanonicalSiteUrl(siteUrl);
  const cleanPath = path === '/' ? '/' : `/${path.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return cleanPath === '/' ? `${base}/` : `${base}${cleanPath}`;
}

export function getBlogArticleSeo(
  article: {
    slug: string;
    title: string;
    seoTitle?: string;
    excerpt?: string;
    keywords?: string;
    publishedIso?: string;
    modifiedIso?: string;
    category?: string;
    coverImage?: string;
  },
  _siteUrl = CANONICAL_SITE_URL
): SeoConfig {
  const cleanTitle = article.seoTitle || `${article.title.slice(0, 48)} | YouthSMM Blog`;
  const cleanDesc = (article.excerpt || article.title).replace(/\s+/g, ' ').trim().slice(0, 158);
  return {
    title: cleanTitle,
    description: cleanDesc,
    keywords: article.keywords || `youthsmm blog, ${article.category || 'social media marketing'}, creator growth`,
    canonicalPath: `/blog/${encodeURIComponent(article.slug)}`,
    noIndex: false,
    ogType: 'article',
    image: article.coverImage || DEFAULT_OG_IMAGE,
    publishedTime: article.publishedIso,
    modifiedTime: article.modifiedIso || article.publishedIso,
    section: article.category || 'Marketing',
  };
}

/**
 * Generates core Organization + WebSite (+ optional FAQPage) Schema.org graph
 */
export function generateCoreSchemaNodes(siteUrl = CANONICAL_SITE_URL, includeSiteNav = false) {
  const base = normalizeCanonicalSiteUrl(siteUrl);
  const orgNode = {
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: 'YouthSMM',
    url: `${base}/`,
    foundingDate: '2022',
    description:
      'Automated Social Media Marketing platform providing creators, agencies, and resellers with scalable engagement campaigns and REST API integrations since 2022.',
    email: SUPPORT_EMAIL,
    logo: {
      '@type': 'ImageObject',
      url: `${base}/favicon-512x512.png`,
      width: 512,
      height: 512,
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: SUPPORT_PHONE,
        contactType: 'customer support',
        availableLanguage: ['English', 'Hindi'],
      },
    ],
    sameAs: [TELEGRAM_URL],
  };

  const webSiteNode = {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name: 'YouthSMM',
    description: PRIMARY_SEO.description,
    publisher: {
      '@id': `${base}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${base}/services?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  const nodes: Record<string, any>[] = [orgNode, webSiteNode];

  if (includeSiteNav) {
    nodes.push({
      '@type': 'SiteNavigationElement',
      '@id': `${base}/#navigation`,
      name: 'YouthSMM Primary Navigation',
      hasPart: [
        {
          '@type': 'WebPage',
          name: 'Services',
          description: PAGE_SEO_REGISTRY.services.description,
          url: `${base}/services`,
        },
        {
          '@type': 'WebPage',
          name: 'Blog',
          description: PAGE_SEO_REGISTRY.blog.description,
          url: `${base}/blog`,
        },
        {
          '@type': 'WebPage',
          name: 'About Us',
          description: PAGE_SEO_REGISTRY.about.description,
          url: `${base}/about`,
        },
        {
          '@type': 'WebPage',
          name: 'Contact Us',
          description: PAGE_SEO_REGISTRY.contact.description,
          url: `${base}/contact`,
        },
        {
          '@type': 'WebPage',
          name: 'API Documentation',
          description: PAGE_SEO_REGISTRY['api-docs'].description,
          url: `${base}/api-docs`,
        },
        {
          '@type': 'WebPage',
          name: 'Login',
          description: PAGE_SEO_REGISTRY.login.description,
          url: `${base}/login`,
        },
        {
          '@type': 'WebPage',
          name: 'FAQ',
          description: PAGE_SEO_REGISTRY.faq.description,
          url: `${base}/faq`,
        },
      ],
    });
  }

  return nodes;
}

/**
 * Generates valid Schema.org BreadcrumbList JSON-LD object for inner pages & articles
 */
export function generateBreadcrumbSchema(
  items: Array<{ name: string; path: string }> | string,
  legacyPagePath?: string,
  siteUrl = CANONICAL_SITE_URL
) {
  const base = normalizeCanonicalSiteUrl(siteUrl);
  const trail =
    typeof items === 'string'
      ? [{ name: items, path: legacyPagePath || '/' }]
      : items;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${base}/`,
      },
      ...trail.map((entry, idx) => ({
        '@type': 'ListItem',
        position: idx + 2,
        name: entry.name,
        item: buildCanonicalUrl(entry.path, base),
      })),
    ],
  };
}

/**
 * Generates valid Schema.org Article JSON-LD object for blog posts
 */
export function generateArticleSchema(
  article: {
    slug: string;
    title: string;
    excerpt?: string;
    content?: string;
    publishedIso?: string;
    modifiedIso?: string;
    author?: string;
    category?: string;
    coverImage?: string;
  },
  siteUrl = CANONICAL_SITE_URL
) {
  const base = normalizeCanonicalSiteUrl(siteUrl);
  const articleUrl = `${base}/blog/${encodeURIComponent(article.slug)}`;
  const published = article.publishedIso || new Date().toISOString();
  const modified = article.modifiedIso || published;
  const description = (article.excerpt || article.content || article.title).replace(/\s+/g, ' ').trim().slice(0, 200);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
    headline: article.title,
    description,
    image: article.coverImage || `${base}/favicon-512x512.png`,
    datePublished: published,
    dateModified: modified,
    articleSection: article.category || 'Social Media Marketing',
    inLanguage: 'en',
    author: {
      '@type': 'Organization',
      name: article.author || 'YouthSMM Editorial Team',
      url: `${base}/about`,
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name: 'YouthSMM',
      logo: {
        '@type': 'ImageObject',
        url: `${base}/favicon-512x512.png`,
        width: 512,
        height: 512,
      },
    },
  };
}

export function generateFaqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: VISIBLE_FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/**
 * Updates DOM metadata cleanly on client navigation, eliminating duplicates.
 */
export function updateSeoMetadata(config: Partial<SeoConfig> = {}): void {
  if (typeof document === 'undefined') return;

  const title = config.title || PRIMARY_SEO.title;
  const description = config.description || PRIMARY_SEO.description;
  const keywords = config.keywords || PRIMARY_SEO.keywords || DEFAULT_SEO_KEYWORDS;
  const canonicalPath = config.canonicalPath !== undefined ? config.canonicalPath : PRIMARY_SEO.canonicalPath;
  const noIndex = Boolean(config.noIndex);
  const ogType = config.ogType || 'website';
  const image = config.image || DEFAULT_OG_IMAGE;

  const activeOrigin =
    typeof window !== 'undefined' &&
    window.location.hostname &&
    !window.location.hostname.includes('youthsmm.com') &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1')
      ? window.location.origin
      : CANONICAL_SITE_URL;

  const fullCanonicalUrl = buildCanonicalUrl(canonicalPath || '/', activeOrigin);

  // 1. Title
  document.title = title;

  // Helper setters
  const setMetaName = (name: string, val: string) => {
    let el = document.querySelector(`meta[name='${name}']`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.name = name;
      document.head.appendChild(el);
    }
    el.content = val;
  };

  const setMetaProperty = (prop: string, val: string) => {
    let el = document.querySelector(`meta[property='${prop}']`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', prop);
      document.head.appendChild(el);
    }
    el.content = val;
  };

  // 2. Description & Keywords
  setMetaName('description', description);
  if (!noIndex) {
    setMetaName('keywords', keywords);
  }

  // 3. Robots Tags (strictly synced across robots, googlebot, bingbot)
  const robotsValue = noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  setMetaName('robots', robotsValue);
  setMetaName('googlebot', robotsValue);
  setMetaName('bingbot', robotsValue);

  // 4. Canonical Link
  let canonicalLink = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = fullCanonicalUrl;

  // 5. Open Graph Tags
  setMetaProperty('og:site_name', 'YouthSMM');
  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);
  setMetaProperty('og:url', fullCanonicalUrl);
  setMetaProperty('og:type', ogType);
  setMetaProperty('og:image', image);
  setMetaProperty('og:image:secure_url', image);
  setMetaProperty('og:image:alt', title);
  setMetaProperty('og:locale', 'en_IN');

  if (ogType === 'article' && config.publishedTime) {
    setMetaProperty('article:published_time', config.publishedTime);
    if (config.modifiedTime) {
      setMetaProperty('article:modified_time', config.modifiedTime);
    }
    if (config.section) {
      setMetaProperty('article:section', config.section);
    }
  }

  // 6. Twitter / X Card Tags
  setMetaName('twitter:card', 'summary_large_image');
  setMetaName('twitter:domain', CANONICAL_DOMAIN);
  setMetaName('twitter:url', fullCanonicalUrl);
  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);
  setMetaName('twitter:image', image);
  setMetaName('twitter:image:alt', title);
}

/**
 * Injects or updates dynamic JSON-LD structured data in document.head.
 */
export function updateStructuredData(schemaData: object | null, scriptId = 'youthsmm-dynamic-ldjson'): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!schemaData) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaData);
}
