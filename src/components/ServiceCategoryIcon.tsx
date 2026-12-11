import React from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Star,
  Heart,
  Users,
  Eye,
  MessageSquare,
  Globe,
  Video
} from 'lucide-react';
import {
  TikTokColorIcon,
  SpotifyIcon,
  TwitterXIcon,
  InstagramIcon,
  YouTubeIcon,
  TelegramIcon,
  FacebookIcon,
  WhatsAppIcon,
  SnapchatIcon,
  DiscordIcon,
  LinkedInIcon,
  ThreadsIcon,
  TwitchIcon
} from './BrandIcons';

interface ServiceCategoryIconProps {
  name?: string;
  icon?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export const ServiceCategoryIcon: React.FC<ServiceCategoryIconProps> = ({
  name = '',
  icon,
  className = '',
  size = 'md',
  animated = true,
}) => {
  const trimmedIcon = (icon || '').trim();

  // If a custom image URL or data URL is provided
  if (
    trimmedIcon &&
    (trimmedIcon.startsWith('http://') ||
      trimmedIcon.startsWith('https://') ||
      trimmedIcon.startsWith('data:image/') ||
      trimmedIcon.startsWith('/'))
  ) {
    const imgSizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';
    if (!animated) {
      return (
        <div className="relative flex items-center justify-center shrink-0">
          <img
            src={trimmedIcon}
            alt=""
            loading="lazy"
            decoding="async"
            className={`object-contain rounded-md ${imgSizeClass}`}
            referrerPolicy="no-referrer"
          />
        </div>
      );
    }
    return (
      <motion.div
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="relative flex items-center justify-center shrink-0"
      >
        <img
          src={trimmedIcon}
          alt=""
          loading="lazy"
          decoding="async"
          className={`object-contain rounded-md ${imgSizeClass}`}
          referrerPolicy="no-referrer"
        />
      </motion.div>
    );
  }

  // If custom emoji / symbol is provided (handles multi-codepoint emojis cleanly)
  const isAsciiWord = /^[a-z0-9_-]+$/i.test(trimmedIcon);
  if (
    trimmedIcon &&
    !isAsciiWord &&
    ([...trimmedIcon].length <= 3 || /\p{Extended_Pictographic}/u.test(trimmedIcon))
  ) {
    if (!animated) {
      return (
        <span className="text-base leading-none select-none inline-block shrink-0">
          {trimmedIcon}
        </span>
      );
    }
    return (
      <motion.span
        animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="text-base leading-none select-none inline-block shrink-0"
      >
        {trimmedIcon}
      </motion.span>
    );
  }

  // Always prioritize explicit `icon` before falling back to `name`
  const text = (trimmedIcon || name || '').toLowerCase().trim();

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  // Helper: render static wrapper when animated=false, GPU-only transform motion when animated=true
  const renderIcon = (
    node: React.ReactNode,
    colorClass: string,
    animateProps: Record<string, number[]>,
    duration: number
  ) => {
    if (!animated) {
      return (
        <div className={`flex items-center justify-center shrink-0 ${colorClass} ${className}`}>
          {node}
        </div>
      );
    }
    return (
      <motion.div
        animate={animateProps}
        transition={{ duration, repeat: Infinity, ease: 'easeInOut' }}
        className={`flex items-center justify-center shrink-0 ${colorClass} ${className}`}
      >
        {node}
      </motion.div>
    );
  };

  // 1. TIKTOK
  if (text.includes('tiktok') || text.includes('tik tok')) {
    return renderIcon(
      <TikTokColorIcon className={iconSizes[size]} />,
      '',
      { scale: [1, 1.12, 1] },
      1.8
    );
  }

  // 2. INSTAGRAM
  if (text.includes('instagram') || text === 'ig' || text.includes('ig ') || text.includes('insta')) {
    return renderIcon(
      <InstagramIcon className={iconSizes[size]} />,
      'text-[#E1306C]',
      { scale: [1, 1.1, 1], rotate: [0, -3, 3, 0] },
      2.2
    );
  }

  // 3. YOUTUBE
  if (text.includes('youtube') || text === 'yt' || text.includes('yt ') || text.includes('subscribe')) {
    return renderIcon(
      <YouTubeIcon className={iconSizes[size]} />,
      'text-[#FF0000]',
      { scale: [1, 1.12, 1] },
      2
    );
  }

  // 4. TELEGRAM
  if (text.includes('telegram') || text === 'tg' || text.includes('tg ') || text.includes('channel')) {
    return renderIcon(
      <TelegramIcon className={iconSizes[size]} />,
      'text-[#229ED9]',
      { x: [0, 2, 0, -2, 0], y: [0, -2, 0, 1, 0] },
      2.4
    );
  }

  // 5. FACEBOOK
  if (
    text.includes('facebook') ||
    text.includes('face book') ||
    text.includes('face-book') ||
    text.includes('meta') ||
    text.includes('fanpage') ||
    text.includes('page like') ||
    text.includes('page follower') ||
    /\bfb\b/i.test(text) ||
    text.startsWith('fb') ||
    text.includes('fb ') ||
    text.includes(' fb') ||
    text.includes('fb-') ||
    text.includes('fb_') ||
    text.includes('fb/') ||
    text.includes('[fb') ||
    text.includes('(fb') ||
    text === 'fb'
  ) {
    return renderIcon(
      <FacebookIcon className={iconSizes[size]} />,
      'text-[#1877F2]',
      { scale: [1, 1.1, 1] },
      2.2
    );
  }

  // 6. SPOTIFY
  if (text.includes('spotify') || text.includes('podcast') || text.includes('music')) {
    return renderIcon(
      <SpotifyIcon className={iconSizes[size]} />,
      'text-[#1DB954]',
      { scale: [1, 1.12, 1], rotate: [0, 5, -5, 0] },
      2
    );
  }

  // 7. THREADS (Check before Twitter so 'threads' is never hijacked by Twitter)
  if (text.includes('threads') || text === 'thread') {
    return renderIcon(
      <ThreadsIcon className={iconSizes[size]} />,
      'text-gray-900 dark:text-white',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 8. TWITTER / 𝕏
  if (text.includes('twitter') || text === 'x' || text.includes(' x ') || text.includes('𝕏')) {
    return renderIcon(
      <TwitterXIcon className={iconSizes[size]} />,
      'text-[#1DA1F2]',
      { scale: [1, 1.1, 1], rotate: [0, 4, -4, 0] },
      2.2
    );
  }

  // 9. WHATSAPP
  if (text.includes('whatsapp')) {
    return renderIcon(
      <WhatsAppIcon className={iconSizes[size]} />,
      'text-[#25D366]',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 10. SNAPCHAT
  if (text.includes('snapchat')) {
    return renderIcon(
      <SnapchatIcon className={iconSizes[size]} />,
      'text-[#FFFC00]',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 11. DISCORD
  if (text.includes('discord')) {
    return renderIcon(
      <DiscordIcon className={iconSizes[size]} />,
      'text-[#5865F2]',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 12. LINKEDIN
  if (text.includes('linkedin')) {
    return renderIcon(
      <LinkedInIcon className={iconSizes[size]} />,
      'text-[#0A66C2]',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 13. TWITCH
  if (text.includes('twitch')) {
    return renderIcon(
      <TwitchIcon className={iconSizes[size]} />,
      'text-[#9146FF]',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 14. WEBSITE / TRAFFIC / GLOBE
  if (text === 'globe' || text.includes('website') || text.includes('traffic')) {
    return renderIcon(
      <Globe className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-purple-400',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 15. VIP / PREMIUM / SPARKLES
  if (text === 'sparkles' || text.includes('vip') || text.includes('premium')) {
    return renderIcon(
      <Sparkles className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-amber-400',
      { scale: [1, 1.12, 1], rotate: [0, 12, -12, 0] },
      2
    );
  }

  // 16. FAVORITES / STAR
  if (text === 'star' || text.includes('fav')) {
    return renderIcon(
      <Star className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-yellow-400',
      { scale: [1, 1.12, 1] },
      2
    );
  }

  // 17. VIDEO SERVICES
  if (text === 'video' || text.includes('video')) {
    return renderIcon(
      <Video className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-emerald-400',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 18. FOLLOWERS / MEMBERS
  if (text.includes('follower') || text.includes('subscriber') || text.includes('member')) {
    return renderIcon(
      <Users className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-purple-400',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 19. LIKES / HEARTS
  if (text.includes('like') || text.includes('heart') || text.includes('react')) {
    return renderIcon(
      <Heart className={`${iconSizes[size]} stroke-[2.3] fill-rose-500/20`} />,
      'text-rose-500',
      { scale: [1, 1.2, 1] },
      1.5
    );
  }

  // 20. VIEWS / WATCH
  if (text.includes('view') || text.includes('watch') || text.includes('impression')) {
    return renderIcon(
      <Eye className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-teal-400',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // 21. COMMENTS
  if (text.includes('comment') || text.includes('review')) {
    return renderIcon(
      <MessageSquare className={`${iconSizes[size]} stroke-[2.3]`} />,
      'text-amber-400',
      { scale: [1, 1.1, 1] },
      2
    );
  }

  // Default Sparkles
  return renderIcon(
    <Sparkles className={`${iconSizes[size]} stroke-[2.3]`} />,
    'text-amber-400',
    { scale: [1, 1.12, 1], rotate: [0, 12, -12, 0] },
    2
  );
};
