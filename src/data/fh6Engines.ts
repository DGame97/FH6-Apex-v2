import type { Car, Drivetrain, PIClass } from './cars';

export type AspirationCode = 'NA' | 'ST' | 'TT' | 'PDSC' | 'CSC' | 'E';
export type AllowedAspSwapCode = 'ST' | 'TT' | 'PDSC' | 'CSC';

export interface EngineSwapSpec {
  id: string;
  label: string;
  powerHp: number;
  torqueNm: number;
  displacementCc: number;
  redlineRpm: number;
  weightDeltaKg: number;
  frontBalanceDeltaPct: number;
  nativeAspiration: 'na' | 'turbo' | 'supercharged';
  validAspirationConversions: string[];
  powerbandProfile:
    | 'stock'
    | 'high-rpm-na'
    | 'torquey-v8'
    | 'turbo-v8'
    | 'screamer-v12'
    | 'rally-turbo'
    | 'high-rpm-turbo';
  description: string;
}

export interface EngineSlotAvailability {
  intake: boolean;
  intakeManifold: boolean;
  fuelSystem: boolean;
  ignition: boolean;
  exhaust: boolean;
  camshaft: boolean;
  valves: boolean;
  displacement: boolean;
  pistons: boolean;
  inductionUpgrade: boolean;
  intercooler: boolean;
  oilCooling: boolean;
  flywheel: boolean;
}

export interface FH6EngineSwapEntry {
  id: string;
  hp: number;
  nm: number;
  displacementCc: number;
  redlineRpm: number;
  stockAsp: AspirationCode;
  aspSwaps: AllowedAspSwapCode[];
  weightDeltaKg: number;
  frontBalanceDeltaPct: number;
  powerbandProfile: EngineSwapSpec['powerbandProfile'];
  restrictedSlots?: Partial<Record<keyof EngineSlotAvailability, boolean>>;
  description: string;
}

export const ASPIRATION_CODE_LABELS: Record<AspirationCode, string> = {
  NA: 'Naturally Aspirated (NA)',
  ST: 'Single Turbo (ST)',
  TT: 'Twin Turbo (TT)',
  PDSC: 'Positive-Displacement Supercharger (PDSC)',
  CSC: 'Centrifugal Supercharger (CSC)',
  E: 'Electric Drive (EV)',
};

const ASP_CODE_TO_FULL: Record<AllowedAspSwapCode, string> = {
  ST: 'Single Turbo',
  TT: 'Twin Turbo',
  PDSC: 'Positive-Displacement Supercharger',
  CSC: 'Centrifugal Supercharger',
};

const FACTORY_TURBO_LOCKED = ['Factory Twin-Turbo / Turbo (No Conversion)'];

/**
 * SINGLE SOURCE OF TRUTH: Official Forza Horizon 6 Engine Swaps
 * Cross-referenced with forza.net/fh6engines, solox.gg, and forza.labsgg.com
 * (1 lb-ft = 1.35582 Nm)
 */
