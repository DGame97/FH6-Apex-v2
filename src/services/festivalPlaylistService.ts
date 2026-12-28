import {
  Car,
  Drivetrain,
  INITIAL_CARS,
  PIClass,
  computeFallbackTelemetry,
  deriveCarConversions,
  extractManufacturer,
  generateCarId,
} from '../data/cars';
import {
  FH6_FESTIVAL_PLAYLISTS,
  SeasonType,
  SeasonalCarReward,
  getCurrentActivePlaylist,
} from '../data/festivalPlaylists';
import { fetchCarSpecsFromForzaWiki, mergeWikiSpecsIntoCar } from './forzaWikiApi';

export type Season = 'Summer' | 'Autumn' | 'Winter' | 'Spring' | 'Series';

export interface FestivalRewardEntry {
  id: string;
  carName: string;
  year: number;
  series: string;
  seriesNumber: number;
  seriesTitle: string;
  season: Season;
  unlockUtc: string; // ISO UTC string anchored to Thursday 14:30:00Z
  points: number;
  isNewToHorizon: boolean;
  category: string;
  piClass: PIClass;
  pi: string;
  country: string;
  drivetrain: Drivetrain;
  engine: string;
  powerHp: number;
  torqueNm: number;
  weightKg: number;
  frontWeightPct?: number;
  transmission?: string;
  sp: number;
  ha: number;
  ac: number;
  la: number;
  br: number;
  of: number;
  value: string;
  rarity: string;
}

interface RewardSpecOverride {
  piClass: PIClass;
  pi: string;
  country: string;
  drivetrain: Drivetrain;
  engine: string;
  powerHp: number;
  torqueNm: number;
  weightKg: number;
  frontWeightPct?: number;
  transmission?: string;
  sp: number;
  ha: number;
  ac: number;
  la: number;
  br: number;
  of: number;
  value: string;
  rarity: string;
}

