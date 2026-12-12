import React, { useState, useEffect } from 'react';
import {
  Save,
  RotateCcw,
  RefreshCw,
  ExternalLink,
  PanelTop,
  LayoutTemplate,
  Type,
  BarChart3,
  HelpCircle,
  PanelBottom,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import {
  LoginPageConfig,
  LoginFaqItem,
  cloneDefaultLoginPageConfig,
  parseLoginPageConfig,
} from '../lib/loginPageConfig.ts';
import { getApiUrl, invalidatePublicSettingsClientCache } from '../lib/api.ts';

interface AdminLoginPageEditorProps {
  token: string;
  panelSettings: Record<string, any>;
  setPanelSettings: React.Dispatch<React.SetStateAction<any>>;
  adminTheme?: 'espresso' | 'dark' | 'light';
  onShowSuccess: (msg: string) => void;
  onShowError: (msg: string) => void;
}

type EditorSectionTab = 'header' | 'main' | 'stats-faq' | 'footer';

export const AdminLoginPageEditor: React.FC<AdminLoginPageEditorProps> = ({
  token,
  panelSettings,
  setPanelSettings,
  adminTheme = 'espresso',
  onShowSuccess,
  onShowError,
}) => {
  const [activeSection, setActiveSection] = useState<EditorSectionTab>('header');
  const [config, setConfig] = useState<LoginPageConfig>(() => parseLoginPageConfig(panelSettings));
  const [brandFields, setBrandFields] = useState({
    websiteName: panelSettings?.websiteName || 'YouthSMM',
    websiteLogo: panelSettings?.websiteLogo || '',
    statsOrdersDelivered: panelSettings?.statsOrdersDelivered || '25,000',
    statsRegisteredUsers: panelSettings?.statsRegisteredUsers || '10,000',
    statsActiveServices: panelSettings?.statsActiveServices || '2,487',
    statsOrdersToday: panelSettings?.statsOrdersToday || '1,188',
  });
  const [saving, setSaving] = useState(false);

  // Sync whenever panelSettings hydrates from /api/admin/settings
  useEffect(() => {
    setConfig(parseLoginPageConfig(panelSettings));
    setBrandFields({
      websiteName: panelSettings?.websiteName || 'YouthSMM',
      websiteLogo: panelSettings?.websiteLogo || '',
      statsOrdersDelivered: panelSettings?.statsOrdersDelivered || '25,000',
      statsRegisteredUsers: panelSettings?.statsRegisteredUsers || '10,000',
      statsActiveServices: panelSettings?.statsActiveServices || '2,487',
      statsOrdersToday: panelSettings?.statsOrdersToday || '1,188',
    });
  }, [
    panelSettings?.loginPageConfig,
    panelSettings?.websiteName,
    panelSettings?.websiteLogo,
    panelSettings?.statsOrdersDelivered,
    panelSettings?.statsRegisteredUsers,
    panelSettings?.statsActiveServices,
    panelSettings?.statsOrdersToday,
  ]);

  const isLight = adminTheme === 'light';
  const cardCls = isLight
    ? 'bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5'
    : 'glass-card border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5';
  const subBoxCls = isLight
    ? 'bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3'
    : 'bg-[#0b101f]/80 border border-white/10 rounded-xl p-4 space-y-3';
  const inputCls = isLight
    ? 'w-full px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 text-xs focus:outline-none focus:border-rose-500 transition-colors'
    : 'w-full px-3.5 py-2.5 rounded-xl bg-[#0b101f] border border-white/10 text-white text-xs focus:outline-none focus:border-purple-500 transition-colors';
  const labelCls = isLight
    ? 'block text-[11px] font-bold text-gray-600 uppercase tracking-wide mb-1.5'
    : 'block text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-1.5';
  const headingCls = isLight ? 'text-sm font-bold text-gray-900' : 'text-sm font-bold text-white';
  const mutedCls = isLight ? 'text-[11px] text-gray-500' : 'text-[11px] text-gray-400';

  const updateHeader = <K extends keyof LoginPageConfig['header']>(
    key: K,
    value: LoginPageConfig['header'][K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      header: { ...prev.header, [key]: value },
    }));
  };

  const updateMain = <K extends keyof LoginPageConfig['main']>(
    key: K,
    value: LoginPageConfig['main'][K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      main: { ...prev.main, [key]: value },
    }));
  };

  const updateFooter = <K extends keyof LoginPageConfig['footer']>(
    key: K,
    value: LoginPageConfig['footer'][K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      footer: { ...prev.footer, [key]: value },
    }));
  };

  const handleFaqChange = (index: number, field: keyof LoginFaqItem, value: string) => {
    setConfig((prev) => {
      const next = prev.main.faqItems.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, main: { ...prev.main, faqItems: next } };
    });
  };

  const handleAddFaq = () => {
    setConfig((prev) => ({
      ...prev,
      main: {
        ...prev.main,
        faqItems: [
          ...prev.main.faqItems,
          { question: 'New Question', answer: 'Write your answer here.' },
        ],
      },
    }));
  };

  const handleMoveFaq = (index: number, direction: -1 | 1) => {
    setConfig((prev) => {
      const items = [...prev.main.faqItems];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= items.length) return prev;
      const [moved] = items.splice(index, 1);
      items.splice(targetIndex, 0, moved);
      return { ...prev, main: { ...prev.main, faqItems: items } };
    });
  };

  const handleRemoveFaq = (index: number) => {
    setConfig((prev) => {
      if (prev.main.faqItems.length <= 1) return prev;
      const items = prev.main.faqItems.filter((_, idx) => idx !== index);
      return { ...prev, main: { ...prev.main, faqItems: items } };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleanedFaqItems = config.main.faqItems
        .map((item) => ({
          question: item.question.trim(),
          answer: item.answer.trim(),
        }))
        .filter((item) => item.question || item.answer);

      const payloadConfig: LoginPageConfig = {
        ...config,
        main: {
          ...config.main,
          faqItems:
            cleanedFaqItems.length > 0
              ? cleanedFaqItems
              : cloneDefaultLoginPageConfig().main.faqItems,
        },
      };

      const nextSettings = {
        ...panelSettings,
        websiteName: brandFields.websiteName.trim() || 'YouthSMM',
        websiteLogo: brandFields.websiteLogo.trim(),
        statsOrdersDelivered: brandFields.statsOrdersDelivered.trim() || '25,000',
        statsRegisteredUsers: brandFields.statsRegisteredUsers.trim() || '10,000',
        statsActiveServices: brandFields.statsActiveServices.trim() || '2,487',
        statsOrdersToday: brandFields.statsOrdersToday.trim() || '1,188',
        loginPageConfig: JSON.stringify(payloadConfig),
      };

      const res = await fetch(getApiUrl('/api/admin/settings'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextSettings),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const savedSettings = data.settings || nextSettings;
        setPanelSettings(savedSettings);
        invalidatePublicSettingsClientCache();
        try {
          localStorage.setItem('youthsmm_public_settings', JSON.stringify(savedSettings));
          window.dispatchEvent(new Event('youthsmm_settings_updated'));
        } catch (_) {}
        onShowSuccess('Login Page changes saved! Refresh or open homepage to see updates live.');
      } else {
        onShowError(data.error || 'Failed to save Login Page changes.');
      }
    } catch (err) {
      console.error('Save login page editor error:', err);
      onShowError('Network error while saving Login Page settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    const defaults = cloneDefaultLoginPageConfig();
    setConfig(defaults);
    setBrandFields({
      websiteName: 'YouthSMM',
      websiteLogo: '',
      statsOrdersDelivered: '25,000',
      statsRegisteredUsers: '10,000',
      statsActiveServices: '2,487',
      statsOrdersToday: '1,188',
    });
    onShowSuccess('Reset to default layout in editor. Click "Save Login Page" to publish.');
  };

  const renderToggle = (
    checked: boolean,
    onChange: (next: boolean) => void,
    label: string,
    description?: string
  ) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
        checked
          ? isLight
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-emerald-500/10 border-emerald-500/30 text-white'
          : isLight
          ? 'bg-gray-50 border-gray-200 text-gray-600'
          : 'bg-white/[0.02] border-white/10 text-gray-400'
      }`}
    >
      <div className="min-w-0">
        <div className="text-xs font-bold flex items-center gap-1.5">
          {checked ? (
            <Eye className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          )}
          <span>{label}</span>
        </div>
        {description && <p className={`text-[10px] mt-0.5 ${mutedCls}`}>{description}</p>}
      </div>
      <span
        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
          checked ? 'bg-emerald-500 text-white' : 'bg-gray-500/30 text-gray-300'
        }`}
      >
        {checked ? 'Visible' : 'Hidden'}
      </span>
    </button>
  );

  const navLinksConfig: Array<{
    keyShow: keyof LoginPageConfig['header'];
    keyLabel: keyof LoginPageConfig['header'];
    name: string;
    pathHint: string;
  }> = [
    { keyShow: 'showServices', keyLabel: 'servicesLabel', name: 'Services Button', pathHint: '/services' },
    { keyShow: 'showAbout', keyLabel: 'aboutLabel', name: 'About Us Link', pathHint: '/about' },
    { keyShow: 'showApi', keyLabel: 'apiLabel', name: 'API Link', pathHint: '/api-docs' },
    { keyShow: 'showBlog', keyLabel: 'blogLabel', name: 'Blog Link', pathHint: '/blog' },
    { keyShow: 'showContact', keyLabel: 'contactLabel', name: 'Contact Link', pathHint: '/contact' },
    { keyShow: 'showFaq', keyLabel: 'faqLabel', name: 'FAQ Link', pathHint: '/faq' },
    { keyShow: 'showTelegram', keyLabel: 'telegramLabel', name: 'Telegram Link', pathHint: 'External' },
    { keyShow: 'showLogin', keyLabel: 'loginLabel', name: 'Login CTA Button', pathHint: '/login' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action & Section Switcher Bar */}
      <div className={cardCls}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-400 text-[10px] font-mono font-bold uppercase tracking-wider">
                Visual Page Builder
              </span>
              <span className={mutedCls}>Live edits apply across public Homepage &amp; Login</span>
            </div>
            <h3 className={`text-base font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
              Customize Header, Main Text, Auth Card, Stats, FAQ &amp; Footer
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                isLight
                  ? 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-200'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Site</span>
            </a>

            <button
              type="button"
              onClick={handleResetDefaults}
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isLight
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                  : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-300'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
            >
              {saving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Saving...' : 'Save Login Page'}</span>
            </button>
          </div>
        </div>

        {/* 4 Section Tabs: Header / Main & Text / Stats & FAQ / Footer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
          {[
            { id: 'header' as const, label: 'Header (हेडर)', icon: <PanelTop className="w-4 h-4" /> },
            { id: 'main' as const, label: 'Main & Text (मेन / टेक्स्ट)', icon: <LayoutTemplate className="w-4 h-4" /> },
            { id: 'stats-faq' as const, label: 'Stats & FAQ', icon: <BarChart3 className="w-4 h-4" /> },
            { id: 'footer' as const, label: 'Footer (फुटर)', icon: <PanelBottom className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                activeSection === tab.id
                  ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-500/20'
                  : isLight
                  ? 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                  : 'bg-white/5 hover:bg-white/10 text-gray-300 border-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: HEADER EDITOR                                                  */}
      {/* ===================================================================== */}
      {activeSection === 'header' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Brand & Announcement Bar */}
          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <Sparkles className="w-4 h-4 text-rose-400" />
              <div>
                <h4 className={headingCls}>Brand Identity &amp; Top Announcement Bar</h4>
                <p className={mutedCls}>Customize logo, brand badge, and optional top promo strip.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Brand / Website Name</label>
                <input
                  type="text"
                  value={brandFields.websiteName}
                  onChange={(e) => setBrandFields({ ...brandFields, websiteName: e.target.value })}
                  placeholder="YouthSMM"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Navbar Brand Badge</label>
                <input
                  type="text"
                  value={config.header.brandBadgeText}
                  onChange={(e) => updateHeader('brandBadgeText', e.target.value)}
                  placeholder="Since 2022"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Custom Logo Image URL (Optional)</label>
              <input
                type="text"
                value={brandFields.websiteLogo}
                onChange={(e) => setBrandFields({ ...brandFields, websiteLogo: e.target.value })}
                placeholder="Leave blank to keep animated YouthSMM logo"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Telegram Channel / Support URL</label>
              <input
                type="text"
                value={config.header.telegramUrl}
                onChange={(e) => updateHeader('telegramUrl', e.target.value)}
                placeholder="https://t.me/securesmmtursted"
                className={inputCls}
              />
            </div>

            <div className={subBoxCls}>
              {renderToggle(
                config.header.showAnnouncementBar,
                (val) => updateHeader('showAnnouncementBar', val),
                'Show Top Announcement Banner',
                'Displays a slim promotional notice above the navbar'
              )}

              <div>
                <label className={labelCls}>Announcement Banner Text</label>
                <input
                  type="text"
                  value={config.header.announcementText}
                  onChange={(e) => updateHeader('announcementText', e.target.value)}
                  placeholder="Instant Auto UPI & Crypto Deposits Live!"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Banner Click Path or URL (Optional)</label>
                <input
                  type="text"
                  value={config.header.announcementLink}
                  onChange={(e) => updateHeader('announcementLink', e.target.value)}
                  placeholder="/services or https://..."
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Navbar Links & Visibility */}
          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <PanelTop className="w-4 h-4 text-sky-400" />
              <div>
                <h4 className={headingCls}>Navbar Menu Items &amp; Visibility</h4>
                <p className={mutedCls}>Rename or hide top navigation links individually.</p>
              </div>
            </div>

            <div className="space-y-3">
              {navLinksConfig.map((item) => {
                const isVisible = Boolean(config.header[item.keyShow]);
                const labelVal = String(config.header[item.keyLabel] || '');
                return (
                  <div
                    key={String(item.keyShow)}
                    className={`flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 rounded-xl border ${
                      isLight ? 'bg-gray-50 border-gray-200' : 'bg-[#0b101f]/70 border-white/10'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[11px] font-bold ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                          {item.name}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400">{item.pathHint}</span>
                      </div>
                      <input
                        type="text"
                        value={labelVal}
                        onChange={(e) => updateHeader(item.keyLabel, e.target.value as any)}
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateHeader(item.keyShow, (!isVisible) as any)}
                      className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                        isVisible
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-gray-500/15 text-gray-400 border border-white/10'
                      }`}
                    >
                      {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{isVisible ? 'Shown' : 'Hidden'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MAIN & TEXT EDITOR                                             */}
      {/* ===================================================================== */}
      {activeSection === 'main' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Hero Section Text */}
          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <Type className="w-4 h-4 text-rose-400" />
              <div>
                <h4 className={headingCls}>Hero Section Text &amp; Buttons</h4>
                <p className={mutedCls}>Main headline, subtitle, badge, and call-to-action buttons.</p>
              </div>
            </div>

            {renderToggle(
              config.main.showHeroBadge,
              (val) => updateMain('showHeroBadge', val),
              'Show Hero Top Pill Badge',
              'Red indicator pill above the main headline'
            )}

            <div>
              <label className={labelCls}>Hero Badge Text</label>
              <input
                type="text"
                value={config.main.heroBadgeText}
                onChange={(e) => updateMain('heroBadgeText', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Headline Line 1 (Dark Text)</label>
              <input
                type="text"
                value={config.main.heroHeadlineLine1}
                onChange={(e) => updateMain('heroHeadlineLine1', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Headline Line 2 (Highlighted Red Text)</label>
              <input
                type="text"
                value={config.main.heroHeadlineLine2}
                onChange={(e) => updateMain('heroHeadlineLine2', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Hero Description Paragraph</label>
              <textarea
                rows={3}
                value={config.main.heroDescription}
                onChange={(e) => updateMain('heroDescription', e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Primary Button Text</label>
                <input
                  type="text"
                  value={config.main.primaryCtaText}
                  onChange={(e) => updateMain('primaryCtaText', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Secondary Button Text</label>
                <input
                  type="text"
                  value={config.main.secondaryCtaText}
                  onChange={(e) => updateMain('secondaryCtaText', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            {renderToggle(
              config.main.showSecondaryCta,
              (val) => updateMain('showSecondaryCta', val),
              'Show Secondary "Browse Services" Button'
            )}

            <div className={subBoxCls}>
              {renderToggle(
                config.main.showLiveTicker,
                (val) => updateMain('showLiveTicker', val),
                'Show Live Order Feed Ticker',
                'Live animated activity card under Hero buttons'
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Ticker Title</label>
                  <input
                    type="text"
                    value={config.main.liveTickerTitle}
                    onChange={(e) => updateMain('liveTickerTitle', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Ticker Status Badge</label>
                  <input
                    type="text"
                    value={config.main.liveTickerBadge}
                    onChange={(e) => updateMain('liveTickerBadge', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Auth Card + Trustpilot + Marquee */}
          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <MessageSquare className="w-4 h-4 text-purple-400" />
              <div>
                <h4 className={headingCls}>Sign In / Register Card &amp; Trustpilot</h4>
                <p className={mutedCls}>Customize form headings, tab labels, buttons, and Trustpilot rating.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Sign In Tab Label</label>
                <input
                  type="text"
                  value={config.main.signInTabLabel}
                  onChange={(e) => updateMain('signInTabLabel', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Register Tab Label</label>
                <input
                  type="text"
                  value={config.main.registerTabLabel}
                  onChange={(e) => updateMain('registerTabLabel', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className={subBoxCls}>
              <div className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">Sign In Mode Copy</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Sign In Heading</label>
                  <input
                    type="text"
                    value={config.main.signInHeading}
                    onChange={(e) => updateMain('signInHeading', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>/login Page Heading</label>
                  <input
                    type="text"
                    value={config.main.signInRouteHeading}
                    onChange={(e) => updateMain('signInRouteHeading', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Sign In Subtitle</label>
                  <input
                    type="text"
                    value={config.main.signInSubtitle}
                    onChange={(e) => updateMain('signInSubtitle', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Sign In Submit Button</label>
                  <input
                    type="text"
                    value={config.main.signInButtonText}
                    onChange={(e) => updateMain('signInButtonText', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Forgot Password Link Text</label>
                <input
                  type="text"
                  value={config.main.forgotPasswordText}
                  onChange={(e) => updateMain('forgotPasswordText', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className={subBoxCls}>
              <div className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">Register Mode Copy</div>
              <div>
                <label className={labelCls}>Register Heading</label>
                <input
                  type="text"
                  value={config.main.registerHeading}
                  onChange={(e) => updateMain('registerHeading', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Register Subtitle</label>
                  <input
                    type="text"
                    value={config.main.registerSubtitle}
                    onChange={(e) => updateMain('registerSubtitle', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Register Submit Button</label>
                  <input
                    type="text"
                    value={config.main.registerButtonText}
                    onChange={(e) => updateMain('registerButtonText', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <div className={subBoxCls}>
              {renderToggle(
                config.main.showTrustpilot,
                (val) => updateMain('showTrustpilot', val),
                'Show Trustpilot Rating Box',
                'Rating badge and summary tagline under the auth card'
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Score</label>
                  <input
                    type="text"
                    value={config.main.trustpilotScore}
                    onChange={(e) => updateMain('trustpilotScore', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Platform Label</label>
                  <input
                    type="text"
                    value={config.main.trustpilotLabel}
                    onChange={(e) => updateMain('trustpilotLabel', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Tagline Below Stars</label>
                <input
                  type="text"
                  value={config.main.trustpilotTagline}
                  onChange={(e) => updateMain('trustpilotTagline', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            {renderToggle(
              config.main.showPlatformMarquee,
              (val) => updateMain('showPlatformMarquee', val),
              'Show Scrolling Social Platforms Marquee',
              'Auto-scrolling strip of supported social networks'
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: STATS & FAQ EDITOR                                             */}
      {/* ===================================================================== */}
      {activeSection === 'stats-faq' && (
        <div className="space-y-6">
          {/* Stats Section */}
          <div className={cardCls}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                <div>
                  <h4 className={headingCls}>Platform Statistics Bar</h4>
                  <p className={mutedCls}>Edit the 4 large numbers and labels shown below the hero.</p>
                </div>
              </div>
              <div className="w-full sm:w-64">
                {renderToggle(
                  config.main.showStatsSection,
                  (val) => updateMain('showStatsSection', val),
                  'Show Stats Bar'
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={subBoxCls}>
                <label className={labelCls}>Stat 1 Number</label>
                <input
                  type="text"
                  value={brandFields.statsOrdersDelivered}
                  onChange={(e) => setBrandFields({ ...brandFields, statsOrdersDelivered: e.target.value })}
                  className={inputCls}
                />
                <label className={labelCls}>Stat 1 Label</label>
                <input
                  type="text"
                  value={config.main.stat1Label}
                  onChange={(e) => updateMain('stat1Label', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className={subBoxCls}>
                <label className={labelCls}>Stat 2 Number</label>
                <input
                  type="text"
                  value={brandFields.statsRegisteredUsers}
                  onChange={(e) => setBrandFields({ ...brandFields, statsRegisteredUsers: e.target.value })}
                  className={inputCls}
                />
                <label className={labelCls}>Stat 2 Label</label>
                <input
                  type="text"
                  value={config.main.stat2Label}
                  onChange={(e) => updateMain('stat2Label', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className={subBoxCls}>
                <label className={labelCls}>Stat 3 Number</label>
                <input
                  type="text"
                  value={brandFields.statsActiveServices}
                  onChange={(e) => setBrandFields({ ...brandFields, statsActiveServices: e.target.value })}
                  className={inputCls}
                />
                <label className={labelCls}>Stat 3 Label</label>
                <input
                  type="text"
                  value={config.main.stat3Label}
                  onChange={(e) => updateMain('stat3Label', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className={subBoxCls}>
                <label className={labelCls}>Stat 4 Number</label>
                <input
                  type="text"
                  value={brandFields.statsOrdersToday}
                  onChange={(e) => setBrandFields({ ...brandFields, statsOrdersToday: e.target.value })}
                  className={inputCls}
                />
                <label className={labelCls}>Stat 4 Label</label>
                <input
                  type="text"
                  value={config.main.stat4Label}
                  onChange={(e) => updateMain('stat4Label', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className={cardCls}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-4 h-4 text-amber-400" />
                <div>
                  <h4 className={headingCls}>FAQ Section &amp; Questions</h4>
                  <p className={mutedCls}>Customize the FAQ title, subtext, and add or edit Q&amp;A items.</p>
                </div>
              </div>
              <div className="w-full sm:w-64">
                {renderToggle(
                  config.main.showFaqSection,
                  (val) => updateMain('showFaqSection', val),
                  'Show FAQ Section'
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>FAQ Section Heading</label>
                <input
                  type="text"
                  value={config.main.faqHeading}
                  onChange={(e) => updateMain('faqHeading', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>FAQ Section Subtitle</label>
                <input
                  type="text"
                  value={config.main.faqSubheading}
                  onChange={(e) => updateMain('faqSubheading', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className={labelCls}>FAQ Items ({config.main.faqItems.length})</span>
                <button
                  type="button"
                  onClick={handleAddFaq}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>

              {config.main.faqItems.map((faq, idx) => (
                <div key={idx} className={subBoxCls}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-rose-400">FAQ #{idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMoveFaq(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveFaq(idx, 1)}
                        disabled={idx === config.main.faqItems.length - 1}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFaq(idx)}
                        disabled={config.main.faqItems.length <= 1}
                        className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 disabled:opacity-30 cursor-pointer"
                        title="Delete FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Question</label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => handleFaqChange(idx, 'question', e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Answer</label>
                    <textarea
                      rows={3}
                      value={faq.answer}
                      onChange={(e) => handleFaqChange(idx, 'answer', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: FOOTER EDITOR                                                  */}
      {/* ===================================================================== */}
      {activeSection === 'footer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <PanelBottom className="w-4 h-4 text-rose-400" />
              <div>
                <h4 className={headingCls}>Footer Visibility &amp; Brand Copy</h4>
                <p className={mutedCls}>Edit the brand summary, action buttons, and footer visibility.</p>
              </div>
            </div>

            {renderToggle(
              config.footer.showFooter,
              (val) => updateFooter('showFooter', val),
              'Show Login Page Footer',
              'Toggle visibility of the entire bottom footer section'
            )}

            <div>
              <label className={labelCls}>Footer Brand Description</label>
              <textarea
                rows={3}
                value={config.footer.brandDescription}
                onChange={(e) => updateFooter('brandDescription', e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Telegram Button Label</label>
                <input
                  type="text"
                  value={config.footer.telegramLabel}
                  onChange={(e) => updateFooter('telegramLabel', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Support Button Label</label>
                <input
                  type="text"
                  value={config.footer.supportBtnLabel}
                  onChange={(e) => updateFooter('supportBtnLabel', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className={cardCls}>
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <h4 className={headingCls}>Footer Columns &amp; Copyright Bar</h4>
                <p className={mutedCls}>Customize the 3 link column headings and copyright line.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Column 1 Heading</label>
                <input
                  type="text"
                  value={config.footer.col1Heading}
                  onChange={(e) => updateFooter('col1Heading', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Column 2 Heading</label>
                <input
                  type="text"
                  value={config.footer.col2Heading}
                  onChange={(e) => updateFooter('col2Heading', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Column 3 Heading</label>
                <input
                  type="text"
                  value={config.footer.col3Heading}
                  onChange={(e) => updateFooter('col3Heading', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Bottom Copyright Text</label>
              <input
                type="text"
                value={config.footer.copyrightText}
                onChange={(e) => updateFooter('copyrightText', e.target.value)}
                className={inputCls}
              />
            </div>

            {renderToggle(
              config.footer.showBottomLinks,
              (val) => updateFooter('showBottomLinks', val),
              'Show Bottom Navigation Links Row',
              'Services · Blog · About Us · Contact Us · Login · Terms · Privacy · API Docs'
            )}
          </div>
        </div>
      )}

      {/* Bottom Save Action Bar */}
      <div className={cardCls}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={mutedCls}>
            Tip: After clicking <strong>Save Login Page</strong>, your changes appear immediately on the public Homepage &amp; Login screen.
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 active:scale-95 shrink-0"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Login Page'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
