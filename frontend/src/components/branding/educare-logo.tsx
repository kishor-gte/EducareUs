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
  size = 38,
  className = '',
  showText = true,
  darkSurface = false,
  priority = false,
}: EducareLogoProps) {
  return (
    <span className={`inline-flex flex-col items-start justify-center shrink-0 ${className}`}>
      <Image
        src="/images/branding/educareus-logo.jpg"
        alt="EducareUs"
        width={Math.round(size * 3.4)}
        height={size}
        quality={100}
        priority={priority}
        className={`w-auto object-contain shrink-0 ${
          darkSurface ? 'rounded-md' : 'mix-blend-multiply'
        }`}
        style={{ height: size }}
      />
      {showText && (
        <span
          className={`mt-0.5 text-[8.5px] sm:text-[10.5px] font-medium tracking-[0.04em] leading-none whitespace-nowrap ${
            darkSurface ? 'text-[#D5E1EC]' : 'text-[#102445]'
          }`}
        >
          Explore · Guidance · Admission
        </span>
      )}
    </span>
  );
}
