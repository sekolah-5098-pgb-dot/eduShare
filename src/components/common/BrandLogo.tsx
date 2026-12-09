import React, { useState } from 'react';
import { SCHOOL_LOGO_URL, APP_NAME } from '../../constants/appConfig';

interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = 'w-9 h-9' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`${className} rounded-lg bg-teal-500 flex items-center justify-center font-extrabold text-xs text-navy-950 shrink-0 tracking-tight`}
      >
        MMI
      </div>
    );
  }

  return (
    <img
      src={SCHOOL_LOGO_URL}
      alt={`Logo ${APP_NAME}`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
}