export const FH6_ENGINE_SWAPS_DB: Record<string, FH6EngineSwapEntry> = {
  // Motorbike & Sub-2.0L Engines
  '1.0L I4 - Motorbike Engine': {
    id: '1.0L I4 - Motorbike Engine',
    hp: 215,
    nm: 113,
    displacementCc: 999,
    redlineRpm: 13500,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -45,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: '1.0L Superbike Screamer I4 — ultra-lightweight high-RPM micro/Kei swap.',
  },
  '1.1L V4 - Motorbike Engine': {
    id: '1.1L V4 - Motorbike Engine',
    hp: 214,
    nm: 125,
    displacementCc: 1103,
    redlineRpm: 13000,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -42,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: '1.1L Superbike V4 — featherweight high-RPM powerplant.',
  },
  '1.2L I3 - Motorbike Engine': {
    id: '1.2L I3 - Motorbike Engine',
    hp: 180,
    nm: 127,
    displacementCc: 1160,
    redlineRpm: 11500,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -48,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: '1.2L Triple Motorbike Engine — extreme weight reduction for D/C/B builds.',
  },
  '1.4L I4 - Motorbike Engine': {
    id: '1.4L I4 - Motorbike Engine',
    hp: 196,
    nm: 153,
    displacementCc: 1340,
    redlineRpm: 11000,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -40,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: 'Suzuki Hayabusa 1.4L I4 — high-revving lightweight swap with Single Turbo support.',
  },
  '1.4L I4 - Turbo': {
    id: '1.4L I4 - Turbo',
    hp: 158,
    nm: 230,
    displacementCc: 1368,
    redlineRpm: 6800,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -20,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'rally-turbo',
    description: '1.4L MultiAir / T-Jet Turbo I4.',
  },
  '1.6L I3-T': {
    id: '1.6L I3-T',
    hp: 258,
    nm: 361,
    displacementCc: 1618,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -22,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'rally-turbo',
    description: 'Toyota GR Yaris / GR Corolla G16E-GTS 1.6L Turbo 3-Cylinder.',
  },
  '1.6L I4': {
    id: '1.6L I4',
    hp: 128,
    nm: 149,
    displacementCc: 1587,
    redlineRpm: 7700,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: -25,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: 'Toyota 4A-GEU 1.6L DOHC Inline-4 (128 hp / 110 lb·ft).',
  },
  '1.6L I4 - VVT': {
    id: '1.6L I4 - VVT',
    hp: 183,
    nm: 160,
    displacementCc: 1595,
    redlineRpm: 8400,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: -20,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: 'Honda Civic Type R B16B 1.6L VTEC I4 (1,595 cc) — supports ST & CSC.',
  },
  '1.6L I4 - Turbo Rally': {
    id: '1.6L I4 - Turbo Rally',
    hp: 300,
    nm: 450,
    displacementCc: 1600,
    redlineRpm: 7500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -18,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'rally-turbo',
    description: 'WRC 1.6L Global Race Engine — B/A Class Dirt & Touge torque monster.',
  },
  '1.6L I4-T': {
    id: '1.6L I4-T',
    hp: 890,
    nm: 1001,
    displacementCc: 1600,
    redlineRpm: 8500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -15,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Extreme 1.6L Time Attack Turbo I4 (890 hp).',
  },
  '1.6L V6-T': {
    id: '1.6L V6-T',
    hp: 1086,
    nm: 949,
    displacementCc: 1600,
    redlineRpm: 11000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -10,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Mercedes-AMG ONE 1.6L F1 E-Turbo V6 Hybrid — 11,000 RPM S2/R meta swap.',
  },
  '1.8L I4': {
    id: '1.8L I4',
    hp: 112,
    nm: 148,
    displacementCc: 1796,
    redlineRpm: 6800,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -20,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'stock',
    description: '1.8L Naturally Aspirated I4.',
  },
  '1.8L I4T': {
    id: '1.8L I4T',
    hp: 200,
    nm: 255,
    displacementCc: 1781,
    redlineRpm: 7000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -12,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'rally-turbo',
    description: '1.8L Turbocharged I4.',
  },
  '1.8L I4-DSC': {
    id: '1.8L I4-DSC',
    hp: 158,
    nm: 225,
    displacementCc: 1781,
    redlineRpm: 6500,
    stockAsp: 'PDSC',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: -10,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'torquey-v8',
    description: '1989 Volkswagen Rallye Golf EA827 G60 1.8L Supercharged I4 (158 hp / 166 lb·ft; ST & CSC allowed).',
  },
  '1.8L I4 - Twin Charged': {
    id: '1.8L I4 - Twin Charged',
    hp: 247,
    nm: 292,
    displacementCc: 1759,
    redlineRpm: 8000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -10,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'rally-turbo',
    description: 'Lancia Delta S4 Group B 1.8L Twin-Charged I4.',
  },

  // 2.0L – 2.9L Inline & Flat Engines
  '2.0L I4 - VVT': {
    id: '2.0L I4 - VVT',
    hp: 212,
    nm: 202,
    displacementCc: 1998,
    redlineRpm: 8400,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: -15,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-na',
    description: 'Honda Civic Type R K20A 2.0L i-VTEC I4 — 8,400 RPM screamer (ST/CSC allowed).',
  },
  '2.0L I4 - Turbo': {
    id: '2.0L I4 - Turbo',
    hp: 250,
    nm: 278,
    displacementCc: 1998,
    redlineRpm: 7000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -10,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: '2002 Nissan Silvia Spec-R SR20DET 2.0L Turbocharged I4 (250 hp / 205 lb·ft).',
  },
  '2.0L I4-T': {
    id: '2.0L I4-T',
    hp: 315,
    nm: 420,
    displacementCc: 1998,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Honda Civic Type R K20C1 / VW EA888 2.0L Turbocharged I4.',
  },
  '2.0L I4T': {
    id: '2.0L I4T',
    hp: 355,
    nm: 442,
    displacementCc: 1991,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -6,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Mercedes-AMG A45 M133 2.0L High-Output Turbo I4.',
  },
  '2.0L F4 - Turbo': {
    id: '2.0L F4 - Turbo',
    hp: 276,
    nm: 395,
    displacementCc: 1994,
    redlineRpm: 7500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'rally-turbo',
    description: 'Subaru EJ207 2.0L Boxer Turbo.',
  },
  '2.0L F4 - Turbo Rally': {
    id: '2.0L F4 - Turbo Rally',
    hp: 330,
    nm: 651,
    displacementCc: 1994,
    redlineRpm: 7500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'rally-turbo',
    description: 'Subaru Rallycross 2.0L Boxer Turbo — massive 651 Nm mid-range punch.',
  },
  '2.1L I4T': {
    id: '2.1L I4T',
    hp: 750,
    nm: 800,
    displacementCc: 2100,
    redlineRpm: 8000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -12,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: '2.1L Racing Turbo I4 (750 hp).',
  },
  '2.1L I5 Turbo': {
    id: '2.1L I5 Turbo',
    hp: 469,
    nm: 480,
    displacementCc: 2110,
    redlineRpm: 8000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'rally-turbo',
    description: 'Audi Sport quattro S1 Group B 2.1L 5-Cylinder Turbo.',
  },
  '2.2L I4-T': {
    id: '2.2L I4-T',
    hp: 949,
    nm: 953,
    displacementCc: 2200,
    redlineRpm: 8500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -10,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Sierra Sierra / Pikes Peak 2.2L Turbo I4 (949 hp).',
  },
  '2.4L F4': {
    id: '2.4L F4',
    hp: 228,
    nm: 249,
    displacementCc: 2387,
    redlineRpm: 7500,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: -8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    description: 'Toyota GR86 / Subaru BRZ FA24 2.4L Flat-4 (ST & CSC allowed).',
  },
  '2.5L F4 - Turbo': {
    id: '2.5L F4 - Turbo',
    hp: 305,
    nm: 393,
    displacementCc: 2457,
    redlineRpm: 7000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -4,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'rally-turbo',
    description: 'Subaru WRX STI EJ257 2.5L Boxer Turbo.',
  },
  '2.5L F4-T': {
    id: '2.5L F4-T',
    hp: 341,
    nm: 447,
    displacementCc: 2457,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -4,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'rally-turbo',
    description: 'Subaru S209 2.5L High-Output Boxer Turbo.',
  },
  '2.5L I5-T': {
    id: '2.5L I5-T',
    hp: 394,
    nm: 480,
    displacementCc: 2480,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Audi RS 3 / TT RS 2.5L TFSI Inline-5 Turbo.',
  },
  '2.5L I5 Turbo': {
    id: '2.5L I5 Turbo',
    hp: 375,
    nm: 475,
    displacementCc: 2480,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Audi 2.5L 5-Cylinder Turbo.',
  },
  '2.5L I6-T': {
    id: '2.5L I6-T',
    hp: 276,
    nm: 377,
    displacementCc: 2491,
    redlineRpm: 7200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Toyota 1JZ-GTE 2.5L Turbo Inline-6.',
  },
  '2.6L I6-TT': {
    id: '2.6L I6-TT',
    hp: 281,
    nm: 392,
    displacementCc: 2568,
    redlineRpm: 8000,
    stockAsp: 'TT',
    aspSwaps: ['ST'],
    weightDeltaKg: 12,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Nissan Skyline GT-R RB26DETT 2.6L Twin-Turbo I6 — supports Single Turbo swap.',
  },
  '2.8L V6': {
    id: '2.8L V6',
    hp: 178,
    nm: 240,
    displacementCc: 2792,
    redlineRpm: 6800,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: 4,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'stock',
    description: 'VW VR6 2.8L V6 (ST & CSC allowed).',
  },
  '2.9L V6-TT': {
    id: '2.9L V6-TT',
    hp: 444,
    nm: 599,
    displacementCc: 2894,
    redlineRpm: 7100,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Audi RS 4 / RS 5 2.9L Twin-Turbo V6.',
  },
  '2.9L V6TT': {
    id: '2.9L V6TT',
    hp: 506,
    nm: 599,
    displacementCc: 2891,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Alfa Romeo Giulia Quadrifoglio 2.9L Twin-Turbo V6.',
  },

  // Rotary Engines
  '1.3L 2 Rotor': {
    id: '1.3L 2 Rotor',
    hp: 232,
    nm: 216,
    displacementCc: 1308,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: -30,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-na',
    description: 'Mazda 13B-MSP Renesis 2-Rotor — 9,000 RPM rotary (ST & CSC allowed).',
  },
  '1.3L R2-TT': {
    id: '1.3L R2-TT',
    hp: 252,
    nm: 294,
    displacementCc: 1308,
    redlineRpm: 8500,
    stockAsp: 'TT',
    aspSwaps: ['ST'],
    weightDeltaKg: -25,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Mazda RX-7 FD 13B-REW Sequential Twin-Turbo Rotary.',
  },
  '2.0L R3': {
    id: '2.0L R3',
    hp: 458,
    nm: 377,
    displacementCc: 1962,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: -20,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'screamer-v12',
    description: 'Mazda 20B 2.0L 3-Rotor NA (ST allowed).',
  },
  '2.0L R3-T': {
    id: '2.0L R3-T',
    hp: 1000,
    nm: 767,
    displacementCc: 1962,
    redlineRpm: 9000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -15,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-turbo',
    description: '2.0L 3-Rotor 20B Turbo (1,000 hp).',
  },
  '2.6L 4 Rotor - Racing': {
    id: '2.6L 4 Rotor - Racing',
    hp: 691,
    nm: 607,
    displacementCc: 2616,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: [],
    weightDeltaKg: -22,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'screamer-v12',
    description: 'Mazda 787B R26B 2.6L 4-Rotor Racing — 9,000 RPM Le Mans screamer.',
  },

  // 3.0L – 3.9L Six-Cylinder & Racing Engines
  '3.0L I6 Turbo': {
    id: '3.0L I6 Turbo',
    hp: 382,
    nm: 500,
    displacementCc: 2998,
    redlineRpm: 7000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'BMW B58 / GR Supra 3.0L Single Turbo I6.',
  },
  '3.0L I6 - TT': {
    id: '3.0L I6 - TT',
    hp: 320,
    nm: 427,
    displacementCc: 2997,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: ['ST'],
    weightDeltaKg: 12,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Toyota 2JZ-GTE 3.0L Twin-Turbo I6 — supports Single Turbo swap.',
  },
  '3.0L I6-TT': {
    id: '3.0L I6-TT',
    hp: 503,
    nm: 649,
    displacementCc: 2993,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-turbo',
    description: 'BMW S58 3.0L Twin-Turbo Inline-6.',
  },
  'Racing 3.0L I6T': {
    id: 'Racing 3.0L I6T',
    hp: 805,
    nm: 774,
    displacementCc: 2997,
    redlineRpm: 8000,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: -5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Pro Drift / Formula Drift 2JZ 3.0L Racing Single-Turbo I6.',
  },
  '3.0L F6-T': {
    id: '3.0L F6-T',
    hp: 473,
    nm: 569,
    displacementCc: 2981,
    redlineRpm: 7500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-turbo',
    description: 'Porsche 911 Carrera GTS 3.0L Turbo Flat-6.',
  },
  '3.0L V6-TT': {
    id: '3.0L V6-TT',
    hp: 1042,
    nm: 1349,
    displacementCc: 2992,
    redlineRpm: 8500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'turbo-v8',
    description: 'High-Output 3.0L Twin-Turbo V6 Hybrid Hypercar Powerplant.',
  },
  '3.0L V8 - Racing': {
    id: '3.0L V8 - Racing',
    hp: 475,
    nm: 363,
    displacementCc: 2997,
    redlineRpm: 10000,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: -25,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'screamer-v12',
    description: 'Radical / Ariel Atom 3.0L Hartley V8 — featherweight high-RPM screamer.',
  },
  '3.2L I6': {
    id: '3.2L I6',
    hp: 321,
    nm: 350,
    displacementCc: 3246,
    redlineRpm: 8000,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'CSC'],
    weightDeltaKg: 6,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    description: 'BMW E46 M3 S54 3.2L NA Inline-6 (3,246 cc).',
  },
  '3.2L F6TT': {
    id: '3.2L F6TT',
    hp: 536,
    nm: 601,
    displacementCc: 3200,
    redlineRpm: 7800,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'turbo-v8',
    description: 'Porsche 961 / Group B 3.2L Twin-Turbo Flat-6.',
  },
  'Racing V6': {
    id: 'Racing V6',
    hp: 360,
    nm: 359,
    displacementCc: 2498,
    redlineRpm: 10500,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: -12,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'high-rpm-na',
    description: 'Alfa Romeo 155 V6 TI DTM Racing V6.',
  },
  'Racing V6TT': {
    id: 'Racing V6TT',
    hp: 914,
    nm: 952,
    displacementCc: 3500,
    redlineRpm: 8500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: -8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'turbo-v8',
    description: 'Racing Twin-Turbo V6 (914 hp).',
  },
  '3.5L V6-PDSC': {
    id: '3.5L V6-PDSC',
    hp: 400,
    nm: 420,
    displacementCc: 3456,
    redlineRpm: 7000,
    stockAsp: 'PDSC',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'torquey-v8',
    description: 'Lotus Exige / Evora 3.5L Supercharged V6.',
  },
  '3.5L V6-TT': {
    id: '3.5L V6-TT',
    hp: 680,
    nm: 713,
    displacementCc: 3497,
    redlineRpm: 7000,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 12,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Ford GT EcoBoost 3.5L Twin-Turbo V6.',
  },
  '3.5L TT Hybrid': {
    id: '3.5L TT Hybrid',
    hp: 573,
    nm: 845,
    displacementCc: 3493,
    redlineRpm: 7500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 35,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    description: 'Acura NSX 3.5L Twin-Turbo Hybrid V6.',
  },
  '3.5L V8TT': {
    id: '3.5L V8TT',
    hp: 550,
    nm: 639,
    displacementCc: 3500,
    redlineRpm: 7500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 15,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Lotus Esprit / Noble 3.5L Twin-Turbo V8.',
  },
  '3.6L F6TT': {
    id: '3.6L F6TT',
    hp: 424,
    nm: 540,
    displacementCc: 3600,
    redlineRpm: 7000,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'turbo-v8',
    description: 'Porsche 996 GT2 3.6L Twin-Turbo Flat-6.',
  },
  '3.7L V6': {
    id: '3.7L V6',
    hp: 332,
    nm: 366,
    displacementCc: 3696,
    redlineRpm: 7500,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: 8,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    description: 'Nissan 370Z VQ37VHR 3.7L V6.',
  },
  '3.8L F6-TT': {
    id: '3.8L F6-TT',
    hp: 641,
    nm: 800,
    displacementCc: 3745,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Porsche 911 Turbo S 3.8L Twin-Turbo Flat-6.',
  },
  '3.8 F6TT': {
    id: '3.8 F6TT',
    hp: 691,
    nm: 750,
    displacementCc: 3800,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Porsche 991 GT2 RS 3.8L Twin-Turbo Flat-6.',
  },
  '3.8L V6-TT': {
    id: '3.8L V6-TT',
    hp: 600,
    nm: 652,
    displacementCc: 3799,
    redlineRpm: 7100,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 15,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Nissan GT-R NISMO VR38DETT 3.8L Twin-Turbo V6.',
  },
  '3.9L V8-TT': {
    id: '3.9L V8-TT',
    hp: 711,
    nm: 769,
    displacementCc: 3902,
    redlineRpm: 8000,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 12,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Ferrari 488 Pista / F8 3.9L Twin-Turbo V8.',
  },

  // 4.0L – 4.9L Flat-6, V8, V10 & Racing V12
  '4.0L F6': {
    id: '4.0L F6',
    hp: 518,
    nm: 465,
    displacementCc: 3996,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    description: 'Porsche 911 GT3 RS 4.0L Flat-6 (9,000 RPM).',
  },
  '4.0L I6': {
    id: '4.0L I6',
    hp: 406,
    nm: 473,
    displacementCc: 3996,
    redlineRpm: 7800,
    stockAsp: 'NA',
    aspSwaps: ['CSC'],
    weightDeltaKg: 5,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    description: '2005 TVR Sagaris 4.0L TVR Speed Six Inline-6 (406 hp / 349 lb·ft; CSC allowed).',
  },
  '4.0L V8': {
    id: '4.0L V8',
    hp: 414,
    nm: 400,
    displacementCc: 3999,
    redlineRpm: 8400,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: 15,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'BMW E92 M3 S65 4.0L V8 (TT & CSC allowed).',
  },
  '4.0L V8-TT': {
    id: '4.0L V8-TT',
    hp: 700,
    nm: 875,
    displacementCc: 3982,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 20,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Mercedes-AMG / McLaren 4.0L Twin-Turbo V8.',
  },
  '4.0L V8TT': {
    id: '4.0L V8TT',
    hp: 789,
    nm: 800,
    displacementCc: 3994,
    redlineRpm: 8500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 18,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'McLaren Senna 4.0L Twin-Turbo V8.',
  },
  '4.2L V8': {
    id: '4.2L V8',
    hp: 442,
    nm: 430,
    displacementCc: 4163,
    redlineRpm: 8250,
    stockAsp: 'NA',
    aspSwaps: ['ST', 'TT', 'PDSC', 'CSC'],
    weightDeltaKg: 18,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'Audi RS 4 / R8 4.2L FSI V8 — supports ST, TT, PDSC & CSC.',
  },
  '4.4L V8-TT': {
    id: '4.4L V8-TT',
    hp: 626,
    nm: 750,
    displacementCc: 4395,
    redlineRpm: 7200,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    description: 'BMW M5 CS / M8 S63 4.4L Twin-Turbo V8.',
  },
  '4.5L V8': {
    id: '4.5L V8',
    hp: 562,
    nm: 540,
    displacementCc: 4498,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: 42,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'high-rpm-na',
    restrictedSlots: { displacement: false, pistons: false, oilCooling: false },
    description: 'Ferrari 458 Italia F136 4.5L V8 (4,498 cc, 9,000 RPM, TT & CSC).',
  },
  '4.6L V8 Hybrid': {
    id: '4.6L V8 Hybrid',
    hp: 887,
    nm: 1125,
    displacementCc: 4593,
    redlineRpm: 9150,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 45,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'high-rpm-na',
    description: 'Porsche 918 Spyder 4.6L V8 Hybrid.',
  },
  '4.7L V8': {
    id: '4.7L V8',
    hp: 450,
    nm: 480,
    displacementCc: 4691,
    redlineRpm: 7600,
    stockAsp: 'NA',
    aspSwaps: ['ST'],
    weightDeltaKg: 15,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'Alfa 8C / Maserati 4.7L V8.',
  },
  '4.8L V10': {
    id: '4.8L V10',
    hp: 552,
    nm: 480,
    displacementCc: 4805,
    redlineRpm: 9000,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 14,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'screamer-v12',
    description: 'Lexus LFA 1LR-GUE 4.8L Yamaha V10.',
  },
  'Racing V12': {
    id: 'Racing V12',
    hp: 750,
    nm: 521,
    displacementCc: 4700,
    redlineRpm: 9500,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: -20,
    frontBalanceDeltaPct: -2,
    powerbandProfile: 'screamer-v12',
    restrictedSlots: { exhaust: false, camshaft: false, flywheel: false },
    description: 'Ferrari F50 GT Racing V12 (750 hp / -20 kg).',
  },

  // 5.0L – 5.9L V8, V10, V12
  '5.0L V8': {
    id: '5.0L V8',
    hp: 480,
    nm: 583,
    displacementCc: 5038,
    redlineRpm: 7500,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 20,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'torquey-v8',
    description: '2018 TVR Griffith Ford Coyote 5.0L V8 (Cosworth tuned; 480 hp / 430 lb·ft).',
  },
  '5.0 V8 DSC': {
    id: '5.0 V8 DSC',
    hp: 550,
    nm: 681,
    displacementCc: 5000,
    redlineRpm: 7000,
    stockAsp: 'PDSC',
    aspSwaps: ['TT'],
    weightDeltaKg: 28,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Jaguar F-Type / XKR-S 5.0L Supercharged V8.',
  },
  '5.0L V8-TT': {
    id: '5.0L V8-TT',
    hp: 940,
    nm: 1100,
    displacementCc: 5032,
    redlineRpm: 8250,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    description: 'Koenigsegg Agera 5.0L Twin-Turbo V8.',
  },
  '5.0L V8T Diesel': {
    id: '5.0L V8T Diesel',
    hp: 310,
    nm: 752,
    displacementCc: 4999,
    redlineRpm: 4500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 55,
    frontBalanceDeltaPct: 3,
    powerbandProfile: 'torquey-v8',
    description: 'Nissan Titan XD Cummins 5.0L V8 Turbo Diesel.',
  },
  '5.0L V10': {
    id: '5.0L V10',
    hp: 500,
    nm: 519,
    displacementCc: 4999,
    redlineRpm: 8250,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: 22,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'BMW E60 M5 S85 5.0L V10.',
  },
  '5.1L V8 TT': {
    id: '5.1L V8 TT',
    hp: 1341,
    nm: 1371,
    displacementCc: 5065,
    redlineRpm: 8500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 15,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'turbo-v8',
    description: 'Koenigsegg Jesko / One:1 5.1L Twin-Turbo V8.',
  },
  '5.2L V8': {
    id: '5.2L V8',
    hp: 526,
    nm: 582,
    displacementCc: 5163,
    redlineRpm: 8250,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 18,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'Ford Shelby GT350R Voodoo 5.2L Flat-Plane V8.',
  },
  '5.2L V10': {
    id: '5.2L V10',
    hp: 602,
    nm: 560,
    displacementCc: 5204,
    redlineRpm: 8700,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'CSC'],
    weightDeltaKg: 20,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'Huracán / Audi R8 5.2L V10 (5,204 cc, +20 kg, TT & CSC).',
  },
  '5.2L V12': {
    id: '5.2L V12',
    hp: 455,
    nm: 500,
    displacementCc: 5200,
    redlineRpm: 7500,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 30,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    description: '5.2L Naturally Aspirated V12.',
  },
  '5.2L V12 - TT': {
    id: '5.2L V12 - TT',
    hp: 608,
    nm: 700,
    displacementCc: 5204,
    redlineRpm: 7000,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 35,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    description: 'Aston Martin DB11 / DBS 5.2L Twin-Turbo V12.',
  },
  '5.4L V8 - DSC': {
    id: '5.4L V8 - DSC',
    hp: 550,
    nm: 678,
    displacementCc: 5409,
    redlineRpm: 6500,
    stockAsp: 'PDSC',
    aspSwaps: ['TT'],
    weightDeltaKg: 28,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Ford GT / Shelby GT500 5.4L Supercharged V8.',
  },
  '5.5L V8': {
    id: '5.5L V8',
    hp: 670,
    nm: 624,
    displacementCc: 5463,
    redlineRpm: 8600,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 16,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'high-rpm-na',
    description: 'Corvette C8 Z06 LT6 5.5L Flat-Plane V8.',
  },
  '5.8L V8 - DSC': {
    id: '5.8L V8 - DSC',
    hp: 662,
    nm: 857,
    displacementCc: 5812,
    redlineRpm: 7000,
    stockAsp: 'PDSC',
    aspSwaps: ['TT'],
    weightDeltaKg: 30,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: '2013 Shelby GT500 Trinity 5.8L Supercharged V8.',
  },

  // 6.0L – 12.8L V8, V10, V12, W12, Diesel & Electric
  '6.0L V12': {
    id: '6.0L V12',
    hp: 650,
    nm: 658,
    displacementCc: 5998,
    redlineRpm: 8200,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    restrictedSlots: { oilCooling: false },
    description: 'Ferrari Enzo 6.0L V12.',
  },
  '6.0L V12 Racing': {
    id: '6.0L V12 Racing',
    hp: 739,
    nm: 710,
    displacementCc: 5998,
    redlineRpm: 8800,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: -15,
    frontBalanceDeltaPct: -1,
    powerbandProfile: 'screamer-v12',
    restrictedSlots: { oilCooling: false },
    description: 'Pagani Zonda R / F1 GTR 6.0L V12 Racing (TT allowed).',
  },
  '6.0L W12-TT': {
    id: '6.0L W12-TT',
    hp: 626,
    nm: 899,
    displacementCc: 5950,
    redlineRpm: 6500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 45,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    description: 'Bentley Continental GT 6.0L Twin-Turbo W12.',
  },
  '6.1L V12': {
    id: '6.1L V12',
    hp: 627,
    nm: 651,
    displacementCc: 6064,
    redlineRpm: 7500,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 20,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'screamer-v12',
    description: 'McLaren F1 BMW S70/2 6.1L V12.',
  },
  '6.2L V8': {
    id: '6.2L V8',
    hp: 455,
    nm: 617,
    displacementCc: 6162,
    redlineRpm: 6600,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    // Full 12/13 engine slots enabled!
    description: 'Chevrolet LT1/LS3 6.2L V8 (6,162 cc) — full upgrade tree, TT/PDSC/CSC allowed.',
  },
  '6.2L AMG V8': {
    id: '6.2L AMG V8',
    hp: 510,
    nm: 620,
    displacementCc: 6208,
    redlineRpm: 7200,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 22,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'torquey-v8',
    description: 'Mercedes-AMG M156 6.2L V8 (6,208 cc) — full upgrade tree.',
  },
  '6.2L V8 DSC': {
    id: '6.2L V8 DSC',
    hp: 707,
    nm: 881,
    displacementCc: 6166,
    redlineRpm: 6500,
    stockAsp: 'PDSC',
    aspSwaps: ['TT'],
    weightDeltaKg: 38,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Dodge Hellcat 6.2L Supercharged HEMI V8.',
  },
  '6.2L V8-PDSC': {
    id: '6.2L V8-PDSC',
    hp: 755,
    nm: 969,
    displacementCc: 6162,
    redlineRpm: 6600,
    stockAsp: 'PDSC',
    aspSwaps: ['TT'],
    weightDeltaKg: 34,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Corvette ZR1 LT5 6.2L Supercharged V8.',
  },
  '6.3L V12': {
    id: '6.3L V12',
    hp: 780,
    nm: 759,
    displacementCc: 6262,
    redlineRpm: 8900,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 22,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'screamer-v12',
    description: 'Ferrari F12tdf / 812 6.3L V12.',
  },
  '6.3L V12 Hybrid': {
    id: '6.3L V12 Hybrid',
    hp: 1036,
    nm: 899,
    displacementCc: 6262,
    redlineRpm: 9250,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 35,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    description: 'Ferrari FXX-K Evo 6.3L HY-KERS V12.',
  },
  '6.5L V12': {
    id: '6.5L V12',
    hp: 700,
    nm: 690,
    displacementCc: 6498,
    redlineRpm: 8500,
    stockAsp: 'NA',
    aspSwaps: ['TT'],
    weightDeltaKg: 28,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    description: 'Lamborghini Aventador L539 6.5L V12.',
  },
  '6.5L V12 Hybrid': {
    id: '6.5L V12 Hybrid',
    hp: 1140,
    nm: 899,
    displacementCc: 6500,
    redlineRpm: 11100,
    stockAsp: 'NA',
    aspSwaps: ['PDSC'],
    weightDeltaKg: 22,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'screamer-v12',
    description: '2023 Aston Martin Valkyrie 6.5L Cosworth RA V12 + Electric Motor (1,140 hp / 663 lb·ft).',
  },
  '6.7L V8T Diesel': {
    id: '6.7L V8T Diesel',
    hp: 475,
    nm: 1424,
    displacementCc: 6700,
    redlineRpm: 4200,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 95,
    frontBalanceDeltaPct: 3,
    powerbandProfile: 'torquey-v8',
    description: 'Ford Power Stroke 6.7L Turbo Diesel V8 (1,424 Nm).',
  },
  '7.0L V8': {
    id: '7.0L V8',
    hp: 505,
    nm: 652,
    displacementCc: 7011,
    redlineRpm: 7100,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC'],
    weightDeltaKg: 22,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'torquey-v8',
    description: 'Corvette Z06 LS7 7.0L 427 V8.',
  },
  '7.0L V12': {
    id: '7.0L V12',
    hp: 820,
    nm: 800,
    displacementCc: 7000,
    redlineRpm: 8500,
    stockAsp: 'NA',
    aspSwaps: [],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    description: 'Aston Martin Vulcan 7.0L V12.',
  },
  '7.2L V8': {
    id: '7.2L V8',
    hp: 1000,
    nm: 999,
    displacementCc: 7210,
    redlineRpm: 8000,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC'],
    weightDeltaKg: 20,
    frontBalanceDeltaPct: 1,
    powerbandProfile: 'torquey-v8',
    description: 'High-Output 7.2L Crate V8.',
  },
  'Racing 7.2L V8': {
    id: 'Racing 7.2L V8',
    hp: 850,
    nm: 868,
    displacementCc: 7210,
    redlineRpm: 7100,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC'],
    weightDeltaKg: 10,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'torquey-v8',
    restrictedSlots: {
      intake: false,
      exhaust: false,
      camshaft: false,
      valves: false,
      pistons: false,
      oilCooling: false,
    },
    description: 'RJ Anderson Pro 2 Racing 7.2L V8 by Kroyer Racing Engines (850 hp / 640 lb·ft / 7,210 cc).',
  },
  '7.4L V8': {
    id: '7.4L V8',
    hp: 450,
    nm: 678,
    displacementCc: 7440,
    redlineRpm: 6200,
    stockAsp: 'NA',
    aspSwaps: ['PDSC'],
    weightDeltaKg: 38,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Chevrolet 454 Big-Block 7.4L V8.',
  },
  '7.4L V8TT': {
    id: '7.4L V8TT',
    hp: 1750,
    nm: 2000,
    displacementCc: 7400,
    redlineRpm: 7500,
    stockAsp: 'TT',
    aspSwaps: [],
    weightDeltaKg: 45,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'turbo-v8',
    restrictedSlots: {
      intake: false,
      intakeManifold: false,
      fuelSystem: false,
      ignition: false,
      exhaust: false,
      camshaft: false,
      valves: false,
      displacement: false,
      pistons: false,
      inductionUpgrade: false,
      intercooler: false,
      oilCooling: false,
      flywheel: false,
    },
    description: 'Funco F9 7.4L Twin-Turbo Big-Block V8 (1,750 hp sealed crate).',
  },
  '7.7L V12': {
    id: '7.7L V12',
    hp: 800,
    nm: 880,
    displacementCc: 7730,
    redlineRpm: 8000,
    stockAsp: 'NA',
    aspSwaps: ['PDSC'],
    weightDeltaKg: 25,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'screamer-v12',
    description: '1998 TVR Cerbera Speed 12 7.7L V12 (800 hp / 649 lb·ft; PDSC allowed).',
  },
  '8.4L V10': {
    id: '8.4L V10',
    hp: 640,
    nm: 813,
    displacementCc: 8382,
    redlineRpm: 6400,
    stockAsp: 'NA',
    aspSwaps: ['TT', 'PDSC', 'CSC'],
    weightDeltaKg: 35,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    description: 'Dodge Viper SRT 8.4L V10 (8,382 cc).',
  },
  '8.9L V8 DSC': {
    id: '8.9L V8 DSC',
    hp: 1500,
    nm: 1491,
    displacementCc: 8900,
    redlineRpm: 7000,
    stockAsp: 'PDSC',
    aspSwaps: [],
    weightDeltaKg: 50,
    frontBalanceDeltaPct: 2,
    powerbandProfile: 'torquey-v8',
    restrictedSlots: {
      intake: false,
      intakeManifold: false,
      fuelSystem: false,
      ignition: false,
      exhaust: false,
      camshaft: false,
      valves: false,
      displacement: false,
      pistons: false,
      inductionUpgrade: false,
      intercooler: false,
      oilCooling: false,
      flywheel: false,
    },
    description: '8.9L Dual-Supercharged Drag V8 (1,500 hp sealed crate).',
  },
  '12.8L I6T Diesel': {
    id: '12.8L I6T Diesel',
    hp: 1080,
    nm: 4996,
    displacementCc: 12800,
    redlineRpm: 3500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 250,
    frontBalanceDeltaPct: 3,
    powerbandProfile: 'torquey-v8',
    description: 'Volvo Iron Knight 12.8L Turbo Diesel I6.',
  },
  '2400BHP 12.8L I6T Diesel': {
    id: '2400BHP 12.8L I6T Diesel',
    hp: 2400,
    nm: 5995,
    displacementCc: 12800,
    redlineRpm: 3500,
    stockAsp: 'ST',
    aspSwaps: [],
    weightDeltaKg: 250,
    frontBalanceDeltaPct: 3,
    powerbandProfile: 'torquey-v8',
    description: 'Iron Knight 2,400 hp 12.8L Turbo Diesel (Unimog exclusive).',
  },
  '670BHP Race Motor': {
    id: '670BHP Race Motor',
    hp: 671,
    nm: 1005,
    displacementCc: 0,
    redlineRpm: 14000,
    stockAsp: 'E',
    aspSwaps: [],
    weightDeltaKg: 40,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'stock',
    description: '670 BHP EV Race Motor.',
  },
  '1893BHP Motor': {
    id: '1893BHP Motor',
    hp: 1893,
    nm: 2358,
    displacementCc: 0,
    redlineRpm: 14000,
    stockAsp: 'E',
    aspSwaps: [],
    weightDeltaKg: 120,
    frontBalanceDeltaPct: 0,
    powerbandProfile: 'stock',
    description: '1,893 BHP Quad-Motor EV Package.',
  },
};

