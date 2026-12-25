import { useState } from 'react';

export function resolveAssetUrl(url: string): string {
  if (!url || (!url.startsWith('/src/assets/') && !url.startsWith('/assets/'))) {
    return url;
  }
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${url.slice(1)}`;
}

interface ArtisanImageProps {
  src: string;
  alt: string;
  className?: string;
  focus?: 'center' | 'top' | 'bottom';
  fallbackTitle?: string;
}

export function ArtisanImage({
  src,
  alt,
  className = '',
  focus = 'center',
  fallbackTitle,
}: ArtisanImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  const objectPosition =
    focus === 'top'
      ? 'object-top'
      : focus === 'bottom'
      ? 'object-bottom'
      : 'object-center';

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-[#ECEAE3] px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="mb-2 h-10 w-10 text-[#66645E]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          <path d="M9 3h6l-1 4c2.2 1.2 3.5 3.6 3.5 6.4 0 3.7-2.4 6.6-5.5 6.6S6.5 17.1 6.5 13.4c0-2.8 1.3-5.2 3.5-6.4L9 3Z" />
          <path d="M7.5 10.5c-1.8.2-3 1.4-2.8 3 .2 1.3 1.2 2.2 2.5 2.4" />
          <path d="M16.5 10.5c1.8.2 3 1.4 2.8 3-.2 1.3-1.2 2.2-2.5 2.4" />
        </svg>
        <span className="text-xs font-medium text-[#66645E]">
          {fallbackTitle || 'Artesanía salvadoreña'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${objectPosition} ${className}`}
    />
  );
}
