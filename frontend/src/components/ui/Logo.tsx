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
  xs: { icon: 28, font: 'text-sm tracking-[0.14em]', sub: 'text-[9px]' },
  sm: { icon: 36, font: 'text-base tracking-[0.14em]', sub: 'text-[9px]' },
  md: { icon: 44, font: 'text-lg tracking-[0.14em]', sub: 'text-[10px]' },
  lg: { icon: 54, font: 'text-xl tracking-[0.15em]', sub: 'text-xs' },
  xl: { icon: 72, font: 'text-2xl tracking-[0.16em]', sub: 'text-xs' },
};

/**
 * Pure SVG Brand Mark for LivSync
 * Architectural cozy room illustration with warm apricot sun, lime armchair nook,
 * cyan window accent, nightstand, and potted plant.
 */
export const LogoIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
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
      {/* Warm Cream Squircle Base */}
      <rect width="512" height="512" rx="116" fill="#FEFBF5" />
      <rect
        x="4"
        y="4"
        width="504"
        height="504"
        rx="112"
        fill="none"
        stroke="#E8DFCE"
        strokeWidth="6"
      />

      {/* Color Accent Blocks */}
      <circle cx="224" cy="161" r="60" fill="#F6CB92" />
      <rect x="111" y="293" width="195" height="139" fill="#DFE667" />
      <rect x="319" y="202" width="126" height="91" fill="#8BEFF8" />

      {/* Architectural Line-Art Frame, Armchair & Plant Stand */}
      <g
        fill="none"
        stroke="#614526"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="90" y1="432" x2="448" y2="432" />
        <line x1="111" y1="432" x2="111" y2="155" />
        <line x1="64" y1="297" x2="366" y2="111" />
        <line x1="287" y1="432" x2="287" y2="92" />
        <polyline points="287,92 423,180 423,432" />

        {/* Cozy Armchair */}
        <path d="M 157 368 C 157 316, 255 316, 255 368" fill="#DFE667" />
        <path d="M 171 366 C 171 334, 241 334, 241 366" fill="#DFE667" />
        <rect x="169" y="378" width="74" height="22" rx="8" fill="#DFE667" />
        <rect x="145" y="362" width="24" height="50" rx="11" fill="#DFE667" />
        <rect x="243" y="362" width="24" height="50" rx="11" fill="#DFE667" />
        <rect x="152" y="400" width="108" height="16" rx="4" fill="#DFE667" />
        <rect x="166" y="416" width="11" height="16" fill="#614526" stroke="none" />
        <rect x="235" y="416" width="11" height="16" fill="#614526" stroke="none" />

        {/* 3-Drawer Nightstand */}
        <rect x="319" y="316" width="82" height="116" fill="#FEFBF5" />
        <line x1="312" y1="316" x2="408" y2="316" />
        <rect x="329" y="328" width="62" height="25" fill="#FEFBF5" strokeWidth="6" />
        <rect x="329" y="361" width="62" height="25" fill="#FEFBF5" strokeWidth="6" />
        <rect x="329" y="394" width="62" height="25" fill="#FEFBF5" strokeWidth="6" />
        <circle cx="360" cy="340" r="2.8" fill="#614526" stroke="none" />
        <circle cx="360" cy="373" r="2.8" fill="#614526" stroke="none" />
        <circle cx="360" cy="406" r="2.8" fill="#614526" stroke="none" />

        {/* Potted 3-Leaf Plant */}
        <path
          d="M 353 278 C 328 264, 323 242, 330 226 C 344 234, 353 254, 353 278 Z"
          fill="#FEFBF5"
          strokeWidth="6.5"
        />
        <path
          d="M 367 278 C 392 264, 397 242, 390 226 C 376 234, 367 254, 367 278 Z"
          fill="#FEFBF5"
          strokeWidth="6.5"
        />
        <path
          d="M 360 278 C 343 251, 348 225, 360 212 C 372 225, 377 251, 360 278 Z"
          fill="#FEFBF5"
          strokeWidth="6.5"
        />
        <line x1="360" y1="278" x2="360" y2="230" strokeWidth="5" />
        <line x1="351" y1="276" x2="335" y2="242" strokeWidth="4.5" />
        <line x1="369" y1="276" x2="385" y2="242" strokeWidth="4.5" />
        <polygon points="337,278 383,278 375,316 345,316" fill="#FEFBF5" strokeWidth="7" />
        <line x1="333" y1="278" x2="387" y2="278" strokeWidth="7.5" />
      </g>
    </svg>
  );
};

/**
 * Standard LivSync Brand Logo (Architectural Room Mark + LIVSYNC Wordmark + Optional Subtitle)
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
      ? { icon: size, font: 'text-lg tracking-[0.14em]', sub: 'text-[10px]' }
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
      <div className="relative flex items-center justify-center filter drop-shadow-xs transition-transform active:scale-95">
        <LogoIcon size={config.icon} />
      </div>

      {showText && (
        <div className="flex flex-col justify-center leading-none">
          <span
            className={`font-extrabold tracking-tight text-[#222222] ${config.font} ${textClassName}`}
          >
            Liv<span className="text-[#FF385C]">Sync</span>
          </span>
          {subtitleText && (
            <span
              className={`font-medium tracking-wide text-[#6A6A6A] mt-1 ${config.sub}`}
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
