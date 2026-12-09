import React from 'react';

export interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  showText?: boolean;
  subtitle?: boolean | string;
  className?: string;
  textClassName?: string;
  onClick?: () => void;
}

const sizeMap = {
  xs: { icon: 24, font: 'text-base', sub: 'text-[9px]' },
  sm: { icon: 32, font: 'text-lg', sub: 'text-[9px]' },
  md: { icon: 40, font: 'text-xl', sub: 'text-[10px]' },
  lg: { icon: 48, font: 'text-2xl', sub: 'text-xs' },
  xl: { icon: 64, font: 'text-3xl', sub: 'text-xs' },
};

/**
 * Pure SVG Brand Mark for LivSync
 * Rounded house silhouette enclosing an interlocking heart-doorway sync emblem.
 */
export const LogoIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id="lsBgGradComp" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1D56FC" />
          <stop offset="52%" stopColor="#1D7AFC" />
          <stop offset="100%" stopColor="#12B5F5" />
        </linearGradient>

        <linearGradient id="lsGlassGradComp" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Squircle Base */}
      <rect width="512" height="512" rx="124" fill="url(#lsBgGradComp)" />

      {/* Subtle Top Gloss */}
      <path
        d="M 0 124 C 0 55.5 55.5 0 124 0 L 388 0 C 456.5 0 512 55.5 512 124 L 512 220 C 360 185 152 185 0 220 Z"
        fill="url(#lsGlassGradComp)"
      />

      {/* Outer Subtle Rim Border */}
      <rect
        x="2"
        y="2"
        width="508"
        height="508"
        rx="122"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="4"
      />

      {/* LivSync House + Interlocking Sync Heart Emblem */}
      <g
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="30"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 212 368 L 166 368 Q 134 368 134 336 L 134 234 Q 134 212 152 198 L 238 134 Q 256 121 274 134 L 360 198 Q 378 212 378 234 L 378 336 Q 378 368 346 368 L 300 368" />
        <path d="M 212 368 C 212 316, 174 294, 174 252 C 174 214, 214 198, 240 224 L 274 260 C 292 279, 300 308, 300 368" />
        <path d="M 300 368 C 300 316, 338 294, 338 252 C 338 214, 298 198, 272 224 L 238 260 C 220 279, 212 308, 212 368" />
      </g>
    </svg>
  );
};

/**
 * Standard LivSync Brand Logo (Icon + Wordmark + Optional Subtitle)
 */
export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
  className = '',
  textClassName = '',
  onClick,
}) => {
  const config =
    typeof size === 'number'
      ? { icon: size, font: 'text-xl', sub: 'text-[10px]' }
      : sizeMap[size] || sizeMap.md;

  const subtitleText =
    typeof subtitle === 'string'
      ? subtitle
      : subtitle === true
      ? 'Roommate Compatibility Network'
      : null;

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 select-none ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="relative flex items-center justify-center filter drop-shadow-sm transition-transform active:scale-95">
        <LogoIcon size={config.icon} />
      </div>

      {showText && (
        <div className="flex flex-col justify-center leading-none">
          <span
            className={`font-black tracking-tight text-slate-900 ${config.font} ${textClassName}`}
          >
            Liv
            <span className="bg-gradient-to-r from-[#1D7AFC] to-[#0EA5E9] bg-clip-text text-transparent">
              Sync
            </span>
          </span>
          {subtitleText && (
            <span
              className={`font-semibold tracking-wider uppercase text-slate-500 mt-1 ${config.sub}`}
            >
              {subtitleText}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
