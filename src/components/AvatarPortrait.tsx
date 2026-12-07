import React, { useState } from 'react';
import type { ProfileAvatar } from '../types';

interface AvatarPortraitProps {
  avatar: ProfileAvatar;
  sizeClass?: string;
}

export const AvatarPortrait: React.FC<AvatarPortraitProps> = ({
  avatar,
  sizeClass = 'w-12 h-12',
}) => {
  const [failed, setFailed] = useState(false);

  const initials = avatar.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`${sizeClass} relative overflow-hidden rounded-xl border-2 border-[#d6ad62]/70 bg-[#101b2d] text-[#d6ad62] flex items-center justify-center shrink-0 shadow-sm`}
    >
      {!failed ? (
        <img
          src={avatar.imageUrl}
          alt={avatar.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-display text-sm font-semibold tracking-wide select-none">
          {initials}
        </span>
      )}
    </div>
  );
};
