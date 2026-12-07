// Centralized SEO Metadata Engine for YouthSMM
// Ensures clean, duplicate-free, and high-impact SEO metadata for public and private routes.

export interface SeoConfig {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  noIndex?: boolean;
  ogType?: string;
  image?: string;
}

export const CANONICAL_SITE_URL = 'https://www.youthsmm.com';
export const DEFAULT_OG_IMAGE = 'https://www.youthsmm.com/favicon-512x512.png';
export const DEFAULT_SEO_KEYWORDS =
  'youthsmm, youthsmm panel, social growth hub india, creator engagement platform, automated instagram reels boost, youtube watchtime growth service, telegram channel expansion, spotify creator streams, bharatpe upi smm wallet, whitelabel reseller smm api, instant social marketing panel 2022';

export const PRIMARY_SEO: SeoConfig = {
  title: 'YouthSMM — Fast Social Growth & Creator Panel Since 2022',
  description:
    'Scale Instagram, YouTube, Telegram & Spotify effortlessly on YouthSMM. Wholesale creator rates, auto UPI wallet top-up, and live order tracking since 2022.',
  keywords: DEFAULT_SEO_KEYWORDS,
  canonicalPath: '/',
  noIndex: false,
  ogType: 'website',
  image: DEFAULT_OG_IMAGE,
};

export const PAGE_SEO_REGISTRY: Record<string, SeoConfig> = {
  home: {
    title: 'YouthSMM — Fast Social Growth & Creator Panel Since 2022',
    description:
      'Scale Instagram, YouTube, Telegram & Spotify effortlessly on YouthSMM. Wholesale creator rates, auto UPI wallet top-up, and live order tracking since 2022.',
    keywords: DEFAULT_SEO_KEYWORDS,
    canonicalPath: '/',
    noIndex: false,
    ogType: 'website',
    image: DEFAULT_OG_IMAGE,
  },
  services: {
    title: 'Wholesale Social Growth Rates & Services | YouthSMM',
    description:
      'Explore 2,400+ live creator growth packages for Instagram, YouTube, Telegram, TikTok & Spotify with speed estimates, refill cover, and instant activation.',
    keywords:
      'youthsmm services, instagram reels boost rates, youtube watch hours pricing, telegram channel growth packages, spotify streams promotion, smm catalog india',
    canonicalPath: '/services',
    noIndex: false,
  },
  about: {
    title: 'About YouthSMM — Creator Growth Engine Since 2022',
    description:
      'See why 10,000+ digital agencies, influencers, and resellers rely on YouthSMM for automated campaign delivery, live provider sync, and zero-fee UPI billing.',
    keywords:
      'about youthsmm, youthsmm since 2022, trusted creator marketing platform, automated social media infrastructure, indian smm agency partner',
    canonicalPath: '/about',
    noIndex: false,
  },
  login: {
    title: 'Sign In to Your Creator Dashboard | YouthSMM',
    description:
      'Log in to YouthSMM to launch social media campaigns in seconds, watch live provider completion progress, and fund your wallet via UPI with zero fees.',
    keywords:
      'youthsmm login, creator panel sign in, social growth workspace access, smm dashboard login india',
    canonicalPath: '/login',
    noIndex: false,
  },
  register: {
    title: 'Create Free Account — Wholesale Creator Rates | YouthSMM',
    description:
      'Join YouthSMM in under 30 seconds to unlock direct-provider rates for Instagram, YouTube, Telegram & Spotify plus automated BharatPe UPI wallet top-ups.',
    keywords:
      'youthsmm register, create smm reseller account, free creator growth signup, wholesale social panel india',
    canonicalPath: '/register',
    noIndex: false,
  },
  'api-docs': {
    title: 'Developer SMM REST API & Reseller Docs | YouthSMM',
    description:
      'Automate bulk orders, real-time status polling, service catalog sync, and wallet balance checks via our low-latency YouthSMM v2 REST API for resellers.',
    keywords:
      'youthsmm api documentation, smm reseller rest api, automated smm order api v2, child panel api integration',
    canonicalPath: '/api-docs',
    noIndex: false,
  },
  faq: {
    title: 'FAQ & Order Help — UPI Top-Ups & Refills | YouthSMM',
    description:
      'Find clear answers on YouthSMM campaign start speeds, automated refill protection, instant BharatPe UPI wallet verification, and reseller child panels.',
    keywords:
      'youthsmm faq, smm order refill guide, upi utr payment help, campaign delivery speed faq',
    canonicalPath: '/faq',
    noIndex: false,
  },
  blog: {
    title: 'Creator Growth Playbooks & Algorithm Blog | YouthSMM',
    description:
      'Actionable creator insights covering Instagram Reels reach triggers, YouTube monetization watch-hour strategies, and running a profitable SMM agency.',
    keywords:
      'social media growth blog 2026, instagram reels algorithm tips, youtube watchtime strategy, smm reseller playbook, youthsmm blog',
    canonicalPath: '/blog',
    noIndex: false,
  },
  contact: {
    title: '24/7 WhatsApp & Telegram Support Desk | YouthSMM',
    description:
      'Reach the YouthSMM support team anytime on WhatsApp (+91-8795005604), Telegram, or priority support tickets for rapid order and billing help.',
    keywords:
      'youthsmm contact, smm panel whatsapp support, telegram customer desk, 24/7 creator campaign help',
    canonicalPath: '/contact',
    noIndex: false,
  },
  'child-panels': {
    title: 'Launch Your Own Branded SMM Child Panel | YouthSMM',
    description:
      'Start your own white-label social growth storefront connected directly to YouthSMM with custom domain support, automated pricing sync, and UPI billing.',
    keywords:
      'youthsmm child panel, white label smm website, start smm reseller business india, custom domain smm panel',
    canonicalPath: '/child-panels',
    noIndex: false,
  },
  affiliates: {
    title: 'Affiliate Partner Program — Lifetime Payouts | YouthSMM',
    description:
      'Refer creators, marketers, and agencies to YouthSMM and earn recurring lifetime commission on every deposit with live analytics and quick payouts.',
    keywords:
      'youthsmm affiliate program, smm referral commission india, earn lifetime digital marketing commission',
    canonicalPath: '/affiliates',
    noIndex: false,
  },
  terms: {
    title: 'Terms of Service & Fair Usage Policy | YouthSMM',
    description:
      'Read YouthSMM terms of service, transparent refund eligibility rules, campaign safety standards, and customer responsibilities before placing orders.',
    keywords: 'youthsmm terms of service, smm refund rules, campaign usage policy',
    canonicalPath: '/terms',
    noIndex: false,
  },
  privacy: {
    title: 'Privacy Policy & Account Security Standards | YouthSMM',
    description:
      'Understand how YouthSMM safeguards your account credentials, campaign links, and transaction records with encrypted storage and zero data selling.',
    keywords: 'youthsmm privacy policy, encrypted smm wallet data, user account protection',
    canonicalPath: '/privacy',
    noIndex: false,
  },

  // Auth alias
  auth: {
    title: 'Sign In & Create Account | YouthSMM Creator Hub',
    description:
      'Access your YouthSMM workspace or register in 30 seconds for wholesale creator rates, automated UPI deposits, and real-time order delivery tracking.',
    keywords: 'youthsmm login, youthsmm signup, creator growth account',
    canonicalPath: '/login',
    noIndex: false,
  },

  // Private states: strictly blocked from search engines
  dashboard: {
    title: 'Dashboard — My Workspace | YouthSMM',
    description: 'Manage your social growth campaigns, wallet balance, and support tickets.',
    canonicalPath: '/',
    noIndex: true,
  },
  admin: {
    title: 'Admin Console — Workspace Management | YouthSMM',
    description: 'YouthSMM administrative control panel and system configuration.',
    canonicalPath: '/',
    noIndex: true,
  },
};

