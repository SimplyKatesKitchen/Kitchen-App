import React, { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import { useResolvedMediaSrc } from '../context/AppDataContext';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  eager = false,
}) => {
  const [failed, setFailed] = useState(false);
  const resolved = useResolvedMediaSrc(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FDF3F5] text-[#C91852]/70 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="w-7 h-7 mb-2 stroke-[1.5]" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#625A5C]">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
    />
  );
};
