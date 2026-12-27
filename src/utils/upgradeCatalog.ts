import { Car, PIClass, lookupEngineSwapSpec } from '../data/cars';
import { inferRedlineFromEngineString } from '../data/fh6Engines';
import {
  InstalledBuildConfig,
  resolveEngineAspirationOptions,
  resolveActiveAspirationCategory,
  getEngineSlotAvailability,
  resolveEngineBaseDisplacementCc,
  calculateEngineDisplacementCc,
  parseDisplacementCc as parseUnifiedDisplacementCc,
  estimateOptionUpgradeDelta,
  StandardPartTier,
} from './tuningCalculations';

export type MasterCategoryId =
  | 'engine'
  | 'platform'
  | 'drivetrain'
  | 'tires'
  | 'aero'
  | 'conversions';

export interface UpgradePartOption {
  id: string | number;
  name: string;
  tierLabel: 'STOCK' | 'STREET' | 'SPORT' | 'RACE' | 'RALLY' | 'OFFROAD' | 'DRIFT' | 'CONVERSION';
  costCr: number;
  weightDeltaKg: number;
  piDeltaEstimate: number;
  statBadge?: string;
  unlocksBanner?: string;
  hokihoshiNote?: string;
}

export interface SubCategoryDefinition {
  id: string;
  masterId: MasterCategoryId;
  title: string;
  shortTitle: string;
  configKey: keyof InstalledBuildConfig;
  description: string;
  getOptions: (car: Car, config: InstalledBuildConfig) => UpgradePartOption[];
  isVisible?: (car: Car, config: InstalledBuildConfig) => boolean;
}

export interface DynoDataPoint {
  rpm: number; // e.g., 1000 to 10000
  rpmK: number; // e.g., 1.0 to 10.0
  stockHp: number;
  stockTorqueNm: number;
  upgradedHp: number;
  upgradedTorqueNm: number;
}

export interface GearingGraphGearLine {
  gearNumber: number;
  ratio: number;
  startRpmK: number;
  endRpmK: number;
  startSpeedKmh: number;
  maxSpeedKmh: number;
}

/**
 * Parses engine displacement in cc using the unified FH6 Single Source of Truth.
 */
export function parseDisplacementCc(engineStr: string, displacementTier?: string): number {
  return parseUnifiedDisplacementCc(
    engineStr,
    (displacementTier as StandardPartTier) || 'stock'
  );
}

/**
 * Computes stock and upgraded Redline RPM using the unified FH6 engine swap database & slot availability.
 */
export function computeRedlineRpm(
  stockCar: Car,
  config: Partial<InstalledBuildConfig>
): { stockRedlineRpm: number; upgradedRedlineRpm: number } {
  const engineName = config.engineSwap || 'Stock Engine';
  const isSwapped =
    Boolean(engineName) &&
    engineName !== 'Stock Engine' &&
    !engineName.startsWith('Stock');
  const activeEngineDesc = isSwapped ? engineName : stockCar.engine;

  const engineSpec = lookupEngineSwapSpec(engineName, stockCar);
  const stockRedlineRpm =
    isSwapped && engineSpec.redlineRpm
      ? engineSpec.redlineRpm
      : inferRedlineFromEngineString(stockCar.engine);

  const slots = getEngineSlotAvailability(stockCar, config);
  let camBonus = 0;
  if (!/Electric|BHP Motor/i.test(activeEngineDesc) && slots.camshaft) {
    if (config.camshaft === 'sport') camBonus = 600;
    else if (config.camshaft === 'race') camBonus = 1300;
  }

  return {
    stockRedlineRpm,
    upgradedRedlineRpm: stockRedlineRpm + camBonus,
  };
}

/**
 * Generates realistic Stock vs. Upgraded Torque (N·m) and Power (hp) curves across the RPM band
 * for the live SVG Dyno Graph in UPGRADE SHOP.
 */
export function generateDynoCurves(
  stockCar: Car,
  configuredCar: Car,
  config: Partial<InstalledBuildConfig>
): {
  points: DynoDataPoint[];
  stockRedlineK: number;
  upgradedRedlineK: number;
  maxGraphRpmK: number;
  peakHpRpm: number;
  peakTorqueRpm: number;
} {
  const { stockRedlineRpm, upgradedRedlineRpm } = computeRedlineRpm(stockCar, config);
  const stockRedlineK = Number((stockRedlineRpm / 1000).toFixed(1));
  const upgradedRedlineK = Number((upgradedRedlineRpm / 1000).toFixed(1));
  const maxGraphRpmK = Math.max(9.0, Math.ceil(upgradedRedlineK + 0.5));

  const aspCat = resolveActiveAspirationCategory(
    stockCar,
    config.engineSwap || 'Stock Engine',
    config.aspirationSwap || 'stock'
  );
  const isCentri = config.aspirationSwap === 'centrifugal';

  const points: DynoDataPoint[] = [];
  const stepK = 0.5;

  for (let rpmK = 1.0; rpmK <= maxGraphRpmK; rpmK = Number((rpmK + stepK).toFixed(1))) {
    // Stock normalized progress (0..1)
    const sNorm = Math.min(1.12, Math.max(0, (rpmK - 0.8) / (stockRedlineK - 0.8)));
    const uNorm = Math.min(1.12, Math.max(0, (rpmK - 0.8) / (upgradedRedlineK - 0.8)));

    // Shape torque curve based on aspiration
    const calcTorqueFactor = (norm: number, centri: boolean, cat: string): number => {
      if (norm > 1.02) return 0;
      if (centri) {
        // Centrifugal supercharger builds boost linearly with RPM, peaking near 0.82 of redline
        return Math.max(0.35, Math.sin(Math.min(1, norm) * Math.PI * 0.72) * (0.62 + 0.44 * norm));
      }
      if (cat === 'turbo') {
        // Broad mid-range plateau from 0.35 to 0.78 of redline
        const spool = 1 - Math.exp(-norm * 5.2);
        const topDrop = norm > 0.75 ? 1 - (norm - 0.75) * 0.65 : 1;
        return Math.max(0.3, spool * topDrop);
      }
      if (cat === 'supercharged') {
        // Instant low-RPM positive-displacement torque
        const base = 0.78 + 0.22 * Math.sin(norm * Math.PI * 0.85);
        return Math.max(0.45, base);
      }
      // Naturally Aspirated high-RPM swell
      return Math.max(0.38, 0.58 + 0.42 * Math.sin(Math.pow(norm, 0.85) * Math.PI * 0.88));
    };

    const sTqFactor = sNorm <= 1.0 ? calcTorqueFactor(sNorm, false, 'na') : 0;
    const uTqFactor = uNorm <= 1.0 ? calcTorqueFactor(uNorm, isCentri, aspCat) : 0;

    const stockTorqueNm = Math.round(stockCar.torqueNm * sTqFactor);
    const upgradedTorqueNm = Math.round(configuredCar.torqueNm * uTqFactor);

    // Power curve rises with RPM and peaks around 88%-94% of redline
    const calcHpFactor = (norm: number, centri: boolean): number => {
      if (norm > 1.02) return 0;
      if (centri) {
        return Math.pow(Math.min(1, norm), 1.35);
      }
      const peakNorm = 0.91;
      if (norm <= peakNorm) {
        return Math.pow(norm / peakNorm, 1.18);
      }
      return Math.max(0.75, 1 - (norm - peakNorm) * 1.15);
    };

    const stockHp = sNorm <= 1.0 ? Math.round(stockCar.powerHp * calcHpFactor(sNorm, false)) : 0;
    const upgradedHp =
      uNorm <= 1.0 ? Math.round(configuredCar.powerHp * calcHpFactor(uNorm, isCentri)) : 0;

    points.push({
      rpm: Math.round(rpmK * 1000),
      rpmK,
      stockHp,
      stockTorqueNm,
      upgradedHp,
      upgradedTorqueNm,
    });
  }

  return {
    points,
    stockRedlineK,
    upgradedRedlineK,
    maxGraphRpmK,
    peakHpRpm: Math.round(upgradedRedlineRpm * (isCentri ? 0.96 : 0.91)),
    peakTorqueRpm: Math.round(upgradedRedlineRpm * (isCentri ? 0.82 : aspCat === 'turbo' ? 0.55 : 0.68)),
  };
}

/**
 * Generates the RPM (x1000) vs. Speed (km/h) sawtooth Gearing Graph lines for TUNING GARAGE (09:57-10:29).
 */