/**
 * Generates Schema.org BreadcrumbList JSON-LD object for any page
 */
export function generateBreadcrumbSchema(pageName: string, pagePath: string) {
  const cleanPath = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${CANONICAL_SITE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: pageName,
        item: `${CANONICAL_SITE_URL}${cleanPath}`,
      },
    ],
  };
}

/**
 * Updates DOM metadata cleanly, eliminating duplicates and enforcing SEO standards.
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

  // 1. Title
  document.title = title;

  // 2. Meta Description (single source of truth)
  let descMeta = document.querySelector("meta[name='description']") as HTMLMetaElement | null;
  if (!descMeta) {
    descMeta = document.createElement('meta');
    descMeta.name = 'description';
    document.head.appendChild(descMeta);
  }
  descMeta.content = description;

  // 3. Meta Keywords (route-specific, non-duplicated)
  if (!noIndex) {
    let keywordsMeta = document.querySelector("meta[name='keywords']") as HTMLMetaElement | null;
    if (!keywordsMeta) {
      keywordsMeta = document.createElement('meta');
      keywordsMeta.name = 'keywords';
      document.head.appendChild(keywordsMeta);
    }
    keywordsMeta.content = keywords;
  }

  // 4. Robots Tag (index, follow vs noindex, nofollow)
  let robotsMeta = document.querySelector("meta[name='robots']") as HTMLMetaElement | null;
  if (!robotsMeta) {
    robotsMeta = document.createElement('meta');
    robotsMeta.name = 'robots';
    document.head.appendChild(robotsMeta);
  }
  robotsMeta.content = noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  // 5. Canonical Link
  const fullCanonicalUrl = canonicalPath
    ? `${CANONICAL_SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
    : `${CANONICAL_SITE_URL}/`;

  let canonicalLink = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = fullCanonicalUrl;

  // 6. Open Graph Tags
  const setMetaProperty = (prop: string, val: string) => {
    let el = document.querySelector(`meta[property='${prop}']`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', prop);
      document.head.appendChild(el);
    }
    el.content = val;
  };

  setMetaProperty('og:site_name', 'YouthSMM');
  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);
  setMetaProperty('og:url', fullCanonicalUrl);
  setMetaProperty('og:type', ogType);
  setMetaProperty('og:image', image);
  setMetaProperty('og:image:secure_url', image);
  setMetaProperty('og:image:alt', 'YouthSMM Automated Creator & Social Growth Platform');
  setMetaProperty('og:locale', 'en_IN');

  // 7. Twitter / X Card Tags
  const setMetaName = (name: string, val: string) => {
    let el = document.querySelector(`meta[name='${name}']`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.name = name;
      document.head.appendChild(el);
    }
    el.content = val;
  };

  setMetaName('twitter:card', 'summary_large_image');
  setMetaName('twitter:domain', 'www.youthsmm.com');
  setMetaName('twitter:url', fullCanonicalUrl);
  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);
  setMetaName('twitter:image', image);
  setMetaName('twitter:image:alt', 'YouthSMM Automated Creator & Social Growth Platform');
}

/**
 * Injects or updates dynamic JSON-LD structured data for fast search indexing.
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