const ENGINE_NAME_ALIASES: Record<string, string> = {
  '1.0l superbike i4': '1.0L I4 - Motorbike Engine',
  '1.0l i4 motorbike engine': '1.0L I4 - Motorbike Engine',
  '1.1l v4 motorbike engine': '1.1L V4 - Motorbike Engine',
  '1.2l i3 motorbike engine': '1.2L I3 - Motorbike Engine',
  '1.4l i4 motorbike engine': '1.4L I4 - Motorbike Engine',
  '1.6l i4 turbo rally': '1.6L I4 - Turbo Rally',
  '1.6l i4 - turbo rally': '1.6L I4 - Turbo Rally',
  '2.0l f4 turbo rally': '2.0L F4 - Turbo Rally',
  '2.0l f4 - turbo rally': '2.0L F4 - Turbo Rally',
  '2.0 i4-t': '2.0L I4-T',
  '2.6l 4-rotor': '2.6L 4 Rotor - Racing',
  '2.6l 4-rotor racing': '2.6L 4 Rotor - Racing',
  '2.6l 4 rotor racing': '2.6L 4 Rotor - Racing',
  '3.0l v8': '3.0L V8 - Racing',
  '3.0l v8 racing': '3.0L V8 - Racing',
  '3.0l i6t': '3.0L I6-TT',
  '4.0 l v8-tt': '4.0L V8-TT',
  '4.0l v8 - twin turbo': '4.0L V8-TT',
  '5.2l v12-tt': '5.2L V12 - TT',
  '6.2l v8 (amg)': '6.2L AMG V8',
  '6.2l v8 - dsc': '6.2L V8 DSC',
  '6.2l v8 dsc': '6.2L V8 DSC',
  '7.2l racing v8': 'Racing 7.2L V8',
  'racing 7.2 v8': 'Racing 7.2L V8',
  '7.4l v8-tt': '7.4L V8TT',
};

