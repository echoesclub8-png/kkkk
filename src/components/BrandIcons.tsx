import React, { useId } from 'react';

interface IconProps {
  className?: string;
  size?: number | string;
  style?: React.CSSProperties;
}

/**
 * Authentic TikTok Logo
 * Features the iconic TikTok musical note glyph with cyan & red-pink 3D styling
 */
export const TikTokIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.88 2.89 2.89 0 0 1-2.89-2.88 2.89 2.89 0 0 1 2.89-2.89c.35 0 .69.06 1 .17V9.45a6.37 6.37 0 0 0-1-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.28 8.28 0 0 0 4.76 1.5v-3.56a4.86 4.86 0 0 1-1-.0z" />
  </svg>
);

/**
 * TikTok Colorful Dual-Tone Glossy Badge
 * Self-contained contrast so Cyan/Pink/White note is crisp on every light & dark theme
 */
export const TikTokColorIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `tt-clip-${uid}`;
  const borderGradId = `tt-border-${uid}`;
  const squircle = 'M32 3 C51 3 61 9 61 32 C61 55 51 61 32 61 C13 61 3 55 3 32 C3 9 13 3 32 3 Z';
  const notePath =
    'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.88 2.89 2.89 0 0 1-2.89-2.88 2.89 2.89 0 0 1 2.89-2.89c.35 0 .69.06 1 .17V9.45a6.37 6.37 0 0 0-1-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.28 8.28 0 0 0 4.76 1.5v-3.56a4.86 4.86 0 0 1-1-.0z';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={squircle} />
        </clipPath>
        <linearGradient id={borderGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#25F4EE" />
          <stop offset="50%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#FE2C55" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill="#09090D" />
        <path d={squircle} fill="none" stroke={`url(#${borderGradId})`} strokeWidth="3.2" />
      </g>

      {/* Bold Cyan & Pink-Red 3D Glitch Offsets + Crisp White Note */}
      <g transform="translate(8.3 8.2) scale(1.85)">
        <path d={notePath} fill="#25F4EE" />
      </g>
      <g transform="translate(12.3 10.6) scale(1.85)">
        <path d={notePath} fill="#FE2C55" />
      </g>
      <g transform="translate(10.3 9.4) scale(1.85)">
        <path d={notePath} fill="#FFFFFF" />
      </g>
    </svg>
  );
};

/**
 * Authentic Spotify Logo
 */
export const SpotifyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.436-5.308-1.76-8.792-.963-.335.077-.67-.133-.746-.468-.077-.334.132-.67.467-.746 3.808-.87 7.076-.505 9.72 1.113.295.18.388.563.208.857zm1.225-2.724c-.226.367-.709.482-1.076.257-2.69-1.653-6.79-2.132-9.971-1.166-.413.125-.85-.11-.975-.523-.125-.413.11-.85.523-.975 3.633-1.103 8.147-.568 11.242 1.331.367.226.482.709.257 1.076zm.105-2.835C14.692 8.95 8.085 8.73 4.25 9.895c-.494.15-1.02-.132-1.17-.626-.15-.494.132-1.02.626-1.17 4.398-1.335 11.687-1.08 15.421 1.137.444.263.589.84.326 1.284-.263.444-.84.589-1.284.326z" />
  </svg>
);

/**
 * Glossy Twitter / 𝕏 Sky-Blue Badge
 * High-contrast Twitter Blue squircle with crisp white 𝕏 logo across light & dark modes
 */
export const TwitterXIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `tw-clip-${uid}`;
  const gradId = `tw-grad-${uid}`;
  const squircle = 'M32 3 C51 3 61 9 61 32 C61 55 51 61 32 61 C13 61 3 55 3 32 C3 9 13 3 32 3 Z';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={squircle} />
        </clipPath>
        <linearGradient id={gradId} x1="12%" y1="6%" x2="88%" y2="96%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="45%" stopColor="#1DA1F2" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={`url(#${gradId})`} />
        <g className="icon-shine-sweep">
          <path d="M14 0 L22 0 L44 64 L36 64 Z" fill="#FFFFFF" opacity="0.28" />
        </g>
        <path d={squircle} fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2.2" />
      </g>

      <g transform="translate(14.5 14.5) scale(1.45)">
        <path
          fill="#FFFFFF"
          d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
        />
      </g>
    </svg>
  );
};

/**
 * Glossy 3D Squircle Instagram Logo
 */
