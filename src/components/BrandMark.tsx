import React from 'react';

interface BrandMarkProps {
  variant?: 'light' | 'dark';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ variant = 'light' }) => {
  const isDark = variant === 'dark';

  return (
    <span className={`brand-lockup ${isDark ? 'brand-lockup--dark' : 'brand-lockup--light'}`}>
      <svg className="brand-lockup__mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        {isDark ? (
          <>
            <rect
              width="36"
              height="36"
              rx="9"
              fill="rgba(255,255,255,0.10)"
              stroke="rgba(255,255,255,0.16)"
            />
            <path
              d="M18 6.5C12.753 6.5 8.5 10.753 8.5 16c0 6.625 9.5 13.5 9.5 13.5s9.5-6.875 9.5-13.5c0-5.247-4.253-9.5-9.5-9.5Z"
              stroke="#38B2C4"
              strokeWidth="2.1"
              fill="rgba(22,125,141,0.18)"
            />
            <path
              d="M13.75 20.5v-4.25a4.25 4.25 0 0 1 8.5 0v4.25"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <circle cx="18" cy="15.75" r="1.4" fill="#38B2C4" />
          </>
        ) : (
          <>
            <rect width="36" height="36" rx="9" fill="#17324D" />
            <path
              d="M18 6.5C12.753 6.5 8.5 10.753 8.5 16c0 6.625 9.5 13.5 9.5 13.5s9.5-6.875 9.5-13.5c0-5.247-4.253-9.5-9.5-9.5Z"
              stroke="#38B2C4"
              strokeWidth="2.1"
              fill="#102537"
            />
            <path
              d="M13.75 20.5v-4.25a4.25 4.25 0 0 1 8.5 0v4.25"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <circle cx="18" cy="15.75" r="1.4" fill="#38B2C4" />
          </>
        )}
      </svg>
      <span className="brand-lockup__wordmark">
        Venue<span>ora</span>
      </span>
    </span>
  );
};
