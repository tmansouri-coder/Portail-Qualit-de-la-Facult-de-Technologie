import { useEffect, useState } from 'react';

type CrestSize = 'sm' | 'md' | 'lg';

interface UniversityCrestProps {
  logoUrl: string | null;
  size?: CrestSize;
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<CrestSize, string> = {
  sm: 'h-9 w-9 p-0.5',
  md: 'h-16 w-16 p-1',
  lg: 'h-28 w-28 p-1.5 sm:h-32 sm:w-32',
};

export function UniversityCrest({
  logoUrl,
  size = 'md',
  alt = 'شعار جامعة عمار ثليجي بالأغواط',
  className = '',
}: UniversityCrestProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const showImage = Boolean(logoUrl) && !imgError;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#C49124] bg-white shadow-[0_6px_20px_rgba(10,31,56,0.22)] ring-2 ring-[#C49124]/25 ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={logoUrl!}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <div
          aria-label={alt}
          className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#0F2A4A] to-[#173D6B]"
        >
          <svg
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="h-[72%] w-[72%]"
          >
            <circle
              cx="32"
              cy="32"
              r="26"
              stroke="#C49124"
              strokeWidth="1.8"
              strokeDasharray="3 2"
            />
            <circle cx="32" cy="32" r="19" stroke="#0E7C7E" strokeWidth="1.6" />
            <path
              d="M20 26L32 20L44 26L32 32L20 26Z"
              fill="#C49124"
              fillOpacity="0.92"
            />
            <path
              d="M24 29.5V37.5C24 40 27.5 42.5 32 42.5C36.5 42.5 40 40 40 37.5V29.5"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M44 26V36"
              stroke="#C49124"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
