import React, { useEffect, useState } from 'react';
import { getUserInitials, isSafeAvatarUrl } from '../lib/validation';

interface UserAvatarProps {
  photoUrl?: string | null;
  displayName?: string | null;
  email?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 sm:w-20 sm:h-20 text-xl sm:text-2xl',
  xl: 'w-20 h-20 text-2xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  photoUrl,
  displayName,
  email,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const cleanUrl = (photoUrl || '').trim();
  const canRenderImg = Boolean(cleanUrl) && !imgFailed && isSafeAvatarUrl(cleanUrl);
  const initials = getUserInitials(displayName, email);
  const label = displayName || email || 'Member';

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-[#EBC8D3] bg-[#FDF3F5] text-[#982043] font-semibold select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {canRenderImg ? (
        <img
          src={cleanUrl}
          alt={`${label} profile photo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="leading-none tracking-tight">
          {initials}
        </span>
      )}
    </span>
  );
};
