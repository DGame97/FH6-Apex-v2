import React from 'react';
import { Car, DLCPack, resolveCarDLCPack } from '../data/cars';
import { getFestivalPlaylistBadgeStatus } from '../services/festivalPlaylistService';

interface DlcBadgeProps {
  car?: Car;
  pack?: DLCPack;
  className?: string;
  /** Optional clock override for deterministic schedule rendering and tests. */
  now?: Date;
}

export const DlcBadge: React.FC<DlcBadgeProps> = ({ car, pack, className = '', now }) => {
  if (car && (/festival playlist/i.test(car.obtain || '') || car.festivalPlaylistSeries)) {
    const rawObtain = car.obtain || '';
    const match = rawObtain.match(/Festival Playlist\s*\((.*?)\)/i);
    const seasonLabel = match
      ? match[1].replace('•', '·').toUpperCase()
      : car.festivalPlaylistSeries
      ? `SERIES ${car.festivalPlaylistSeries}`
      : 'REWARD';
    const playlistStatus = getFestivalPlaylistBadgeStatus(car, now);
    const isPast = playlistStatus === 'PAST';
    const isLive = playlistStatus === 'LIVE';
    const statusTitle =
      playlistStatus === 'LIVE'
        ? 'Reward is live now'
        : playlistStatus === 'UPCOMING'
        ? 'Reward is upcoming'
        : playlistStatus === 'PAST'
        ? 'Reward period has ended'
        : 'Schedule status unavailable';

    return (
      <span
        data-testid="dlc-badge-festival-playlist"
        className={`inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded-[2px] border shadow-sm shrink-0 truncate max-w-[260px] ${
          isPast
            ? 'bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'
            : 'bg-black/95 text-[#D4FF00] border-[#FF006E] shadow-[0_0_8px_rgba(255,0,110,0.4)]'
        } ${isLive ? 'playlist-live-border' : ''} ${className}`}
        title={`Official Forza Horizon 6 Festival Playlist Reward: ${rawObtain || `Series ${car.festivalPlaylistSeries}`} · ${statusTitle}`}
      >
        <span className={isPast ? 'text-zinc-500' : `text-[#FF006E] ${isLive ? 'animate-pulse motion-reduce:animate-none' : ''}`}>★</span>
        <span>PLAYLIST · {seasonLabel}{isLive ? ' · LIVE' : ''}</span>
      </span>
    );
  }

  const resolvedPack = pack || (car ? car.dlcPack || resolveCarDLCPack(car) : undefined);
  if (!resolvedPack) return null;

  let label = resolvedPack.toUpperCase();
  if (resolvedPack === 'Car Pass' && car) {
    const badgeNum = car.carPassBadgeNumber ?? car.carPassWeek;
    if (badgeNum && (car.carPassDateLabel || car.carPassDate)) {
      label = `CAR PASS #${badgeNum} • ${(car.carPassDateLabel || car.carPassDate || '').toUpperCase()}`;
    } else if (badgeNum) {
      label = `CAR PASS #${badgeNum}`;
    } else if (car.carPassDateLabel) {
      label = `CAR PASS • ${car.carPassDateLabel.toUpperCase()}`;
    }
  }

  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-900/90 text-amber-400 border border-amber-500/30 shrink-0 truncate max-w-[240px] ${className}`}
      title={`Official FH6 DLC: ${resolvedPack}`}
    >
      {label}
    </span>
  );
};