function normalizeEngineLookupKey(raw: string): string {
  return raw
    .replace(/[\[\]]+/g, '')
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .replace(/[\s\-_]+/g, '')
    .trim();
}

const NORMALIZED_ENGINE_MAP: Record<string, FH6EngineSwapEntry> = (() => {
  const map: Record<string, FH6EngineSwapEntry> = {};
  for (const entry of Object.values(FH6_ENGINE_SWAPS_DB)) {
    map[normalizeEngineLookupKey(entry.id)] = entry;
  }
  for (const [alias, target] of Object.entries(ENGINE_NAME_ALIASES)) {
    const normAlias = normalizeEngineLookupKey(alias);
    if (FH6_ENGINE_SWAPS_DB[target] && !map[normAlias]) {
      map[normAlias] = FH6_ENGINE_SWAPS_DB[target];
    }
  }
  return map;
})();

export function normalizeFH6EngineName(raw: string): string {
  if (!raw) return 'Stock Engine';
  const bracketClean = raw.replace(/[\[\]]+/g, '').trim();
  const bracketCleanLower = bracketClean.toLowerCase();
  if (ENGINE_NAME_ALIASES[bracketCleanLower]) return ENGINE_NAME_ALIASES[bracketCleanLower];

  const sanitized = bracketClean.replace(/\([^)]*\)/g, '').trim();
  if (!sanitized || /^stock/i.test(sanitized)) return 'Stock Engine';

  if (FH6_ENGINE_SWAPS_DB[sanitized]) return sanitized;

  const lower = sanitized.toLowerCase();
  if (ENGINE_NAME_ALIASES[lower]) return ENGINE_NAME_ALIASES[lower];

  const norm = normalizeEngineLookupKey(sanitized);
  if (NORMALIZED_ENGINE_MAP[norm]) return NORMALIZED_ENGINE_MAP[norm].id;

  return sanitized;
}

