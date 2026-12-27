import {
  Car,
  Drivetrain,
  EnginePosition,
  PIClass,
  computeFallbackTelemetry,
  resolveCarDLCPack,
  generateCarId,
  extractPIClass,
  getCarPassInfo,
  CAR_PASS_SCHEDULE,
  CAR_SPECIFIC_CONVERSIONS,
  getOfficialCarConversions,
  deriveCarConversions,
  dedupeEngineSwapsList,
  DEFAULT_AVAILABLE_ENGINES,
  DEFAULT_AVAILABLE_DRIVETRAINS,
  DEFAULT_AVAILABLE_ASPIRATIONS,
} from '../data/cars';

export interface ForzaWikiSpecs {
  pi?: string;
  piClass?: PIClass;
  sp?: number;
  ha?: number;
  ac?: number;
  la?: number;
  br?: number;
  of?: number;
  value?: string;
  rarity?: string;
  country?: string;
  engine?: string;
  layout?: string;
  enginePosition?: EnginePosition;
  drivetrain?: Drivetrain;
  transmission?: string;
  weightKg?: number;
  frontWeightPct?: number;
  powerHp?: number;
  torqueNm?: number;
  imageUrl?: string;
  topSpeedKmh?: number;
  stockTopSpeedKmh?: number;
  latG60?: number;
  latG120?: number;
  availableEngines?: string[];
  availableDrivetrains?: string[];
  availableAspirations?: string[];
  wikiPageTitle?: string;
  wikiVerified: boolean;
  fetchedAt: number;
}

export const WIKI_API_BASE = 'https://forza.fandom.com/api.php';
export const WIKI_CACHE_STORAGE_KEY = 'fh6_forza_wiki_specs_cache_v10_cdn';
export const WIKI_FILE_CDN_CACHE_KEY = 'fh6_wiki_file_cdn_cache_v1';

/**
 * Automatically prunes obsolete localStorage versions from prior builds to prevent
 * hitting the 5 MB browser quota.
 * - Removes any old cars key starting with 'fh6_apex_cars_' that doesn't match currentCarsKey.
 * - Removes any old wiki cache key starting with 'forza_wiki_' or 'fh6_forza_wiki_' that doesn't match WIKI_CACHE_STORAGE_KEY.
 * - NEVER deletes the user's saved tunes / garage setups key!
 */
export function cleanOldStorageKeys(
  currentCarsKey: string = 'fh6_apex_cars_v14_cdn_logos',
  currentTunesKey: string = 'fh6_apex_tunes_v2'
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const storage = window.localStorage;
    const keys: string[] = [];
    if (typeof storage.length === 'number') {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k) keys.push(k);
      }
    }
    for (const k of Object.keys(storage)) {
      if (!keys.includes(k) && typeof (storage as any)[k] !== 'function') {
        keys.push(k);
      }
    }

    for (const key of keys) {
      // Critical: NEVER delete the user's saved garage setups / tunes!
      if (
        key === currentTunesKey ||
        key.startsWith('fh6_apex_tunes_') ||
        key.includes('tune') ||
        key.includes('setup')
      ) {
        continue;
      }
      // Keep lightweight timestamp flags
      if (key === 'fh6_last_carpass_check') {
        continue;
      }

      // Old cars array versions (fh6_apex_cars_v1 ... v10)
      if (key.startsWith('fh6_apex_cars_') && key !== currentCarsKey) {
        storage.removeItem(key);
        continue;
      }

      // Old wiki specs cache versions (fh6_forza_wiki_specs_cache_v1 ... v6)
      if (
        (key.startsWith('forza_wiki_') || key.startsWith('fh6_forza_wiki_')) &&
        key !== WIKI_CACHE_STORAGE_KEY
      ) {
        storage.removeItem(key);
        continue;
      }
    }
  } catch (e) {
    console.warn('Could not clean obsolete localStorage keys:', e);
  }
}

// Hardcoded official overrides for key reference cars (never skip fetching imageUrl or ==Conversions==!)
const HARDCODED_CAR_SPECS: Record<string, Omit<ForzaWikiSpecs, 'fetchedAt'>> = {
  "Ferrari FXX-K Evo 'Welcome Pack'": {
    engine: '6.3L Naturally-Aspirated Hybrid V12 (F140 FE) + HY-KERS',
    layout: 'Mid-Engined, Rear-Wheel Drive',
    enginePosition: 'Mid',
    drivetrain: 'RWD',
    transmission: '7-Speed Transmission',
    weightKg: 1045,
    frontWeightPct: 41,
    powerHp: 1036,
    torqueNm: 899,
    topSpeedKmh: 352.9,
    stockTopSpeedKmh: 352.9,
    latG60: 1.94,
    latG120: 2.8,
    availableEngines: ['Stock Engine'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration', 'Twin Turbo'],
    wikiPageTitle: "Ferrari FXX-K Evo 'Welcome Pack'",
    wikiVerified: true,
  },
  'Mercedes-Benz C 63 AMG Coupé Black Series': {
    engine: '6.2L Naturally-Aspirated V8 (M156)',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    drivetrain: 'RWD',
    transmission: '7-Speed Transmission',
    weightKg: 1710,
    frontWeightPct: 54,
    powerHp: 510,
    torqueNm: 620,
    topSpeedKmh: 300.0,
    stockTopSpeedKmh: 300.0,
    availableEngines: ['Stock Engine', '6.2L V8', '5.2L V10', '6.0L V12 Racing'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Positive-Displacement Supercharger',
      'Centrifugal Supercharger',
    ],
    wikiPageTitle: 'Mercedes-Benz C 63 AMG Coupé Black Series',
    wikiVerified: true,
  },
  'Mercedes-AMG GT Black Series': {
    engine: '4.0L Twin-Turbocharged V8 (M178 LS2)',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    drivetrain: 'RWD',
    transmission: '7-Speed Transmission',
    weightKg: 1540,
    frontWeightPct: 48,
    powerHp: 720,
    torqueNm: 800,
    topSpeedKmh: 325.0,
    stockTopSpeedKmh: 325.0,
    availableEngines: ['Stock Engine', '6.0L V12 Racing', '1.6L V6-T'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
    wikiPageTitle: 'Mercedes-AMG GT Black Series',
    wikiVerified: true,
  },
  "Mercedes-AMG GT Black Series 'Welcome Pack'": {
    engine: '4.0L Twin-Turbocharged V8 (M178 LS2)',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    drivetrain: 'RWD',
    transmission: '7-Speed Transmission',
    weightKg: 1540,
    frontWeightPct: 48,
    powerHp: 720,
    torqueNm: 800,
    topSpeedKmh: 325.0,
    stockTopSpeedKmh: 325.0,
    availableEngines: ['Stock Engine', '6.0L V12 Racing', '1.6L V6-T'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
    wikiPageTitle: "Mercedes-AMG GT Black Series 'Welcome Pack'",
    wikiVerified: true,
  },
  'Mercedes-AMG GT R': {
    engine: '4.0L Twin-Turbocharged V8 (M178)',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    drivetrain: 'RWD',
    transmission: '7-Speed Transmission',
    weightKg: 1570,
    frontWeightPct: 47,
    powerHp: 577,
    torqueNm: 700,
    topSpeedKmh: 310.4,
    stockTopSpeedKmh: 310.4,
    availableEngines: ['Stock Engine', '6.2L V8', '5.2L V10', '6.0L V12 Racing'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
    wikiPageTitle: 'Mercedes-AMG GT R',
    wikiVerified: true,
  },
  'Ford Mustang GTD': {
    pi: 'S1 781',
    piClass: 'S1',
    rarity: 'RARE',
    value: '325,000 CR',
    country: 'United States',
    drivetrain: 'RWD',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    transmission: '8-Speed Transmission',
    engine: '5.2L Supercharged V8',
    powerHp: 815,
    torqueNm: 900,
    weightKg: 1850,
    frontWeightPct: 50,
    imageUrl:
      'https://static.wikia.nocookie.net/forzamotorsport/images/8/89/FH6_Ford_Mustang_GTD.png/revision/latest/scale-to-width-down/600?cb=20261102184634',
    sp: 7.8,
    ha: 7.2,
    ac: 7.4,
    la: 6.8,
    br: 8.5,
    of: 4.6,
    topSpeedKmh: 325.0,
    stockTopSpeedKmh: 325.0,
    wikiPageTitle: 'Ford Mustang GTD',
    wikiVerified: true,
  },
  'Volkswagen Electric Buzz': {
    pi: 'C 420',
    piClass: 'C',
    rarity: 'RARE',
    value: '65,000 CR',
    country: 'Germany',
    drivetrain: 'RWD',
    layout: 'Rear-Engined, Rear-Wheel Drive',
    enginePosition: 'Rear',
    transmission: '1-Speed Direct Drive',
    engine: 'Electric Motor',
    powerHp: 282,
    torqueNm: 560,
    weightKg: 2450,
    frontWeightPct: 48,
    sp: 4.8,
    ha: 4.2,
    ac: 4.5,
    la: 4.1,
    br: 3.8,
    of: 5.2,
    topSpeedKmh: 160.0,
    stockTopSpeedKmh: 160.0,
    wikiPageTitle: 'Volkswagen Electric Buzz',
    wikiVerified: false,
  },
  'Volkswagen ID. Buzz': {
    pi: 'C 420',
    piClass: 'C',
    rarity: 'RARE',
    value: '65,000 CR',
    country: 'Germany',
    drivetrain: 'RWD',
    layout: 'Rear-Engined, Rear-Wheel Drive',
    enginePosition: 'Rear',
    transmission: '1-Speed Direct Drive',
    engine: 'Electric Motor',
    powerHp: 282,
    torqueNm: 560,
    weightKg: 2450,
    frontWeightPct: 48,
    sp: 4.8,
    ha: 4.2,
    ac: 4.5,
    la: 4.1,
    br: 3.8,
    of: 5.2,
    topSpeedKmh: 160.0,
    stockTopSpeedKmh: 160.0,
    wikiPageTitle: 'Volkswagen Electric Buzz',
    wikiVerified: false,
  },
  'Nissan 240RS': {
    pi: 'B 454',
    piClass: 'B',
    rarity: 'RARE',
    value: '120,000 CR',
    country: 'Japan',
    drivetrain: 'RWD',
    layout: 'Front-Engined, Rear-Wheel Drive',
    enginePosition: 'Front',
    transmission: '5-Speed Manual',
    engine: '2.4L Naturally-Aspirated I4 (FJ24)',
    powerHp: 240,
    torqueNm: 235,
    weightKg: 970,
    frontWeightPct: 53,
    sp: 5.6,
    ha: 4.8,
    ac: 4.6,
    la: 3.4,
    br: 3.6,
    of: 6.8,
    topSpeedKmh: 225.0,
    stockTopSpeedKmh: 225.0,
    wikiPageTitle: 'Nissan 240RS',
    wikiVerified: false,
  },
  'Porsche Macan GTS': {
    pi: 'A 647',
    piClass: 'A',
    rarity: 'RARE',
    value: '95,000 CR',
    country: 'Germany',
    drivetrain: 'AWD',
    layout: 'Front-Engined, All-Wheel Drive',
    enginePosition: 'Front',
    transmission: '7-Speed Dual-Clutch',
    engine: '2.9L Twin-Turbo V6',
    powerHp: 434,
    torqueNm: 550,
    weightKg: 1995,
    frontWeightPct: 54,
    sp: 6.8,
    ha: 5.6,
    ac: 7.2,
    la: 8.6,
    br: 5.6,
    of: 6.4,
    topSpeedKmh: 272.0,
    stockTopSpeedKmh: 272.0,
    wikiPageTitle: 'Porsche Macan GTS',
    wikiVerified: false,
  },
  'Volkswagen Rallye Golf': {
    availableEngines: [
      'Stock Engine',
      '2.0L I4 - VVT',
      '1.6L I4 - Turbo Rally',
      '2.0L I4-T',
      '3.2L I6',
      '2.5L I5-T',
      '4.2L V8',
    ],
    availableDrivetrains: ['Stock', 'RWD'],
    availableAspirations: ['Stock Aspiration', 'Single Turbo', 'Centrifugal Supercharger'],
    wikiPageTitle: 'Volkswagen Rallye Golf',
    wikiVerified: true,
  },
};

/**
 * Sanitizes any cached or stored `availableEngines` array that was truncated at a `[[Page|Label]]` pipe
 * or is missing the full 6 swaps on `Volkswagen Rallye Golf`.
 */
export function sanitizeEngineSwapsList(
  engines?: string[],
  carName?: string,
  carYear?: number
): string[] | undefined {
  if (carName && /Volkswagen\s+Rallye\s+Golf/i.test(carName)) {
    const hasBracket = engines?.some((e) => e.includes('[') || e.includes(']'));
    if (!engines || engines.length < 7 || hasBracket) {
      return [
        'Stock Engine',
        '2.0L I4 - VVT',
        '1.6L I4 - Turbo Rally',
        '2.0L I4-T',
        '3.2L I6',
        '2.5L I5-T',
        '4.2L V8',
      ];
    }
  }
  const officialConv = carName ? getOfficialCarConversions(carName, carYear) : undefined;
  if (officialConv?.availableEngines) {
    return dedupeEngineSwapsList(officialConv.availableEngines);
  }
  if (!engines || engines.length === 0) return engines;
  const hasCorruptedEntry = engines.some((e) => e.includes('[') || e.includes(']') || e.includes('{'));
  if (!hasCorruptedEntry) return dedupeEngineSwapsList(engines);

  if (carName && CAR_SPECIFIC_CONVERSIONS[carName]?.availableEngines) {
    return dedupeEngineSwapsList(CAR_SPECIFIC_CONVERSIONS[carName].availableEngines);
  }

  const cleanedList: string[] = ['Stock Engine'];
  for (const raw of engines) {
    const cleaned = raw
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
      .replace(/[\[\]{}]+/g, '')
      .replace(/\s*\(\d+\s*(?:bhp|hp)\)/gi, '')
      .replace(/\s*\([^)]*\)/g, '')
      .trim();
    if (cleaned) cleanedList.push(cleaned);
  }
  return dedupeEngineSwapsList(cleanedList);
}

// In-memory mirror of localStorage cache for instant, non-blocking access
let memoryCache: Record<string, ForzaWikiSpecs> | null = null;

function getCacheStore(): Record<string, ForzaWikiSpecs> {
  if (memoryCache) return memoryCache;
  if (typeof window === 'undefined' || !window.localStorage) {
    memoryCache = {};
    return memoryCache;
  }
  try {
    const raw = window.localStorage.getItem(WIKI_CACHE_STORAGE_KEY);
    const parsed: Record<string, ForzaWikiSpecs> = raw ? JSON.parse(raw) : {};
    for (const [key, spec] of Object.entries(parsed)) {
      if (spec && spec.availableEngines) {
        const isRallyeGolf =
          key.includes('volkswagen-rallye-golf') ||
          /Volkswagen\s+Rallye\s+Golf/i.test(spec.wikiPageTitle || '');
        spec.availableEngines = sanitizeEngineSwapsList(
          spec.availableEngines,
          isRallyeGolf ? 'Volkswagen Rallye Golf' : spec.wikiPageTitle
        );
        if (isRallyeGolf) {
          spec.availableDrivetrains = ['Stock', 'RWD'];
          spec.availableAspirations = [
            'Stock Aspiration',
            'Single Turbo',
            'Centrifugal Supercharger',
          ];
        }
      }
    }
    memoryCache = parsed;
  } catch {
    memoryCache = {};
  }
  return memoryCache!;
}

export function flushWikiCacheToStorage(): void {
  if (!memoryCache || typeof window === 'undefined' || !window.localStorage) return;
  cleanOldStorageKeys();
  try {
    window.localStorage.setItem(WIKI_CACHE_STORAGE_KEY, JSON.stringify(memoryCache));
  } catch (e: any) {
    console.warn('Could not persist Forza Wiki cache to localStorage:', e);
    // If QuotaExceededError, clean old keys again and prune memoryCache to keep top 50 specs
    try {
      cleanOldStorageKeys();
      const entries = Object.entries(memoryCache);
      if (entries.length > 50) {
        const pruned = Object.fromEntries(entries.slice(-50));
        window.localStorage.setItem(WIKI_CACHE_STORAGE_KEY, JSON.stringify(pruned));
      }
    } catch {
      // Graceful degradation: in-memory cache remains functional
    }
  }
}

export function getCachedWikiSpecs(carId: string): ForzaWikiSpecs | undefined {
  const store = getCacheStore();
  return store[carId];
}

export function getAllCachedWikiSpecs(): Record<string, ForzaWikiSpecs> {
  return { ...getCacheStore() };
}

export function setCachedWikiSpecs(
  carId: string,
  specs: ForzaWikiSpecs,
  deferPersist = false
): void {
  const store = getCacheStore();
  store[carId] = specs;
  if (!deferPersist) {
    flushWikiCacheToStorage();
  }
}

/**
 * Normalizes a Fandom / MediaWiki image URL.
 */
export function normalizeWikiImageUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  let cleaned = rawUrl.trim().replace(/&amp;/g, '&');
  if (cleaned.startsWith('//')) {
    cleaned = `https:${cleaned}`;
  }
  if (!cleaned.startsWith('http')) return undefined;
  cleaned = cleaned.replace(/\/scale-to-width-down\/268(?=\?|$)/i, '');
  return cleaned;
}

/**
 * Checks whether a URL is a Special:FilePath redirect URL (which Fandom blocks in browser <img> tags).
 */
export function isSpecialFilePathUrl(url?: string): boolean {
  if (!url) return false;
  return /forza\.fandom\.com\/wiki\/Special:FilePath\//i.test(url);
}

/**
 * Checks whether a Wiki image URL or filename is from an older Forza title (MOT_, FM*, HOR_, FH1..5)
 * rather than FH6.
 */
export function isLegacyNonFh6ImageUrl(urlOrFile?: string): boolean {
  if (!urlOrFile) return false;
  if (/FH6[_%\s]/i.test(urlOrFile)) return false;
  return /(?:^|\/|_)(?:MOT_|FM\d|FM_|HOR_|FH[1-5][_%\s])/i.test(urlOrFile);
}

/**
 * Extracts a canonical `File:...` title from a Special:FilePath URL or bare filename.
 */
export function extractWikiFileTitle(urlOrFile?: string): string | null {
  if (!urlOrFile) return null;
  const trimmed = urlOrFile.trim();
  if (!trimmed) return null;

  const specialMatch = trimmed.match(/Special:FilePath\/([^?#]+)/i);
  if (specialMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(specialMatch[1]).replace(/_/g, ' ').trim();
      return decoded.startsWith('File:') ? decoded : `File:${decoded}`;
    } catch {
      const raw = specialMatch[1].replace(/_/g, ' ').trim();
      return raw.startsWith('File:') ? raw : `File:${raw}`;
    }
  }

  if (/^File:/i.test(trimmed)) {
    return `File:${trimmed.replace(/^File:/i, '').replace(/_/g, ' ').trim()}`;
  }

  if (!trimmed.startsWith('http') && /\.(?:png|jpe?g|webp)$/i.test(trimmed)) {
    return `File:${trimmed.replace(/_/g, ' ').trim()}`;
  }

  return null;
}

/**
 * Builds candidate `File:FH6_...` filenames for a vehicle (year-specific first, then base name).
 */
export function buildFh6FileCandidates(carName: string, year?: number): string[] {
  const base = cleanCarNameForWiki(carName, year)
    .replace(/'/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const candidates: string[] = [];
  if (year) {
    candidates.push(`File:FH6_${base}_${year}.png`);
  }
  candidates.push(`File:FH6_${base}.png`);
  return Array.from(new Set(candidates));
}

// Persistent & in-memory cache mapping normalized `file:...` keys -> CDN URL (`static.wikia.nocookie.net`) or `null`
let fileCdnCache: Map<string, string | null> | null = null;
const pendingFileWaiters = new Map<string, Array<(url: string | null) => void>>();
let pendingFileFlushTimer: ReturnType<typeof setTimeout> | null = null;

function normalizeFileCacheKey(fileTitle: string): string {
  return fileTitle.replace(/^File:/i, '').replace(/_/g, ' ').trim().toLowerCase();
}

function getFileCdnCache(): Map<string, string | null> {
  if (fileCdnCache) return fileCdnCache;
  fileCdnCache = new Map();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(WIKI_FILE_CDN_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === 'string' || v === null) {
              fileCdnCache.set(k, v as string | null);
            }
          }
        }
      }
    } catch {
      // Ignore cache parse error
    }
  }
  return fileCdnCache;
}

