import React, { useState } from 'react';
import { Club, Player } from '../types/football';
import { PLAYER_PORTRAITS } from '../data/playerPortraits';

interface PlayerAvatarProps {
  player: Player;
  club: Club;
  size?: number;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  club,
  size = 40,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const portraitUrl = PLAYER_PORTRAITS[player.id];

  const isLight =
    club.primaryColor.toUpperCase() === '#F8FAFC' ||
    club.primaryColor.toUpperCase() === '#F1F5F9' ||
    club.primaryColor.toUpperCase() === '#FFFFFF' ||
    club.primaryColor.toUpperCase() === '#FDB913';

  if (portraitUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border border-[#2a3849] bg-[#18202c] ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={portraitUrl}
          alt={`${player.name} portrait`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  // Fallback styled kit-colored portrait silhouette with shirt number
  const textColor = isLight ? '#0f172a' : '#f8fafc';
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#2a3849] flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(155deg, ${club.primaryColor} 0%, ${club.secondaryColor}40 100%)`,
      }}
      aria-label={`${player.name} jersey avatar`}
    >
      <span
        className="font-display font-bold leading-none select-none"
        style={{
          color: textColor,
          fontSize: Math.max(12, Math.round(size * 0.42)),
        }}
      >
        {player.number}
      </span>
    </div>
  );
};
