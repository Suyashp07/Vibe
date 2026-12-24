'use client';

import { useState } from 'react';

interface AvatarCircleProps {
  name: string;
  src?: string | null;
  sizeClass?: string;
  borderClass?: string;
  bgClass?: string;
}

function getInitials(name: string): string {
  const parts = (name || 'V').trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

/** Circular avatar with clean image fallback to user initials. */
export function AvatarCircle({
  name,
  src,
  sizeClass = 'w-9 h-9',
  borderClass = 'border-2 border-card',
  bgClass = 'bg-soft-circle',
}: AvatarCircleProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      title={name}
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 ${sizeClass} ${borderClass} ${bgClass}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        <span className="text-xs font-semibold text-ink">{getInitials(name)}</span>
      )}
    </span>
  );
}