const REWARD_SPEC_OVERRIDES: Record<string, RewardSpecOverride> = {
  // Series 7 (City Life) — Cars not present in base INITIAL_ROSTER_RAW
  'honda-s660-alpha-2016': {
    piClass: 'D',
    pi: 'D 292',
    country: 'Japan',
    drivetrain: 'RWD',
    engine: '0.66L Turbocharged I3 (S07A)',
    powerHp: 63,
    torqueNm: 104,
    weightKg: 830,
    frontWeightPct: 45,
    transmission: '6-Speed Manual',
    sp: 4.1,
    ha: 5.0,
    ac: 3.6,
    la: 3.4,
    br: 3.8,
    of: 4.6,
    value: '30,000 CR',
    rarity: 'HARD TO FIND',
  },
  'citroen-ami-2025': {
    piClass: 'D',
    pi: 'D 100',
    country: 'France',
    drivetrain: 'FWD',
    engine: 'Electric Motor',
    powerHp: 8,
    torqueNm: 40,
    weightKg: 485,
    frontWeightPct: 54,
    transmission: '1-Speed Direct Drive',
    sp: 1.5,
    ha: 4.2,
    ac: 1.2,
    la: 1.5,
    br: 2.0,
    of: 3.8,
    value: '25,000 CR',
    rarity: 'HARD TO FIND',
  },
  'alfa-romeo-giulietta-quadrifoglio-verde-2011': {
    piClass: 'C',
    pi: 'C 475',
    country: 'Italy',
    drivetrain: 'FWD',
    engine: '1.75L Turbocharged I4',
    powerHp: 232,
    torqueNm: 340,
    weightKg: 1320,
    frontWeightPct: 60,
    transmission: '6-Speed Manual',
    sp: 5.6,
    ha: 5.2,
    ac: 5.1,
    la: 4.4,
    br: 4.1,
    of: 4.0,
    value: '45,000 CR',
    rarity: 'HARD TO FIND',
  },
  'fiat-panda-1987': {
    piClass: 'D',
    pi: 'D 165',
    country: 'Italy',
    drivetrain: 'FWD',
    engine: '1.0L Naturally-Aspirated I4 (FIRE)',
    powerHp: 45,
    torqueNm: 80,
    weightKg: 710,
    frontWeightPct: 60,
    transmission: '5-Speed Manual',
    sp: 2.8,
    ha: 4.1,
    ac: 2.2,
    la: 2.4,
    br: 2.5,
    of: 5.4,
    value: '20,000 CR',
    rarity: 'HARD TO FIND',
  },
  'hillman-imp-1966': {
    piClass: 'D',
    pi: 'D 195',
    country: 'United Kingdom',
    drivetrain: 'RWD',
    engine: '0.9L Naturally-Aspirated I4',
    powerHp: 39,
    torqueNm: 70,
    weightKg: 705,
    frontWeightPct: 38,
    transmission: '4-Speed Manual',
    sp: 2.9,
    ha: 4.5,
    ac: 2.4,
    la: 2.6,
    br: 2.7,
    of: 4.8,
    value: '30,000 CR',
    rarity: 'HARD TO FIND',
  },

  // Series 8 (Horizon Holidays)
  'mazda-trmnl-racing-rx-7-1993': {
    piClass: 'S1',
    pi: 'S1 845',
    country: 'Japan',
    drivetrain: 'RWD',
    engine: '1.3L Twin-Turbocharged Twin-Rotor (13B-REW)',
    powerHp: 580,
    torqueNm: 540,
    weightKg: 1120,
    frontWeightPct: 50,
    transmission: '6-Speed Sequential',
    sp: 7.4,
    ha: 8.1,
    ac: 7.6,
    la: 6.9,
    br: 7.8,
    of: 3.4,
    value: '250,000 CR',
    rarity: 'HARD TO FIND',
  },
  'datsun-46-v-sport-1600-wtac-1971': {
    piClass: 'S1',
    pi: 'S1 832',
    country: 'Japan',
    drivetrain: 'RWD',
    engine: '2.4L Turbocharged I4',
    powerHp: 560,
    torqueNm: 515,
    weightKg: 980,
    frontWeightPct: 52,
    transmission: '6-Speed Sequential',
    sp: 7.2,
    ha: 8.3,
    ac: 7.5,
    la: 6.8,
    br: 7.7,
    of: 3.2,
    value: '250,000 CR',
    rarity: 'HARD TO FIND',
  },
  'ford-f-150-svt-raptor-2011': {
    piClass: 'C',
    pi: 'C 518',
    country: 'United States',
    drivetrain: 'AWD',
    engine: '6.2L Naturally-Aspirated V8',
    powerHp: 411,
    torqueNm: 588,
    weightKg: 2724,
    frontWeightPct: 58,
    transmission: '6-Speed Automatic',
    sp: 5.1,
    ha: 4.3,
    ac: 5.4,
    la: 6.2,
    br: 3.8,
    of: 8.4,
    value: '55,000 CR',
    rarity: 'HARD TO FIND',
  },
  'toyota-4runner-trd-pro-2025': {
    piClass: 'B',
    pi: 'B 564',
    country: 'Japan',
    drivetrain: 'AWD',
    engine: '2.4L Turbocharged Hybrid I4 (i-FORCE MAX)',
    powerHp: 326,
    torqueNm: 630,
    weightKg: 2470,
    frontWeightPct: 56,
    transmission: '8-Speed Automatic',
    sp: 5.4,
    ha: 4.7,
    ac: 5.8,
    la: 6.4,
    br: 4.2,
    of: 8.6,
    value: '68,000 CR',
    rarity: 'HARD TO FIND',
  },
  'porsche-65-rothsport-racing-911-desert-flyer-1989': {
    piClass: 'A',
    pi: 'A 748',
    country: 'Germany',
    drivetrain: 'AWD',
    engine: '3.8L Naturally-Aspirated Flat-6',
    powerHp: 365,
    torqueNm: 393,
    weightKg: 1340,
    frontWeightPct: 41,
    transmission: '5-Speed Manual',
    sp: 6.4,
    ha: 6.6,
    ac: 7.2,
    la: 7.6,
    br: 5.9,
    of: 8.8,
    value: '350,000 CR',
    rarity: 'HARD TO FIND',
  },

  // Series 9 (Legendary Explorers)
  'subaru-forester-sti-version-2005': {
    piClass: 'B',
    pi: 'B 586',
    country: 'Japan',
    drivetrain: 'AWD',
    engine: '2.5L Turbocharged Flat-4 (EJ255)',
    powerHp: 262,
    torqueNm: 378,
    weightKg: 1500,
    frontWeightPct: 57,
    transmission: '6-Speed Manual',
    sp: 5.9,
    ha: 5.5,
    ac: 6.2,
    la: 6.9,
    br: 4.9,
    of: 7.5,
    value: '55,000 CR',
    rarity: 'HARD TO FIND',
  },
  'renault-4l-export-1968': {
    piClass: 'D',
    pi: 'D 118',
    country: 'France',
    drivetrain: 'FWD',
    engine: '0.85L Naturally-Aspirated I4',
    powerHp: 30,
    torqueNm: 58,
    weightKg: 650,
    frontWeightPct: 58,
    transmission: '4-Speed Manual',
    sp: 2.1,
    ha: 3.9,
    ac: 1.8,
    la: 2.1,
    br: 2.2,
    of: 6.0,
    value: '20,000 CR',
    rarity: 'HARD TO FIND',
  },
  'subaru-outback-wilderness-2024': {
    piClass: 'C',
    pi: 'C 512',
    country: 'Japan',
    drivetrain: 'AWD',
    engine: '2.4L Turbocharged Flat-4 (FA24F)',
    powerHp: 260,
    torqueNm: 376,
    weightKg: 1785,
    frontWeightPct: 57,
    transmission: 'CVT Automatic',
    sp: 5.3,
    ha: 4.9,
    ac: 5.6,
    la: 6.3,
    br: 4.4,
    of: 8.1,
    value: '45,000 CR',
    rarity: 'HARD TO FIND',
  },
  'lexus-gx-550-overtrail-2024': {
    piClass: 'B',
    pi: 'B 558',
    country: 'Japan',
    drivetrain: 'AWD',
    engine: '3.4L Twin-Turbocharged V6 (V35A-FTS)',
    powerHp: 349,
    torqueNm: 650,
    weightKg: 2580,
    frontWeightPct: 55,
    transmission: '10-Speed Automatic',
    sp: 5.4,
    ha: 4.6,
    ac: 5.9,
    la: 6.5,
    br: 4.1,
    of: 8.7,
    value: '75,000 CR',
    rarity: 'HARD TO FIND',
  },
  'land-rover-range-rover-1973': {
    piClass: 'D',
    pi: 'D 345',
    country: 'United Kingdom',
    drivetrain: 'AWD',
    engine: '3.5L Naturally-Aspirated V8 (Rover V8)',
    powerHp: 130,
    torqueNm: 251,
    weightKg: 1760,
    frontWeightPct: 53,
    transmission: '4-Speed Manual',
    sp: 4.1,
    ha: 3.8,
    ac: 4.2,
    la: 4.9,
    br: 3.1,
    of: 8.3,
    value: '55,000 CR',
    rarity: 'HARD TO FIND',
  },
  'toyota-hilux-arctic-trucks-at38-2007': {
    piClass: 'C',
    pi: 'C 492',
    country: 'Japan',
    drivetrain: 'AWD',
    engine: '3.0L Turbocharged Diesel I4 (1KD-FTV)',
    powerHp: 171,
    torqueNm: 343,
    weightKg: 2150,
    frontWeightPct: 55,
    transmission: '5-Speed Manual',
    sp: 4.5,
    ha: 4.1,
    ac: 4.7,
    la: 5.4,
    br: 3.5,
    of: 9.2,
    value: '65,000 CR',
    rarity: 'HARD TO FIND',
  },
};

