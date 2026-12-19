import { useState } from 'react';
import { Building2 } from 'lucide-react';

/**
 * Resilient image component implementing the Zero-Broken-Image fallback policy.
 */
export function MediaImage({ src, alt, className = '', fallbackTitle = 'NexTurn Space' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#1E3A8A] text-white/90 p-6 ${className}`}
      >
        <Building2 className="h-7 w-7 opacity-80 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-center tracking-wide opacity-90">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
