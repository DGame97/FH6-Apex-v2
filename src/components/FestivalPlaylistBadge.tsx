import React from 'react';
import { Car } from '../data/cars';
import { getFestivalPlaylistBadgeStatus } from '../services/festivalPlaylistService';

interface FestivalPlaylistBadgeProps {
  car: Car;
  variant?: 'hero' | 'thumbnail';
  className?: string;
  /** Optional clock override for deterministic schedule rendering and tests. */
  now?: Date;
}

export const FestivalPlaylistBadge: React.FC<FestivalPlaylistBadgeProps> = ({
  car,
  variant = 'hero',
  className = '',
  now,
}) => {
  const rawObtain = car.obtain || '';
  const match = rawObtain.match(/Festival Playlist\s*\((.*?)\)/i);
  const seasonLabel = match
    ? match[1].replace('•', '·').toUpperCase()
    : car.festivalPlaylistSeries
    ? `SERIES ${car.festivalPlaylistSeries}`
    : 'REWARD';

  const playlistStatus = car.festivalPlaylistSeries
    ? getFestivalPlaylistBadgeStatus(car, now)
    : undefined;
  const isPast = playlistStatus === 'PAST';
  const isLive = playlistStatus === 'LIVE';
  const isInactive = isPast || playlistStatus === undefined;
  const statusTitle =
    playlistStatus === 'LIVE'
      ? 'Reward is live now'
      : playlistStatus === 'UPCOMING'
      ? 'Reward is upcoming'
      : playlistStatus === 'PAST'
      ? 'Reward period has ended'
      : 'Schedule status unavailable';

  const isThumbnail = variant === 'thumbnail';
  const baseClasses = isThumbnail
    ? 'absolute top-1 right-1 px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider shadow-sm z-10 pointer-events-none border inline-flex items-center gap-1'
    : 'inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded-[2px] border shadow-sm shrink-0 truncate max-w-[260px]';
  const statusClasses = isInactive
    ? isThumbnail
      ? 'bg-zinc-800/95 text-zinc-400 border-zinc-500'
      : 'bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'
    : isThumbnail
    ? 'bg-black/90 text-[#D4FF00] border-[#FF006E]'
    : 'bg-black/95 text-[#D4FF00] border-[#FF006E] shadow-[0_0_8px_rgba(255,0,110,0.4)]';

  const badgeLabel = isThumbnail
    ? `S${car.festivalPlaylistSeries ?? ''} PLAYLIST`
    : `PLAYLIST · ${seasonLabel}`;

  return (
    <span
      data-testid={
        isThumbnail
          ? `festival-playlist-badge-${car.id}`
          : 'dlc-badge-festival-playlist'
      }
      className={`${baseClasses} ${statusClasses} ${isLive ? 'playlist-live-border' : ''} ${className}`}
      title={`Official Forza Horizon 6 Festival Playlist Reward: ${rawObtain || `Series ${car.festivalPlaylistSeries}`} · ${statusTitle}`}
    >
      <span
        className={`${isInactive ? 'text-zinc-500' : 'text-[#FF006E]'} ${isLive ? 'animate-pulse motion-reduce:animate-none' : ''}`}
      >
        ★
      </span>
      <span>
        {badgeLabel}
        {isLive ? ' · LIVE' : ''}
      </span>
    </span>
  );
};
