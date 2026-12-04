import React from 'react';

interface BrandLogoProps {
  className?: string;
  title?: string;
}

/**
 * Clean geometric brand mark for English Mastery:
 * Solid Cobalt Blue squircle with crisp minimal open-book monogram.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-8 w-8',
  title = 'English Mastery',
}) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <rect width="40" height="40" rx="10" fill="#2563EB" />
      <path
        d="M9.5 13.5C9.5 12.67 10.17 12 11 12H16.2C18.3 12 20 13.7 20 15.8V28.5C18.7 27.3 16.95 26.7 15.1 26.7H11C10.17 26.7 9.5 26.03 9.5 25.2V13.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M30.5 13.5C30.5 12.67 29.83 12 29 12H23.8C21.7 12 20 13.7 20 15.8V28.5C21.3 27.3 23.05 26.7 24.9 26.7H29C29.83 26.7 30.5 26.03 30.5 25.2V13.5Z"
        fill="#FFFFFF"
        fillOpacity="0.82"
      />
    </svg>
  );
};