export function generateGearingGraphData(
  gears: number[],
  finalDrive: number,
  estimatedTopSpeedKmh: number,
  redlineRpm: number = 8000
): {
  gearLines: GearingGraphGearLine[];
  redlineRpmK: number;
  maxAxisRpmK: number;
  maxAxisSpeedKmh: number;
  maxGraphRpmK: number;
  maxGraphSpeedKmh: number;
} {
  const redlineRpmK = Number((redlineRpm / 1000).toFixed(2));
  const maxAxisRpmK = Math.max(9.0, Math.ceil(redlineRpmK + 1.0));
  const safeGears = gears.length > 0 ? gears : [2.85, 2.05, 1.55, 1.22, 0.98, 0.82];
  const lastGearRatio = safeGears[safeGears.length - 1] || 0.82;

  // Scale top speed inversely with finalDrive adjustments around baseline
  const speedAtTopGearRedline = Math.max(140, estimatedTopSpeedKmh);

  const gearLines: GearingGraphGearLine[] = safeGears.map((ratio, idx) => {
    const safeRatio = Math.max(0.35, ratio);
    // Speed in each gear is inversely proportional to its gear ratio relative to the top gear
    const rawMaxSpeed = speedAtTopGearRedline * (lastGearRatio / safeRatio) * (3.45 / Math.max(2.0, finalDrive));
    // Normalize so the final gear hits speedAtTopGearRedline at redline
    const normFactor = speedAtTopGearRedline / (speedAtTopGearRedline * (3.45 / Math.max(2.0, finalDrive)));
    const maxSpeedKmh = Number(Math.min(490, rawMaxSpeed * normFactor).toFixed(1));

    const prevMaxSpeed =
      idx === 0
        ? 0
        : Number(
            Math.min(
              maxSpeedKmh * 0.92,
              speedAtTopGearRedline * (lastGearRatio / Math.max(0.35, safeGears[idx - 1]))
            ).toFixed(1)
          );

    const startRpmK =
      idx === 0
        ? 1.2
        : Number(Math.max(2.5, Math.min(redlineRpmK * 0.92, redlineRpmK * (prevMaxSpeed / Math.max(1, maxSpeedKmh)))).toFixed(2));

    return {
      gearNumber: idx + 1,
      ratio: safeRatio,
      startRpmK,
      endRpmK: redlineRpmK,
      startSpeedKmh: prevMaxSpeed,
      maxSpeedKmh,
    };
  });

  const maxAxisSpeedKmh = Math.max(
    250,
    Math.ceil((gearLines[gearLines.length - 1]?.maxSpeedKmh || estimatedTopSpeedKmh) / 50) * 50 + 30
  );

  return {
    gearLines,
    redlineRpmK,
    maxAxisRpmK,
    maxAxisSpeedKmh,
    maxGraphRpmK: maxAxisRpmK,
    maxGraphSpeedKmh: maxAxisSpeedKmh,
  };
}