export const InstagramIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `ig-clip-${uid}`;
  const baseGradId = `ig-base-${uid}`;
  const warmGlowId = `ig-warm-${uid}`;
  const shineGradId = `ig-shine-${uid}`;
  const blurId = `ig-blur-${uid}`;
  const shadowId = `ig-shadow-${uid}`;
  const squircle = 'M32 3 C51 3 61 9 61 32 C61 55 51 61 32 61 C13 61 3 55 3 32 C3 9 13 3 32 3 Z';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={squircle} />
        </clipPath>
        <linearGradient id={baseGradId} x1="15%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="32%" stopColor="#C026D3" />
          <stop offset="68%" stopColor="#E1306C" />
          <stop offset="100%" stopColor="#FD1D1D" />
        </linearGradient>
        <radialGradient id={warmGlowId} cx="20%" cy="88%" r="72%">
          <stop offset="0%" stopColor="#FFE14D" />
          <stop offset="38%" stopColor="#FF7A28" />
          <stop offset="72%" stopColor="#E1306C" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#E1306C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={shineGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#FFF7ED" stopOpacity="0.35" />
        </linearGradient>
        <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.2" floodColor="#4A0424" floodOpacity="0.38" />
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Vibrant Instagram Base */}
        <rect x="0" y="0" width="64" height="64" fill={`url(#${baseGradId})`} />
        <rect x="0" y="0" width="64" height="64" fill={`url(#${warmGlowId})`} />

        {/* Animated Diagonal White Glossy Light Streak (Sweeps Back & Forth) */}
        <g className="icon-shine-sweep">
          <path
            d="M11 0 L24 0 L47 64 L33 64 Z"
            fill="#FFFFFF"
            opacity="0.48"
            filter={`url(#${blurId})`}
          />
          <path
            d="M14 0 L21 0 L44 64 L36 64 Z"
            fill={`url(#${shineGradId})`}
          />
        </g>

        {/* Soft Top-Edge Specular Rim */}
        <path
          d={squircle}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.32"
          strokeWidth="2.2"
        />
      </g>

      {/* Crisp White Instagram Camera Glyph */}
      <g filter={`url(#${shadowId})`}>
        <rect
          x="16.5"
          y="16.5"
          width="31"
          height="31"
          rx="9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4.3"
        />
        <circle
          cx="32"
          cy="32"
          r="7.4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4.3"
        />
        <circle cx="40.6" cy="23.4" r="2.3" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

/**
 * Authentic YouTube Logo
 */
export const YouTubeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

/**
 * Classic Blue Circular Telegram Logo
 */
export const TelegramIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `tg-bg-${uid}`;
  const clipId = `tg-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="29.5" />
        </clipPath>
        <linearGradient id={bgGradId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#2AABEE" />
          <stop offset="100%" stopColor="#1B8ED1" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Vibrant Telegram Circle */}
        <circle cx="32" cy="32" r="29.5" fill={`url(#${bgGradId})`} />

        {/* Subtle Animated White Sheen Sweep */}
        <g className="icon-shine-sweep">
          <path
            d="M14 0 L22 0 L44 64 L36 64 Z"
            fill="#FFFFFF"
            opacity="0.28"
          />
        </g>
      </g>

      {/* Inner Fold Shadow & Crease */}
      <path
        d="M25.8 36.8 L27.3 45.2 C27.8 45.2 28.2 44.9 28.8 44.3 L33.1 40.2 L42.5 47.1 C44.2 48.0 45.4 47.5 45.8 45.5 L51.4 19.1 C52.0 16.7 50.5 15.6 48.9 16.2 L15.9 29.0 C13.7 29.9 13.7 31.1 15.5 31.7 L23.9 34.3 L43.5 22.0 C44.4 21.4 45.3 21.7 44.6 22.4 L25.8 36.8 Z"
        fill="#FFFFFF"
      />
      {/* Paper Plane Underfold Detail */}
      <path
        d="M25.8 36.8 L27.3 45.2 C27.8 45.2 28.2 44.9 28.8 44.3 L33.1 40.2 L28.2 36.6 Z"
        fill="#B6DCF4"
      />
      <path
        d="M23.9 34.3 L43.5 22.0 C44.4 21.4 45.3 21.7 44.6 22.4 L28.2 36.6 L27.3 45.2 L25.8 36.8 Z"
        fill="#D6ECFA"
        opacity="0.72"
      />
    </svg>
  );
};

/**
 * Glossy 3D Squircle Facebook Logo
 */
export const FacebookIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `fb-clip-${uid}`;
  const baseGradId = `fb-base-${uid}`;
  const sheenId = `fb-sheen-${uid}`;
  const shadowId = `fb-shadow-${uid}`;
  const squircle = 'M32 3 C51 3 61 9 61 32 C61 55 51 61 32 61 C13 61 3 55 3 32 C3 9 13 3 32 3 Z';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={squircle} />
        </clipPath>
        <linearGradient id={baseGradId} x1="12%" y1="6%" x2="88%" y2="96%">
          <stop offset="0%" stopColor="#1DE0FF" />
          <stop offset="38%" stopColor="#0C9BFF" />
          <stop offset="100%" stopColor="#0052E0" />
        </linearGradient>
        <radialGradient id={sheenId} cx="24%" cy="18%" r="58%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="45%" stopColor="#A5F3FC" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.4" floodColor="#002366" floodOpacity="0.38" />
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={`url(#${baseGradId})`} />
        <rect x="0" y="0" width="64" height="64" fill={`url(#${sheenId})`} />

        {/* Animated Diagonal White Glossy Light Streak */}
        <g className="icon-shine-sweep">
          <path
            d="M14 0 L22 0 L44 64 L36 64 Z"
            fill="#FFFFFF"
            opacity="0.34"
          />
        </g>

        {/* Subtle Inner Gloss Rim */}
        <path
          d={squircle}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.28"
          strokeWidth="2.2"
        />

        {/* Bold White 'f' Anchored Seamlessly to Bottom Edge */}
        <path
          filter={`url(#${shadowId})`}
          fill="#FFFFFF"
          d="M44.6 40.6 L46.2 30.8 H36.9 V24.5 C36.9 21.8 38.2 19.2 42.4 19.2 H46.7 V10.8 C46.7 10.8 42.8 10.1 39.1 10.1 C31.3 10.1 26.2 14.8 26.2 23.3 V30.8 H17.6 V40.6 H26.2 V62.5 H36.9 V40.6 H44.6 Z"
        />
      </g>
    </svg>
  );
};

