import React from 'react';

interface LogoProps {
  className?: string;
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  layout?: 'horizontal' | 'stacked';
}

export const UsaaLogo: React.FC<LogoProps> = ({
  className = '',
  variant = 'light',
  size = 'md',
  layout = 'horizontal'
}) => {
  const isLight = variant === 'light';
  const fillColor = isLight ? '#FFFFFF' : '#082F53';

  // Sizing
  const heightClass =
    layout === 'stacked'
      ? size === 'sm'
        ? 'h-5'
        : size === 'lg'
        ? 'h-8'
        : 'h-7'
      : size === 'sm'
      ? 'h-6'
      : size === 'lg'
      ? 'h-10'
      : 'h-8';

  const wordmarkClass =
    layout === 'stacked'
      ? size === 'sm'
        ? 'text-xs'
        : size === 'lg'
        ? 'text-lg'
        : 'text-sm'
      : 'text-xl md:text-2xl';

  return (
    <div
      className={`flex ${
        layout === 'stacked' ? 'flex-col items-center gap-0.5' : 'items-center gap-2.5'
      } select-none ${className}`}
    >
      {/* USAA Shield/Wings Stripes Emblem */}
      <svg
        viewBox="0 0 42 36"
        className={`${heightClass} w-auto`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="USAA Emblem"
      >
        {/* 4 angled military / wing stripes */}
        <path
          d="M2.5 32.5L10 3.5H15.5L8 32.5H2.5Z"
          fill={fillColor}
        />
        <path
          d="M11.5 32.5L19 3.5H24.5L17 32.5H11.5Z"
          fill={fillColor}
        />
        <path
          d="M20.5 32.5L28 3.5H33.5L26 32.5H20.5Z"
          fill={fillColor}
        />
        <path
          d="M29.5 32.5L37 3.5H41L33.5 32.5H29.5Z"
          fill={fillColor}
        />
      </svg>

      {/* USAA Wordmark */}
      <div className="flex items-baseline leading-none">
        <span
          className={`font-black tracking-wider font-sans ${wordmarkClass}`}
          style={{
            color: fillColor,
            letterSpacing: '0.06em',
            fontWeight: 800
          }}
        >
          USAA
        </span>
        <span
          className="text-[9px] ml-0.5 font-semibold"
          style={{ color: fillColor }}
        >
          ®
        </span>
      </div>
    </div>
  );
};