/**
 * Removes duplicate engine swaps on the same car (e.g. "4.2L V8" and "4.2L V8 (442 hp)" or "4.0 L V8-TT" and "4.0L V8-TT").
 */
export function dedupeEngineSwapsList(
  engines: string[],
  stockCar?: Pick<Car, 'powerHp' | 'torqueNm' | 'engine' | 'availableAspirations'>
): string[] {
  const seenSignatures = new Set<string>();
  const result: string[] = ['Stock Engine'];

  for (const raw of engines) {
    if (!raw || raw === 'Stock Engine' || /^stock/i.test(raw)) continue;
    const canonical = normalizeFH6EngineName(raw);
    const spec = lookupEngineSwapSpec(canonical, stockCar);
    const sig = `${normalizeEngineLookupKey(spec.id)}|${spec.powerHp}|${spec.torqueNm}`;
    if (!seenSignatures.has(sig)) {
      seenSignatures.add(sig);
      result.push(canonical);
    }
  }
  return result;
}

export function detectNativeAspirationFromEngineString(
  engineText: string
): 'na' | 'turbo' | 'supercharged' {
  if (!engineText) return 'na';
  if (
    /\b(?:Twin-Turbo|Twin Turbo|Bi-Turbo|Biturbo|Quad-Turbo|Turbocharged|Turbo|V6-T|V8-TT|I6-TT|I6T|I4-T|I4T|F4-T|I5-T|I3-T|F6-T|F6TT|V6TT|V8TT|W12-TT|W12TT|R2-TT|R3-T)\b/i.test(
      engineText
    )
  ) {
    return 'turbo';
  }
  if (
    /\b(?:Supercharged|Supercharger|Twin-Supercharged|Kompressor|DSC|PDSC|CSC|G60)\b/i.test(
      engineText
    )
  ) {
    return 'supercharged';
  }
  return 'na';
}

function entryToSwapSpec(entry: FH6EngineSwapEntry): EngineSwapSpec {
  const nativeAspiration: 'na' | 'turbo' | 'supercharged' =
    entry.stockAsp === 'ST' || entry.stockAsp === 'TT'
      ? 'turbo'
      : entry.stockAsp === 'PDSC' || entry.stockAsp === 'CSC'
      ? 'supercharged'
      : 'na';

  const stockLabel =
    entry.stockAsp === 'NA'
      ? 'Stock (Naturally Aspirated)'
      : entry.stockAsp === 'ST' || entry.stockAsp === 'TT'
      ? 'Factory Twin-Turbo / Turbo (No Conversion)'
      : 'Stock Aspiration';

  const validAspirationConversions =
    entry.aspSwaps.length > 0
      ? [stockLabel, ...entry.aspSwaps.map((code) => ASP_CODE_TO_FULL[code])]
      : [stockLabel];

  const signKg = entry.weightDeltaKg >= 0 ? `+${entry.weightDeltaKg}` : `${entry.weightDeltaKg}`;
  return {
    id: entry.id,
    label: `${entry.id} (${entry.hp} hp / ${entry.nm} Nm / ${signKg} kg)`,
    powerHp: entry.hp,
    torqueNm: entry.nm,
    displacementCc: entry.displacementCc,
    redlineRpm: entry.redlineRpm,
    weightDeltaKg: entry.weightDeltaKg,
    frontBalanceDeltaPct: entry.frontBalanceDeltaPct,
    nativeAspiration,
    validAspirationConversions,
    powerbandProfile: entry.powerbandProfile,
    description: entry.description,
  };
}

