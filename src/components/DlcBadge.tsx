import React from 'react';
import { Car, DLCPack, resolveCarDLCPack } from '../data/cars';
import { FestivalPlaylistBadge } from './FestivalPlaylistBadge';

interface DlcBadgeProps {
  car?: Car;
  pack?: DLCPack;
  className?: string;
  /** Optional clock override for deterministic schedule rendering and tests. */
  now?: Date;
}

export const DlcBadge: React.FC<DlcBadgeProps> = ({ car, pack, className = '', now }) => {
  if (car && (/festival playlist/i.test(car.obtain || '') || car.festivalPlaylistSeries)) {
    return <FestivalPlaylistBadge car={car} variant="hero" className={className} now={now} />;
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