export interface MasterCategoryTile {
  id: MasterCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const FH6_MASTER_CATEGORIES: MasterCategoryTile[] = [
  {
    id: 'engine',
    title: 'Engine',
    shortTitle: 'Engine',
    subtitle: 'Intake, Fuel, Ignition, Exhaust, Cams, Valves, Displacement, Pistons, Boost & Flywheel',
  },
  {
    id: 'platform',
    title: 'Platform and Handling',
    shortTitle: 'Platform & Handling',
    subtitle: 'Brakes, Springs & Dampers, Front/Rear Anti-roll Bars, Roll Cage & Weight Reduction',
  },
  {
    id: 'drivetrain',
    title: 'Drivetrain',
    shortTitle: 'Drivetrain',
    subtitle: 'Clutch, Transmission (6–10 Speeds), Driveline & Adjustable Differential',
  },
  {
    id: 'tires',
    title: 'Tires and Rims',
    shortTitle: 'Tires & Rims',
    subtitle: 'Tire Compound, Front/Rear Tire Width, Rim Style, Rim Size & Track Width',
  },
  {
    id: 'aero',
    title: 'Aero and Appearance',
    shortTitle: 'Aero & Appearance',
    subtitle: 'Front Bumper, Rear Wing, Rear Diffuser, Side Skirts & Carbon Hood',
  },
  {
    id: 'conversions',
    title: 'Body Kits and Conversions',
    shortTitle: 'Conversions & Kits',
    subtitle: 'Engine Swap, Drivetrain Swap (AWD/RWD), Aspiration Conversion & Widebody Kit',
  },
];

/**
 * Synchronizes a non-stock upgrade card's Weight Delta, PI Delta, and Stat Badge
 * 1:1 with computeConfiguredCar for the currently selected car & active build.
 */
function syncOption(
  car: Car,
  config: InstalledBuildConfig,
  configKey: keyof InstalledBuildConfig,
  opt: UpgradePartOption,
  extraSuffix?: string
): UpgradePartOption {
  if (opt.tierLabel === 'STOCK') return opt;
  const d = estimateOptionUpgradeDelta(car, config, configKey, opt.id);
  const parts: string[] = [];
  if (d.powerDeltaHp !== 0) {
    parts.push(`POWER ${d.powerDeltaHp >= 0 ? '+' : ''}${d.powerDeltaHp} hp`);
  }
  if (d.latG120Delta !== 0) {
    parts.push(`GRIP ${d.latG120Delta >= 0 ? '+' : ''}${d.latG120Delta.toFixed(2)} G`);
  }
  if (d.weightDeltaKg !== 0) {
    parts.push(`${d.weightDeltaKg >= 0 ? '+' : ''}${d.weightDeltaKg} kg`);
  }
  if (extraSuffix) parts.push(extraSuffix);
  return {
    ...opt,
    weightDeltaKg: d.weightDeltaKg,
    piDeltaEstimate: d.piDelta,
    statBadge: parts.length > 0 ? parts.join(' · ') : opt.statBadge,
  };
}

/**
 * Complete catalog of all Sub-Categories across the 6 Forza Horizon 6 Master Upgrade Categories
 * matching HokiHoshi's FH6 Upgrade Shop & Tune Guide (01:10–09:06).
 */
export const FH6_UPGRADE_SUBCATEGORIES: SubCategoryDefinition[] = [
  // ============================================================================
  // 1. ENGINE (13 Sub-Categories — Dynamically Adapts to Active Engine & Aspiration!)
  // ============================================================================
  {
    id: 'intake',
    masterId: 'engine',
    title: 'Intake',
    shortTitle: 'Intake',
    configKey: 'intake',
    description: '#2 highest HP-per-PI efficiency engine upgrade. Clean air flow boost across all RPMs.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).intake,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Intake', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'intake', { id: 'street', name: 'Street Intake', tierLabel: 'STREET', costCr: 750, weightDeltaKg: -1, piDeltaEstimate: 2 }),
      syncOption(car, config, 'intake', { id: 'sport', name: 'Sport Intake', tierLabel: 'SPORT', costCr: 1650, weightDeltaKg: -2, piDeltaEstimate: 4 }),
      syncOption(car, config, 'intake', { id: 'race', name: 'Race Intake', tierLabel: 'RACE', costCr: 3200, weightDeltaKg: -4, piDeltaEstimate: 7, hokihoshiNote: '#2 Best HP-per-PI efficiency in FH6!' }),
    ],
  },
  {
    id: 'intakeManifold',
    masterId: 'engine',
    title: 'Intake Manifold / Throttle Body',
    shortTitle: 'Manifold / ITB',
    configKey: 'intakeManifold',
    description: 'High-velocity individual throttle bodies and ported runners for top-end breathing.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).intakeManifold,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Intake Manifold', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'intakeManifold', { id: 'street', name: 'Street Intake Manifold', tierLabel: 'STREET', costCr: 900, weightDeltaKg: -1, piDeltaEstimate: 3 }),
      syncOption(car, config, 'intakeManifold', { id: 'sport', name: 'Sport Intake Manifold', tierLabel: 'SPORT', costCr: 1950, weightDeltaKg: -3, piDeltaEstimate: 5 }),
      syncOption(car, config, 'intakeManifold', { id: 'race', name: 'Race Intake Manifold & Throttle Body', tierLabel: 'RACE', costCr: 3800, weightDeltaKg: -6, piDeltaEstimate: 9, hokihoshiNote: 'Mandatory on Naturally Aspirated builds!' }),
    ],
  },
  {
    id: 'fuelSystem',
    masterId: 'engine',
    title: 'Fuel System',
    shortTitle: 'Fuel System',
    configKey: 'fuelSystem',
    description: 'High-flow injectors and fuel rail to support high-RPM combustion and boost.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).fuelSystem,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Fuel System', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'fuelSystem', { id: 'street', name: 'Street Fuel System', tierLabel: 'STREET', costCr: 800, weightDeltaKg: 0, piDeltaEstimate: 2 }),
      syncOption(car, config, 'fuelSystem', { id: 'sport', name: 'Sport Fuel System', tierLabel: 'SPORT', costCr: 1700, weightDeltaKg: -1, piDeltaEstimate: 4 }),
      syncOption(car, config, 'fuelSystem', { id: 'race', name: 'Race Fuel System', tierLabel: 'RACE', costCr: 3300, weightDeltaKg: -2, piDeltaEstimate: 7 }),
    ],
  },
  {
    id: 'ignition',
    masterId: 'engine',
    title: 'Ignition',
    shortTitle: 'Ignition',
    configKey: 'ignition',
    description: 'High-output coil packs and spark timing optimization across the rev range.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).ignition,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Ignition', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'ignition', { id: 'street', name: 'Street Ignition', tierLabel: 'STREET', costCr: 700, weightDeltaKg: 0, piDeltaEstimate: 1 }),
      syncOption(car, config, 'ignition', { id: 'sport', name: 'Sport Ignition', tierLabel: 'SPORT', costCr: 1500, weightDeltaKg: -1, piDeltaEstimate: 3 }),
      syncOption(car, config, 'ignition', { id: 'race', name: 'Race Ignition', tierLabel: 'RACE', costCr: 2900, weightDeltaKg: -2, piDeltaEstimate: 5, hokihoshiNote: 'Great 1–5 PI filler!' }),
    ],
  },
  {
    id: 'exhaust',
    masterId: 'engine',
    title: 'Exhaust',
    shortTitle: 'Exhaust',
    configKey: 'exhaust',
    description: '#1 Best HP-per-PI engine upgrade in Forza Horizon 6 — adds power AND drops significant rear weight!',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).exhaust,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Exhaust', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'exhaust', { id: 'street', name: 'Street Exhaust', tierLabel: 'STREET', costCr: 950, weightDeltaKg: -4, piDeltaEstimate: 3 }),
      syncOption(car, config, 'exhaust', { id: 'sport', name: 'Sport Exhaust', tierLabel: 'SPORT', costCr: 2100, weightDeltaKg: -8, piDeltaEstimate: 6 }),
      syncOption(car, config, 'exhaust', { id: 'race', name: 'Race Titanium Exhaust', tierLabel: 'RACE', costCr: 4200, weightDeltaKg: -14, piDeltaEstimate: 10, hokihoshiNote: '#1 Best PWR/PI engine part in FH6!' }),
    ],
  },
  {
    id: 'camshaft',
    masterId: 'engine',
    title: 'Camshaft',
    shortTitle: 'Camshaft',
    configKey: 'camshaft',
    description: 'Extends the engine redline RPM and shifts peak horsepower higher on the live Dyno Graph.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).camshaft,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Camshaft', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'camshaft', { id: 'sport', name: 'Sport Cams and Valves (+600 RPM)', tierLabel: 'SPORT', costCr: 2800, weightDeltaKg: -1, piDeltaEstimate: 10 }, '+600 RPM'),
      syncOption(car, config, 'camshaft', { id: 'race', name: 'Race Cams and Valves (+1,300 RPM)', tierLabel: 'RACE', costCr: 5800, weightDeltaKg: -2, piDeltaEstimate: 21, hokihoshiNote: 'Raises Redline RPM on the live Dyno & Gearing Graphs!' }, '+1,300 RPM'),
    ],
  },
  {
    id: 'valves',
    masterId: 'engine',
    title: 'Valves',
    shortTitle: 'Valves',
    configKey: 'valves',
    description: 'Lightweight titanium valves and dual valve springs for high-RPM stability.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).valves,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Valves', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'valves', { id: 'street', name: 'Street Valves', tierLabel: 'STREET', costCr: 800, weightDeltaKg: 0, piDeltaEstimate: 2 }),
      syncOption(car, config, 'valves', { id: 'sport', name: 'Sport Valves', tierLabel: 'SPORT', costCr: 1700, weightDeltaKg: -1, piDeltaEstimate: 4 }),
      syncOption(car, config, 'valves', { id: 'race', name: 'Race Valves', tierLabel: 'RACE', costCr: 3400, weightDeltaKg: -2, piDeltaEstimate: 6 }),
    ],
  },
  {
    id: 'displacement',
    masterId: 'engine',
    title: 'Displacement',
    shortTitle: 'Displacement',
    configKey: 'displacement',
    description: 'Bores and strokes the engine block (increases cc/L) for massive torque across the entire RPM range.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).displacement,
    getOptions: (car, config) => {
      const isSwapped = Boolean(config.engineSwap) && config.engineSwap !== 'Stock Engine' && !config.engineSwap.startsWith('Stock');
      const rawBaseCc = resolveEngineBaseDisplacementCc(isSwapped ? config.engineSwap : '', car.engine);
      const baseCc = calculateEngineDisplacementCc(rawBaseCc, 'stock');
      const streetCc = calculateEngineDisplacementCc(rawBaseCc, 'street');
      const sportCc = calculateEngineDisplacementCc(rawBaseCc, 'sport');
      const raceCc = calculateEngineDisplacementCc(rawBaseCc, 'race');
      return [
        { id: 'stock', name: `Stock Engine Block (${baseCc.toLocaleString()} cc)`, tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'displacement', { id: 'street', name: `Street Engine Block (${streetCc.toLocaleString()} cc)`, tierLabel: 'STREET', costCr: 1400, weightDeltaKg: -1, piDeltaEstimate: 4 }),
        syncOption(car, config, 'displacement', { id: 'sport', name: `Sport Engine Block (${sportCc.toLocaleString()} cc)`, tierLabel: 'SPORT', costCr: 3100, weightDeltaKg: -2, piDeltaEstimate: 9 }),
        syncOption(car, config, 'displacement', { id: 'race', name: `Race Engine Block (${raceCc.toLocaleString()} cc)`, tierLabel: 'RACE', costCr: 6200, weightDeltaKg: -4, piDeltaEstimate: 16 }),
      ];
    },
  },
  {
    id: 'pistons',
    masterId: 'engine',
    title: 'Pistons / Compression',
    shortTitle: 'Pistons / Rotors',
    configKey: 'pistons',
    description: 'High-compression forged pistons (or lightweight Rotors on Rotary engines) for strong mid-range punch.',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).pistons,
    getOptions: (car, config) => {
      const activeEng = config.engineSwap !== 'Stock Engine' ? config.engineSwap : car.engine;
      const isRotary = /Rotor|Rotary|13B/i.test(activeEng);
      const labelNoun = isRotary ? 'Rotors / Compression' : 'Pistons / Compression';
      return [
        { id: 'stock', name: `Stock ${labelNoun}`, tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'pistons', { id: 'street', name: `Street ${labelNoun}`, tierLabel: 'STREET', costCr: 1100, weightDeltaKg: 0, piDeltaEstimate: 3 }),
        syncOption(car, config, 'pistons', { id: 'sport', name: `Sport ${labelNoun}`, tierLabel: 'SPORT', costCr: 2300, weightDeltaKg: -1, piDeltaEstimate: 5 }),
        syncOption(car, config, 'pistons', { id: 'race', name: `Race ${labelNoun}`, tierLabel: 'RACE', costCr: 4500, weightDeltaKg: -2, piDeltaEstimate: 9 }),
      ];
    },
  },
  {
    id: 'inductionUpgrade',
    masterId: 'engine',
    title: 'Forced Induction (Turbo / Supercharger)',
    shortTitle: 'Forced Induction',
    configKey: 'inductionUpgrade',
    description: 'Dynamically adapts to the active engine aspiration (Turbo/Twin-Turbo vs. Positive-Displacement/Centrifugal Supercharger).',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).inductionUpgrade,
    getOptions: (car, config) => {
      const cat = resolveActiveAspirationCategory(car, config.engineSwap, config.aspirationSwap);
      if (cat === 'turbo') {
        return [
          { id: 'stock', name: 'Stock Turbo / Twin-Turbo', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
          syncOption(car, config, 'inductionUpgrade', { id: 'street-turbo', name: 'Street Turbo', tierLabel: 'STREET', costCr: 1800, weightDeltaKg: -1, piDeltaEstimate: 7 }),
          syncOption(car, config, 'inductionUpgrade', { id: 'sport-turbo', name: 'Sport Turbo', tierLabel: 'SPORT', costCr: 3600, weightDeltaKg: -2, piDeltaEstimate: 14 }),
          syncOption(car, config, 'inductionUpgrade', { id: 'race-turbo', name: 'Race Turbo / Twin-Turbo', tierLabel: 'RACE', costCr: 7200, weightDeltaKg: -4, piDeltaEstimate: 24, hokihoshiNote: 'Best PI efficiency — saves 8–12 PI vs Anti-Lag!' }),
          syncOption(car, config, 'inductionUpgrade', { id: 'race-antilag-turbo', name: 'Race Turbo with Anti-Lag', tierLabel: 'RACE', costCr: 9500, weightDeltaKg: -3, piDeltaEstimate: 34, hokihoshiNote: 'Eliminates turbo lag with pop-and-bang anti-lag!' }, 'ZERO LAG'),
        ];
      }
      return [
        { id: 'stock', name: 'Stock Supercharger', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'inductionUpgrade', { id: 'street-supercharger', name: 'Street Supercharger', tierLabel: 'STREET', costCr: 1700, weightDeltaKg: -1, piDeltaEstimate: 6 }),
        syncOption(car, config, 'inductionUpgrade', { id: 'sport-supercharger', name: 'Sport Supercharger', tierLabel: 'SPORT', costCr: 3400, weightDeltaKg: -2, piDeltaEstimate: 12 }),
        syncOption(car, config, 'inductionUpgrade', { id: 'race-supercharger', name: 'Race Supercharger', tierLabel: 'RACE', costCr: 6800, weightDeltaKg: -4, piDeltaEstimate: 21, hokihoshiNote: 'Massive high-RPM boost when paired with Centrifugal SC!' }),
      ];
    },
  },
  {
    id: 'intercooler',
    masterId: 'engine',
    title: 'Intercooler',
    shortTitle: 'Intercooler',
    configKey: 'intercooler',
    description: 'Appears ONLY on Turbocharged or Supercharged builds. Adds slight front weight + HP — great for PI topping or dropping 1 PI!',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).intercooler,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Intercooler', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'intercooler', { id: 'street', name: 'Street Intercooler (+3 kg)', tierLabel: 'STREET', costCr: 900, weightDeltaKg: 3, piDeltaEstimate: 1 }),
      syncOption(car, config, 'intercooler', { id: 'sport', name: 'Sport Intercooler (+5 kg)', tierLabel: 'SPORT', costCr: 1850, weightDeltaKg: 5, piDeltaEstimate: 2 }),
      syncOption(car, config, 'intercooler', { id: 'race', name: 'Race Front-Mount Intercooler (+8 kg)', tierLabel: 'RACE', costCr: 3600, weightDeltaKg: 8, piDeltaEstimate: 3, hokihoshiNote: 'Great 1–3 PI topper (added weight keeps PI cost tiny)!' }),
    ],
  },
  {
    id: 'oilCooling',
    masterId: 'engine',
    title: 'Oil / Cooling',
    shortTitle: 'Oil / Cooling',
    configKey: 'oilCooling',
    description: 'Upgraded radiator and oil cooler. Adds slight weight + HP — prime PI topper at the top of a class!',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).oilCooling,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Oil / Cooling', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'oilCooling', { id: 'street', name: 'Street Oil / Cooling (+3 kg)', tierLabel: 'STREET', costCr: 850, weightDeltaKg: 3, piDeltaEstimate: 1 }),
      syncOption(car, config, 'oilCooling', { id: 'sport', name: 'Sport Oil / Cooling (+5 kg)', tierLabel: 'SPORT', costCr: 1750, weightDeltaKg: 5, piDeltaEstimate: 2 }),
      syncOption(car, config, 'oilCooling', { id: 'race', name: 'Race Oil / Cooling (+7 kg)', tierLabel: 'RACE', costCr: 3400, weightDeltaKg: 7, piDeltaEstimate: 3, hokihoshiNote: 'Ideal 1–2 PI topper!' }),
    ],
  },
  {
    id: 'flywheel',
    masterId: 'engine',
    title: 'Flywheel',
    shortTitle: 'Flywheel',
    configKey: 'flywheel',
    description: 'Reduces rotational engine mass and curb weight. Often costs 0 PI ("The Flywheel Trick")!',
    isVisible: (car, config) => getEngineSlotAvailability(car, config).flywheel,
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Flywheel', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'flywheel', { id: 'street', name: 'Street Flywheel (-1.0 kg)', tierLabel: 'STREET', costCr: 650, weightDeltaKg: -1, piDeltaEstimate: 0 }, '0 PI Trick'),
      syncOption(car, config, 'flywheel', { id: 'sport', name: 'Sport Flywheel (-2.3 kg)', tierLabel: 'SPORT', costCr: 1350, weightDeltaKg: -2, piDeltaEstimate: 1 }, 'Fast Revs'),
      syncOption(car, config, 'flywheel', { id: 'race', name: 'Race Chromoly Flywheel (-4.1 kg)', tierLabel: 'RACE', costCr: 2700, weightDeltaKg: -4, piDeltaEstimate: 1, hokihoshiNote: 'Check on every build for free weight reduction!' }, 'Instant Revs'),
    ],
  },

  // ============================================================================
  // 2. PLATFORM AND HANDLING (6 Sub-Categories — 07:06–08:14)
  // ============================================================================
  {
    id: 'brakes',
    masterId: 'platform',
    title: 'Brakes',
    shortTitle: 'Brakes',
    configKey: 'brakes',
    description: 'HokiHoshi FH6 Rule: Upgrading at least 1 brake tier prevents wheel lockup and entry understeer on downshifts!',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Brakes', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'brakes', { id: 'street', name: 'Street Brakes (Efficiency +8%)', tierLabel: 'STREET', costCr: 1100, weightDeltaKg: -2, piDeltaEstimate: 2, hokihoshiNote: 'Cures FH6 downshift brake lockup for tiny PI!' }, 'EFFICIENCY +8%'),
      syncOption(car, config, 'brakes', { id: 'sport', name: 'Sport Brakes (Efficiency +16%)', tierLabel: 'SPORT', costCr: 2400, weightDeltaKg: -7, piDeltaEstimate: 5 }, 'EFFICIENCY +16%'),
      syncOption(car, config, 'brakes', { id: 'race', name: 'Race Carbon-Ceramic Brakes (Efficiency +32%)', tierLabel: 'RACE', costCr: 4500, weightDeltaKg: -18, piDeltaEstimate: 10, unlocksBanner: '🔓 UNLOCKS BRAKE TUNING (BALANCE & PRESSURE)' }, 'EFFICIENCY +32%'),
    ],
  },
  {
    id: 'springs',
    masterId: 'platform',
    title: 'Springs and Dampers',
    shortTitle: 'Springs & Dampers',
    configKey: 'springs',
    description: 'Controls ride height, suspension travel, and unlocks Alignment, Spring, and Damper tuning.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Springs and Dampers', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'springs', { id: 'street', name: 'Street Springs and Dampers (-2.0 cm)', tierLabel: 'STREET', costCr: 1250, weightDeltaKg: -3, piDeltaEstimate: 2 }, 'HEIGHT -2.0 cm'),
      syncOption(car, config, 'springs', { id: 'sport', name: 'Sport Springs and Dampers (-2.1 cm)', tierLabel: 'SPORT', costCr: 2600, weightDeltaKg: -6, piDeltaEstimate: 4 }, 'HEIGHT -2.1 cm'),
      syncOption(car, config, 'springs', { id: 'race', name: 'Race Spring and Dampers (-4.2 cm)', tierLabel: 'RACE', costCr: 5200, weightDeltaKg: -12, piDeltaEstimate: 7, unlocksBanner: '🔓 UNLOCKS SPRING, DAMPER, AND ALIGNMENT TUNING' }, 'HEIGHT -4.2 cm'),
      syncOption(car, config, 'springs', { id: 'rally', name: 'Rally Spring and Dampers (+2.8 cm)', tierLabel: 'RALLY', costCr: 5200, weightDeltaKg: -8, piDeltaEstimate: 4, unlocksBanner: '🔓 UNLOCKS SPRING, DAMPER, AND ALIGNMENT TUNING', hokihoshiNote: 'Pliant suspension travel for Dirt, Touge & B/A Purist!' }, 'HEIGHT +2.8 cm'),
      syncOption(car, config, 'springs', { id: 'offroad', name: 'Offroad Spring and Dampers (+5.5 cm)', tierLabel: 'OFFROAD', costCr: 5500, weightDeltaKg: -4, piDeltaEstimate: 3, unlocksBanner: '🔓 UNLOCKS SPRING, DAMPER, AND ALIGNMENT TUNING' }, 'HEIGHT +5.5 cm'),
      syncOption(car, config, 'springs', { id: 'drift', name: 'Drift Spring and Dampers (-3.8 cm)', tierLabel: 'DRIFT', costCr: 5200, weightDeltaKg: -10, piDeltaEstimate: 6, unlocksBanner: '🔓 UNLOCKS SPRING, DAMPER, AND ALIGNMENT TUNING' }, 'STEERING ANGLE +18°'),
    ],
  },
  {
    id: 'frontArb',
    masterId: 'platform',
    title: 'Front Anti-roll Bars',
    shortTitle: 'Front ARBs',
    configKey: 'frontArb',
    description: 'Controls front lateral roll stiffness. Race Front ARBs cost 0 PI — always install on 100% of builds!',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Front Anti-roll Bars', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'frontArb', { id: 'street', name: 'Street Front Anti-roll Bars', tierLabel: 'STREET', costCr: 800, weightDeltaKg: -1, piDeltaEstimate: 0 }),
      syncOption(car, config, 'frontArb', { id: 'sport', name: 'Sport Front Anti-roll Bars', tierLabel: 'SPORT', costCr: 1500, weightDeltaKg: -2, piDeltaEstimate: 0 }),
      syncOption(car, config, 'frontArb', { id: 'race', name: 'Race Front Anti-roll Bars', tierLabel: 'RACE', costCr: 2500, weightDeltaKg: -4, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS FRONT ARB STIFFNESS TUNING (1.0–65.0)', hokihoshiNote: '0 PI cost — always install!' }, '0 PI COST'),
    ],
  },
  {
    id: 'rearArb',
    masterId: 'platform',
    title: 'Rear Anti-roll Bars',
    shortTitle: 'Rear ARBs',
    configKey: 'rearArb',
    description: 'Controls rear lateral roll stiffness and Mech. Balance. Race Rear ARBs cost 0 PI — always install!',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Rear Anti-roll Bars', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rearArb', { id: 'street', name: 'Street Rear Anti-roll Bars', tierLabel: 'STREET', costCr: 800, weightDeltaKg: -1, piDeltaEstimate: 0 }),
      syncOption(car, config, 'rearArb', { id: 'sport', name: 'Sport Rear Anti-roll Bars', tierLabel: 'SPORT', costCr: 1500, weightDeltaKg: -2, piDeltaEstimate: 0 }),
      syncOption(car, config, 'rearArb', { id: 'race', name: 'Race Rear Anti-roll Bars', tierLabel: 'RACE', costCr: 2500, weightDeltaKg: -4, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS REAR ARB STIFFNESS TUNING (1.0–65.0)', hokihoshiNote: '0 PI cost — always install!' }, '0 PI COST'),
    ],
  },
  {
    id: 'rollCage',
    masterId: 'platform',
    title: 'Chassis Reinforcement / Roll Cage',
    shortTitle: 'Roll Cage',
    configKey: 'rollCage',
    description: 'Stiffens the chassis for more planted rapid transitions on heavy or older vehicles.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Chassis', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rollCage', { id: 'sport', name: 'Sport Chassis Reinforcement (+15 kg)', tierLabel: 'SPORT', costCr: 2200, weightDeltaKg: 15, piDeltaEstimate: 1, hokihoshiNote: 'Makes car feel much more planted in rapid left-right transitions!' }),
      syncOption(car, config, 'rollCage', { id: 'race', name: 'Race Roll Cage (+37 kg)', tierLabel: 'RACE', costCr: 4800, weightDeltaKg: 37, piDeltaEstimate: 2 }),
    ],
  },
  {
    id: 'weightReduction',
    masterId: 'platform',
    title: 'Weight Reduction',
    shortTitle: 'Weight Reduction',
    configKey: 'weightReduction',
    description: 'Strips interior mass and pulls Front/Rear weight distribution closer to an ideal 50% F / 50% R balance.',
    getOptions: (car, config) => {
      const streetKg = -Math.round(car.weightKg * 0.05);
      const sportKg = -Math.round(car.weightKg * 0.10);
      const raceKg = -Math.round(car.weightKg * 0.17);
      return [
        { id: 'stock', name: 'Stock Weight', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'weightReduction', { id: 'street', name: `Street Weight Reduction (${streetKg} kg)`, tierLabel: 'STREET', costCr: 2100, weightDeltaKg: streetKg, piDeltaEstimate: 8 }, '-5% Mass'),
        syncOption(car, config, 'weightReduction', { id: 'sport', name: `Sport Weight Reduction (${sportKg} kg)`, tierLabel: 'SPORT', costCr: 4800, weightDeltaKg: sportKg, piDeltaEstimate: 16 }, '-10% Mass'),
        syncOption(car, config, 'weightReduction', { id: 'race', name: `Race Weight Reduction (${raceKg} kg)`, tierLabel: 'RACE', costCr: 9800, weightDeltaKg: raceKg, piDeltaEstimate: 26, hokihoshiNote: 'Pulls Front Weight Balance (%F) toward 50/50!' }, '-17% Mass'),
      ];
    },
  },

  // ============================================================================
  // 3. DRIVETRAIN (4 Sub-Categories — 06:22–07:05)
  // ============================================================================
  {
    id: 'clutch',
    masterId: 'drivetrain',
    title: 'Clutch',
    shortTitle: 'Clutch',
    configKey: 'clutch',
    description: 'Reduces shift times on Automatic/Manual. Skipped when Race Transmission or Manual w/ Clutch is used; useful as a 1–2 PI filler.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Clutch', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'clutch', { id: 'street', name: 'Street Clutch (-0.05s)', tierLabel: 'STREET', costCr: 950, weightDeltaKg: -1, piDeltaEstimate: 1 }, 'SHIFT TIME -0.05s'),
      syncOption(car, config, 'clutch', { id: 'sport', name: 'Sport Clutch (-0.09s)', tierLabel: 'SPORT', costCr: 1900, weightDeltaKg: -2, piDeltaEstimate: 2 }, 'SHIFT TIME -0.09s'),
      syncOption(car, config, 'clutch', { id: 'race', name: 'Race Twin-Plate Clutch (-0.11s)', tierLabel: 'RACE', costCr: 3600, weightDeltaKg: -4, piDeltaEstimate: 3, hokihoshiNote: 'Useful 1–3 PI filler!' }, 'SHIFT TIME -0.11s'),
    ],
  },
  {
    id: 'transmission',
    masterId: 'drivetrain',
    title: 'Transmission',
    shortTitle: 'Transmission',
    configKey: 'transmission',
    description: 'Sport Transmission unlocks Final Drive tuning; Race Transmissions (6 to 10-Speed) convert to sequential shifts (-0.55s) and unlock full Gear Ratio tuning.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Transmission', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'transmission', { id: 'street', name: 'Street Transmission (-0.02s)', tierLabel: 'STREET', costCr: 1500, weightDeltaKg: -2, piDeltaEstimate: 2 }, 'SHIFT TIME -0.02s'),
      syncOption(car, config, 'transmission', { id: 'sport', name: 'Sport Transmission (-0.04s)', tierLabel: 'SPORT', costCr: 3200, weightDeltaKg: -5, piDeltaEstimate: 5, unlocksBanner: '🔓 UNLOCKS FINAL DRIVE RATIO TUNING' }, 'SHIFT TIME -0.04s'),
      syncOption(car, config, 'transmission', { id: 'race-6', name: 'Race Transmission 6-Speed (-0.55s)', tierLabel: 'RACE', costCr: 6800, weightDeltaKg: -11, piDeltaEstimate: 9, unlocksBanner: '🔓 UNLOCKS FULL GEAR RATIO TUNING (6-SPEED)' }, 'SHIFT TIME -0.55s · 6 GEARS'),
      syncOption(car, config, 'transmission', { id: 'race-7', name: 'Race Transmission 7-Speed (-0.55s)', tierLabel: 'RACE', costCr: 7200, weightDeltaKg: -9, piDeltaEstimate: 9, unlocksBanner: '🔓 UNLOCKS FULL GEAR RATIO TUNING (7-SPEED)' }, 'SHIFT TIME -0.55s · 7 GEARS'),
      syncOption(car, config, 'transmission', { id: 'race-8', name: 'Race Transmission 8-Speed (-0.55s)', tierLabel: 'RACE', costCr: 7600, weightDeltaKg: -6, piDeltaEstimate: 8, unlocksBanner: '🔓 UNLOCKS FULL GEAR RATIO TUNING (8-SPEED)' }, 'SHIFT TIME -0.55s · 8 GEARS'),
      syncOption(car, config, 'transmission', { id: 'race-9', name: 'Race Transmission 9-Speed (-0.55s)', tierLabel: 'RACE', costCr: 8000, weightDeltaKg: -3, piDeltaEstimate: 7, unlocksBanner: '🔓 UNLOCKS FULL GEAR RATIO TUNING (9-SPEED)' }, 'SHIFT TIME -0.55s · 9 GEARS'),
      syncOption(car, config, 'transmission', { id: 'race-10', name: 'Race Transmission 10-Speed (-0.55s)', tierLabel: 'RACE', costCr: 8500, weightDeltaKg: -1, piDeltaEstimate: 6, unlocksBanner: '🔓 UNLOCKS FULL GEAR RATIO TUNING (10-SPEED)', hokihoshiNote: '8–10 speeds add slight gearbox weight to save 1–2 PI!' }, 'SHIFT TIME -0.55s · 10 GEARS'),
    ],
  },
  {
    id: 'driveline',
    masterId: 'drivetrain',
    title: 'Driveline',
    shortTitle: 'Driveline',
    configKey: 'driveline',
    description: 'Carbon driveshaft upgrades reduce rotational inertia and drop 4–14 kg for fine-tuning PI.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Driveline', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'driveline', { id: 'street', name: 'Street Driveline (-4 kg)', tierLabel: 'STREET', costCr: 850, weightDeltaKg: -4, piDeltaEstimate: 1 }, 'PI Fine-Tuner'),
      syncOption(car, config, 'driveline', { id: 'sport', name: 'Sport Driveline (-8 kg)', tierLabel: 'SPORT', costCr: 1800, weightDeltaKg: -8, piDeltaEstimate: 1 }, 'PI Fine-Tuner'),
      syncOption(car, config, 'driveline', { id: 'race', name: 'Race Carbon Driveline (-14 kg)', tierLabel: 'RACE', costCr: 3500, weightDeltaKg: -14, piDeltaEstimate: 2 }, 'PI Fine-Tuner'),
    ],
  },
  {
    id: 'differential',
    masterId: 'drivetrain',
    title: 'Differential',
    shortTitle: 'Differential',
    configKey: 'differential',
    description: 'Unlocks Acceleration, Deceleration, and AWD Center Torque Split differential tuning.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Differential', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'differential', { id: 'sport', name: 'Sport Differential (1.5-Way)', tierLabel: 'SPORT', costCr: 1800, weightDeltaKg: -2, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS ACCEL DIFFERENTIAL TUNING' }, '1.5-WAY'),
      syncOption(car, config, 'differential', { id: 'race', name: 'Race Differential (2-Way)', tierLabel: 'RACE', costCr: 3800, weightDeltaKg: -6, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS FULL DIFFERENTIAL TUNING' }, '2-WAY · 0 PI COST'),
      syncOption(car, config, 'differential', { id: 'drift', name: 'Drift Differential (2-Way)', tierLabel: 'DRIFT', costCr: 3800, weightDeltaKg: -6, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS FULL DIFFERENTIAL TUNING' }, '2-WAY · MAX ROTATION'),
      syncOption(car, config, 'differential', { id: 'rally', name: 'Rally Differential (2-Way — Smoother On-Road Transition)', tierLabel: 'RALLY', costCr: 3800, weightDeltaKg: -5, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS FULL DIFFERENTIAL TUNING', hokihoshiNote: 'Smoother off-throttle transition on road & dirt!' }, '2-WAY · SMOOTH TRANSITION'),
      syncOption(car, config, 'differential', { id: 'offroad', name: 'Offroad Differential (2-Way)', tierLabel: 'OFFROAD', costCr: 3800, weightDeltaKg: -4, piDeltaEstimate: 0, unlocksBanner: '🔓 UNLOCKS FULL DIFFERENTIAL TUNING' }, '2-WAY · MAX TRACTION'),
    ],
  },

  // ============================================================================
  // 4. TIRES AND RIMS (8 Sub-Categories — 03:47–06:21)
  // ============================================================================
  {
    id: 'tireCompound',
    masterId: 'tires',
    title: 'Tire Compound',
    shortTitle: 'Tire Compound',
    configKey: 'tireCompound',
    description: 'Single biggest handling & PI multiplier in Forza Horizon 6.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Tire Compound', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0, statBadge: 'GRIP +0.00' },
      syncOption(car, config, 'tireCompound', { id: 'street', name: 'Street Tire Compound', tierLabel: 'STREET', costCr: 1800, weightDeltaKg: 0, piDeltaEstimate: 12 }),
      syncOption(car, config, 'tireCompound', { id: 'sport', name: 'Sport Tire Compound', tierLabel: 'SPORT', costCr: 3600, weightDeltaKg: 0, piDeltaEstimate: 22 }),
      syncOption(car, config, 'tireCompound', { id: 'semi-slick', name: 'Semi-Slick Race Tire Compound', tierLabel: 'RACE', costCr: 7500, weightDeltaKg: -2, piDeltaEstimate: 36, hokihoshiNote: 'Sweet-spot compound for A 700 & S1 800!' }),
      syncOption(car, config, 'tireCompound', { id: 'slick', name: 'Slick Race Tire Compound', tierLabel: 'RACE', costCr: 11000, weightDeltaKg: -4, piDeltaEstimate: 52, hokihoshiNote: 'Maximum tarmac lateral Gs for S1 / S2 / R!' }),
      syncOption(car, config, 'tireCompound', { id: 'drift', name: 'Drift Tire Compound', tierLabel: 'DRIFT', costCr: 2500, weightDeltaKg: 0, piDeltaEstimate: 6 }),
      syncOption(car, config, 'tireCompound', { id: 'rally', name: 'Rally Tire Compound', tierLabel: 'RALLY', costCr: 5500, weightDeltaKg: 2, piDeltaEstimate: 26, hokihoshiNote: 'Elite A-Class all-rounder & mandatory on Dirt!' }, 'DIRT +0.28'),
      syncOption(car, config, 'tireCompound', { id: 'offroad-cc', name: 'Offroad Race Tire Compound (Cross-Country)', tierLabel: 'OFFROAD', costCr: 6000, weightDeltaKg: 8, piDeltaEstimate: 18 }, 'OFFROAD +0.35'),
      syncOption(car, config, 'tireCompound', { id: 'snow', name: 'Snow Tire Compound', tierLabel: 'OFFROAD', costCr: 5000, weightDeltaKg: 4, piDeltaEstimate: 20 }, 'SNOW +0.25'),
      syncOption(car, config, 'tireCompound', { id: 'drag', name: 'Drag Tire Compound', tierLabel: 'RACE', costCr: 8500, weightDeltaKg: -2, piDeltaEstimate: 32 }, 'LAUNCH +0.24'),
    ],
  },
  {
    id: 'frontTireWidthStep',
    masterId: 'tires',
    title: 'Front Tire Width',
    shortTitle: 'Front Tire Width',
    configKey: 'frontTireWidthStep',
    description: 'HokiHoshi FH6 Note: +1 to +2 front tire width steps provide massive turn-in bite in FH6!',
    getOptions: (car, config) => {
      const opts: UpgradePartOption[] = [
        { id: 0, name: 'Stock Front Tire Width (215mm)', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'frontTireWidthStep', { id: 1, name: 'Upgraded +1 Step (225mm)', tierLabel: 'STREET', costCr: 1200, weightDeltaKg: 1, piDeltaEstimate: 4, hokihoshiNote: 'Huge front turn-in improvement in FH6!' }, '+10mm'),
        syncOption(car, config, 'frontTireWidthStep', { id: 2, name: 'Upgraded +2 Steps (245mm)', tierLabel: 'SPORT', costCr: 2400, weightDeltaKg: 2, piDeltaEstimate: 8, hokihoshiNote: 'Recommended +2 step sweet spot!' }, '+30mm'),
        syncOption(car, config, 'frontTireWidthStep', { id: 3, name: 'Max Factory Front Width (255mm)', tierLabel: 'RACE', costCr: 3600, weightDeltaKg: 3, piDeltaEstimate: 12 }, '+40mm'),
      ];
      if (config.bodyKit === 'widebody') {
        opts.push(
          syncOption(
            car,
            config,
            'frontTireWidthStep',
            {
              id: 4,
              name: 'Widebody Front Tire Width (275mm+)',
              tierLabel: 'CONVERSION',
              costCr: 5000,
              weightDeltaKg: 4,
              piDeltaEstimate: 16,
            },
            'WIDEBODY 275mm+'
          )
        );
      }
      return opts;
    },
  },
  {
    id: 'rearTireWidthStep',
    masterId: 'tires',
    title: 'Rear Tire Width',
    shortTitle: 'Rear Tire Width',
    configKey: 'rearTireWidthStep',
    description: 'Almost always worth maxing! Adds rear grip and traction for minimal (or negative) PI cost.',
    getOptions: (car, config) => {
      const opts: UpgradePartOption[] = [
        { id: 0, name: 'Stock Rear Tire Width (235mm)', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
        syncOption(car, config, 'rearTireWidthStep', { id: 1, name: 'Upgraded +1 Step (255mm)', tierLabel: 'STREET', costCr: 1200, weightDeltaKg: 1, piDeltaEstimate: 1 }, '+20mm'),
        syncOption(car, config, 'rearTireWidthStep', { id: 2, name: 'Upgraded +2 Steps (275mm)', tierLabel: 'SPORT', costCr: 2400, weightDeltaKg: 2, piDeltaEstimate: 2 }, '+40mm'),
        syncOption(car, config, 'rearTireWidthStep', { id: 3, name: 'Max Rear Tire Width (305mm)', tierLabel: 'RACE', costCr: 3600, weightDeltaKg: 3, piDeltaEstimate: 2, hokihoshiNote: 'Almost always worth maxing on every FH6 build!' }, 'PI EXPLOIT'),
      ];
      if (config.bodyKit === 'widebody') {
        opts.push(
          syncOption(
            car,
            config,
            'rearTireWidthStep',
            {
              id: 4,
              name: 'Widebody Max Rear Width (335mm)',
              tierLabel: 'CONVERSION',
              costCr: 5000,
              weightDeltaKg: 4,
              piDeltaEstimate: 3,
            },
            'WIDEBODY 335mm'
          )
        );
      }
      return opts;
    },
  },
  {
    id: 'rimStyle',
    masterId: 'tires',
    title: 'Rim Style',
    shortTitle: 'Rim Style',
    configKey: 'rimStyle',
    description: 'Adjusts unsprung wheel mass (-16 kg forged race rims or +10 kg heavy rims for dropping 1–2 PI).',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Rims', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rimStyle', { id: 'sport', name: 'Sport Rim Style (-11 kg — WedsSport / Enkei)', tierLabel: 'SPORT', costCr: 2800, weightDeltaKg: -11, piDeltaEstimate: 1 }, 'Unsprung Mass'),
      syncOption(car, config, 'rimStyle', { id: 'multi-piece', name: 'Multi-Piece Rim Style (-5 kg — BBS / Work)', tierLabel: 'SPORT', costCr: 2800, weightDeltaKg: -5, piDeltaEstimate: 1 }, 'Unsprung Mass'),
      syncOption(car, config, 'rimStyle', { id: 'specialized-light', name: 'Specialized Forged Rim Style (-16 kg)', tierLabel: 'RACE', costCr: 3500, weightDeltaKg: -16, piDeltaEstimate: 2 }, 'Lightest Rims'),
      syncOption(car, config, 'rimStyle', { id: 'specialized-heavy', name: 'Specialized Heavy Rim Style (+10 kg — PI Dropper)', tierLabel: 'STREET', costCr: 2200, weightDeltaKg: 10, piDeltaEstimate: -1, hokihoshiNote: 'Use heavy rims to drop 1–2 PI and squeeze in an engine upgrade!' }, 'PI Dropper'),
    ],
  },
  {
    id: 'frontRimSizeStep',
    masterId: 'tires',
    title: 'Front Rim Size',
    shortTitle: 'Front Rim Size',
    configKey: 'frontRimSizeStep',
    description: 'Larger rims stiffen sidewall turn-in and add slight weight; smaller 15"–16" rims absorb Dirt/CC impacts.',
    getOptions: (car, config) => [
      syncOption(car, config, 'frontRimSizeStep', { id: -1, name: 'Downsized 15"–16" (Dirt / Cross-Country Sidewall)', tierLabel: 'RALLY', costCr: 1000, weightDeltaKg: -3, piDeltaEstimate: 0 }, 'Bump Absorption'),
      { id: 0, name: 'Stock Front Rim Size (17"–18")', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'frontRimSizeStep', { id: 1, name: 'Upgraded +1" Front Rim Size (19")', tierLabel: 'STREET', costCr: 1000, weightDeltaKg: 2, piDeltaEstimate: 0 }, 'Crisper Turn-In'),
      syncOption(car, config, 'frontRimSizeStep', { id: 2, name: 'Upgraded +2" Front Rim Size (20")', tierLabel: 'SPORT', costCr: 2000, weightDeltaKg: 4, piDeltaEstimate: 0 }, 'Stiff Sidewall'),
      syncOption(car, config, 'frontRimSizeStep', { id: 3, name: 'Max +3" Front Rim Size (21")', tierLabel: 'RACE', costCr: 3000, weightDeltaKg: 6, piDeltaEstimate: -1 }, 'PI Fine-Tuner'),
    ],
  },
  {
    id: 'rearRimSizeStep',
    masterId: 'tires',
    title: 'Rear Rim Size',
    shortTitle: 'Rear Rim Size',
    configKey: 'rearRimSizeStep',
    description: 'Adjusts rear tire sidewall profile and unsprung weight.',
    getOptions: (car, config) => [
      syncOption(car, config, 'rearRimSizeStep', { id: -1, name: 'Downsized 15"–16" (Dirt / Drag Launch Sidewall)', tierLabel: 'RALLY', costCr: 1000, weightDeltaKg: -3, piDeltaEstimate: 0 }, 'Launch Flex'),
      { id: 0, name: 'Stock Rear Rim Size (17"–18")', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rearRimSizeStep', { id: 1, name: 'Upgraded +1" Rear Rim Size (19")', tierLabel: 'STREET', costCr: 1000, weightDeltaKg: 2, piDeltaEstimate: 0 }),
      syncOption(car, config, 'rearRimSizeStep', { id: 2, name: 'Upgraded +2" Rear Rim Size (20")', tierLabel: 'SPORT', costCr: 2000, weightDeltaKg: 4, piDeltaEstimate: 0 }),
      syncOption(car, config, 'rearRimSizeStep', { id: 3, name: 'Max +3" Rear Rim Size (21")', tierLabel: 'RACE', costCr: 3000, weightDeltaKg: 6, piDeltaEstimate: -1 }, 'PI Fine-Tuner'),
    ],
  },
  {
    id: 'frontTrackWidthStep',
    masterId: 'tires',
    title: 'Front Track Width',
    shortTitle: 'Front Track Width',
    configKey: 'frontTrackWidthStep',
    description: 'More Front Track Width = sharper Turn-in Response & reduced front lateral load transfer (0 PI cost!).',
    getOptions: (car, config) => [
      { id: 0, name: 'Stock Front Track Width', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'frontTrackWidthStep', { id: 1, name: 'Upgraded +1 Front Track Width', tierLabel: 'STREET', costCr: 1000, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'TURN-IN RESPONSE +3%'),
      syncOption(car, config, 'frontTrackWidthStep', { id: 2, name: 'Upgraded +2 Front Track Width', tierLabel: 'SPORT', costCr: 1500, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'TURN-IN RESPONSE +6%'),
      syncOption(car, config, 'frontTrackWidthStep', { id: 3, name: 'Upgraded +3 Max Front Track Width', tierLabel: 'RACE', costCr: 2000, weightDeltaKg: 2, piDeltaEstimate: 0, hokihoshiNote: 'More Front Track Width = Turn-in Response!' }, 'TURN-IN RESPONSE +10%'),
    ],
  },
  {
    id: 'rearTrackWidthStep',
    masterId: 'tires',
    title: 'Rear Track Width',
    shortTitle: 'Rear Track Width',
    configKey: 'rearTrackWidthStep',
    description: 'More Rear Track Width = Rear Cornering Stability & planted exit traction (0 PI cost!).',
    getOptions: (car, config) => [
      { id: 0, name: 'Stock Rear Track Width', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rearTrackWidthStep', { id: 1, name: 'Upgraded +1 Rear Track Width', tierLabel: 'STREET', costCr: 1000, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'REAR STABILITY +3%'),
      syncOption(car, config, 'rearTrackWidthStep', { id: 2, name: 'Upgraded +2 Rear Track Width', tierLabel: 'SPORT', costCr: 1500, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'REAR STABILITY +6%'),
      syncOption(car, config, 'rearTrackWidthStep', { id: 3, name: 'Upgraded +3 Max Rear Track Width', tierLabel: 'RACE', costCr: 2000, weightDeltaKg: 2, piDeltaEstimate: 0, hokihoshiNote: 'More Rear Track Width = Rear Stability!' }, 'REAR STABILITY +10%'),
    ],
  },

  // ============================================================================
  // 5. AERO AND APPEARANCE (5 Sub-Categories — 03:00–03:46)
  // ============================================================================
  {
    id: 'frontBumper',
    masterId: 'aero',
    title: 'Front Bumper',
    shortTitle: 'Front Bumper',
    configKey: 'frontBumper',
    description: 'Forza Horizon 6 Race Front Bumper unlocks adjustable Front Bumper Downforce tuning.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Front Bumper [NONADJUSTABLE]', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'frontBumper', { id: 'street', name: 'Street / Sport Front Bumper [NONADJUSTABLE, Drag -1%]', tierLabel: 'STREET', costCr: 1400, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'DRAG -1% · NONADJUSTABLE'),
      syncOption(car, config, 'frontBumper', { id: 'race', name: 'Forza Horizon 6 - Race Front Bumper [ADJUSTABLE]', tierLabel: 'RACE', costCr: 3900, weightDeltaKg: 3, piDeltaEstimate: 4, unlocksBanner: '🔓 UNLOCKS FRONT BUMPER DOWNFORCE TUNING' }, 'ADJUSTABLE'),
    ],
  },
  {
    id: 'rearWing',
    masterId: 'aero',
    title: 'Rear Wing',
    shortTitle: 'Rear Wing',
    configKey: 'rearWing',
    description: 'Race Rear Wing unlocks adjustable Rear Wing Downforce tuning (often lowers PI slightly due to drag!).',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Rear Wing [NONADJUSTABLE]', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rearWing', { id: 'street', name: 'Street / Sport Rear Wing [NONADJUSTABLE]', tierLabel: 'STREET', costCr: 1500, weightDeltaKg: 2, piDeltaEstimate: 0 }, 'NONADJUSTABLE'),
      syncOption(car, config, 'rearWing', { id: 'race', name: 'Forza Horizon 6 - Race Rear Wing [ADJUSTABLE]', tierLabel: 'RACE', costCr: 4200, weightDeltaKg: 4, piDeltaEstimate: -2, unlocksBanner: '🔓 UNLOCKS REAR WING DOWNFORCE TUNING' }, 'ADJUSTABLE'),
      syncOption(car, config, 'rearWing', { id: 'remove', name: 'Remove Rear Wing (Weight / Drag Reduction)', tierLabel: 'CONVERSION', costCr: 500, weightDeltaKg: -6, piDeltaEstimate: 3 }, 'TOP SPEED +6 km/h'),
    ],
  },
  {
    id: 'rearBumper',
    masterId: 'aero',
    title: 'Rear Bumper',
    shortTitle: 'Rear Bumper',
    configKey: 'rearBumper',
    description: 'Street, Sport, and Race rear diffusers reduce aerodynamic wake drag by 1–2%.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Rear Bumper', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'rearBumper', { id: 'street', name: 'Street / Sport Rear Bumper [Drag -1%]', tierLabel: 'STREET', costCr: 1200, weightDeltaKg: -1, piDeltaEstimate: 0 }, 'DRAG -1%'),
      syncOption(car, config, 'rearBumper', { id: 'race', name: 'Race Rear Diffuser [Drag -2%, -4 kg]', tierLabel: 'RACE', costCr: 2400, weightDeltaKg: -4, piDeltaEstimate: 1 }, 'DRAG -2%'),
    ],
  },
  {
    id: 'sideSkirts',
    masterId: 'aero',
    title: 'Side Skirts',
    shortTitle: 'Side Skirts',
    configKey: 'sideSkirts',
    description: 'Reduces underbody air turbulence (Drag -1%) and adds +1–2 kg for fine-tuning PI.',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Side Skirts', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'sideSkirts', { id: 'street', name: 'Street Side Skirts [Drag -1%, +1 kg PI Fine-Tuner]', tierLabel: 'STREET', costCr: 1000, weightDeltaKg: 1, piDeltaEstimate: 0 }, 'DRAG -1%'),
      syncOption(car, config, 'sideSkirts', { id: 'sport', name: 'Sport Side Skirts [Drag -1.5%, +2 kg PI Fine-Tuner]', tierLabel: 'SPORT', costCr: 1600, weightDeltaKg: 2, piDeltaEstimate: 0 }, 'DRAG -1.5%'),
    ],
  },
  {
    id: 'hood',
    masterId: 'aero',
    title: 'Hood',
    shortTitle: 'Hood',
    configKey: 'hood',
    description: 'Carbon fiber hoods remove 5 to 12 kg directly off the front nose to improve Front Weight Balance (%F).',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Hood', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(car, config, 'hood', { id: 'street', name: 'Street Vented Hood (-5 kg off front nose)', tierLabel: 'STREET', costCr: 1100, weightDeltaKg: -5, piDeltaEstimate: 0 }, 'Front Nose'),
      syncOption(car, config, 'hood', { id: 'sport', name: 'Sport Carbon Hood (-8 kg off front nose)', tierLabel: 'SPORT', costCr: 1800, weightDeltaKg: -8, piDeltaEstimate: 1 }, 'Front Nose · -0.5% F'),
      syncOption(car, config, 'hood', { id: 'race', name: 'Race Carbon Fiber Hood (-12 kg off front nose)', tierLabel: 'RACE', costCr: 2900, weightDeltaKg: -12, piDeltaEstimate: 1, hokihoshiNote: 'Shifts weight balance rearward off the front axle!' }, 'Front Nose · -1% F'),
    ],
  },

  // ============================================================================
  // 6. BODY KITS AND CONVERSIONS (4 Sub-Categories — 01:14–02:59)
  // ============================================================================
  {
    id: 'engineSwap',
    masterId: 'conversions',
    title: 'Engine Swap',
    shortTitle: 'Engine Swap',
    configKey: 'engineSwap',
    description: 'Official car-specific Forza Horizon 6 engine conversions parsed from Forza Wiki.',
    getOptions: (car, config) => {
      const engines = car.availableEngines?.length ? car.availableEngines : ['Stock Engine'];
      return engines.map((engName) => {
        if (engName === 'Stock Engine' || engName.startsWith('Stock')) {
          return {
            id: 'Stock Engine',
            name: `Stock Powertrain (${car.engine})`,
            tierLabel: 'STOCK',
            costCr: 0,
            weightDeltaKg: 0,
            piDeltaEstimate: 0,
            statBadge: `${car.powerHp} hp · ${car.torqueNm} N·m`,
          };
        }
        const spec = lookupEngineSwapSpec(engName, car);
        return syncOption(
          car,
          config,
          'engineSwap',
          {
            id: engName,
            name: `${spec.label}`,
            tierLabel: 'CONVERSION',
            costCr: Math.max(15000, Math.round(spec.powerHp * 48)),
            weightDeltaKg: spec.weightDeltaKg,
            piDeltaEstimate: 0,
            hokihoshiNote: `Shifts Front Balance by ${spec.frontBalanceDeltaPct >= 0 ? '+' + spec.frontBalanceDeltaPct : spec.frontBalanceDeltaPct}% F`,
          },
          `${spec.powerHp} hp base`
        );
      });
    },
  },
  {
    id: 'drivetrainSwap',
    masterId: 'conversions',
    title: 'Drivetrain Swap',
    shortTitle: 'Drivetrain Swap',
    configKey: 'drivetrainSwap',
    description: 'Converts drivetrain layout between Stock, AWD (5-slider Diff), and RWD (2-slider Diff + top speed).',
    getOptions: (car, config) => {
      const awdKg = car.drivetrain === 'AWD' ? 0 : Math.round(car.weightKg * 0.0433);
      const rwdKg = car.drivetrain === 'AWD' ? -Math.round(car.weightKg * 0.038) : 0;
      const opts: UpgradePartOption[] = [
        {
          id: 'stock',
          name: `Stock Drivetrain (${car.drivetrain})`,
          tierLabel: 'STOCK',
          costCr: 0,
          weightDeltaKg: 0,
          piDeltaEstimate: 0,
          statBadge: `${car.drivetrain} Layout`,
        },
      ];
      if (car.drivetrain !== 'AWD') {
        opts.push(
          syncOption(
            car,
            config,
            'drivetrainSwap',
            {
              id: 'AWD',
              name: 'AWD Drivetrain Conversion',
              tierLabel: 'CONVERSION',
              costCr: 12500,
              weightDeltaKg: awdKg,
              piDeltaEstimate: 22,
              unlocksBanner: '🔓 UNLOCKS 5-SLIDER AWD DIFFERENTIAL (FRONT / REAR / CENTER)',
            },
            '+2% F · LAUNCH'
          )
        );
      }
      if (car.drivetrain !== 'RWD') {
        opts.push(
          syncOption(
            car,
            config,
            'drivetrainSwap',
            {
              id: 'RWD',
              name: 'RWD Drivetrain Conversion',
              tierLabel: 'CONVERSION',
              costCr: 10000,
              weightDeltaKg: rwdKg,
              piDeltaEstimate: -12,
              unlocksBanner: '🔓 UNLOCKS 2-SLIDER RWD DIFFERENTIAL & DROPS PI',
            },
            '-2% F · TOP SPEED'
          )
        );
      }
      return opts;
    },
  },
  {
    id: 'aspirationSwap',
    masterId: 'conversions',
    title: 'Aspiration Conversion',
    shortTitle: 'Aspiration',
    configKey: 'aspirationSwap',
    description: 'Dynamically shows valid Forced Induction conversions for the active engine (Stock, Single/Twin Turbo, PD/Centrifugal Supercharger).',
    getOptions: (car, config) => {
      const resolved = resolveEngineAspirationOptions(car, config.engineSwap);
      return resolved.options.map((opt) => {
        if (opt.id === 'stock') {
          return {
            id: 'stock',
            name: opt.label,
            tierLabel: 'STOCK',
            costCr: 0,
            weightDeltaKg: 0,
            piDeltaEstimate: 0,
            statBadge: opt.shortTag,
          };
        }
        return syncOption(
          car,
          config,
          'aspirationSwap',
          {
            id: opt.id,
            name: opt.label,
            tierLabel: 'CONVERSION',
            costCr: 15000,
            weightDeltaKg: 0,
            piDeltaEstimate: 0,
            unlocksBanner: '🔓 UNLOCKS FORCED INDUCTION & INTERCOOLER UPGRADES IN ENGINE MENU',
          },
          '+1% F'
        );
      });
    },
  },
  {
    id: 'bodyKit',
    masterId: 'conversions',
    title: 'Body Kit',
    shortTitle: 'Body Kit',
    configKey: 'bodyKit',
    description: 'Widebody Kits widen track stance, add inherent cornering stability, unlock Front Downforce tuning, and unlock 275–335mm tire widths!',
    getOptions: (car, config) => [
      { id: 'stock', name: 'Stock Body', tierLabel: 'STOCK', costCr: 0, weightDeltaKg: 0, piDeltaEstimate: 0 },
      syncOption(
        car,
        config,
        'bodyKit',
        {
          id: 'widebody',
          name: 'Widebody Kit (Rocket Bunny / Liberty Walk / Forza Widebody)',
          tierLabel: 'CONVERSION',
          costCr: 25000,
          weightDeltaKg: 18,
          piDeltaEstimate: 10,
          unlocksBanner: '🔓 UNLOCKS FRONT DOWNFORCE TUNING & 275–335mm TIRE WIDTHS',
          hokihoshiNote: 'Adds inherent stability and unlocks massive 275–335mm tire widths!',
        },
        'WIDER TRACK'
      ),
    ],
  },
];

export function getVisibleSubCategories(
  masterId: MasterCategoryId,
  car: Car,
  config: InstalledBuildConfig
): SubCategoryDefinition[] {
  return FH6_UPGRADE_SUBCATEGORIES.filter(
    (sub) => sub.masterId === masterId && (!sub.isVisible || sub.isVisible(car, config))
  );
}