export function lookupEngineSwapSpec(
  swapName: string,
  stockCar: Pick<Car, 'powerHp' | 'torqueNm' | 'engine' | 'availableAspirations'> = {
    powerHp: 300,
    torqueNm: 350,
    engine: 'Stock Engine',
  }
): EngineSwapSpec {
  if (!swapName || swapName === 'Stock Engine' || swapName.startsWith('Stock')) {
    const stockNative = detectNativeAspirationFromEngineString(stockCar.engine);
    const hasCustomAspiration =
      Array.isArray(stockCar.availableAspirations) &&
      stockCar.availableAspirations.some((a) => a !== 'Stock Aspiration');

    const validStockAsps =
      stockNative === 'turbo' && !hasCustomAspiration
        ? FACTORY_TURBO_LOCKED
        : stockCar.availableAspirations?.length
        ? stockCar.availableAspirations
        : ['Stock Aspiration', 'Twin Turbo', 'Positive-Displacement Supercharger', 'Centrifugal Supercharger'];

    return {
      id: 'Stock Engine',
      label: `Stock (${stockCar.engine})`,
      powerHp: stockCar.powerHp,
      torqueNm: stockCar.torqueNm,
      displacementCc: resolveEngineBaseDisplacementCc('', stockCar.engine),
      redlineRpm: inferRedlineFromEngineString(stockCar.engine),
      weightDeltaKg: 0,
      frontBalanceDeltaPct: 0,
      nativeAspiration: stockNative,
      validAspirationConversions: validStockAsps,
      powerbandProfile: stockNative === 'turbo' ? 'turbo-v8' : 'stock',
      description: `Factory ${stockCar.engine} (${stockCar.powerHp} hp / ${stockCar.torqueNm} Nm).`,
    };
  }

  const sanitized = swapName.replace(/[\[\]]+/g, '').trim();
  const aliasTarget = ENGINE_NAME_ALIASES[sanitized.toLowerCase()];
  if (aliasTarget && FH6_ENGINE_SWAPS_DB[aliasTarget]) {
    return entryToSwapSpec(FH6_ENGINE_SWAPS_DB[aliasTarget]);
  }
  const clean = sanitized.replace(/\([^)]*\)/g, '').trim();
  const normKey = normalizeEngineLookupKey(sanitized);

  if (FH6_ENGINE_SWAPS_DB[sanitized]) {
    return entryToSwapSpec(FH6_ENGINE_SWAPS_DB[sanitized]);
  }
  if (FH6_ENGINE_SWAPS_DB[clean]) {
    return entryToSwapSpec(FH6_ENGINE_SWAPS_DB[clean]);
  }
  if (NORMALIZED_ENGINE_MAP[normKey]) {
    return entryToSwapSpec(NORMALIZED_ENGINE_MAP[normKey]);
  }

  // Fallback for unknown custom strings
  const hpMatch = sanitized.match(/\((\d+)\s*(?:bhp|hp)\)/i);
  const parsedHp = hpMatch ? parseInt(hpMatch[1], 10) : Math.max(stockCar.powerHp + 65, 320);
  const nativeAsp = detectNativeAspirationFromEngineString(sanitized);

  return {
    id: sanitized,
    label: `${sanitized} (${parsedHp} hp)`,
    powerHp: parsedHp,
    torqueNm: Math.round(parsedHp * 0.95),
    displacementCc: resolveEngineBaseDisplacementCc(sanitized, stockCar.engine),
    redlineRpm: inferRedlineFromEngineString(sanitized),
    weightDeltaKg: /V12/i.test(sanitized) ? -20 : /V10/i.test(sanitized) ? 15 : 0,
    frontBalanceDeltaPct: 0,
    nativeAspiration: nativeAsp,
    validAspirationConversions:
      nativeAsp === 'turbo'
        ? FACTORY_TURBO_LOCKED
        : ['Stock (Naturally Aspirated)', 'Twin Turbo', 'Positive-Displacement Supercharger', 'Centrifugal Supercharger'],
    powerbandProfile: /V12/i.test(sanitized) ? 'screamer-v12' : 'torquey-v8',
    description: `Forza Engine Conversion: ${sanitized}.`,
  };
}

export function inferRedlineFromEngineString(engineDesc: string): number {
  if (/Electric|Motor/i.test(engineDesc)) return 14000;
  if (/7\.2.*V8/i.test(engineDesc)) return 7100;
  if (/V12|F140|Racing\s*V8|4\s*Rotor|2\.6L\s*4\s*Rotor/i.test(engineDesc)) return 8800;
  if (/V10|GT3|Flat-6|1\.6L\s*I4|VTEC|2ZZ|K20|F20C/i.test(engineDesc)) return 8400;
  if (/Rotor|Rotary|13B/i.test(engineDesc)) return 8500;
  if (/V8|I6|V6/i.test(engineDesc)) return 7100;
  return 7200;
}

export function resolveEngineBaseDisplacementCc(
  engineSwapName: string,
  fallbackCarEngine: string
): number {
  const isSwapped =
    Boolean(engineSwapName) &&
    engineSwapName !== 'Stock Engine' &&
    !engineSwapName.startsWith('Stock');

  if (isSwapped) {
    const cleanSwap = engineSwapName.replace(/[\[\]]+/g, '').trim();
    const aliasTarget = ENGINE_NAME_ALIASES[cleanSwap.toLowerCase()];
    if (aliasTarget && FH6_ENGINE_SWAPS_DB[aliasTarget]) {
      return FH6_ENGINE_SWAPS_DB[aliasTarget].displacementCc;
    }
    if (FH6_ENGINE_SWAPS_DB[cleanSwap]) {
      return FH6_ENGINE_SWAPS_DB[cleanSwap].displacementCc;
    }
    const norm = normalizeEngineLookupKey(cleanSwap);
    if (NORMALIZED_ENGINE_MAP[norm]) {
      return NORMALIZED_ENGINE_MAP[norm].displacementCc;
    }
    if (/7\.2/i.test(engineSwapName)) return 7210;
    if (/4\.5/i.test(engineSwapName)) return 4498;
    if (/6\.2/i.test(engineSwapName)) return /AMG|M156|510/i.test(engineSwapName) ? 6208 : 6162;
  }

  const target = isSwapped ? engineSwapName : fallbackCarEngine;
  const ccMatch = target.match(/(\d+[\d,]*)\s*cc/i);
  if (ccMatch) return parseInt(ccMatch[1].replace(/,/g, ''), 10);

  if (/8\.0/i.test(target)) return 8000;
  if (/6\.2/i.test(target)) return /AMG|M156|510/i.test(target) ? 6208 : 6162;
  if (/1\.6.*vvt|b16/i.test(target)) return 1595;

  const literMatch = target.match(/(\d+\.?\d*)\s*L/i);
  if (literMatch) return Math.round(parseFloat(literMatch[1]) * 1000);

  return 2000;
}

export function getEngineSlotAvailability(
  stockCar: Pick<Car, 'engine'>,
  engineSwapName: string,
  activeAspiration: 'na' | 'turbo' | 'supercharged'
): EngineSlotAvailability {
  const isSwapped =
    Boolean(engineSwapName) &&
    engineSwapName !== 'Stock Engine' &&
    !engineSwapName.startsWith('Stock');
  const activeEngineStr = isSwapped ? engineSwapName : stockCar.engine;
  const isForcedInduction = activeAspiration === 'turbo' || activeAspiration === 'supercharged';

  if (/Electric|BHP Motor/i.test(activeEngineStr)) {
    return {
      intake: false,
      intakeManifold: false,
      fuelSystem: false,
      ignition: false,
      exhaust: false,
      camshaft: false,
      valves: false,
      displacement: false,
      pistons: false,
      inductionUpgrade: false,
      intercooler: false,
      oilCooling: false,
      flywheel: false,
    };
  }

  const baseSlots: EngineSlotAvailability = {
    intake: true,
    intakeManifold: !isForcedInduction,
    fuelSystem: true,
    ignition: true,
    exhaust: true,
    camshaft: true,
    valves: true,
    displacement: true,
    pistons: true,
    inductionUpgrade: isForcedInduction,
    intercooler: isForcedInduction,
    oilCooling: true,
    flywheel: true,
  };

  if (isSwapped) {
    const norm = normalizeEngineLookupKey(engineSwapName);
    const dbEntry = NORMALIZED_ENGINE_MAP[norm];
    if (dbEntry?.restrictedSlots) {
      return { ...baseSlots, ...dbEntry.restrictedSlots };
    }
  }

  return baseSlots;
}

/**
 * Unified Per-Car Official Conversions (eliminates duplicate tables in cars.ts & fh6Engines.ts)
 */
export const PER_CAR_OFFICIAL_CONVERSIONS: Record<
  string,
  {
    availableEngines: string[];
    availableDrivetrains: string[];
    availableAspirations: string[];
  }
