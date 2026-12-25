import React from 'react';
import Image from 'next/image';

interface EducareLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  darkSurface?: boolean;
  priority?: boolean;
}

export function EducareLogo({
  size = 44,
  className = '',
  showText = true,
  darkSurface = false,
  priority = false,
}: EducareLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 ${className}`}>
      <Image
        src="/images/branding/educareus-mark.png"
        alt="EducarrUs — Discover · Compare · Guide"
        width={size}
        height={size}
        unoptimized
        priority={priority}
        className="rounded-full object-cover bg-white ring-1.5 ring-[#102445]/20 shadow-xs shrink-0 contrast-105 saturate-110"
        style={{ width: size, height: size }}
      />
      {showText && (
        <span className="flex flex-col justify-center leading-tight whitespace-nowrap">
          <span
            className={`font-[family-name:var(--font-home-heading)] text-xl sm:text-[24px] font-extrabold tracking-[0.04em] leading-[1.15] ${
              darkSurface ? 'text-white' : 'text-[#102445]'
            }`}
          >
            Educarr<span className="text-[#E5B85C]">Us</span>
          </span>
          <span
            className={`mt-0.5 text-[9px] sm:text-[9.5px] font-semibold tracking-[0.04em] leading-none ${
              darkSurface ? 'text-[#FAF6ED]/90' : 'text-[#102445]/85'
            }`}
          >
            Discover · Compare · Guide
          </span>
        </span>
      )}
    </span>
  );
}