function persistFileCdnCache(): void {
  if (!fileCdnCache || typeof window === 'undefined' || !window.localStorage) return;
  try {
    const obj: Record<string, string> = {};
    for (const [k, v] of fileCdnCache.entries()) {
      if (typeof v === 'string') obj[k] = v;
    }
    const entries = Object.entries(obj);
    const trimmed = entries.length > 800 ? Object.fromEntries(entries.slice(-800)) : obj;
    window.localStorage.setItem(WIKI_FILE_CDN_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Batch-resolves an array of `File:...` titles to `https://static.wikia.nocookie.net/...` URLs
 * via `https://forza.fandom.com/api.php?action=query&titles=File:...&prop=imageinfo&iiprop=url&format=json&origin=*`.
 */
export async function resolveWikiFileTitlesBatch(
  fileTitles: string[]
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!fileTitles || fileTitles.length === 0 || typeof fetch === 'undefined') return out;

  const cache = getFileCdnCache();
  const uncached: string[] = [];

  for (const rawTitle of fileTitles) {
    const fileTitle = extractWikiFileTitle(rawTitle) || rawTitle;
    const normKey = normalizeFileCacheKey(fileTitle);
    if (cache.has(normKey)) {
      const cachedVal = cache.get(normKey);
      if (cachedVal) out.set(normKey, cachedVal);
    } else if (!uncached.includes(fileTitle)) {
      uncached.push(fileTitle);
    }
  }

  const CHUNK_SIZE = 45;
  for (let i = 0; i < uncached.length; i += CHUNK_SIZE) {
    const chunk = uncached.slice(i, i + CHUNK_SIZE);
    try {
      const url = `${WIKI_API_BASE}?action=query&titles=${encodeURIComponent(
        chunk.join('|')
      )}&prop=imageinfo&iiprop=url&redirects=1&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();

      const aliasMap = new Map<string, string>();
      for (const norm of data?.query?.normalized || []) {
        if (norm?.from && norm?.to) {
          aliasMap.set(normalizeFileCacheKey(norm.from), normalizeFileCacheKey(norm.to));
        }
      }
      for (const redir of data?.query?.redirects || []) {
        if (redir?.from && redir?.to) {
          aliasMap.set(normalizeFileCacheKey(redir.from), normalizeFileCacheKey(redir.to));
        }
      }

      const resolvedByNorm = new Map<string, string>();
      for (const pageObj of Object.values<any>(data?.query?.pages || {})) {
        if (pageObj?.missing !== undefined) continue;
        const cdnUrl = normalizeWikiImageUrl(pageObj?.imageinfo?.[0]?.url);
        if (cdnUrl && pageObj?.title) {
          resolvedByNorm.set(normalizeFileCacheKey(pageObj.title), cdnUrl);
        }
      }

      for (const requested of chunk) {
        let cur = normalizeFileCacheKey(requested);
        const seen = new Set<string>();
        while (aliasMap.has(cur) && !seen.has(cur)) {
          seen.add(cur);
          cur = aliasMap.get(cur)!;
        }
        const hit = resolvedByNorm.get(cur) || resolvedByNorm.get(normalizeFileCacheKey(requested));
        cache.set(normalizeFileCacheKey(requested), hit || null);
        if (hit) {
          out.set(normalizeFileCacheKey(requested), hit);
        }
      }
    } catch {
      // Ignore network error for chunk
    }
  }

  if (uncached.length > 0) {
    persistFileCdnCache();
  }
  return out;
}

/**
 * Resolves a `Special:FilePath` URL or `File:...` title to a real `static.wikia.nocookie.net` CDN URL,
 * automatically debouncing/batching concurrent calls into MediaWiki `imageinfo` requests.
 * Non-Special:FilePath URLs are returned normalized as-is.
 */
export async function resolveWikiFileToCdnUrl(urlOrFile?: string): Promise<string | null> {
  if (!urlOrFile) return null;
  const normalizedInput = normalizeWikiImageUrl(urlOrFile);
  if (normalizedInput && !isSpecialFilePathUrl(normalizedInput)) {
    return normalizedInput;
  }

  const fileTitle = extractWikiFileTitle(urlOrFile);
  if (!fileTitle) return null;
  const normKey = normalizeFileCacheKey(fileTitle);

  const cache = getFileCdnCache();
  if (cache.has(normKey)) {
    return cache.get(normKey) ?? null;
  }

  return new Promise<string | null>((resolve) => {
    const list = pendingFileWaiters.get(fileTitle) || [];
    list.push(resolve);
    pendingFileWaiters.set(fileTitle, list);

    if (!pendingFileFlushTimer) {
      pendingFileFlushTimer = setTimeout(async () => {
        pendingFileFlushTimer = null;
        const entries = Array.from(pendingFileWaiters.entries());
        pendingFileWaiters.clear();
        if (entries.length === 0) return;

        const batchTitles = entries.map(([t]) => t);
        const resolvedMap = await resolveWikiFileTitlesBatch(batchTitles);
        for (const [title, waiters] of entries) {
          const hit = resolvedMap.get(normalizeFileCacheKey(title)) ?? null;
          waiters.forEach((cb) => cb(hit));
        }
      }, 35);
    }
  });
}

/**
 * Converts a Wiki image filename into a Special:FilePath redirect URL with width=600.
 * NOTE: Never pass Special:FilePath directly to browser <img> tags; resolve via resolveWikiFileToCdnUrl().
 */
export function buildSpecialFilePathUrl(fileName: string): string {
  const cleanFile = fileName.trim().replace(/^File:/i, '').trim();
  return `https://forza.fandom.com/wiki/Special:FilePath/${encodeURIComponent(cleanFile)}?width=600`;
}

/**
 * Constructs a direct Forza Wiki Special:FilePath image identifier for a car name.
 * Strips '#' and apostrophes while preserving race numbers (e.g. "#1" -> "1").
 * NOTE: WikiCarImage resolves Special:FilePath URLs via MediaWiki imageinfo before rendering <img>.
 */
export function getDirectWikiImageUrl(carName: string): string {
  const clean = carName
    .replace(/\s+\b(19|20)\d{2}\b$/, '')
    .replace(/#/g, '')
    .replace(/'/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `https://forza.fandom.com/wiki/Special:FilePath/FH6_${encodeURIComponent(clean)}.png?width=450`;
}

/**
 * Fetches verified thumbnail URLs in batches of up to 25 cars (50 title candidates)
 * using MediaWiki's `action=query&prop=pageimages` endpoint with redirect & normalization resolution.
 * Tries `${cleanName} (${car.year})` BEFORE `${cleanName}` and upgrades legacy MOT_/FM/FH4_/FH5_
 * thumbnails to `FH6_` CDN images when available.
 */
export async function batchFetchCarImages(
  cars: Array<{ id: string; name: string; year: number; wikiPageTitle?: string }>,
  onBatchResolved?: (batchMap: Map<string, string>, done: number, total: number) => void,
  shouldStop?: () => boolean
): Promise<Map<string, string>> {
  const resultMap = new Map<string, string>();
  if (!cars || cars.length === 0) return resultMap;

  const CHUNK_SIZE = 25;
  for (let i = 0; i < cars.length; i += CHUNK_SIZE) {
    if (shouldStop?.()) break;

    const chunk = cars.slice(i, i + CHUNK_SIZE);
    const chunkMap = new Map<string, string>();
    const carCandidates: Array<{
      car: { id: string; name: string; year: number; wikiPageTitle?: string };
      titles: string[];
    }> = [];
    const titleSet = new Set<string>();

    for (const car of chunk) {
      const cleanName = cleanCarNameForWiki(car.name, car.year);
      const candidates = Array.from(
        new Set(
          [
            car.wikiPageTitle?.trim(),
            `${cleanName} (${car.year})`,
            cleanName,
          ].filter((t): t is string => Boolean(t))
        )
      );
      carCandidates.push({ car, titles: candidates });
      for (const title of candidates) {
        if (titleSet.size < 50) {
          titleSet.add(title);
        }
      }
    }

    const titlesParam = Array.from(titleSet).join('|');
    if (titlesParam) {
      try {
        const url = `${WIKI_API_BASE}?action=query&titles=${encodeURIComponent(
          titlesParam
        )}&prop=pageimages&piprop=thumbnail&pithumbsize=1000&redirects=1&format=json&origin=*`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const aliasToFinal = new Map<string, string>();

          for (const norm of data?.query?.normalized || []) {
            if (norm?.from && norm?.to) {
              aliasToFinal.set(norm.from, norm.to);
              aliasToFinal.set(norm.from.replace(/_/g, ' '), norm.to);
            }
          }
          for (const redir of data?.query?.redirects || []) {
            if (redir?.from && redir?.to) {
              aliasToFinal.set(redir.from, redir.to);
              aliasToFinal.set(redir.from.replace(/_/g, ' '), redir.to);
            }
          }

          const titleToImage = new Map<string, string>();
          for (const pageObj of Object.values(data?.query?.pages || {}) as any[]) {
            const pageTitle = pageObj?.title;
            const thumbSource = pageObj?.thumbnail?.source;
            if (pageTitle && thumbSource) {
              const normalizedImg = normalizeWikiImageUrl(thumbSource);
              if (normalizedImg && !isSpecialFilePathUrl(normalizedImg)) {
                titleToImage.set(pageTitle, normalizedImg);
                titleToImage.set(pageTitle.replace(/_/g, ' '), normalizedImg);
              }
            }
          }

          const resolveTitleImage = (candidate: string): string | undefined => {
            let current = candidate;
            const visited = new Set<string>();
            while (aliasToFinal.has(current) && !visited.has(current)) {
              visited.add(current);
              current = aliasToFinal.get(current)!;
            }
            return (
              titleToImage.get(current) ||
              titleToImage.get(current.replace(/_/g, ' '))
            );
          };

          const legacyUpgradeCars: Array<{
            car: { id: string; name: string; year: number; wikiPageTitle?: string };
            fileCandidates: string[];
          }> = [];

          for (const entry of carCandidates) {
            for (const candidate of entry.titles) {
              const matchedUrl = resolveTitleImage(candidate);
              if (matchedUrl) {
                chunkMap.set(entry.car.id, matchedUrl);
                resultMap.set(entry.car.id, matchedUrl);
                if (isLegacyNonFh6ImageUrl(matchedUrl)) {
                  legacyUpgradeCars.push({
                    car: entry.car,
                    fileCandidates: buildFh6FileCandidates(entry.car.name, entry.car.year),
                  });
                }
                break;
              }
            }
          }

          // Upgrade any legacy MOT_/FM/FH4_/FH5_ pageimages thumbnails to verified FH6_ CDN files
          if (legacyUpgradeCars.length > 0) {
            const allUpgradeFiles = Array.from(
              new Set(legacyUpgradeCars.flatMap((item) => item.fileCandidates))
            );
            const fh6CdnMap = await resolveWikiFileTitlesBatch(allUpgradeFiles);
            for (const item of legacyUpgradeCars) {
              for (const fc of item.fileCandidates) {
                const fh6Url = fh6CdnMap.get(normalizeFileCacheKey(fc));
                if (fh6Url) {
                  chunkMap.set(item.car.id, fh6Url);
                  resultMap.set(item.car.id, fh6Url);
                  break;
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn('Batch Wiki image fetch failed for chunk:', err);
      }
    }

    const done = Math.min(i + chunk.length, cars.length);
    onBatchResolved?.(chunkMap, done, cars.length);

    if (i + CHUNK_SIZE < cars.length && !shouldStop?.()) {
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  }

  return resultMap;
}

/**
 * Step A (`pageimages`):
 * Check `query.pages[pageId].thumbnail?.source` or `original?.source`
 * from `action=query&prop=pageimages&piprop=original|thumbnail&pithumbsize=1000`.
 */
export async function fetchPageImageFromWiki(pageTitle: string): Promise<string | undefined> {
  try {
    const url = `${WIKI_API_BASE}?action=query&titles=${encodeURIComponent(
      pageTitle
    )}&prop=pageimages&piprop=original|thumbnail&pithumbsize=1000&format=json&origin=*&redirects=1`;
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages) return undefined;
    for (const pageObj of Object.values(pages) as any[]) {
      const imgSrc: string | undefined =
        pageObj?.thumbnail?.source || pageObj?.original?.source;
      if (imgSrc) {
        return normalizeWikiImageUrl(imgSrc);
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Step B, C, and D Image Extraction from `parse` payload (`text`, `wikitext`, `images`):
 * - Step B (Infobox HTML `<img>`): `.portable-infobox img.pi-image-thumbnail` or `.portable-infobox .pi-image img`
 *   reading `img.getAttribute('data-src') || img.getAttribute('src')`.
 * - Step C (Wikitext `|image=` or `<gallery>`):
 *   - Single image: `/\|\s*image\s*=\s*([^\n|<]+\.(?:png|jpg|jpeg|webp))/i`
 *   - Or first line inside `<gallery>`: `/<gallery[^>]*>[\s\n]*([^\n|]+\.(?:png|jpg|jpeg|webp))/i`
 *   Converted to `https://forza.fandom.com/wiki/Special:FilePath/${encodeURIComponent(fileName.trim().replace(/^File:/i, ''))}?width=600`
 * - Step D (`parse.images` array fallback):
 *   First filename in `parse.images` ending in `.png` or `.jpg` (or `.jpeg`/`.webp`) that does NOT start with
 *   `Icon_`, `Flag_`, `Logo_`, or `Ach-`, converted to `Special:FilePath`.
 */
export function extractImageFromParsePayload(
  html: string,
  wikitext: string = '',
  parseImages: string[] = []
): string | undefined {
  let firstFallbackStepB: string | undefined;

  // Step B: Infobox HTML <img> — scan all infobox images and prefer FH6_ first
  if (typeof DOMParser !== 'undefined' && html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const imgs = Array.from(
        doc.querySelectorAll(
          '.portable-infobox img.pi-image-thumbnail, .portable-infobox .pi-image img, img.pi-image-thumbnail'
        )
      ) as HTMLImageElement[];
      for (const imgEl of imgs) {
        const rawSrc = imgEl.getAttribute('data-src') || imgEl.getAttribute('src') || '';
        const normalized = normalizeWikiImageUrl(rawSrc);
        if (!normalized || normalized.startsWith('data:')) continue;
        if (/FH6[_%\s]/i.test(normalized)) return normalized;
        if (!firstFallbackStepB) firstFallbackStepB = normalized;
      }
    } catch {
      // Fallback to regex below
    }
  }

  if (html) {
    const infoboxMatch = html.match(
      /<aside[^>]*class="[^"]*portable-infobox[^"]*"[\s\S]*?<\/aside>/i
    );
    const targetHtml = infoboxMatch ? infoboxMatch[0] : html;
    const allImgTags = Array.from(targetHtml.matchAll(/<img\b[^>]*>/gi)).map((m) => m[0]);
    for (const imgTag of allImgTags) {
      if (!/pi-image-thumbnail|pi-image/i.test(imgTag) && !/pi-image/i.test(targetHtml)) continue;
      const dataSrcMatch = imgTag.match(/data-src="([^"]+)"/i);
      const srcMatch = imgTag.match(/\bsrc="([^"]+)"/i);
      const rawUrl = dataSrcMatch?.[1] || srcMatch?.[1];
      const normalized = normalizeWikiImageUrl(rawUrl);
      if (normalized && !normalized.startsWith('data:')) {
        if (/FH6[_%\s]/i.test(normalized)) return normalized;
        if (!firstFallbackStepB) firstFallbackStepB = normalized;
      }
    }
  }

  // Step C: Wikitext `|image=` or `<gallery>` — always prefer FH6_ filenames over legacy MOT_/FM/FH4_/FH5_
  let firstFallbackStepC: string | undefined;
  if (wikitext) {
    const fh6NamedParam = wikitext.match(
      /\|\s*(?:image_fh6|fh6_image|fh6)\s*=\s*([^\n|<]+\.(?:png|jpg|jpeg|webp))/i
    );
    if (fh6NamedParam?.[1]) {
      return buildSpecialFilePathUrl(fh6NamedParam[1]);
    }

    const galleryMatch = wikitext.match(/<gallery[^>]*>([\s\S]*?)<\/gallery>/i);
    if (galleryMatch?.[1]) {
      const galleryLines = galleryMatch[1]
        .split('\n')
        .map((line) => line.split('|')[0].trim())
        .filter((line) => /\.(?:png|jpe?g|webp)$/i.test(line));
      const fh6GalleryLine = galleryLines.find((line) => /^FH6[_ ]/i.test(line));
      if (fh6GalleryLine) {
        return buildSpecialFilePathUrl(fh6GalleryLine);
      }
      if (galleryLines[0]) {
        firstFallbackStepC = buildSpecialFilePathUrl(galleryLines[0]);
      }
    }

    const singleImageMatch = wikitext.match(
      /\|\s*image\s*=\s*([^\n|<]+\.(?:png|jpg|jpeg|webp))/i
    );
    if (singleImageMatch?.[1]) {
      if (/^FH6[_ ]/i.test(singleImageMatch[1].trim())) {
        return buildSpecialFilePathUrl(singleImageMatch[1]);
      }
      if (!firstFallbackStepC) {
        firstFallbackStepC = buildSpecialFilePathUrl(singleImageMatch[1]);
      }
    }
  }

  // Step D: `parse.images` array fallback — prioritize FH6_ filenames first
  let firstFallbackStepD: string | undefined;
  if (Array.isArray(parseImages) && parseImages.length > 0) {
    const validImages = parseImages.filter(
      (fileName) =>
        typeof fileName === 'string' &&
        /\.(?:png|jpe?g|webp)$/i.test(fileName) &&
        !/^(?:Icon_|Flag_|Logo_|Ach-)/i.test(fileName)
    );
    const fh6File = validImages.find((f) => /^FH6[_ ]/i.test(f));
    if (fh6File) {
      return buildSpecialFilePathUrl(fh6File);
    }
    const nonLegacy = validImages.find((f) => !isLegacyNonFh6ImageUrl(f));
    if (nonLegacy) {
      firstFallbackStepD = buildSpecialFilePathUrl(nonLegacy);
    } else if (validImages[0]) {
      firstFallbackStepD = buildSpecialFilePathUrl(validImages[0]);
    }
  }

  return firstFallbackStepB || firstFallbackStepC || firstFallbackStepD;
}

/**
 * Strips trailing 4-digit year if present and removes '#' symbols
 * (MediaWiki treats '#' in page= parameter as section fragment).
 */
export function cleanCarNameForWiki(carName: string, year?: number): string {
  const strippedYear = year
    ? carName.replace(new RegExp(`\\s+\\b${year}\\b$`), '')
    : carName.replace(/\s+\b(?:19\d{2}|20(?:0[4-9]|[1-3]\d))\b$/, '');
  return strippedYear
    .replace(/#/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Decode common HTML entities and normalize non-breaking spaces.
 */
function cleanHtmlText(str: string): string {
  return str
    .replace(/&#160;|&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize transmission string (e.g., "7-speed Transmission" -> "7-Speed Transmission").
 */
function normalizeGearboxText(raw: string): string {
  return cleanHtmlText(raw).replace(/\b(\d+)-speed\b/i, '$1-Speed');
}

/**
 * Derive drivetrain (RWD, AWD, FWD) and enginePosition (Front, Mid, Rear) from Layout string.
 */
export function parseLayoutAttributes(layoutText: string): {
  drivetrain?: Drivetrain;
  enginePosition?: EnginePosition;
} {
  const result: { drivetrain?: Drivetrain; enginePosition?: EnginePosition } = {};
  if (/All-Wheel|AWD|Four-Wheel|4WD/i.test(layoutText)) {
    result.drivetrain = 'AWD';
  } else if (/Front-Wheel|FWD/i.test(layoutText)) {
    result.drivetrain = 'FWD';
  } else if (/Rear-Wheel|RWD/i.test(layoutText)) {
    result.drivetrain = 'RWD';
  }

  if (/Mid-Engin/i.test(layoutText)) {
    result.enginePosition = 'Mid';
  } else if (/Rear-Engin/i.test(layoutText)) {
    result.enginePosition = 'Rear';
  } else if (/Front-Engin/i.test(layoutText)) {
    result.enginePosition = 'Front';
  }

  return result;
}

/**
 * Parse Portable Infobox HTML (`parse.text["*"]`), Wikitext (`parse.wikitext["*"]`), and `parse.images`
 * using DOMParser (when available in browser) and exact metric extraction regexes.
 * Automatically computes fallback telemetry from `sp` and `ha` if the Wiki page lacks an FH6 Statistics table.
 */
export function parseForzaWikiContent(
  html: string,
  wikitext: string = '',
  pageTitle?: string,
  fallbackSp?: number,
  fallbackHa?: number,
  parseImages: string[] = []
): ForzaWikiSpecs | null {
  if (!html && !wikitext) return null;

  // Isolate the Portable Infobox HTML (<aside class="portable-infobox">...</aside>)
  const infoboxMatch = html.match(/<aside[^>]*class="[^"]*portable-infobox[^"]*"[\s\S]*?<\/aside>/i);
  const infoboxHtml = infoboxMatch ? infoboxMatch[0] : html;

  let engineDesc: string | undefined;
  let layoutDesc: string | undefined;
  let gearboxDesc: string | undefined;

  // Extract image using Steps B -> C -> D (Step A pageimages is checked and prioritized in fetchCarSpecsFromForzaWiki)
  const imageUrl = extractImageFromParsePayload(html, wikitext, parseImages);

  // 1. Use DOMParser on the HTML when running in browser environment
  if (typeof DOMParser !== 'undefined' && html) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const infoboxEl = doc.querySelector('.portable-infobox') || doc;

      // Check direct [data-source="engine"] if present
      const engineSourceEl = infoboxEl.querySelector('[data-source="engine"]');
      if (engineSourceEl) {
        const clone = engineSourceEl.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
        const txt = cleanHtmlText(clone.textContent || '');
        if (txt && !/\(\d+\s*kW\)/i.test(txt)) {
          engineDesc = txt;
        }
      }

      // Check <section class="pi-item pi-group"> sections by header title
      const sections = infoboxEl.querySelectorAll('section.pi-group, section.pi-item');
      sections.forEach((sec) => {
        const headerEl = sec.querySelector('h2.pi-header, h2');
        const headerTitle = cleanHtmlText(headerEl?.textContent || '').toUpperCase();
        const dataValues = Array.from(sec.querySelectorAll('.pi-data-value'));

        if (headerTitle === 'ENGINE' && dataValues.length > 0) {
          for (const dv of dataValues) {
            const clone = dv.cloneNode(true) as HTMLElement;
            clone.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
            const valText = cleanHtmlText(clone.textContent || '');
            if (
              valText &&
              !/\b(?:bhp|hp)\s*\(\d+\s*kW\)/i.test(valText) &&
              !/\(\d[\d,]*\s*N[·⋅.\-]?m\)/i.test(valText)
            ) {
              if (!engineDesc) {
                engineDesc = valText;
              }
            }
          }
        } else if (headerTitle === 'LAYOUT' && dataValues.length > 0) {
          for (const dv of dataValues) {
            const valText = cleanHtmlText(dv.textContent || '');
            if (/(?:Engined|Wheel Drive|AWD|RWD|FWD)/i.test(valText) && !layoutDesc) {
              layoutDesc = valText;
            } else if (
              /(?:speed|Transmission|Gearbox|Direct Drive|Manual|Automatic)/i.test(valText) &&
              !gearboxDesc
            ) {
              gearboxDesc = normalizeGearboxText(valText);
            }
          }
        }
      });
    } catch (e) {
      console.warn('DOMParser extraction warning:', e);
    }
  }

  // Fallback HTML section extraction when running in Node.js or if DOMParser missed a field
  if (!engineDesc || !layoutDesc || !gearboxDesc) {
    const sectionBlocks = infoboxHtml.split(/<section[^>]*>/i);
    for (const block of sectionBlocks) {
      const headerMatch = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
      const headerTitle = headerMatch
        ? cleanHtmlText(headerMatch[1].replace(/<[^>]+>/g, '')).toUpperCase()
        : '';
      const valueMatches = [
        ...block.matchAll(/<div[^>]*class="[^"]*pi-data-value[^"]*"[^>]*>([\s\S]*?)<\/div>/gi),
      ];

      if (headerTitle === 'ENGINE') {
        for (const vm of valueMatches) {
          const valText = cleanHtmlText(
            vm[1].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')
          );
          if (
            valText &&
            !/\b(?:bhp|hp)\s*\(\d+\s*kW\)/i.test(valText) &&
            !/\(\d[\d,]*\s*N[·⋅.\-]?m\)/i.test(valText) &&
            !engineDesc
          ) {
            engineDesc = valText;
          }
        }
      } else if (headerTitle === 'LAYOUT') {
        for (const vm of valueMatches) {
          const valText = cleanHtmlText(vm[1].replace(/<[^>]+>/g, ' '));
          if (/(?:Engined|Wheel Drive|AWD|RWD|FWD)/i.test(valText) && !layoutDesc) {
            layoutDesc = valText;
          } else if (/(?:speed|Transmission|Gearbox|Direct Drive)/i.test(valText) && !gearboxDesc) {
            gearboxDesc = normalizeGearboxText(valText);
          }
        }
      }
    }
  }

  // Clean text of the Infobox for exact metric regex extraction
  const infoboxCleanText = cleanHtmlText(infoboxHtml.replace(/<[^>]+>/g, ' '));

  // 2. Exact Metric Extraction Rules on Infobox text:
  // Weight (kg): /\((\d[\d,]*)\s*kg\)/i
  const weightMatch = infoboxCleanText.match(/\((\d[\d,]*)\s*kg\)/i);
  const weightKg = weightMatch ? parseInt(weightMatch[1].replace(/,/g, ''), 10) : undefined;

  // Balance (%F): /(\d+)\s*%\s*F\s*\/\s*\d+\s*%\s*R/i or /(\d+)\s*%\s*\/\s*\d+\s*%/i
  const balanceMatch =
    infoboxCleanText.match(/(\d+)\s*%\s*F\s*\/\s*\d+\s*%\s*R/i) ||
    infoboxCleanText.match(/(\d+)\s*%\s*\/\s*\d+\s*%/i);
  let frontWeightPct = balanceMatch ? parseInt(balanceMatch[1], 10) : undefined;
  if (!frontWeightPct && wikitext) {
    const wtFrontMatch = wikitext.match(/\|\s*front\s*=\s*(\d+)/i);
    if (wtFrontMatch) frontWeightPct = parseInt(wtFrontMatch[1], 10);
  }

  // Power (hp): /(\d[\d,]*)\s*(?:bhp|hp)\s*\(\d+\s*kW\)/i
  const powerMatch = infoboxCleanText.match(/(\d[\d,]*)\s*(?:bhp|hp)\s*\(\d+\s*kW\)/i);
  const powerHp = powerMatch ? parseInt(powerMatch[1].replace(/,/g, ''), 10) : undefined;

  // Torque (Nm): /\((\d[\d,]*)\s*N[·⋅.\-]?m\)/i
  const torqueMatch = infoboxCleanText.match(/\((\d[\d,]*)\s*N[·⋅.\-]?m\)/i);
  const torqueNm = torqueMatch ? parseInt(torqueMatch[1].replace(/,/g, ''), 10) : undefined;

  // Layout attributes (drivetrain & enginePosition)
  const layoutAttrs = layoutDesc ? parseLayoutAttributes(layoutDesc) : {};

  // 3. Extract Real PI, Class, Ratings (SP, HA, AC, LA, BR, OF), Value, Rarity, and Country from Wikitext & Statistics HTML
  let parsedPi: string | undefined;
  let parsedPiClass: PIClass | undefined;
  let parsedSp: number | undefined;
  let parsedHa: number | undefined;
  let parsedAc: number | undefined;
  let parsedLa: number | undefined;
  let parsedBr: number | undefined;
  let parsedOf: number | undefined;
  let parsedValue: string | undefined;
  let parsedRarity: string | undefined;
  let parsedCountry: string | undefined;

  const deriveClassFromPiNumber = (num: number): PIClass => {
    if (num <= 400) return 'D';
    if (num <= 500) return 'C';
    if (num <= 600) return 'B';
    if (num <= 700) return 'A';
    if (num <= 800) return 'S1';
    if (num <= 900) return 'S2';
    return 'R';
  };

  if (wikitext) {
    // 3a. Wikitext {{CarStats|fh6|...}} FIRST (supports both positional and named params) so multi-game pages never pick FH4/FM PI over FH6
    const fh6BlockMatch = wikitext.match(/\{\{CarStats\s*\|\s*fh6\s*\|([\s\S]*?)\}\}/i);
    const fh5BlockMatch = wikitext.match(/\{\{CarStats\s*\|\s*fh5\s*\|([\s\S]*?)\}\}/i);
    const carStatsBlock = fh6BlockMatch?.[1] || fh5BlockMatch?.[1];

    if (carStatsBlock) {
      const positionalMatch = carStatsBlock.match(
        /^\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*(\d{3})\b/
      );
      if (positionalMatch) {
        parsedSp = parseFloat(positionalMatch[1]);
        parsedHa = parseFloat(positionalMatch[2]);
        parsedAc = parseFloat(positionalMatch[3]);
        parsedLa = parseFloat(positionalMatch[4]);
        parsedBr = parseFloat(positionalMatch[5]);
        parsedOf = parseFloat(positionalMatch[6]);
        const piNum = parseInt(positionalMatch[7], 10);
        if (!isNaN(piNum)) {
          parsedPiClass = deriveClassFromPiNumber(piNum);
          parsedPi = `${parsedPiClass} ${piNum}`;
        }
      } else {
        const namedPi = carStatsBlock.match(/(?:^|\|)\s*pi\s*=\s*(?:([DCBASRX][12]?)\s*)?(\d{3})\b/i);
        if (namedPi) {
          const piNum = parseInt(namedPi[2], 10);
          if (!isNaN(piNum)) {
            const rawCls = namedPi[1]?.toUpperCase() as PIClass | undefined;
            parsedPiClass = rawCls
              ? ((rawCls === ('X' as any) ? 'R' : rawCls) as PIClass)
              : deriveClassFromPiNumber(piNum);
            parsedPi = `${parsedPiClass} ${piNum}`;
          }
        }
        const readNamedFloat = (key: string): number | undefined => {
          const m = carStatsBlock.match(new RegExp(`(?:^|\\|)\\s*${key}\\s*=\\s*([\\d.]+)`, 'i'));
          if (!m?.[1]) return undefined;
          const v = parseFloat(m[1]);
          return !isNaN(v) && v >= 0 && v <= 10 ? v : undefined;
        };
        parsedSp = readNamedFloat('speed');
        parsedHa = readNamedFloat('handling');
        parsedAc = readNamedFloat('acceleration');
        parsedLa = readNamedFloat('launch');
        parsedBr = readNamedFloat('braking');
        parsedOf = readNamedFloat('offroad');
      }

      const priceMatch = carStatsBlock.match(/(?:^|\|)\s*price\s*=\s*([\d,]+)/i);
      if (priceMatch && priceMatch[1]) {
        parsedValue = `${priceMatch[1]} CR`;
      }
      const tierMatch = carStatsBlock.match(/(?:^|\|)\s*tier\s*=\s*([crelf])\b/i);
      if (tierMatch && tierMatch[1]) {
        const tierMap: Record<string, string> = {
          c: 'COMMON',
          r: 'RARE',
          e: 'EPIC',
          l: 'LEGENDARY',
          f: 'FORZA EDITION',
        };
        parsedRarity = tierMap[tierMatch[1].toLowerCase()];
      }
    }

    // 3b. Wikitext fallback: /(?:pi|class|index)\s*=\s*([DCBASR][12]?)\s*(\d{3})/i or /\{\{PI\|...\}\}/i
    if (!parsedPi) {
      const wtPiMatch =
        wikitext.match(/(?:pi|class|index)\s*=\s*([DCBASRX][12]?)\s*(\d{3})\b/i) ||
        wikitext.match(/\{\{PI\s*\|\s*([DCBASRX][12]?)\s*\|\s*(\d{3})\s*\}\}/i);
      if (wtPiMatch) {
        const cls = wtPiMatch[1].toUpperCase() as PIClass;
        const num = parseInt(wtPiMatch[2], 10);
        parsedPiClass = cls === 'X' ? 'R' : cls;
        parsedPi = `${parsedPiClass} ${num}`;
      } else {
        const wtPiNumOnly = wikitext.match(/(?:pi|class|index)\s*=\s*(\d{3})\b/i);
        if (wtPiNumOnly) {
          const num = parseInt(wtPiNumOnly[1], 10);
          parsedPiClass = deriveClassFromPiNumber(num);
          parsedPi = `${parsedPiClass} ${num}`;
        }
      }
    }

    // 3c. Wikitext country / origin
    const countryMatch = wikitext.match(/\|\s*(?:country|origin)\s*=\s*([^\n|<{}]+)/i);
    if (countryMatch && countryMatch[1]) {
      parsedCountry = stripWikiLinks(countryMatch[1]).trim();
    }
  }

  // 3d. Parse Statistics HTML (<table class="fh6">, #Statistics section, or .pi-badge) for PI, Ratings, Value, Rarity
  if (html) {
    const fh6TableMatch =
      html.match(/<table[^>]*class="[^"]*\bfh6\b[^"]*"[^>]*>([\s\S]*?)<\/table>/i) ||
      html.match(/<table[^>]*class="[^"]*\bfh5\b[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
    const statsHeadingMatch = html.match(
      /id="Statistics"[\s\S]*?(?=<h2[\s>]|$)/i
    );
    const statsTargetHtml = fh6TableMatch
      ? fh6TableMatch[1]
      : statsHeadingMatch
      ? statsHeadingMatch[0]
      : html;

    if (!parsedPi) {
      const piBadgeMatch =
        statsTargetHtml.match(
          /class="[^"]*pi-badge[^"]*"[^>]*>[\s\S]{0,80}?\b(D|C|B|A|S1|S2|R|X)(?:&#160;|&nbsp;|\s+)(\d{3})\b/i
        ) ||
        statsTargetHtml.match(/<b>\s*(D|C|B|A|S1|S2|R|X)(?:&#160;|&nbsp;|\s+)(\d{3})\s*<\/b>/i) ||
        statsTargetHtml.match(/\b(D|C|B|A|S1|S2|R|X)(?:&#160;|&nbsp;|\s+)(\d{3})\b/) ||
        html.match(/<b>\s*(D|C|B|A|S1|S2|R|X)(?:&#160;|&nbsp;|\s+)(\d{3})\s*<\/b>/i);
      if (piBadgeMatch) {
        const cls = piBadgeMatch[1].toUpperCase() as PIClass;
        const num = parseInt(piBadgeMatch[2], 10);
        parsedPiClass = cls === 'X' ? 'R' : cls;
        parsedPi = `${parsedPiClass} ${num}`;
      }
    }

    const extractHtmlStat = (labelPattern: string): number | undefined => {
      const m = statsTargetHtml.match(
        new RegExp(`${labelPattern}[\\s\\S]{0,80}?<b>([\\d.]+)<\\/b>`, 'i')
      );
      if (m && m[1]) {
        const val = parseFloat(m[1]);
        if (!isNaN(val) && val >= 0 && val <= 10) return val;
      }
      return undefined;
    };

    if (parsedSp === undefined) parsedSp = extractHtmlStat('Speed');
    if (parsedHa === undefined) parsedHa = extractHtmlStat('Handling');
    if (parsedAc === undefined) parsedAc = extractHtmlStat('Acceleration');
    if (parsedLa === undefined) parsedLa = extractHtmlStat('Launch');
    if (parsedBr === undefined) parsedBr = extractHtmlStat('Braking');
    if (parsedOf === undefined) parsedOf = extractHtmlStat('Offroad');

    if (!parsedValue) {
      const valMatch = statsTargetHtml.match(
        /Value:<\/b>(?:&#160;|&nbsp;|\s*)([\d,]+)(?:&#160;|&nbsp;|\s*)CR/i
      );
      if (valMatch && valMatch[1]) {
        parsedValue = `${valMatch[1]} CR`;
      }
    }

    if (!parsedRarity) {
      const rarMatch = statsTargetHtml.match(
        /Rarity:<\/b>[\s\S]{0,140}?>(Common|Rare|Epic|Legendary|Forza Edition)</i
      );
      if (rarMatch && rarMatch[1]) {
        parsedRarity = rarMatch[1].toUpperCase();
      }
    }
  }

  // 4. Extended Statistics (Top Speed & Lateral Gs):
  const fullCleanText = cleanHtmlText(html.replace(/<[^>]+>/g, ' '));
  let topSpeedKmh: number | undefined;
  let latG60: number | undefined;
  let latG120: number | undefined;

  // Top Speed in km/h from Statistics section:
  // Primary pattern: /Top Speed:\s*[\d.]+\s*mph\s*\(([\d.]+)\s*km\/h\)/i
  // Secondary pattern: /Top Speed:[^()]*\(([\d.]+)\s*km\/h\)/i or Speed row /\(([\d.]+)\s*km\/h\)/i
  const topSpeedExactMatch =
    fullCleanText.match(/Top Speed:\s*[\d.]+\s*mph\s*\(([\d.]+)\s*km\/h\)/i) ||
    fullCleanText.match(/Top Speed:[^()]*\(([\d.]+)\s*km\/h\)/i) ||
    fullCleanText.match(/Speed:[\s\S]{0,140}?\(([\d.]+)\s*km\/h\)/i);
  if (topSpeedExactMatch) {
    topSpeedKmh = parseFloat(topSpeedExactMatch[1]);
  } else {
    const genericKmhMatch = fullCleanText.match(/\(([\d.]+)\s*km\/h\)/i);
    if (genericKmhMatch) {
      const val = parseFloat(genericKmhMatch[1]);
      if (val > 100 && val < 600) topSpeedKmh = val;
    }
  }

  // Lateral Gs at 60 mph & 120 mph:
  // /60 mph.*?:\s*(\d+\.\d+)\s*g/i and /120 mph.*?:\s*(\d+\.\d+)\s*g/i
  const g60Match = fullCleanText.match(/60 mph[^:]*:\s*(\d+\.\d+)\s*g/i);
  if (g60Match) {
    latG60 = parseFloat(g60Match[1]);
  }
  const g120Match = fullCleanText.match(/120 mph[^:]*:\s*(\d+\.\d+)\s*g/i);
  if (g120Match) {
    latG120 = parseFloat(g120Match[1]);
  }

  // Fallback Telemetry when the Wiki page has an incomplete/blank Statistics section
  const effectiveSp = parsedSp ?? fallbackSp;
  const effectiveHa = parsedHa ?? fallbackHa;
  if (typeof effectiveSp === 'number' && typeof effectiveHa === 'number') {
    const fb = computeFallbackTelemetry(effectiveSp, effectiveHa);
    if (!topSpeedKmh) topSpeedKmh = fb.topSpeedKmh;
    if (!latG60) latG60 = fb.latG60;
    if (!latG120) latG120 = fb.latG120;
  }

  // 5. Parse Official ==Conversions== section (Engine, Drivetrain, Aspiration swaps)
  const conversions = parseWikiConversionsSection(html, wikitext);

  const hasMechanicalData = Boolean(
    parsedPi || weightKg || powerHp || torqueNm || engineDesc || layoutDesc || imageUrl
  );
  if (!hasMechanicalData) {
    return null;
  }

  return {
    pi: parsedPi,
    piClass: parsedPiClass,
    sp: parsedSp,
    ha: parsedHa,
    ac: parsedAc,
    la: parsedLa,
    br: parsedBr,
    of: parsedOf,
    value: parsedValue,
    rarity: parsedRarity,
    country: parsedCountry,
    engine: engineDesc,
    layout: layoutDesc,
    enginePosition: layoutAttrs.enginePosition,
    drivetrain: layoutAttrs.drivetrain,
    transmission: gearboxDesc,
    weightKg,
    frontWeightPct,
    powerHp,
    torqueNm,
    imageUrl,
    topSpeedKmh,
    stockTopSpeedKmh: topSpeedKmh,
    latG60,
    latG120,
    availableEngines: conversions.availableEngines,
    availableDrivetrains: conversions.availableDrivetrains,
    availableAspirations: conversions.availableAspirations,
    wikiPageTitle: pageTitle,
    wikiVerified: true,
    fetchedAt: Date.now(),
  };
}

/**
 * Pre-strips MediaWiki links `[[Page|Label]]` -> `Label` and `[[Page]]` -> `Page`
 * BEFORE parameter or line regexes run, preventing internal `|` pipes inside wiki links
 * from truncating conversion lists!
 */
function preStripWikiLinks(text: string): string {
  return text
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1');
}

/**
 * Strips MediaWiki links `[[Page|Label]]` -> `Label`, removes any stray brackets or templates, and cleans HTML tags.
 */
function stripWikiLinks(raw: string): string {
  return cleanHtmlText(
    preStripWikiLinks(raw)
      .replace(/\{\{[^}]*\}\}/g, ' ')
      .replace(/[\[\]{}]+/g, '')
      .replace(/<[^>]+>/g, ' ')
  );
}

/**
 * Splits a raw conversion list cell by <br>, commas, semicolons, or newlines,
 * strips Wiki links/HTML tags, and returns clean individual swap names.
 */
function splitConversionCell(rawCell: string): string[] {
  const preCleaned = preStripWikiLinks(rawCell)
    .replace(/\{\{(?:ForzaHorizon\d*|FH\d*|ForzaMotorsport\d*|FM\d*)\}\}\s*[-:–—]?\s*/gi, '')
    .replace(/\{\{[^}]*\}\}/g, '');
  return preCleaned
    .split(/(?:<br\s*\/?>|,|;|\n|\u2022|\*)+/i)
    .map((s) => stripWikiLinks(s).trim())
    .filter((s) => Boolean(s) && !/^(?:none|n\/a|-|—)$/i.test(s));
}

/**
 * Extracts row values from `==Conversions==` in Wikitext:
 * 1. FIRST replaces all piped wiki-links `[[Page|Label]]` with `Label` and `[[Page]]` with `Page`
 *    so internal `|` pipes never truncate parameter matching.
 * 2. Extracts from `{{CarConversions|type|...}}` templates (`| fh6 = ...`, `| fh5 = ...`, etc.).
 * 3. Also extracts from bullet/list sections under `Conversion - Engine`, `Conversion - Drivetrain`, or `Conversion - Aspiration`.
 */
function extractFromWikitextCarConversions(wikitext: string, typeKey: 'eng' | 'drive' | 'asp'): string[] {
  if (!wikitext) return [];

  // STEP 1: Strip all [[Page|Label]] and [[Page]] links FIRST before matching parameter pipes!
  const linkCleanWikitext = preStripWikiLinks(wikitext);

  // STEP 2: Check {{CarConversions|type|...}} template block
  const regex = new RegExp(`\\{\\{CarConversions\\s*\\|\\s*${typeKey}([\\s\\S]*?)\\}\\}`, 'i');
  const match = linkCleanWikitext.match(regex);
  if (match && match[1]) {
    const body = match[1];
    const preferredKeys = ['fh6', 'fh5', 'fh4', 'fm23', 'fh3', 'fm7'];
    for (const key of preferredKeys) {
      const lineMatch = body.match(
        new RegExp(`\\|\\s*${key}\\s*=\\s*([^\\n|}]+)`, 'i')
      );
      if (lineMatch && lineMatch[1]) {
        const items = splitConversionCell(lineMatch[1]);
        if (items.length > 0) return items;
      }
    }

    // Fallback: collect all values in template
    const allMatches = Array.from(body.matchAll(/\|\s*[a-z0-9]+\s*=\s*([^\n|}]+)/gi));
    const collected: string[] = [];
    for (const m of allMatches) {
      splitConversionCell(m[1]).forEach((item) => {
        if (!collected.includes(item)) collected.push(item);
      });
    }
    if (collected.length > 0) return collected;
  }

  // STEP 3: Check bullet/heading format (e.g., "* Conversion - Engine\n** {{ForzaHorizon6}} - 2.0L I4 - VVT, 1.6L I4 - Turbo Rally...")
  const labelMap: Record<'eng' | 'drive' | 'asp', string> = {
    eng: 'Conversion\\s*-\\s*Engine',
    drive: 'Conversion\\s*-\\s*Drivetrain',
    asp: 'Conversion\\s*-\\s*Aspiration',
  };
  const sectionRegex = new RegExp(
    `(?:${labelMap[typeKey]})[^\\n]*\\n([\\s\\S]*?)(?=\\n\\s*(?:\\*\\s*Conversion|===|==|\\{\\{CarConversions)|$)`,
    'i'
  );
  const secMatch = linkCleanWikitext.match(sectionRegex);
  if (secMatch && secMatch[1]) {
    const block = secMatch[1];
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const fh6Line = lines.find((l) => /ForzaHorizon6|FH6|Forza Horizon 6/i.test(l));
    const fh5Line = lines.find((l) => /ForzaHorizon5|FH5|Forza Horizon 5/i.test(l));
    const targetLine = fh6Line || fh5Line || lines[0];
    if (targetLine) {
      const cleanedLine = targetLine
        .replace(/^[*#:\s-]+/, '')
        .replace(/\{\{[^}]*\}\}\s*[-:–—]?\s*/g, '');
      const items = splitConversionCell(cleanedLine);
      if (items.length > 0) return items;
    }
  }

  // Also support single-line "* Conversion - Engine: 2.0L I4 - VVT, ..."
  const singleLineRegex = new RegExp(
    `(?:${labelMap[typeKey]})\\s*[-:–—]\\s*([^\\n]+)`,
    'i'
  );
  const singleMatch = linkCleanWikitext.match(singleLineRegex);
  if (singleMatch && singleMatch[1]) {
    const items = splitConversionCell(singleMatch[1]);
    if (items.length > 0) return items;
  }

  return [];
}

/**
 * Extracts row values from an HTML table OR list block under `Conversion - Engine`, `Conversion - Drivetrain`, or `Conversion - Aspiration`,
 * preferring the `ForzaHorizon6` row/item first, then `ForzaHorizon5`, then the main list.
 */
function extractFromHtmlConversionTable(html: string, headerLabel: string): string[] {
  if (!html) return [];
  const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
  let tableMatch: RegExpExecArray | null;

  while ((tableMatch = tableRegex.exec(html)) !== null) {
    const tableHtml = tableMatch[1];
    const precedingContext = html.slice(Math.max(0, tableMatch.index - 350), tableMatch.index);
    if (
      !new RegExp(headerLabel, 'i').test(tableHtml) &&
      !new RegExp(headerLabel, 'i').test(precedingContext)
    ) {
      continue;
    }

    const rows = Array.from(tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)).map((m) => m[1]);
    let fh6Items: string[] = [];
    let fh5Items: string[] = [];
    const fallbackItems: string[] = [];

    for (const row of rows) {
      if (new RegExp(headerLabel, 'i').test(row) && !/<td/i.test(row)) continue;
      const tds = Array.from(row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)).map((m) => m[1]);
      if (tds.length === 1 && !new RegExp(headerLabel, 'i').test(tds[0])) {
        const items = splitConversionCell(tds[0]);
        items.forEach((it) => {
          if (!fallbackItems.includes(it)) fallbackItems.push(it);
        });
        continue;
      }
      if (tds.length < 2) continue;

      const gameCell = tds[0];
      const items = splitConversionCell(tds[1]);

      if (items.length === 0) continue;

      if (/ForzaHorizon6|FH6|Forza Horizon 6/i.test(gameCell)) {
        fh6Items = items;
      } else if (/ForzaHorizon5|FH5|Forza Horizon 5/i.test(gameCell)) {
        fh5Items = items;
      }
      items.forEach((it) => {
        if (!fallbackItems.includes(it)) fallbackItems.push(it);
      });
    }

    if (fh6Items.length > 0) return fh6Items;
    if (fh5Items.length > 0) return fh5Items;
    if (fallbackItems.length > 0) return fallbackItems;
  }

  // Fallback: Parse DOM list items (<ul><li>, <dl><dd>, <p>) under the headerLabel
  const escapedHeader = headerLabel.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  const listBlockRegex = new RegExp(
    `${escapedHeader}[\\s\\S]{0,600}?(?:<ul[^>]*>([\\s\\S]*?)<\\/ul>|<dd[^>]*>([\\s\\S]*?)<\\/dd>|<p[^>]*>([\\s\\S]*?)<\\/p>)`,
    'i'
  );
  const listMatch = html.match(listBlockRegex);
  if (listMatch) {
    const innerHtml = listMatch[1] || listMatch[2] || listMatch[3] || '';
    const liMatches = Array.from(innerHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)).map((m) => m[1]);
    if (liMatches.length > 0) {
      const fh6Li = liMatches.find((li) => /ForzaHorizon6|FH6|Forza Horizon 6/i.test(li));
      const fh5Li = liMatches.find((li) => /ForzaHorizon5|FH5|Forza Horizon 5/i.test(li));
      const targetLi = fh6Li || fh5Li;
      if (targetLi) {
        return splitConversionCell(targetLi.replace(/^[\s\S]*?(?:<\/a>|<\/span>)\s*[-:–—]\s*/i, ''));
      }
      // If each <li> is a conversion item itself or a single comma-separated <li>
      const allLiItems: string[] = [];
      for (const li of liMatches) {
        splitConversionCell(li).forEach((it) => {
          if (!allLiItems.includes(it)) allLiItems.push(it);
        });
      }
      if (allLiItems.length > 0) return allLiItems;
    } else {
      const items = splitConversionCell(innerHtml);
      if (items.length > 0) return items;
    }
  }

  return [];
}

/**
 * Parses the `==Conversions==` section from Forza Wiki HTML (`parse.text["*"]`) and Wikitext (`parse.wikitext["*"]`),
 * returning ONLY the exact `availableEngines`, `availableDrivetrains`, and `availableAspirations` on the car's Wiki page.
 * NEVER appends generic fallback engines or aspirations!
 */
export function parseWikiConversionsSection(
  html: string = '',
  wikitext: string = ''
): {
  availableEngines: string[];
  availableDrivetrains: string[];
  availableAspirations: string[];
} {
  // 1. Engine Swaps — ONLY extract exact engines listed under Conversion - Engine
  const wtEngines = wikitext ? extractFromWikitextCarConversions(wikitext, 'eng') : [];
  const htmlEngines = html ? extractFromHtmlConversionTable(html, 'Conversion - Engine') : [];
  const rawEngines = wtEngines.length >= htmlEngines.length ? wtEngines : htmlEngines;

  const engineSet = new Set<string>(['Stock Engine']);
  for (const eng of rawEngines) {
    // Strip any stray brackets and trailing disambiguator parenthesis e.g. "1.6L I4 - Turbo Rally (300 hp)" -> "1.6L I4 - Turbo Rally"
    const cleaned = preStripWikiLinks(eng)
      .replace(/[\[\]{}]+/g, '')
      .replace(/\s*\(\d+\s*(?:bhp|hp)\)/gi, '')
      .replace(/\s*\([^)]*\)/g, '')
      .trim();
    if (cleaned) engineSet.add(cleaned);
  }

  // 2. Drivetrain Swaps — ONLY extract exact drivetrains listed under Conversion - Drivetrain
  const wtDrives = wikitext ? extractFromWikitextCarConversions(wikitext, 'drive') : [];
  const htmlDrives = html ? extractFromHtmlConversionTable(html, 'Conversion - Drivetrain') : [];
  const rawDrives = wtDrives.length >= htmlDrives.length ? wtDrives : htmlDrives;

  const driveSet = new Set<string>(['Stock']);
  for (const d of rawDrives) {
    if (/AWD|All-Wheel/i.test(d)) driveSet.add('AWD');
    if (/RWD|Rear-Wheel/i.test(d)) driveSet.add('RWD');
    if (/FWD|Front-Wheel/i.test(d)) driveSet.add('FWD');
  }

  // 3. Aspiration Swaps — ONLY extract exact aspirations listed under Conversion - Aspiration
  const wtAsps = wikitext ? extractFromWikitextCarConversions(wikitext, 'asp') : [];
  const htmlAsps = html ? extractFromHtmlConversionTable(html, 'Conversion - Aspiration') : [];
  const rawAsps = wtAsps.length >= htmlAsps.length ? wtAsps : htmlAsps;

  const aspSet = new Set<string>(['Stock Aspiration']);
  for (const a of rawAsps) {
    if (/Centrifugal/i.test(a)) {
      aspSet.add('Centrifugal Supercharger');
    } else if (/Positive-Displacement|Twin-Screw|Roots/i.test(a)) {
      aspSet.add('Positive-Displacement Supercharger');
    } else if (/Twin\s*Turbo|Bi-?Turbo/i.test(a)) {
      aspSet.add('Twin Turbo');
    } else if (/Single\s*Turbo|Turbo/i.test(a)) {
      aspSet.add('Single Turbo');
    }
  }

  return {
    availableEngines: Array.from(engineSet),
    availableDrivetrains: Array.from(driveSet),
    availableAspirations: Array.from(aspSet),
  };
}

/**
 * Checks whether a MediaWiki parse response is a valid single-car page for the target car.
 */
function isValidCarWikiPage(data: any): boolean {
  if (!data || !data.parse || !data.parse.text?.['*']) return false;
  const html: string = data.parse.text['*'];
  const wikitext: string = data.parse.wikitext?.['*'] || '';

  if (
    /\{\{disambig/i.test(wikitext) ||
    /may refer to:/i.test(html) ||
    data.parse.title?.toLowerCase().includes('disambiguation')
  ) {
    return false;
  }

  const hasCarInfobox =
    /\{\{CarInfobox/i.test(wikitext) ||
    (/portable-infobox/i.test(html) && /(?:Engine|Weight|Layout|pi-image)/i.test(html));
  return hasCarInfobox;
}

/**
 * Executes the Multi-Layer Image Extraction fallback chain and ALWAYS resolves any
 * `File:...` / `Special:FilePath` reference to a real `static.wikia.nocookie.net` CDN URL,
 * prioritizing `FH6_` images over legacy `MOT_`/`FM`/`FH4_`/`FH5_` assets.
 */
async function resolveMultiLayerCarImage(
  pageTitle: string | undefined,
  html: string,
  wikitext: string,
  parseImages: string[],
  carName?: string,
  carYear?: number
): Promise<string | undefined> {
  // 1. Inspect parse payload (Steps B/C/D prioritize FH6_ images) and resolve Special:FilePath -> CDN
  const rawParseImage = extractImageFromParsePayload(html, wikitext, parseImages);
  const resolvedParseImage = rawParseImage
    ? (await resolveWikiFileToCdnUrl(rawParseImage)) || undefined
    : undefined;

  if (resolvedParseImage && !isLegacyNonFh6ImageUrl(resolvedParseImage)) {
    return resolvedParseImage;
  }

  // 2. Step A (`pageimages` API)
  let stepAImage: string | undefined;
  if (pageTitle) {
    const rawStepA = await fetchPageImageFromWiki(pageTitle);
    stepAImage = rawStepA && !isSpecialFilePathUrl(rawStepA) ? rawStepA : undefined;
    if (stepAImage && !isLegacyNonFh6ImageUrl(stepAImage)) {
      return stepAImage;
    }
  }

  // 3. Direct FH6_ File: imageinfo probe if only a legacy MOT_/FM/FH4_/FH5_ image or nothing was found
  if (carName) {
    const fh6Candidates = buildFh6FileCandidates(carName, carYear);
    const cdnMap = await resolveWikiFileTitlesBatch(fh6Candidates);
    for (const fc of fh6Candidates) {
      const hit = cdnMap.get(normalizeFileCacheKey(fc));
      if (hit) return hit;
    }
  }

  return stepAImage || resolvedParseImage;
}

/**
 * Fetch live official Forza Horizon 6 specs and thumbnail for a vehicle from the Forza Wiki MediaWiki API.
 * Never skips image fetching on hardcoded or pre-verified cars if `imageUrl` is missing or Special:FilePath!
 */
export async function fetchCarSpecsFromForzaWiki(
  car: Pick<Car, 'id' | 'name' | 'year' | 'sp' | 'ha' | 'imageUrl'> & {
    wikiPageTitle?: string;
    pi?: string;
  },
  forceRefresh = false,
  deferPersist = false
): Promise<ForzaWikiSpecs | null> {
  const cached = getCachedWikiSpecs(car.id);
  const hasUsableCachedImage = Boolean(cached?.imageUrl && !isSpecialFilePathUrl(cached.imageUrl));

  // Only return cached early if not forcing refresh, cached has real CDN imageUrl, AND not stuck on A 700 placeholder
  const isPlaceholderPi = car.pi === 'A 700' && (!cached || !cached.pi || cached.pi === 'A 700');
  if (!forceRefresh && cached && cached.wikiVerified && hasUsableCachedImage && !isPlaceholderPi) {
    return cached;
  }

  const hardcodedOverride =
    HARDCODED_CAR_SPECS[car.name] ||
    (car.wikiPageTitle ? HARDCODED_CAR_SPECS[car.wikiPageTitle] : undefined);
  const cleanCarName = cleanCarNameForWiki(car.name, car.year);
  const candidateTitles = Array.from(
    new Set(
      [
        car.wikiPageTitle,
        hardcodedOverride?.wikiPageTitle,
        `${cleanCarName} (${car.year})`,
        cleanCarName,
      ].filter((t): t is string => Boolean(t && t.trim()))
    )
  );

  try {
    let matchedTitle: string | undefined;
    let matchedHtml = '';
    let matchedWikitext = '';
    let matchedImages: string[] = [];
    let parsedSpecs: ForzaWikiSpecs | null = null;

    // Step 1: Deep link / Direct parse query using candidate page titles ((YEAR) tried before bare name)
    for (const candidateTitle of candidateTitles) {
      const directUrl = `${WIKI_API_BASE}?action=parse&page=${encodeURIComponent(
        candidateTitle
      )}&prop=text|wikitext|images&format=json&origin=*&redirects=1`;
      const directRes = await fetch(directUrl);
      if (directRes.ok) {
        const directData = await directRes.json();
        if (isValidCarWikiPage(directData)) {
          matchedTitle = directData.parse.title;
          matchedHtml = directData.parse.text['*'] || '';
          matchedWikitext = directData.parse.wikitext?.['*'] || '';
          matchedImages = directData.parse.images || [];
          parsedSpecs = parseForzaWikiContent(
            matchedHtml,
            matchedWikitext,
            matchedTitle,
            car.sp,
            car.ha,
            matchedImages
          );
          if (parsedSpecs) break;
        }
      }
    }

    // Step 2: Search fallback via action=query&list=search if direct parse missed
    if (!parsedSpecs) {
      const searchQuery = `${car.name.replace(/#/g, '')} ${car.year}`;
      const searchUrl = `${WIKI_API_BASE}?action=query&list=search&srsearch=${encodeURIComponent(
        searchQuery
      )}&format=json&origin=*`;
      const searchRes = await fetch(searchUrl);
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        const searchResults: Array<{ title: string; pageid: number }> =
          searchData?.query?.search || [];

        if (searchResults.length > 0) {
          const bestHit =
            searchResults.find((r) => r.title.includes(String(car.year))) ||
            searchResults[0];

          const fallbackParseUrl = `${WIKI_API_BASE}?action=parse&page=${encodeURIComponent(
            bestHit.title
          )}&prop=text|wikitext|images&format=json&origin=*&redirects=1`;
          const fallbackRes = await fetch(fallbackParseUrl);
          if (fallbackRes.ok) {
            const fallbackData = await fallbackRes.json();
            if (fallbackData?.parse?.text?.['*']) {
              matchedTitle = fallbackData.parse.title;
              matchedHtml = fallbackData.parse.text['*'] || '';
              matchedWikitext = fallbackData.parse.wikitext?.['*'] || '';
              matchedImages = fallbackData.parse.images || [];
              parsedSpecs = parseForzaWikiContent(
                matchedHtml,
                matchedWikitext,
                matchedTitle,
                car.sp,
                car.ha,
                matchedImages
              );
            }
          }
        }
      }
    }

    // If car matches a hardcoded override, merge its guaranteed specs while still resolving its live CDN imageUrl
    if (hardcodedOverride) {
      const resolvedImage =
        (await resolveMultiLayerCarImage(
          matchedTitle || hardcodedOverride.wikiPageTitle || `${cleanCarName} (${car.year})`,
          matchedHtml,
          matchedWikitext,
          matchedImages,
          car.name,
          car.year
        )) ||
        (hardcodedOverride.imageUrl && !isSpecialFilePathUrl(hardcodedOverride.imageUrl)
          ? hardcodedOverride.imageUrl
          : undefined) ||
        (parsedSpecs?.imageUrl && !isSpecialFilePathUrl(parsedSpecs.imageUrl)
          ? parsedSpecs.imageUrl
          : undefined) ||
        (cached?.imageUrl && !isSpecialFilePathUrl(cached.imageUrl) ? cached.imageUrl : undefined) ||
        (car.imageUrl && !isSpecialFilePathUrl(car.imageUrl) ? car.imageUrl : undefined);

      const finalHardcodedSpecs: ForzaWikiSpecs = {
        ...parsedSpecs,
        ...hardcodedOverride,
        imageUrl: resolvedImage,
        wikiVerified: true,
        fetchedAt: Date.now(),
      };
      setCachedWikiSpecs(car.id, finalHardcodedSpecs, deferPersist);
      return finalHardcodedSpecs;
    }

    if (parsedSpecs) {
      const resolvedImage = await resolveMultiLayerCarImage(
        matchedTitle,
        matchedHtml,
        matchedWikitext,
        matchedImages,
        car.name,
        car.year
      );
      if (resolvedImage) {
        parsedSpecs.imageUrl = resolvedImage;
      } else if (isSpecialFilePathUrl(parsedSpecs.imageUrl)) {
        parsedSpecs.imageUrl = undefined;
      }
      setCachedWikiSpecs(car.id, parsedSpecs, deferPersist);
      return parsedSpecs;
    }
  } catch (err) {
    console.warn(`Forza Wiki fetch failed for ${car.name} (${car.year}):`, err);
  }

  // Fallback for hardcoded override if network failed
  if (hardcodedOverride) {
    const fallbackCdnImage =
      (hardcodedOverride.imageUrl && !isSpecialFilePathUrl(hardcodedOverride.imageUrl)
        ? hardcodedOverride.imageUrl
        : undefined) ||
      (cached?.imageUrl && !isSpecialFilePathUrl(cached.imageUrl) ? cached.imageUrl : undefined) ||
      (car.imageUrl && !isSpecialFilePathUrl(car.imageUrl) ? car.imageUrl : undefined);
    return {
      ...hardcodedOverride,
      imageUrl: fallbackCdnImage,
      fetchedAt: Date.now(),
    };
  }

  return null;
}

/**
 * Merges fetched ForzaWikiSpecs into an existing Car object and guarantees fallback telemetry.
 */
export function mergeWikiSpecsIntoCar(car: Car, specs: ForzaWikiSpecs): Car {
  const resolvedSp = specs.sp ?? car.sp;
  const resolvedHa = specs.ha ?? car.ha;
  const resolvedAc = specs.ac ?? car.ac;
  const resolvedLa = specs.la ?? car.la;
  const resolvedBr = specs.br ?? car.br;
  const resolvedOf = specs.of ?? car.of;
  const fb = computeFallbackTelemetry(resolvedSp, resolvedHa);
  const carSpecific = getOfficialCarConversions(car.name, car.year);

  const resolvedPi =
    specs.pi && specs.pi !== 'A 700'
      ? specs.pi
      : car.pi && car.pi !== 'A 700'
      ? car.pi
      : specs.pi || car.pi;
  const resolvedPiClass =
    specs.piClass || (resolvedPi ? extractPIClass(resolvedPi) : car.piClass);

  const rawResolvedEngines = carSpecific?.availableEngines
    ? carSpecific.availableEngines
    : specs.availableEngines && specs.availableEngines.length > 1
    ? specs.availableEngines
    : car.availableEngines ||
      deriveCarConversions({
        name: car.name,
        make: car.make,
        year: car.year,
        engine: specs.engine || car.engine,
        weightKg: specs.weightKg || car.weightKg,
        powerHp: specs.powerHp || car.powerHp,
        drivetrain: specs.drivetrain || car.drivetrain,
        piClass: resolvedPiClass,
      }).availableEngines;
  const resolvedEngines = sanitizeEngineSwapsList(rawResolvedEngines, car.name, car.year) || rawResolvedEngines;

  const resolvedDrivetrains = carSpecific?.availableDrivetrains
    ? carSpecific.availableDrivetrains
    : specs.availableDrivetrains && specs.availableDrivetrains.length > 1
    ? specs.availableDrivetrains
    : car.availableDrivetrains ||
      deriveCarConversions({
        name: car.name,
        engine: specs.engine || car.engine,
        drivetrain: specs.drivetrain || car.drivetrain,
        piClass: resolvedPiClass,
      }).availableDrivetrains;

  const resolvedAspirations = carSpecific?.availableAspirations
    ? carSpecific.availableAspirations
    : specs.availableAspirations && specs.availableAspirations.length > 1
    ? specs.availableAspirations
    : car.availableAspirations ||
      deriveCarConversions({
        name: car.name,
        engine: specs.engine || car.engine,
        drivetrain: specs.drivetrain || car.drivetrain,
        piClass: resolvedPiClass,
      }).availableAspirations;

  // Never keep the 309.0 km/h placeholder if specs or updated ratings provide a real speed
  const existingStockSpeed =
    car.stockTopSpeedKmh === 309 ? undefined : car.stockTopSpeedKmh ?? car.topSpeedKmh;
  const resolvedStockSpeed =
    specs.stockTopSpeedKmh ??
    specs.topSpeedKmh ??
    existingStockSpeed ??
    fb.topSpeedKmh;

  const resolvedStockHp = specs.powerHp ?? car.stockPowerHp ?? car.powerHp;

  return {
    ...car,
    pi: resolvedPi,
    piClass: resolvedPiClass,
    sp: resolvedSp,
    ha: resolvedHa,
    ac: resolvedAc,
    la: resolvedLa,
    br: resolvedBr,
    of: resolvedOf,
    value:
      specs.value && (car.value === '250,000 CR' || !car.value)
        ? specs.value
        : car.value || specs.value || '250,000 CR',
    rarity: specs.rarity || car.rarity,
    country:
      specs.country && (car.country === 'International' || !car.country)
        ? specs.country
        : car.country || specs.country || 'International',
    dlcPack: car.dlcPack || resolveCarDLCPack(car),
    engine: specs.engine || car.engine,
    layout:
      specs.layout ||
      car.layout ||
      `${specs.enginePosition || car.enginePosition}-Engined, ${
        (specs.drivetrain || car.drivetrain) === 'AWD'
          ? 'All-Wheel Drive'
          : (specs.drivetrain || car.drivetrain) === 'FWD'
          ? 'Front-Wheel Drive'
          : 'Rear-Wheel Drive'
      }`,
    enginePosition: specs.enginePosition || car.enginePosition,
    drivetrain: specs.drivetrain || car.drivetrain,
    transmission: specs.transmission || car.transmission,
    weightKg: specs.weightKg ?? car.weightKg,
    frontWeightPct: specs.frontWeightPct ?? car.frontWeightPct,
    powerHp: specs.powerHp ?? car.powerHp,
    stockPowerHp: resolvedStockHp,
    torqueNm: specs.torqueNm ?? car.torqueNm,
    imageUrl:
      (specs.imageUrl && !isSpecialFilePathUrl(specs.imageUrl)
        ? normalizeWikiImageUrl(specs.imageUrl)
        : undefined) ||
      (car.imageUrl && !isSpecialFilePathUrl(car.imageUrl)
        ? normalizeWikiImageUrl(car.imageUrl)
        : undefined),
    topSpeedKmh: resolvedStockSpeed,
    stockTopSpeedKmh: resolvedStockSpeed,
    latG60: specs.latG60 ?? car.latG60 ?? fb.latG60,
    latG120: specs.latG120 ?? car.latG120 ?? fb.latG120,
    availableEngines: resolvedEngines,
    availableDrivetrains: resolvedDrivetrains,
    availableAspirations: resolvedAspirations,
    wikiVerified: Boolean(car.wikiVerified || specs.wikiVerified),
    wikiPageTitle: specs.wikiPageTitle || car.wikiPageTitle,
  };
}

export interface CarPassWikiEntry {
  year: number;
  name: string;
  wikiPageTitle: string;
  imageUrl?: string;
  releaseDate?: string;
  carPassDate?: string; // ISO format 'YYYY-MM-DD'
  carPassDateLabel?: string; // Formatted date label (e.g. "May 19, 2026")
  carPassWeek?: number; // 1 to 24+
}

/**
 * Normalizes a wiki date string (e.g. "May 19, 2026") into ISO 'YYYY-MM-DD' and a clean label.
 */
export function normalizeCarPassDate(rawDate?: string): { date?: string; label?: string } {
  if (!rawDate) return {};
  const cleaned = cleanHtmlText(rawDate.replace(/<[^>]+>/g, '')).trim();
  if (!cleaned) return {};

  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(cleaned)) {
    return { date: cleaned, label: cleaned };
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Build calendar dates in UTC from explicit date parts. Date.parse("May 19, 2026")
  // may interpret midnight in the machine's local timezone, which can shift the
  // ISO date to the previous day in positive UTC offsets (for example, Hungary).
  const fromParts = (year: number, monthIndex: number, day: number) => {
    const utcDate = new Date(Date.UTC(year, monthIndex, day));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== monthIndex ||
      utcDate.getUTCDate() !== day
    ) {
      return undefined;
    }

    const date = `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const label = `${monthNames[monthIndex]} ${day}, ${year}`;
    return { date, label };
  };

  const resolveMonth = (value: string) => {
    const normalized = value.toLowerCase().replace(/\\.$/, '');
    return monthNames.findIndex(
      (month) =>
        month.toLowerCase() === normalized ||
        month.slice(0, 3).toLowerCase() === normalized
    );
  };

  // English Wiki date formats: "August 27, 2026", "Aug. 27, 2026",
  // and "27 August 2026". Parse these as calendar dates, not instants.
  const monthFirst = cleaned.match(/^([A-Za-z]+)\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?[,]?\\s+(\\d{4})$/i);
  const dayFirst = cleaned.match(/^(\\d{1,2})(?:st|nd|rd|th)?\\s+([A-Za-z]+)\\.?[,]?\\s+(\\d{4})$/i);
  const namedDate = monthFirst
    ? { month: monthFirst[1], day: Number(monthFirst[2]), year: Number(monthFirst[3]) }
    : dayFirst
    ? { month: dayFirst[2], day: Number(dayFirst[1]), year: Number(dayFirst[3]) }
    : undefined;

  if (namedDate) {
    const monthIndex = resolveMonth(namedDate.month);
    if (monthIndex >= 0) {
      return fromParts(namedDate.year, monthIndex, namedDate.day) || { label: cleaned };
    }
  }

  const parsed = Date.parse(cleaned);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    // Keep the parsed calendar date in local time for any other supported
    // formats, rather than mixing local Date.parse() with UTC getters.
    const normalized = fromParts(d.getFullYear(), d.getMonth(), d.getDate());
    return normalized || { label: cleaned };
  }

  return { label: cleaned };
}

/**
 * Parses the HTML from `https://forza.fandom.com/api.php?action=parse&page=Forza_Horizon_6/Car_Pass&prop=text&format=json&origin=*`
 * and extracts every weekly Car Pass vehicle row, including the exact target Wiki page title from `<a href="/wiki/..." title="(PageTitle)">`.
 */
export function parseCarPassWikiHtml(html: string): CarPassWikiEntry[] {
  if (!html) return [];
  const entries: CarPassWikiEntry[] = [];
  const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch: RegExpExecArray | null;
  let rowIndex = 0;

  while ((trMatch = trRegex.exec(html)) !== null) {
    const rowHtml = trMatch[1];
    if (/<th[\s>]/i.test(rowHtml)) continue;

    const tdMatches = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map(
      (m) => m[1]
    );
    if (tdMatches.length < 3) continue;

    const imgCol = tdMatches[0] || '';
    const yearCol = cleanHtmlText(tdMatches[1].replace(/<[^>]+>/g, ''));
    const carCol = tdMatches[2] || '';
    const dateCol = tdMatches[3] ? cleanHtmlText(tdMatches[3].replace(/<[^>]+>/g, '')) : undefined;

    const yearNum = parseInt(yearCol, 10);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2035) continue;

    // Extract car link href="/wiki/..." and title="(PageTitle)" & display text
    const linkWithTitle = carCol.match(/<a[^>]*title="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const linkWithHref = carCol.match(/<a[^>]*href="\/wiki\/([^"#?]+)"[^>]*>([\s\S]*?)<\/a>/i);
    const rawDisplay = linkWithTitle
      ? cleanHtmlText(linkWithTitle[2].replace(/<[^>]+>/g, ''))
      : linkWithHref
      ? cleanHtmlText(linkWithHref[2].replace(/<[^>]+>/g, ''))
      : cleanHtmlText(carCol.replace(/<[^>]+>/g, ''));
    const rawWikiTitle = linkWithTitle
      ? cleanHtmlText(linkWithTitle[1])
      : linkWithHref
      ? decodeURIComponent(linkWithHref[1]).replace(/_/g, ' ')
      : rawDisplay;

    if (!rawDisplay) continue;

    // Extract thumbnail or full image URL from column 0
    const hrefImgMatch = imgCol.match(/href="(https:\/\/static\.wikia\.nocookie\.net\/[^"]+)"/i);
    const dataSrcMatch = imgCol.match(/data-src="(https:\/\/static\.wikia\.nocookie\.net\/[^"]+)"/i);
    const srcMatch = imgCol.match(/\bsrc="(https:\/\/static\.wikia\.nocookie\.net\/[^"]+)"/i);
    const imageUrl = normalizeWikiImageUrl(
      hrefImgMatch?.[1] || dataSrcMatch?.[1] || srcMatch?.[1]
    );

    const cpSchedule = getCarPassInfo(rawDisplay, yearNum) || getCarPassInfo(rawWikiTitle, yearNum);
    const parsedDate = normalizeCarPassDate(dateCol);
    const carPassDate = parsedDate.date || cpSchedule?.date;
    const carPassDateLabel = parsedDate.label || cpSchedule?.label || dateCol;
    const carPassWeek = cpSchedule?.week || rowIndex + 1;

    entries.push({
      year: yearNum,
      name: rawDisplay,
      wikiPageTitle: rawWikiTitle,
      imageUrl,
      releaseDate: dateCol,
      carPassDate,
      carPassDateLabel,
      carPassWeek,
    });

    rowIndex++;
  }

  return entries;
}

/**
 * Returns the UTC timestamp of the most recent Thursday 14:30 UTC
 * (standard weekly Forza Horizon drop time).
 */
export function getMostRecentThursdayUTC(): number {
  const now = new Date();
  const day = now.getUTCDay(); // 0 is Sunday, 4 is Thursday
  const diffDays = (day + 7 - 4) % 7;
  const thurs = new Date(now.getTime());
  thurs.setUTCDate(now.getUTCDate() - diffDays);
  thurs.setUTCHours(14, 30, 0, 0);
  if (thurs.getTime() > now.getTime()) {
    thurs.setUTCDate(thurs.getUTCDate() - 7);
  }
  return thurs.getTime();
}

/**
 * Checks whether a new Thursday has arrived or >24 hours have elapsed since the last Car Pass check.
 */
export function shouldCheckCarPassThisThursday(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  const lastCheckStr = window.localStorage.getItem('fh6_last_carpass_check');
  if (!lastCheckStr) return true;
  const lastCheck = parseInt(lastCheckStr, 10);
  if (isNaN(lastCheck)) return true;
  const now = Date.now();
  if (now - lastCheck > 24 * 60 * 60 * 1000) return true;
  const recentThursday = getMostRecentThursdayUTC();
  if (lastCheck < recentThursday && now >= recentThursday) {
    return true;
  }
  return false;
}

/**
 * Records that a Car Pass check was completed.
 */
export function recordCarPassCheckCompleted(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem('fh6_last_carpass_check', Date.now().toString());
  } catch {}
}

/**
 * Queries `https://forza.fandom.com/api.php?action=parse&page=Forza_Horizon_6/Car_Pass&prop=text&format=json&origin=*`
 * and follows the deep link (`entry.wikiPageTitle`) for any Car Pass vehicle that is newly discovered or has missing
 * PI (`A 700` placeholder) or missing image, retrieving its real PI, stats, and photo.
 */
export async function syncCarPassRosterWithWiki(
  currentCars: Car[]
): Promise<{ updatedCars: Car[]; newlyDiscoveredCount: number; totalCarPassOnWiki: number }> {
  try {
    const url = `${WIKI_API_BASE}?action=parse&page=Forza_Horizon_6/Car_Pass&prop=text&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) {
      return { updatedCars: currentCars, newlyDiscoveredCount: 0, totalCarPassOnWiki: 0 };
    }
    const data = await res.json();
    const html: string = data?.parse?.text?.['*'] || '';
    const wikiCarPassEntries = parseCarPassWikiHtml(html);

    if (wikiCarPassEntries.length === 0) {
      return { updatedCars: currentCars, newlyDiscoveredCount: 0, totalCarPassOnWiki: 0 };
    }

    const nextCars = [...currentCars];
    let newlyDiscoveredCount = 0;
    for (const entry of wikiCarPassEntries) {
      const normalizedEntryName = entry.name.toLowerCase().replace(/#/g, '').trim();
      const normalizedPageTitle = entry.wikiPageTitle.toLowerCase().replace(/#/g, '').trim();
      const isBuzzAlias =
        /volkswagen\s+(?:electric|id\.?)\s+buzz/i.test(entry.name) ||
        /volkswagen\s+(?:electric|id\.?)\s+buzz/i.test(entry.wikiPageTitle);

      const existingIdx = nextCars.findIndex((c) => {
        const cClean = c.name.toLowerCase().replace(/#/g, '').trim();
        const nameMatch =
          c.name.toLowerCase() === entry.name.toLowerCase() ||
          cClean === normalizedEntryName ||
          cClean === normalizedPageTitle ||
          (isBuzzAlias && /volkswagen\s+(?:electric|id\.?)\s+buzz/i.test(c.name));
        if (!nameMatch) return false;
        return Math.abs(c.year - entry.year) <= 1;
      });

      if (existingIdx !== -1) {
        const existing = nextCars[existingIdx];
        const cpSchedule =
          getCarPassInfo(existing.name, existing.year) ||
          getCarPassInfo(entry.name, entry.year);
        let updatedCar: Car = {
          ...existing,
          dlcPack: 'Car Pass',
          carPassWeek: cpSchedule?.week || existing.carPassWeek || entry.carPassWeek,
          carPassBadgeNumber: cpSchedule?.badgeNumber ?? existing.carPassBadgeNumber,
          carPassDate: existing.carPassDate || entry.carPassDate || cpSchedule?.date,
          carPassDateLabel:
            existing.carPassDateLabel || entry.carPassDateLabel || cpSchedule?.label,
          obtain: existing.obtain.includes('Car Pass')
            ? existing.obtain
            : 'Autoshow (DLC: Car Pass)',
          wikiPageTitle: existing.wikiPageTitle || entry.wikiPageTitle,
        };

        // Deep Page Fetch from the car's dedicated article page (do NOT rely on the table's tiny thumbnail cell)
        if (!updatedCar.imageUrl || (updatedCar.pi === 'A 700' && !updatedCar.wikiVerified)) {
          const deepSpecs = await fetchCarSpecsFromForzaWiki(updatedCar, true, true);
          if (deepSpecs) {
            updatedCar = mergeWikiSpecsIntoCar(updatedCar, deepSpecs);
          }
        }

        nextCars[existingIdx] = updatedCar;
      } else {
        // Newly released weekly Car Pass vehicle not yet in local roster — follow deep link to fetch real Wiki PI, stats & high-res infobox photo
        const placeholderId = `${generateCarId(entry.name, entry.year)}-carpass-${
          nextCars.length
        }`;
        const defaultSp = 6.5;
        const defaultHa = 6.0;
        const fb = computeFallbackTelemetry(defaultSp, defaultHa);
        let newCar: Car = {
          id: placeholderId,
          name: entry.name,
          year: entry.year,
          obtain: 'Autoshow (DLC: Car Pass)',
          dlcPack: 'Car Pass',
          carPassWeek: entry.carPassWeek,
          carPassDate: entry.carPassDate,
          carPassDateLabel: entry.carPassDateLabel,
          value: '250,000 CR',
          rarity: 'RARE',
          country: 'International',
          sp: defaultSp,
          ha: defaultHa,
          ac: 6.0,
          la: 6.0,
          br: 6.0,
          of: 5.0,
          pi: 'A 700',
          piClass: extractPIClass('A 700'),
          engine: 'Factory Stock Engine',
          layout: 'Front-Engined, Rear-Wheel Drive',
          enginePosition: 'Front',
          drivetrain: 'RWD',
          transmission: '6-Speed Transmission',
          weightKg: 1400,
          frontWeightPct: 52,
          powerHp: 400,
          torqueNm: 450,
          topSpeedKmh: fb.topSpeedKmh,
          latG60: fb.latG60,
          latG120: fb.latG120,
          wikiVerified: false,
          wikiPageTitle: entry.wikiPageTitle,
        };

        const fetchedSpecs = await fetchCarSpecsFromForzaWiki(newCar, true, true);
        if (fetchedSpecs) {
          newCar = mergeWikiSpecsIntoCar(newCar, fetchedSpecs);
        }
        if (!newCar.imageUrl && entry.imageUrl) {
          newCar.imageUrl = entry.imageUrl;
        }
        nextCars.push(newCar);
        newlyDiscoveredCount++;
      }
    }

    // Persist all deep-synced Car Pass specs and image URLs to localStorage
    flushWikiCacheToStorage();

    return {
      updatedCars: nextCars,
      newlyDiscoveredCount,
      totalCarPassOnWiki: wikiCarPassEntries.length,
    };
  } catch (err) {
    console.warn('Could not sync Forza_Horizon_6/Car_Pass page:', err);
    return { updatedCars: currentCars, newlyDiscoveredCount: 0, totalCarPassOnWiki: 0 };
  }
}

