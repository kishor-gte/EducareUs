'use client';

import React from 'react';
import { User } from 'lucide-react';
import { useAuthenticatedPhoto } from '@/hooks/use-authenticated-photo';

interface AuthenticatedAvatarProps {
  src?: string | null;
  alt: string;
  sizeClass?: string;
  iconClass?: string;
}

export function AuthenticatedAvatar({
  src,
  alt,
  sizeClass = 'h-10 w-10',
  iconClass = 'h-5 w-5 text-[var(--color-primary)]',
}: AuthenticatedAvatarProps) {
  const resolved = useAuthenticatedPhoto(src);

  return (
    <div
      className={`relative ${sizeClass} rounded-full overflow-hidden bg-[var(--color-primary-soft)] flex items-center justify-center shrink-0`}
    >
      {resolved ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolved}
          alt={alt}
          className="h-full w-full object-cover"
        />
      ) : (
        <User className={iconClass} />
      )}
    </div>
  );
}
