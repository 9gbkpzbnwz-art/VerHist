import React, { useEffect, useState } from 'react';
import type { ProfileAvatar } from '../types';

interface AvatarPortraitProps {
  avatar: ProfileAvatar;
  sizeClass?: string;
  showAuthenticityCaption?: boolean;
}

export const AvatarPortrait: React.FC<AvatarPortraitProps> = ({
  avatar,
  sizeClass = 'w-12 h-12',
  showAuthenticityCaption = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatar.id, avatar.imageUrl]);

  const initials = avatar.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const frame = (
    <div
      className={`${sizeClass} relative overflow-hidden rounded-xl border-2 border-[#d6ad62]/70 bg-[#101b2d] text-[#d6ad62] flex items-center justify-center shrink-0 shadow-sm`}
    >
      {!failed ? (
        <img
          src={avatar.imageUrl}
          alt={`${avatar.name} (${avatar.authenticityLabel})`}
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

  if (!showAuthenticityCaption) {
    return frame;
  }

  return (
    <figure className="inline-flex flex-col items-center gap-1.5 shrink-0">
      {frame}
      <figcaption className="text-[11px] font-medium text-[#718096] dark:text-[#b4bfd0] text-center leading-tight">
        {avatar.authenticityLabel}
      </figcaption>
    </figure>
  );
};
