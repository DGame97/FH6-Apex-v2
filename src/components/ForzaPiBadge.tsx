import React from 'react';
import { PIClass, extractPIClass, extractPINumber } from '../data/cars';

export const FH6_CLASS_COLORS: Record<
  PIClass,
  { bg: string; border: string; text: string }
> = {
  D: { bg: 'bg-[#2B9FD9]', border: 'border-[#2B9FD9]', text: 'text-white' },
  C: { bg: 'bg-[#E5A910]', border: 'border-[#E5A910]', text: 'text-black' },
  B: { bg: 'bg-[#E86510]', border: 'border-[#E86510]', text: 'text-white' },
  A: { bg: 'bg-[#D92027]', border: 'border-[#D92027]', text: 'text-white' },
  S1: { bg: 'bg-[#7C3AED]', border: 'border-[#7C3AED]', text: 'text-white' },
  S2: { bg: 'bg-[#1D4ED8]', border: 'border-[#1D4ED8]', text: 'text-white' },
  R: { bg: 'bg-[#D81B60]', border: 'border-[#D81B60]', text: 'text-white' },
  X: { bg: 'bg-[#10B981]', border: 'border-[#10B981]', text: 'text-white' },
};

export const FH6_RARITY_COLORS: Record<string, string> = {
  COMMON: 'bg-[#38A169] text-white',
  RARE: 'bg-[#00A8E8] text-white',
  EPIC: 'bg-[#8B5CF6] text-white',
  LEGENDARY: 'bg-[#D97706] text-white',
  'HARD TO FIND': 'bg-[#FF006E] text-white',
  'FORZA EDITION': 'bg-gradient-to-r from-[#FF006E] to-[#A855F7] text-white',
  'BARN FIND': 'bg-[#F97316] text-black',
  'TREASURE CAR': 'bg-[#10B981] text-white',
  TREASURE: 'bg-[#10B981] text-white',
};

export function resolveRarityBannerClass(rarity: string): string {
  const upper = (rarity || 'COMMON').toUpperCase();
  if (upper.includes('FORZA EDITION')) return FH6_RARITY_COLORS['FORZA EDITION'];
  if (upper.includes('HARD TO FIND')) return FH6_RARITY_COLORS['HARD TO FIND'];
  if (upper.includes('LEGENDARY')) return FH6_RARITY_COLORS.LEGENDARY;
  if (upper.includes('EPIC')) return FH6_RARITY_COLORS.EPIC;
  if (upper.includes('RARE')) return FH6_RARITY_COLORS.RARE;
  if (upper.includes('BARN FIND')) return FH6_RARITY_COLORS['BARN FIND'];
  if (upper.includes('TREASURE')) return FH6_RARITY_COLORS['TREASURE CAR'];
  return FH6_RARITY_COLORS.COMMON;
}

interface ForzaPiBadgeProps {
  pi?: string; // e.g. "R 998", "A 700"
  piClass?: PIClass;
  piNumber?: number | string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ForzaPiBadge: React.FC<ForzaPiBadgeProps> = ({
  pi,
  piClass,
  piNumber,
  size = 'md',
  className = '',
}) => {
  const resolvedClass: PIClass = piClass || (pi ? extractPIClass(pi) : 'A');
  const resolvedNumber =
    piNumber !== undefined && piNumber !== null
      ? piNumber
      : pi
      ? extractPINumber(pi)
      : 700;

  const colorConfig = FH6_CLASS_COLORS[resolvedClass] || FH6_CLASS_COLORS.A;

  const sizeClasses =
    size === 'sm'
      ? 'text-[10px] h-5'
      : size === 'lg'
      ? 'text-sm h-7'
      : 'text-xs h-6';

  const padClasses =
    size === 'sm' ? 'px-1.5' : size === 'lg' ? 'px-2.5' : 'px-2';

  return (
    <div
      className={`inline-flex items-stretch rounded-[5px] overflow-hidden border border-black/25 shadow-sm font-mono font-black shrink-0 ${sizeClasses} ${className}`}
    >
      <div
        className={`${colorConfig.bg} ${colorConfig.text} ${padClasses} flex items-center justify-center uppercase tracking-tight`}
      >
        {resolvedClass}
      </div>
      <div
        className={`bg-white text-black ${padClasses} flex items-center justify-center tabular-nums`}
      >
        {resolvedNumber}
      </div>
    </div>
  );
};