const SEASON_TITLE_CASE: Record<SeasonType, Exclude<Season, 'Series'>> = {
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
  spring: 'Spring',
};

function findRosterMatchForReward(carName: string, year: number): Car | undefined {
  const lower = carName.toLowerCase().replace(/#/g, '').trim();
  const exactYear = INITIAL_CARS.find(
    (c) => c.name.toLowerCase().replace(/#/g, '').trim() === lower && c.year === year
  );
  if (exactYear) return exactYear;
  return INITIAL_CARS.find((c) => {
    const cLower = c.name.toLowerCase().replace(/#/g, '').trim();
    return (cLower === lower || (c.year === year && (cLower.includes(lower) || lower.includes(cLower))));
  });
}

function normalizeOverrideKey(carName: string, year: number): string {
  const slug = carName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug}-${year}`;
}

function createRewardEntry(
  seriesNumber: number,
  seriesTitle: string,
  season: Season,
  unlockUtc: string,
  reward: SeasonalCarReward
): FestivalRewardEntry {
  const carKey = generateCarId(reward.carName, reward.year);
  const seasonSlug = season.toLowerCase();
  const entryId = `${carKey}-s${seriesNumber}-${seasonSlug}`;

  const override = REWARD_SPEC_OVERRIDES[normalizeOverrideKey(reward.carName, reward.year)];
  const rosterMatch = findRosterMatchForReward(reward.carName, reward.year);

  const spec: RewardSpecOverride = override ?? (rosterMatch
    ? {
        piClass: rosterMatch.piClass,
        pi: rosterMatch.pi,
        country: rosterMatch.country,
        drivetrain: rosterMatch.drivetrain,
        engine: rosterMatch.engine,
        powerHp: rosterMatch.powerHp,
        torqueNm: rosterMatch.torqueNm,
        weightKg: rosterMatch.weightKg,
        frontWeightPct: rosterMatch.frontWeightPct,
        transmission: rosterMatch.transmission,
        sp: rosterMatch.sp,
        ha: rosterMatch.ha,
        ac: rosterMatch.ac,
        la: rosterMatch.la,
        br: rosterMatch.br,
        of: rosterMatch.of,
        value: rosterMatch.value || '250,000 CR',
        rarity: rosterMatch.rarity || 'HARD TO FIND',
      }
    : {
        piClass: 'B',
        pi: 'B 600',
        country: 'Japan',
        drivetrain: 'AWD',
        engine: '2.0L Turbocharged I4',
        powerHp: 280,
        torqueNm: 360,
        weightKg: 1400,
        frontWeightPct: 55,
        transmission: '6-Speed Manual',
        sp: 6.0,
        ha: 5.5,
        ac: 5.8,
        la: 5.5,
        br: 5.0,
        of: 5.5,
        value: '250,000 CR',
        rarity: 'HARD TO FIND',
      });

  return {
    id: entryId,
    carName: reward.carName,
    year: reward.year,
    series: `Series ${seriesNumber}`,
    seriesNumber,
    seriesTitle,
    season,
    unlockUtc,
    points: reward.points,
    isNewToHorizon: reward.isNewToHorizon,
    category: reward.category,
    ...spec,
  };
}

/**
 * Unified Festival Playlist schedule derived directly from FH6_FESTIVAL_PLAYLISTS (Series 1–9).
 * Global reset: Every Thursday at 14:30:00 UTC (15:30 Hungary CET / 16:30 Hungary CEST).
 */
export const FESTIVAL_PLAYLIST_SCHEDULE: FestivalRewardEntry[] = FH6_FESTIVAL_PLAYLISTS.flatMap(
  (series) => {
    const seriesEntries = series.seriesRewards.map((sr) =>
      createRewardEntry(
        series.seriesNumber,
        series.seriesTitle,
        'Series',
        series.startUtc,
        sr
      )
    );

    const seasonalEntries = (Object.keys(series.seasons) as SeasonType[]).flatMap(
      (seasonKey) => {
        const seasonObj = series.seasons[seasonKey];
        return seasonObj.rewards.map((rew) =>
          createRewardEntry(
            series.seriesNumber,
            series.seriesTitle,
            SEASON_TITLE_CASE[seasonKey],
            seasonObj.startUtc,
            rew
          )
        );
      }
    );

    return [...seriesEntries, ...seasonalEntries];
  }
);

/**
 * Checks whether a scheduled Festival Playlist reward car has unlocked
 * based on the current UTC time vs Thursday 14:30 UTC (15:30 Hungary CET / 16:30 CEST).
 */
export function isFestivalCarUnlocked(
  entry: FestivalRewardEntry,
  now: Date = new Date()
): boolean {
  return now.getTime() >= Date.parse(entry.unlockUtc);
}

/**
 * Returns the headline reward car for the currently live Festival Playlist season.
 */
export function getCurrentSeasonHeadlineReward(
  now: Date = new Date()
): FestivalRewardEntry | undefined {
  const { activeSeries, activeSeason, isCurrent } = getCurrentActivePlaylist(now);
  if (!isCurrent) return undefined;

  const headline = activeSeason.rewards[0] || activeSeries.seriesRewards[0];
  if (!headline) return undefined;

  const matched = FESTIVAL_PLAYLIST_SCHEDULE.find(
    (entry) =>
      entry.seriesNumber === activeSeries.seriesNumber &&
      entry.carName.toLowerCase() === headline.carName.toLowerCase() &&
      entry.year === headline.year
  );
  if (matched) return matched;

  return createRewardEntry(
    activeSeries.seriesNumber,
    activeSeries.seriesTitle,
    SEASON_TITLE_CASE[activeSeason.season],
    activeSeason.startUtc,
    headline
  );
}

/**
 * Returns the next upcoming (not yet unlocked) Festival Playlist reward entry, if any.
 */
export function getNextUpcomingReward(
  now: Date = new Date()
): FestivalRewardEntry | undefined {
  return FESTIVAL_PLAYLIST_SCHEDULE
    .filter((entry) => !isFestivalCarUnlocked(entry, now))
    .sort((a, b) => Date.parse(a.unlockUtc) - Date.parse(b.unlockUtc))[0];
}

/**
 * Calculates exact countdown until next Thursday 14:30 UTC
 * (15:30 Hungary CET in winter, 16:30 Hungary CEST in summer).
 */
export function getTimeUntilNextReset(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  formatted: string;
  nextResetUtcIso: string;
} {
  const dayOfWeek = now.getUTCDay(); // 0 = Sun, 4 = Thu
  const daysUntilThursday = (4 - dayOfWeek + 7) % 7;

  const nextThu = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysUntilThursday,
      14,
      30,
      0,
      0
    )
  );

  if (nextThu.getTime() <= now.getTime()) {
    nextThu.setUTCDate(nextThu.getUTCDate() + 7);
  }

  const diffMs = Math.max(0, nextThu.getTime() - now.getTime());
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    days,
    hours,
    minutes,
    formatted: `${days}d ${hours}h ${minutes}m`,
    nextResetUtcIso: nextThu.toISOString(),
  };
}

/**
 * Calculates countdown until a specific reward's unlock UTC timestamp.
 */
export function getCarUnlockCountdown(
  unlockUtc: string,
  now: Date = new Date()
): {
  isUnlocked: boolean;
  days: number;
  hours: number;
  minutes: number;
  formatted: string;
} {
  const diffMs = Date.parse(unlockUtc) - now.getTime();
  if (diffMs <= 0) {
    return { isUnlocked: true, days: 0, hours: 0, minutes: 0, formatted: 'Available Now' };
  }
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return {
    isUnlocked: false,
    days,
    hours,
    minutes,
    formatted: `${days}d ${hours}h ${minutes}m`,
  };
}

/**
 * Formats an ISO UTC unlock date into Hungary local time (Europe/Budapest CET / CEST).
 * Playground Games standard reset: Thursday 14:30 UTC -> 15:30 CET (winter) / 16:30 CEST (summer).
 */
export function formatHungaryTimeLabel(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Budapest',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).formatToParts(d);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value || '';

    const weekday = get('weekday');
    const month = get('month');
    const day = get('day');
    const year = get('year');
    const hour = get('hour');
    const minute = get('minute');
    const rawTz = get('timeZoneName');
    const tzLabel =
      rawTz === 'CEST' || rawTz.includes('+2') || rawTz.includes('+02')
        ? 'CEST'
        : rawTz === 'CET' || rawTz.includes('+1') || rawTz.includes('+01')
        ? 'CET'
        : rawTz || 'CET';

    return `${weekday}, ${month} ${day}, ${year} · ${hour}:${minute} ${tzLabel}`;
  } catch {
    return isoString;
  }
}

export interface ScheduledFestivalCarWithStatus extends FestivalRewardEntry {
  status: 'AVAILABLE_NOW' | 'UPCOMING';
  countdown: string;
  hungaryTimeLabel: string;
}

/**
 * Returns all scheduled Festival Playlist rewards annotated with live status and countdown.
 */
export function getFestivalPlaylistScheduleWithStatus(
  now: Date = new Date()
): ScheduledFestivalCarWithStatus[] {
  return FESTIVAL_PLAYLIST_SCHEDULE.map((entry) => {
    const countdownInfo = getCarUnlockCountdown(entry.unlockUtc, now);
    return {
      ...entry,
      status: countdownInfo.isUnlocked ? 'AVAILABLE_NOW' : 'UPCOMING',
      countdown: countdownInfo.formatted,
      hungaryTimeLabel: formatHungaryTimeLabel(entry.unlockUtc),
    };
  });
}

/**
 * Builds a complete fallback Car object for a Festival Playlist reward entry.
 */
export function buildFallbackFestivalCar(reward: FestivalRewardEntry): Car {
  const make = extractManufacturer(reward.carName);
  const fb = computeFallbackTelemetry(reward.sp, reward.ha);
  const conv = deriveCarConversions({
    name: reward.carName,
    make,
    year: reward.year,
    engine: reward.engine,
    weightKg: reward.weightKg,
    powerHp: reward.powerHp,
    drivetrain: reward.drivetrain,
    piClass: reward.piClass,
  });

  const lower = reward.carName.toLowerCase();
  const enginePosition: 'Front' | 'Mid' | 'Rear' =
    lower.includes('hillman imp') || lower.includes('911')
      ? 'Rear'
      : lower.includes('pantera')
      ? 'Mid'
      : 'Front';

  const seasonLabel =
    reward.season === 'Series'
      ? `Series ${reward.seriesNumber} Overall Reward`
      : `${reward.season.toUpperCase()} — ${reward.series}`;

  return {
    id: generateCarId(reward.carName, reward.year),
    name: reward.carName,
    make,
    year: reward.year,
    obtain: `Festival Playlist (${reward.series} • ${reward.season})`,
    festivalPlaylistSeries: reward.seriesNumber,
    festivalPlaylistSeason: seasonLabel,
    value: reward.value,
    rarity: reward.rarity,
    country: reward.country,
    sp: reward.sp,
    ha: reward.ha,
    ac: reward.ac,
    la: reward.la,
    br: reward.br,
    of: reward.of,
    pi: reward.pi,
    piClass: reward.piClass,
    engine: reward.engine,
    layout: `${enginePosition}-Engined, ${
      reward.drivetrain === 'AWD'
        ? 'All-Wheel Drive'
        : reward.drivetrain === 'FWD'
        ? 'Front-Wheel Drive'
        : 'Rear-Wheel Drive'
    }`,
    enginePosition,
    drivetrain: reward.drivetrain,
    transmission:
      reward.transmission ||
      (reward.engine.includes('Electric') ? '1-Speed Direct Drive' : '5-Speed Manual'),
    weightKg: reward.weightKg,
    frontWeightPct:
      reward.frontWeightPct ??
      (enginePosition === 'Rear' ? 38 : reward.drivetrain === 'FWD' ? 60 : 55),
    powerHp: reward.powerHp,
    stockPowerHp: reward.powerHp,
    torqueNm: reward.torqueNm,
    topSpeedKmh: fb.topSpeedKmh,
    stockTopSpeedKmh: fb.topSpeedKmh,
    latG60: fb.latG60,
    latG120: fb.latG120,
    availableEngines: conv.availableEngines,
    availableDrivetrains: conv.availableDrivetrains,
    availableAspirations: conv.availableAspirations,
    wikiVerified: false,
    isCustom: true,
  };
}

/**
 * Helper to check if a car in the roster belongs to the Festival Playlist schedule or obtain tag.
 */
export function isFestivalPlaylistCar(car: Car, now: Date = new Date()): boolean {
  if (car.festivalPlaylistSeries) return true;
  if (/festival playlist/i.test(car.obtain || '')) return true;
  const lower = car.name.toLowerCase();
  return FESTIVAL_PLAYLIST_SCHEDULE.some(
    (entry) =>
      entry.carName.toLowerCase() === lower &&
      entry.year === car.year &&
      isFestivalCarUnlocked(entry, now)
  );
}


export type FestivalPlaylistBadgeStatus = 'PAST' | 'LIVE' | 'UPCOMING';

/**
 * Resolve a car's stored playlist appearance against the live Festival schedule.
 * Overall Series rewards stay LIVE for the full four-week Series; seasonal rewards
 * are LIVE only during their matching seven-day season window.
 */
export function getFestivalPlaylistBadgeStatus(
  car: Pick<Car, 'name' | 'year' | 'festivalPlaylistSeries' | 'festivalPlaylistSeason'>,
  now: Date = new Date()
): FestivalPlaylistBadgeStatus | undefined {
  if (!car.festivalPlaylistSeries) return undefined;

  const matchingSeriesEntries = FESTIVAL_PLAYLIST_SCHEDULE.filter(
    (entry) =>
      entry.carName.toLowerCase() === car.name.toLowerCase() &&
      entry.year === car.year &&
      entry.seriesNumber === car.festivalPlaylistSeries
  );
  if (matchingSeriesEntries.length === 0) return undefined;

  const seasonLabel = car.festivalPlaylistSeason || '';
  const isOverallReward = /overall reward/i.test(seasonLabel);
  const seasonMatch = seasonLabel.match(/Summer|Autumn|Winter|Spring/i);
  const normalizedSeason = isOverallReward
    ? 'Series'
    : seasonMatch
    ? (seasonMatch[0][0].toUpperCase() + seasonMatch[0].slice(1).toLowerCase()) as Season
    : undefined;

  // Do not guess the season when the stored playlist label is missing or malformed.
  // Falling back to the latest entry can incorrectly mark an unrelated reward as LIVE.
  if (!normalizedSeason) return undefined;

  const entry = matchingSeriesEntries.find(
    (candidate) => candidate.season === normalizedSeason
  );
  if (!entry) return undefined;

  if (now.getTime() < Date.parse(entry.unlockUtc)) return 'UPCOMING';

  const active = getCurrentActivePlaylist(now);
  const isActiveSeries = active.isCurrent && active.activeSeries.seriesNumber === entry.seriesNumber;
  const isActiveSeason =
    entry.season === 'Series' ||
    active.activeSeason.season.toLowerCase() === entry.season.toLowerCase();

  return isActiveSeries && isActiveSeason ? 'LIVE' : 'PAST';
}

/**
 * Automatically checks all scheduled Festival Playlist cars against the current time.
 * Any car whose Thursday 14:30 UTC (15:30 Hungary CET / 16:30 CEST) unlock timestamp has passed
 * is added to the roster (if missing) and synced against Forza Wiki, or has its
 * obtain/series metadata updated if already present in the base roster.
 */
export async function syncFestivalPlaylistCars(
  currentCars: Car[],
  options?: { now?: Date; skipWikiFetch?: boolean }
): Promise<{
  updatedCars: Car[];
  newlyAddedCount: number;
  newlyAddedNames: string[];
  updatedObtainCount: number;
  unlockedCount: number;
}> {
  const now = options?.now ?? new Date();
  const unlockedEntries = FESTIVAL_PLAYLIST_SCHEDULE.filter((entry) =>
    isFestivalCarUnlocked(entry, now)
  );

  // Track the latest unlocked entry per (carName, year) so returning cars resolve to their most recent Series
  const latestUnlockedByCarKey = new Map<string, FestivalRewardEntry>();
  for (const reward of unlockedEntries) {
    const key = `${reward.carName.toLowerCase()}::${reward.year}`;
    const prev = latestUnlockedByCarKey.get(key);
    if (!prev || Date.parse(reward.unlockUtc) >= Date.parse(prev.unlockUtc)) {
      latestUnlockedByCarKey.set(key, reward);
    }
  }

  const nextCars = [...currentCars];
  let newlyAddedCount = 0;
  let updatedObtainCount = 0;
  const newlyAddedNames: string[] = [];

  for (const reward of unlockedEntries) {
    const key = `${reward.carName.toLowerCase()}::${reward.year}`;
    const latestForCar = latestUnlockedByCarKey.get(key) || reward;
    const isLatestForCar = latestForCar.id === reward.id;

    const targetObtain = `Festival Playlist (${reward.series} • ${reward.season})`;
    const cleanTarget = reward.carName.toLowerCase().replace(/#/g, '').trim();
    const seriesNum = reward.seriesNumber;
    const seasonLabel =
      reward.season === 'Series'
        ? `Series ${reward.seriesNumber} Overall Reward`
        : `${reward.season.toUpperCase()} — ${reward.series}`;

    const isNameCandidate = (cName: string) => {
      const cleanC = cName.toLowerCase().replace(/#/g, '').trim();
      if (cleanC === cleanTarget) return true;
      const trimMismatch =
        cleanC.includes('forza edition') !== cleanTarget.includes('forza edition') ||
        cleanC.includes('welcome pack') !== cleanTarget.includes('welcome pack');
      if (trimMismatch) return false;
      return cleanC.includes(cleanTarget) || cleanTarget.includes(cleanC);
    };

    const existingIdx = nextCars.findIndex((c) => {
      if (!isNameCandidate(c.name)) return false;
      const cleanC = c.name.toLowerCase().replace(/#/g, '').trim();
      if (cleanC !== cleanTarget) {
        return c.year === reward.year;
      }
      const hasOtherYearWithSameName = nextCars.some(
        (other) => other.name.toLowerCase().replace(/#/g, '').trim() === cleanTarget && other.year !== c.year
      );
      return hasOtherYearWithSameName ? c.year === reward.year : true;
    });

    if (existingIdx !== -1) {
      if (!isLatestForCar) {
        continue;
      }
      const existing = nextCars[existingIdx];
      const needsUpdate =
        !existing.obtain ||
        !/festival playlist/i.test(existing.obtain) ||
        !existing.obtain.includes('•') ||
        existing.obtain !== targetObtain ||
        existing.festivalPlaylistSeries !== seriesNum ||
        existing.festivalPlaylistSeason !== seasonLabel;

      if (needsUpdate) {
        nextCars[existingIdx] = {
          ...existing,
          obtain: targetObtain,
          festivalPlaylistSeries: seriesNum,
          festivalPlaylistSeason: seasonLabel,
        };
        updatedObtainCount++;
      }
      continue;
    }

    // Car is unlocked and missing from roster -> construct fallback & optionally sync Forza Wiki
    let newCar = buildFallbackFestivalCar(reward);

    if (!options?.skipWikiFetch) {
      try {
        const wikiSpecs = await fetchCarSpecsFromForzaWiki(newCar, false, false);
        if (wikiSpecs) {
          const merged = mergeWikiSpecsIntoCar(newCar, wikiSpecs);
          newCar = {
            ...merged,
            obtain: targetObtain,
            festivalPlaylistSeries: seriesNum,
            festivalPlaylistSeason: seasonLabel,
            rarity: reward.rarity || merged.rarity,
            isCustom: true,
          };
        }
      } catch {
        // Keep complete fallback Car specs if Wiki API is unreachable
      }
    }

    nextCars.push(newCar);
    newlyAddedCount++;
    newlyAddedNames.push(reward.carName);
  }

  return {
    updatedCars: nextCars,
    newlyAddedCount,
    newlyAddedNames,
    updatedObtainCount,
    unlockedCount: unlockedEntries.length,
  };
}