/**
 * Authentic WhatsApp Logo
 */
export const WhatsAppIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.477-.15-.678.15-.201.3-.778.978-.954 1.179-.176.2-.351.225-.652.075-.301-.15-1.272-.469-2.423-1.496-.895-.799-1.5-1.786-1.676-2.087-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.176.201-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.678-1.636-.929-2.24-.244-.588-.493-.508-.678-.518l-.578-.01c-.201 0-.527.075-.803.376s-1.054 1.03-1.054 2.511 1.08 2.912 1.23 3.113c.15.2 2.124 3.243 5.145 4.549.719.311 1.28.497 1.718.636.722.23 1.378.197 1.898.12.58-.087 1.78-.727 2.03-1.43.251-.703.251-1.305.176-1.43-.075-.125-.276-.2-.577-.35zM12.042 21.944h-.002A9.914 9.914 0 0 1 7 20.536l-.358-.213-3.708.973.99-3.615-.233-.371a9.92 9.92 0 0 1-1.523-5.27C2.17 6.55 6.593 2.125 12.044 2.125c2.636 0 5.114 1.027 6.977 2.893a9.833 9.833 0 0 1 2.9 6.98c-.003 5.485-4.428 9.946-9.879 9.946zM12.042 0C5.402 0 .008 5.395.008 12.037a12.008 12.008 0 0 0 1.632 6.03L0 24l6.096-1.6a11.979 11.979 0 0 0 5.946 1.57h.005c6.64 0 12.033-5.395 12.035-12.037A12.003 12.003 0 0 0 12.042 0z" />
  </svg>
);

/**
 * Authentic Snapchat Logo
 */
export const SnapchatIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12.016 2.005c-3.766 0-6.177 2.766-6.177 5.795 0 .864.244 2.115.545 2.875.127.322.064.674-.165.925-.333.365-.89.704-1.64.914-.42.118-.698.508-.68 1.01.02.544.382.909.84.843.953-.138 1.764.103 2.115.65.25.388.082.93-.362 1.488-.507.636-1.42 1.258-2.617 1.437-.468.07-.803.498-.77 1.013.037.575.474.962.978.868 2.05-.386 3.655-.078 4.67 1.077.587.668 1.385 1.09 2.293 1.09.907 0 1.705-.422 2.293-1.09 1.015-1.155 2.62-1.463 4.67-1.077.504.094.94-.293.978-.868.033-.515-.302-.943-.77-1.013-1.197-.18-2.11-.8-2.617-1.437-.444-.558-.612-1.1-.362-1.488.35-.547 1.162-.788 2.115-.65.458.066.82-.3.84-.843.018-.502-.26-.892-.68-1.01-.75-.21-1.307-.55-1.64-.914-.23-.25-.292-.603-.165-.925.3-.76.545-2.01.545-2.875 0-3.03-2.41-5.795-6.177-5.795z" />
  </svg>
);

/**
 * Authentic Discord Logo
 */
export const DiscordIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

/**
 * Authentic LinkedIn Logo
 */
export const LinkedInIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

/**
 * Authentic Threads Logo
 */
export const ThreadsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12.186 24C5.466 24 0 18.534 0 11.814 0 5.094 5.466 0 12.186 0c6.64 0 12.062 5.253 12.184 11.892v.328c0 .617-.498 1.116-1.116 1.116h-2.232c-.618 0-1.116-.499-1.116-1.116v-.328C19.789 6.786 16.37 3.366 12.186 3.366c-4.658 0-8.448 3.79-8.448 8.448 0 4.658 3.79 8.448 8.448 8.448 3.639 0 6.772-2.317 7.962-5.748.16-.46.602-.756 1.087-.756h2.298c.72 0 1.258.674 1.08 1.368C22.75 20.084 17.848 24 12.186 24zm-.006-7.854c-2.348 0-4.258-1.91-4.258-4.258 0-2.348 1.91-4.258 4.258-4.258 2.348 0 4.258 1.91 4.258 4.258 0 2.348-1.91 4.258-4.258 4.258z" />
  </svg>
);

/**
 * Authentic Twitch Logo
 */
export const TwitchIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={style}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
  </svg>
);