> = {
  'Mercedes-AMG GT Black Series': {
    availableEngines: ['Stock Engine', '6.0L V12 Racing', '1.6L V6-T'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  "Mercedes-AMG GT Black Series 'Welcome Pack'": {
    availableEngines: ['Stock Engine', '6.0L V12 Racing', '1.6L V6-T'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  'Mercedes-Benz C 63 AMG Coupé Black Series': {
    availableEngines: ['Stock Engine', '6.2L V8', '5.2L V10', '6.0L V12 Racing'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Positive-Displacement Supercharger',
      'Centrifugal Supercharger',
    ],
  },
  'Mercedes-AMG GT R': {
    availableEngines: ['Stock Engine', '6.2L V8', '5.2L V10', '6.0L V12 Racing'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  'Mercedes-AMG GT 63 4MATIC+': {
    availableEngines: ['Stock Engine', '6.0L V12 Racing'],
    availableDrivetrains: ['Stock', 'RWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  "Ferrari FXX-K Evo 'Welcome Pack'": {
    availableEngines: ['Stock Engine'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration', 'Twin Turbo'],
  },
  'Ferrari FXX-K Evo': {
    availableEngines: ['Stock Engine'],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration', 'Twin Turbo'],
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
    availableAspirations: [
      'Stock Aspiration',
      'Single Turbo',
      'Centrifugal Supercharger',
    ],
  },
  '1955 Chevrolet 150 Utility Sedan': {
    availableEngines: [
      'Stock Engine',
      '7.4L V8',
      '6.2L V8',
      '8.4L V10',
      '5.5L V8',
      '6.2L V8-PDSC',
      'Racing 7.2L V8',
      '8.9L V8 DSC',
      '7.4L V8TT',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Positive-Displacement Supercharger',
    ],
  },
  '1971 Plymouth Cuda 426 HEMI': {
    availableEngines: [
      'Stock Engine',
      '6.2L V8',
      '6.2L V8-PDSC',
      '7.4L V8',
      '7.7L V12',
      '8.4L V10',
      'Racing 7.2L V8',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Positive-Displacement Supercharger',
      'Centrifugal Supercharger',
    ],
  },
  '1974 Toyota Corolla SR5': {
    availableEngines: [
      'Stock Engine',
      '1.6L I4',
      '2.4L F4',
      '2.0L I4 - Turbo',
      '2.6L I6-TT',
      '1.6L I4 - Turbo Rally',
      'Racing 3.0L I6T',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Centrifugal Supercharger',
    ],
  },
  '1982 DeLorean DMC-12': {
    availableEngines: [
      'Stock Engine',
      '4.0L V8',
      '6.2L V8',
      '3.0L V8 - Racing',
      '5.0L V10',
      '7.4L V8TT',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Single Turbo',
      'Positive-Displacement Supercharger',
    ],
  },
  '1985 Toyota Sprinter Trueno GT Apex': {
    availableEngines: [
      'Stock Engine',
      '2.0L I4 - VVT',
      '2.4L F4',
      '2.0L I4 - Turbo',
      '1.6L I3-T',
      '2.5L I6-T',
      '2.6L I6-TT',
      '2.6L 4 Rotor - Racing',
      'Racing 3.0L I6T',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Centrifugal Supercharger',
    ],
  },
  '1997 Mitsubishi GTO': {
    availableEngines: [
      'Stock Engine',
      '2.0L I4 - Turbo',
      '2.6L I6-TT',
      '2.0L F4 - Turbo Rally',
      '6.2L V8',
      '4.8L V10',
      '4.0L V8-TT',
    ],
    availableDrivetrains: ['Stock', 'RWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  '1997 Toyota Soarer 2.5 GT-T': {
    availableEngines: [
      'Stock Engine',
      '2.0L I4 - Turbo',
      '2.6L I6-TT',
      '3.0L I6 - TT',
      '6.2L V8',
      '2.6L 4 Rotor - Racing',
      '4.0L V8-TT',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  "1998 Nissan Silvia K's Aero": {
    availableEngines: [
      'Stock Engine',
      '2.0L I4 - Turbo',
      '2.5L I6-T',
      '2.6L I6-TT',
      '1.6L I4 - Turbo Rally',
      '3.2L I6',
      '2.6L 4 Rotor - Racing',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  '1998 TVR Cerbera Speed 12': {
    availableEngines: [
      'Stock Engine',
      '4.0L I6',
      '5.0L V8',
      '8.4L V10',
      'Racing V12',
      'Racing 7.2L V8',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Positive-Displacement Supercharger',
    ],
  },
  '2003 Aston Martin DB7 GT': {
    availableEngines: [
      'Stock Engine',
      '6.2L V8',
      '5.0L V8',
      '7.0L V12',
      '3.0L V6-TT',
      '6.5L V12 Hybrid',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Positive-Displacement Supercharger',
    ],
  },
  '2013 Wuling Sunshine S': {
    availableEngines: [
      'Stock Engine',
      '1.8L I4-DSC',
      '1.6L I4 - Turbo Rally',
      '6.2L V8',
      'Racing 3.0L I6T',
      'Racing 7.2L V8',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: [
      'Stock Aspiration',
      'Twin Turbo',
      'Centrifugal Supercharger',
    ],
  },
  '2017 Toyota JPN Taxi': {
    availableEngines: [
      'Stock Engine',
      '2.4L F4',
      '2.0L I4 - Turbo',
      '2.6L I6-TT',
      '4.0L V8-TT',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration', 'Twin Turbo'],
  },
  '2018 Audi RS 4 Avant': {
    availableEngines: [
      'Stock Engine',
      '6.2L AMG V8',
      '5.2L V10',
      'Racing 3.0L I6T',
    ],
    availableDrivetrains: ['Stock', 'RWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  '2018 Dodge Challenger SRT Demon': {
    availableEngines: [
      'Stock Engine',
      '6.2L V8',
      '6.2L V8-PDSC',
      '7.4L V8',
      '7.7L V12',
      '8.4L V10',
      'Racing 7.2L V8',
    ],
    availableDrivetrains: ['Stock', 'AWD'],
    availableAspirations: ['Stock Aspiration'],
  },
  '2021 Volkswagen Golf R': {
    availableEngines: [
      'Stock Engine',
      '1.8L I4-DSC',
      '2.0L I4-T',
      '2.5L I5 Turbo',
      '2.5L I5-T',
      '4.2L V8',
    ],
    availableDrivetrains: ['Stock', 'RWD'],
    availableAspirations: ['Stock Aspiration'],
  },
};

export function getOfficialCarConversions(name: string, year?: number) {
  if (year) {
    const yearKey = `${year} ${name}`;
    if (PER_CAR_OFFICIAL_CONVERSIONS[yearKey]) {
      return PER_CAR_OFFICIAL_CONVERSIONS[yearKey];
    }
  }
  return PER_CAR_OFFICIAL_CONVERSIONS[name];
}

export function inferEngineSwapsForCar(
  car: Pick<Car, 'name' | 'make' | 'year' | 'engine' | 'weightKg' | 'powerHp' | 'drivetrain'>
): string[] {
  const exact = getOfficialCarConversions(car.name, car.year);
  if (exact) {
    return dedupeEngineSwapsList(exact.availableEngines);
  }

  const make = (car.make || car.name.split(/\s+/)[0] || '').toLowerCase();
  const nameLower = car.name.toLowerCase();
  const engineLower = (car.engine || '').toLowerCase();

  if (/electric|ev\b|motor|kwh|taycan|evija|nevera|i-pace/i.test(engineLower)) {
    return ['Stock Engine'];
  }

  let list: string[];
  if (
    car.weightKg <= 850 ||
    car.powerHp <= 120 ||
    /595|iset|peel|reliant|cappuccino|beat|az-1|s800|z gt|n360|mini|manx|city/i.test(nameLower)
  ) {
    list = [
      'Stock Engine',
      '1.0L I4 - Motorbike Engine',
      '1.4L I4 - Motorbike Engine',
      '1.3L 2 Rotor',
      '1.6L I4 - VVT',
      '1.6L I4 - Turbo Rally',
      '2.0L I4 - VVT',
    ];
  } else if (
    car.weightKg >= 2350 ||
    /f-150|f-250|f-450|raptor|ram|silverado|colorado|zr2|titan|tundra|tacoma|bronco|wrangler|gladiator|trophy|unimog|6x6|defender|g 63|g 65|x-class|warthog/i.test(
      nameLower
    )
  ) {
    list = ['Stock Engine', '6.2L V8', '6.2L V8-PDSC', '6.7L V8T Diesel', 'Racing 7.2L V8', '7.4L V8TT'];
  } else if (make.includes('mercedes')) {
    list = ['Stock Engine', '6.2L V8', '5.2L V10', '4.0L V8-TT', '6.0L V12 Racing'];
  } else if (make === 'bmw') {
    list = ['Stock Engine', '3.2L I6', '3.0L I6-TT', '4.0L V8', '4.4L V8-TT', '5.0L V10', '6.2L V8'];
  } else if (make === 'audi') {
    list = ['Stock Engine', '2.5L I5-T', '2.9L V6-TT', '4.2L V8', '4.0L V8-TT', '5.2L V10'];
  } else if (make === 'porsche') {
    list = ['Stock Engine', '2.0L F4 - Turbo Rally', '3.8L V6-TT', '4.0L V8-TT', '5.2L V10', 'Racing V12'];
  } else if (make === 'ferrari') {
    list = ['Stock Engine', '4.5L V8', '6.0L V12 Racing', 'Racing V12', '6.5L V12'];
  } else if (make === 'lamborghini') {
    list = ['Stock Engine', '5.2L V10', '4.0L V8-TT', '6.5L V12', 'Racing V12'];
  } else if (make === 'mclaren') {
    list = ['Stock Engine', '4.0L V8-TT', '6.0L V12 Racing', 'Racing V12', '1.6L V6-T'];
  } else if (make === 'aston martin') {
    list = ['Stock Engine', '4.0L V8-TT', '5.2L V12 - TT', '6.5L V12', '7.0L V12'];
  } else if (
    ['chevrolet', 'cadillac', 'pontiac', 'buick', 'gmc', 'holden', 'hsv'].includes(make)
  ) {
    list = ['Stock Engine', '5.5L V8', '6.2L V8', '6.2L V8-PDSC', '7.0L V8', '8.4L V10', 'Racing 7.2L V8'];
  } else if (['ford', 'shelby', 'mercury'].includes(make)) {
    list = ['Stock Engine', '2.0L F4 - Turbo Rally', '3.5L V6-TT', '5.2L V8', '6.2L V8', 'Racing 7.2L V8'];
  } else if (['dodge', 'plymouth', 'chrysler', 'amc'].includes(make)) {
    list = ['Stock Engine', '6.2L V8', '6.2L V8-PDSC', '7.4L V8', '8.4L V10', 'Racing 7.2L V8'];
  } else if (['mazda', 'eunos'].includes(make)) {
    list = ['Stock Engine', '1.3L 2 Rotor', '1.3L R2-TT', '2.0L R3-T', '2.6L 4 Rotor - Racing', '6.2L V8'];
  } else if (['nissan', 'datsun', 'infiniti'].includes(make)) {
    list = ['Stock Engine', '2.0L I4-T', '2.6L I6-TT', '3.8L V6-TT', '6.2L V8', 'Racing 3.0L I6T'];
  } else if (['toyota', 'lexus'].includes(make)) {
    list = ['Stock Engine', '1.6L I3-T', '2.5L I6-T', '3.0L I6 Turbo', 'Racing 3.0L I6T', '4.8L V10'];
  } else if (['honda', 'acura'].includes(make)) {
    list = ['Stock Engine', '1.6L I4 - VVT', '2.0L I4 - VVT', '2.0L I4-T', '1.6L I4 - Turbo Rally', '3.5L V6-TT'];
  } else if (make === 'subaru') {
    list = ['Stock Engine', '2.0L F4 - Turbo Rally', '3.0L I6 Turbo', '6.2L V8', 'Racing 7.2L V8'];
  } else if (make === 'mitsubishi') {
    list = ['Stock Engine', '1.6L I4 - Turbo Rally', '2.0L I4-T', '2.0L F4 - Turbo Rally', '6.2L V8'];
  } else if (['alfa romeo', 'lancia', 'fiat', 'abarth', 'maserati'].includes(make)) {
    list = ['Stock Engine', '1.6L I4 - Turbo Rally', '1.8L I4 - Twin Charged', '2.9L V6-TT', 'Racing V6', '4.7L V8'];
  } else if (['volkswagen', 'peugeot', 'renault', 'mini', 'vauxhall', 'opel'].includes(make)) {
    list = ['Stock Engine', '1.6L I4 - Turbo Rally', '2.0L I4 - VVT', '2.0L I4-T', '2.5L I5-T'];
  } else if (['jaguar', 'lotus', 'tvr', 'noble', 'ariel', 'bac', 'caterham'].includes(make)) {
    list = ['Stock Engine', '1.4L I4 - Motorbike Engine', '2.0L I4-T', '3.0L V8 - Racing', '6.2L V8', '7.7L V12'];
  } else if (car.powerHp >= 600) {
    list = ['Stock Engine', '5.2L V10', '4.0L V8-TT', '6.5L V12', 'Racing V12'];
  } else {
    list = ['Stock Engine', '2.0L I4-T', '3.2L I6', '6.2L V8', '5.2L V10'];
  }

  return dedupeEngineSwapsList(list);
}

export function deriveCarConversions(item: {
  name: string;
  make?: string;
  year?: number;
  engine: string;
  weightKg?: number;
  powerHp?: number;
  drivetrain: Drivetrain;
  piClass: PIClass;
}): {
  availableEngines: string[];
  availableDrivetrains: string[];
  availableAspirations: string[];
} {
  const exact = getOfficialCarConversions(item.name, item.year);
  if (exact) {
    return {
      availableEngines: dedupeEngineSwapsList(exact.availableEngines),
      availableDrivetrains: exact.availableDrivetrains,
      availableAspirations: exact.availableAspirations,
    };
  }

  const availableDrivetrains =
    item.drivetrain === 'AWD' ? ['Stock', 'RWD'] : ['Stock', 'AWD'];

  const nativeAsp = detectNativeAspirationFromEngineString(item.engine);
  const availableAspirations =
    nativeAsp === 'turbo'
      ? ['Stock Aspiration']
      : /I4|I6|Rotary/i.test(item.engine)
      ? [
          'Stock Aspiration',
          'Single Turbo',
          'Positive-Displacement Supercharger',
          'Centrifugal Supercharger',
        ]
      : [
          'Stock Aspiration',
          'Twin Turbo',
          'Positive-Displacement Supercharger',
          'Centrifugal Supercharger',
        ];

  const availableEngines = inferEngineSwapsForCar({
    name: item.name,
    make: item.make,
    year: item.year || 2020,
    engine: item.engine,
    weightKg: item.weightKg || 1400,
    powerHp: item.powerHp || 300,
    drivetrain: item.drivetrain,
  });

  return {
    availableEngines,
    availableDrivetrains,
    availableAspirations,
  };
}

function parseAvailableAspirationStrings(rawAspirations: string[]): AllowedAspSwapCode[] {
  const parsedSwaps: AllowedAspSwapCode[] = [];
  for (const raw of rawAspirations) {
    if (/^stock/i.test(raw)) continue;
    if (/centrifugal|\bcsc\b/i.test(raw) && !parsedSwaps.includes('CSC')) parsedSwaps.push('CSC');
    else if (/positive-displacement|roots|twin-screw|\bpdsc\b/i.test(raw) && !parsedSwaps.includes('PDSC')) {
      parsedSwaps.push('PDSC');
    } else if (/twin\s*turbo|\btt\b/i.test(raw) && !parsedSwaps.includes('TT')) {
      parsedSwaps.push('TT');
    } else if (/single\s*turbo|\bturbo\b|\bst\b/i.test(raw) && !/twin/i.test(raw) && !parsedSwaps.includes('ST')) {
      parsedSwaps.push('ST');
    }
  }
  return parsedSwaps;
}

export function resolveActiveEngineAspirationRules(
  stockCar: Pick<Car, 'name' | 'year' | 'engine' | 'availableAspirations' | 'wikiVerified'>,
  selectedEngineSwap: string
): {
  stockAsp: AspirationCode;
  aspSwaps: AllowedAspSwapCode[];
  engineDisplayName: string;
} {
  const normalizedSwap = normalizeFH6EngineName(selectedEngineSwap);

  if (normalizedSwap !== 'Stock Engine' && FH6_ENGINE_SWAPS_DB[normalizedSwap]) {
    const entry = FH6_ENGINE_SWAPS_DB[normalizedSwap];
    return {
      stockAsp: entry.stockAsp,
      aspSwaps: entry.aspSwaps,
      engineDisplayName: entry.id,
    };
  }

  const eng = stockCar.engine || '';
  if (/electric|motor|kwh|ev\b/i.test(eng)) {
    return { stockAsp: 'E', aspSwaps: [], engineDisplayName: eng };
  }

  const native = detectNativeAspirationFromEngineString(eng);
  let stockAsp: AspirationCode = 'NA';
  if (native === 'turbo') {
    stockAsp = /twin|tt|v8-tt|v6-tt|i6-tt|r2-tt|w12/i.test(eng) ? 'TT' : 'ST';
  } else if (native === 'supercharged') {
    stockAsp = /centrifugal|csc/i.test(eng) ? 'CSC' : 'PDSC';
  }

  const perCar = getOfficialCarConversions(stockCar.name, stockCar.year);
  if (perCar) {
    return {
      stockAsp,
      aspSwaps: parseAvailableAspirationStrings(perCar.availableAspirations),
      engineDisplayName: eng,
    };
  }

  if (stockCar.wikiVerified && Array.isArray(stockCar.availableAspirations)) {
    return {
      stockAsp,
      aspSwaps: parseAvailableAspirationStrings(stockCar.availableAspirations),
      engineDisplayName: eng,
    };
  }

  if (stockAsp === 'TT') {
    if (/2\.6l|rb26|1\.3l|13b|rotary|2jz/i.test(eng)) {
      return { stockAsp, aspSwaps: ['ST'], engineDisplayName: eng };
    }
    return { stockAsp, aspSwaps: [], engineDisplayName: eng };
  }
  if (stockAsp === 'ST') return { stockAsp, aspSwaps: [], engineDisplayName: eng };
  if (stockAsp === 'PDSC') {
    return /6\.2l|v8/i.test(eng) && !/8\.9l/i.test(eng)
      ? { stockAsp, aspSwaps: ['TT'], engineDisplayName: eng }
      : { stockAsp, aspSwaps: [], engineDisplayName: eng };
  }

  if (/v12/i.test(eng)) return { stockAsp: 'NA', aspSwaps: ['TT'], engineDisplayName: eng };
  if (/v10/i.test(eng)) {
    return /8\.4l|8\.0l|viper/i.test(eng)
      ? { stockAsp: 'NA', aspSwaps: ['TT', 'PDSC', 'CSC'], engineDisplayName: eng }
      : { stockAsp: 'NA', aspSwaps: ['TT', 'CSC'], engineDisplayName: eng };
  }
  if (/v8/i.test(eng)) {
    return /4\.5l|3\.0l|4\.0l/i.test(eng)
      ? { stockAsp: 'NA', aspSwaps: ['TT', 'CSC'], engineDisplayName: eng }
      : { stockAsp: 'NA', aspSwaps: ['TT', 'PDSC', 'CSC'], engineDisplayName: eng };
  }
  if (/v6/i.test(eng)) return { stockAsp: 'NA', aspSwaps: ['TT', 'CSC'], engineDisplayName: eng };
  return { stockAsp: 'NA', aspSwaps: ['ST', 'CSC'], engineDisplayName: eng };
}
