import React from 'react';
import { getInitials } from '../../types/community';

interface CommunityAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CommunityAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-16 w-16 text-lg',
};

export const CommunityAvatar: React.FC<CommunityAvatarProps> = ({
  name,
  avatarUrl,
  size = 'md',
  className = '',
}) => {
  const initials = getInitials(name);
  const sizeCls = SIZE_CLASSES[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Ảnh đại diện'}
        className={`${sizeCls} shrink-0 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} shrink-0 inline-flex items-center justify-center rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-700 dark:text-zinc-200 select-none ${className}`}
    >
      {initials}
    </span>
  );
};
