import React from 'react';
import { Zap } from 'lucide-react';
import { fetchPublicSettings } from '../lib/api.ts';

interface AnimatedLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  theme?: 'dark' | 'light' | 'auto';
  badgeText?: string;
}

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  theme = 'auto',
  badgeText = 'SMM PANEL',
}) => {
  const [logoImg, setLogoImg] = React.useState<string>('');
  const [siteName, setSiteName] = React.useState<string>('youthsmm');

  React.useEffect(() => {
    const syncFromSettings = (data?: Record<string, any> | null) => {
      if (data) {
        if (data.websiteLogo !== undefined) {
          setLogoImg(data.websiteLogo || '');
        }
        if (data.websiteName && data.websiteName.toLowerCase() !== 'ethicalsmm') {
          setSiteName(data.websiteName);
        } else {
          setSiteName('youthsmm');
        }
      }
    };

    const cachedLogo = localStorage.getItem('websiteLogo');
    const cachedName = localStorage.getItem('websiteName');
    if (cachedLogo) setLogoImg(cachedLogo);
    if (cachedName && cachedName.toLowerCase() !== 'ethicalsmm') {
      setSiteName(cachedName);
    } else {
      setSiteName('youthsmm');
    }

    fetchPublicSettings().then(syncFromSettings);

    const handleSettingsUpdate = () => {
      try {
        const raw = localStorage.getItem('youthsmm_public_settings');
        if (raw) syncFromSettings(JSON.parse(raw));
      } catch (_) {}
      fetchPublicSettings({ force: true }).then(syncFromSettings);
    };

    window.addEventListener('youthsmm_settings_updated', handleSettingsUpdate);
    window.addEventListener('storage', handleSettingsUpdate);
    return () => {
      window.removeEventListener('youthsmm_settings_updated', handleSettingsUpdate);
      window.removeEventListener('storage', handleSettingsUpdate);
    };
  }, []);

  const iconSizes = {
    xs: 'w-7 h-7',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-13 h-13',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    xs: 'text-sm sm:text-base',
    sm: 'text-base sm:text-lg',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl',
  };

  const name = (siteName || 'youthsmm').toLowerCase() === 'ethicalsmm' ? 'youthsmm' : (siteName || 'youthsmm');
  const mid = name.toLowerCase().includes('youth') ? 5 : Math.ceil(name.length / 2);
  const prefix = name.slice(0, mid);
  const suffix = name.slice(mid);

  const isSuffixLight = theme === 'dark';

  return (
    <div className={`inline-flex items-center space-x-2.5 select-none ${className}`}>
      {/* Dynamic Kinetic Emblem Container */}
      <div
        className="relative flex items-center justify-center cursor-pointer group flex-shrink-0 transition-transform duration-200 hover:scale-105 active:scale-95"
      >
        {/* Subtle Ambient Glow */}
        <div
          className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-red-600 via-orange-500 to-rose-500 opacity-30 pointer-events-none"
        />

        {/* Foreground Emblem Box */}
        <div
          className={`${iconSizes[size]} relative rounded-2xl bg-gradient-to-br from-red-600 via-red-500 to-rose-600 border border-white/30 flex items-center justify-center overflow-hidden z-10 shadow-lg text-white shadow-red-500/20`}
        >
          {logoImg ? (
            <img src={logoImg} alt={siteName} className="w-full h-full object-cover" decoding="async" referrerPolicy="no-referrer" />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center p-1">
              {/* Youth SMM "Y" Winged Emblem */}
              <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-md" fill="none">
                <path
                  d="M6 8 L16 19 L16 29"
                  stroke="#ffffff"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M30 8 L20 19 L20 29"
                  stroke="#ffffff"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M18 19 L18 30"
                  stroke="#fef08a"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
                <circle cx="18" cy="18" r="3" fill="#facc15" />
                <circle cx="6" cy="8" r="2.2" fill="#ffffff" />
                <circle cx="30" cy="8" r="2.2" fill="#ffffff" />
                <circle cx="18" cy="30" r="2.2" fill="#fef08a" />
              </svg>

              {/* Lightning Accent */}
              <div className="absolute -top-0.5 -right-0.5">
                <Zap className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300 drop-shadow" />
              </div>
            </div>
          )}
        </div>

        {/* Accent dot */}
        <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-300 rounded-full z-20" />
      </div>

      {/* Brand Typography with crisp accents */}
      {showText && (
        <div className="flex flex-col items-start leading-none">
          <div className="flex items-center">
            <span className={`${textSizes[size]} font-black tracking-tight bg-gradient-to-r from-red-600 via-rose-500 to-orange-500 bg-clip-text text-transparent group-hover:brightness-110 transition-all font-display`}>
              {prefix}
            </span>

            <span className={`${textSizes[size]} font-black tracking-tight ${isSuffixLight ? 'text-white' : 'text-gray-900'} ml-0.5 flex items-center font-display`}>
              {suffix}
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-600 ml-1 shadow-xs shadow-red-500/50" />
            </span>
          </div>

          <div className="flex items-center space-x-1 mt-0.5">
            <span className="text-[8px] font-black uppercase tracking-wider text-red-600 bg-red-500/10 border border-red-500/20 px-1.5 py-0.2 rounded font-mono">
              {badgeText}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};


