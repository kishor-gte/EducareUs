import React from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  theme?: 'light' | 'dark';
  className?: string;
}

/**
 * Consistent editorial section heading used across the EducareUs homepage.
 */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  theme = 'light',
  className = '',
}: SectionHeadingProps) {
  const isCenter = align === 'center';
  const isDark = theme === 'dark';

  return (
    <div
      className={`${isCenter ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'} ${className}`}
    >
      {eyebrow && (
        <p
          className={`text-xs font-semibold uppercase tracking-[0.14em] mb-2.5 ${
            isDark ? 'text-teal-300' : 'text-[var(--color-secondary)]'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`font-[family-name:var(--font-heading)] text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15] ${
          isDark ? 'text-white' : 'text-[var(--color-text)]'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`mt-3 text-base sm:text-lg leading-relaxed ${
            isDark ? 'text-slate-300' : 'text-[var(--color-text-secondary)]'
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
