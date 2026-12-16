/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  fallbackSubtitle,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-800 via-teal-950 to-slate-900 flex flex-col items-center justify-center p-4 text-center select-none">
        <div className="w-10 h-10 rounded-2xl bg-teal-500/15 border border-teal-400/25 text-teal-300 flex items-center justify-center mb-2">
          <Compass className="w-5 h-5" />
        </div>
        {fallbackTitle && (
          <div className="font-serif text-sm font-semibold text-white line-clamp-2 max-w-[85%]">
            {fallbackTitle}
          </div>
        )}
        {fallbackSubtitle && (
          <div className="text-[11px] font-mono text-teal-300/80 mt-0.5">
            {fallbackSubtitle}
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setHasError(true)}
    />
  );
};
