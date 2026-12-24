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
  size = 40,
  className = '',
  showText = true,
  darkSurface = false,
  priority = false,
}: EducareLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 ${className}`}>
      <Image
        src="/images/branding/educareus-logo.jpg"
        alt="EducareUs — Discover · Compare · Get Guidance"
        width={size}
        height={size}
        quality={100}
        priority={priority}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
      {showText && (
        <span className="flex flex-col justify-center leading-tight whitespace-nowrap">
          <span
            className={`font-[family-name:var(--font-home-heading)] text-base sm:text-[19px] font-extrabold tracking-tight leading-none ${
              darkSurface ? 'text-white' : 'text-[#102445]'
            }`}
          >
            Educare<span className="text-[#E5B85C]">Us</span>
          </span>
          <span
            className={`mt-1 text-[11px] sm:text-xs font-semibold tracking-[0.02em] leading-none ${
              darkSurface ? 'text-[#FAF6ED]' : 'text-[#102445]'
            }`}
          >
            Discover · Compare · Get Guidance
          </span>
        </span>
      )}
    </span>
  );
}
