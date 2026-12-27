import {
  Car,
  Drivetrain,
  PIClass,
  FH6_CLASS_PI_CAPS,
  computeFallbackTelemetry,
  extractPINumber,
} from '../data/cars';
import {
  FH6_ENGINE_SWAPS_DB,
  EngineSwapSpec,
  EngineSlotAvailability,
  lookupEngineSwapSpec,
  resolveEngineBaseDisplacementCc,
  getEngineSlotAvailability as resolveEngineSlots,
  resolveActiveEngineAspirationRules,
  inferRedlineFromEngineString,
} from '../data/fh6Engines';

export type { EngineSlotAvailability };
export { resolveEngineBaseDisplacementCc };

export type Discipline =
  | 'circuit'
  | 'street'
  | 'touge'
  | 'rally'
  | 'offroad'
  | 'drift'
  | 'drag';
export type BuildPhilosophy = 'purist' | 'forzafire';
export type PuristTireCompound =
  | 'rally'
  | 'semi-slick'
  | 'street'
  | 'drift'
  | 'vintage'
  | 'slick'
  | 'offroad-cc';

export type DrivetrainSwapOption = 'stock' | 'AWD' | 'RWD';
export type AspirationSwapOption =
  | 'stock'
  | 'single-turbo'
  | 'twin-turbo'
  | 'pd-supercharger'
  | 'centrifugal';

export type InductionUpgradeOption =
  | 'stock'
  | 'street-manifold'
  | 'sport-manifold'
  | 'race-manifold'
  | 'street-turbo'
  | 'sport-turbo'
  | 'race-turbo'
  | 'race-antilag-turbo'
  | 'street-supercharger'
  | 'sport-supercharger'
  | 'race-supercharger';

export type ActiveAspirationCategory = 'na' | 'turbo' | 'supercharged';
export type WeightReductionTier = 'stock' | 'street' | 'sport' | 'race';
export type StandardPartTier = 'stock' | 'street' | 'sport' | 'race';
export type TransmissionPartOption =
  | 'stock'
  | 'street'
  | 'sport'
  | 'race-6'
  | 'race-7'
  | 'race-8'
  | 'race-9'
  | 'race-10';
export type DifferentialPartOption =
  | 'stock'
  | 'sport'
  | 'race'
  | 'rally'
  | 'offroad'
  | 'drift';
export type SpringsPartOption =
  | 'stock'
  | 'street'
  | 'sport'
  | 'race'
  | 'rally'
  | 'offroad'
  | 'drift';
export type ShopTireCompoundOption =
  | 'stock'
  | 'street'
  | 'sport'
  | 'rally'
  | 'semi-slick'
  | 'slick'
  | 'drift'
  | 'drag'
  | 'offroad-cc'
  | 'vintage'
  | 'snow';
export type RimStyleOption =
  | 'stock'
  | 'sport'
  | 'multi-piece'
  | 'specialized-light'
  | 'specialized-heavy'
  | 'sport-cast'
  | 'forged-race';

export interface InstalledBuildConfig {
  drivetrainSwap: DrivetrainSwapOption;
  customDrivetrainWeightDeltaKg?: number | null;
  engineSwap: string;
  aspirationSwap: AspirationSwapOption;
  inductionUpgrade: InductionUpgradeOption;
  weightReduction: WeightReductionTier;
  tameTailHappyRwd: boolean;
  bodyKit?: 'stock' | 'widebody';
  frontBumper?: 'stock' | 'street' | 'sport' | 'race';
  rearWing?: 'stock' | 'street' | 'sport' | 'race' | 'remove';
  rearBumper?: 'stock' | 'street' | 'race';
  sideSkirts?: 'stock' | 'street' | 'sport';
  hood?: 'stock' | 'street' | 'sport' | 'race';
  tireCompound?: ShopTireCompoundOption;
  frontTireWidthStep?: number;
  rearTireWidthStep?: number;
  rimStyle?: RimStyleOption;
  frontRimSizeStep?: number;
  rearRimSizeStep?: number;
  frontTrackWidthStep?: number;
  rearTrackWidthStep?: number;
  clutch?: StandardPartTier;
  transmission?: TransmissionPartOption;
  driveline?: StandardPartTier;
  differential?: DifferentialPartOption;
  brakes?: StandardPartTier;
  springs?: SpringsPartOption;
  frontArb?: StandardPartTier;
  rearArb?: StandardPartTier;
  rollCage?: StandardPartTier;
  intake?: StandardPartTier;
  intakeManifold?: StandardPartTier;
  fuelSystem?: StandardPartTier;
  ignition?: StandardPartTier;
  exhaust?: StandardPartTier;
  camshaft?: StandardPartTier;
  valves?: StandardPartTier;
  displacement?: StandardPartTier;
  pistons?: StandardPartTier;
  intercooler?: StandardPartTier;
  oilCooling?: StandardPartTier;
  flywheel?: StandardPartTier;
  targetPiOverride?: string | null;
}

export const DEFAULT_INSTALLED_BUILD_CONFIG: InstalledBuildConfig = {
  drivetrainSwap: 'stock',
  customDrivetrainWeightDeltaKg: null,
  engineSwap: 'Stock Engine',
  aspirationSwap: 'stock',
  inductionUpgrade: 'stock',
  weightReduction: 'stock',
  tameTailHappyRwd: false,
  bodyKit: 'stock',
  frontBumper: 'stock',
  rearWing: 'stock',
  rearBumper: 'stock',
  sideSkirts: 'stock',
  hood: 'stock',
  tireCompound: 'stock',
  frontTireWidthStep: 0,
  rearTireWidthStep: 0,
  rimStyle: 'stock',
  frontRimSizeStep: 0,
  rearRimSizeStep: 0,
  frontTrackWidthStep: 0,
  rearTrackWidthStep: 0,
  clutch: 'stock',
  transmission: 'stock',
  driveline: 'stock',
  differential: 'stock',
  brakes: 'stock',
  springs: 'stock',
  frontArb: 'stock',
  rearArb: 'stock',
  rollCage: 'stock',
  intake: 'stock',
  intakeManifold: 'stock',
  fuelSystem: 'stock',
  ignition: 'stock',
  exhaust: 'stock',
  camshaft: 'stock',
  valves: 'stock',
  displacement: 'stock',
  pistons: 'stock',
  intercooler: 'stock',
  oilCooling: 'stock',
  flywheel: 'stock',
  targetPiOverride: null,
};

export interface AspirationOptionItem {
  id: AspirationSwapOption;
  label: string;
  shortTag: string;
}

/**
 * Exact displacement mapper derived from Single Source of Truth (fh6Engines.ts)
 */
export const FH6_SWAP_EXACT_DISPLACEMENTS: Record<string, number> = Object.fromEntries(
  Object.values(FH6_ENGINE_SWAPS_DB).map((e) => [e.id, e.displacementCc])
);

/**
 * Exact Per-Engine Upgrade Slot Availability (delegated to fh6Engines.ts)
 */
export function getEngineSlotAvailability(
  stockCar: Car,
  config: Partial<InstalledBuildConfig>
): EngineSlotAvailability {
  const activeAsp = resolveActiveAspirationCategory(
    stockCar,
    config.engineSwap || 'Stock Engine',
    config.aspirationSwap || 'stock'
  );
  return resolveEngineSlots(stockCar, config.engineSwap || 'Stock Engine', activeAsp);
}

export function calculateEngineDisplacementCc(
  baseCc: number,
  displacementTier: StandardPartTier = 'stock',
  isRestricted: boolean = false
): number {
  if (baseCc <= 0) return 0;
  if (isRestricted || displacementTier === 'stock') return baseCc;

  let maxFactor = 1.12;
  if (baseCc <= 1600) {
    maxFactor = 1.4037; // 1,496 cc -> 2,100 cc on Race Block (Toyota Sera / 4A-GE)
  } else if (baseCc <= 2500) {
    maxFactor = 1.28;
  } else if (baseCc <= 3500) {
    maxFactor = 1.20;
  }

  const factor =
    displacementTier === 'race'
      ? maxFactor
      : displacementTier === 'sport'
      ? 1 + (maxFactor - 1) * 0.55
      : 1 + (maxFactor - 1) * 0.25;

  return Math.round((baseCc * factor) / 10) * 10;
}

export function parseDisplacementCc(
  engineStr: string,
  displacementTier: StandardPartTier = 'stock',
  isRestricted: boolean = false
): number {
  if (!engineStr) return 0;
  const restricted = isRestricted || /4\.5L\s*V8|7\.4L\s*V8TT|8\.9L\s*V8/i.test(engineStr);
  const baseCc = resolveEngineBaseDisplacementCc(engineStr, engineStr);
  return calculateEngineDisplacementCc(baseCc, displacementTier, restricted);
}

export function resolveEngineAspirationOptions(
  stockCar: Car,
  engineSwapName: string
): {
  isLocked: boolean;
  lockedLabel: string;
  nativeAspiration: ActiveAspirationCategory;
  options: AspirationOptionItem[];
} {
  const rules = resolveActiveEngineAspirationRules(stockCar, engineSwapName);
  const nativeAspiration: ActiveAspirationCategory =
    rules.stockAsp === 'ST' || rules.stockAsp === 'TT'
      ? 'turbo'
      : rules.stockAsp === 'PDSC' || rules.stockAsp === 'CSC'
      ? 'supercharged'
      : 'na';

  if (nativeAspiration === 'turbo' && rules.aspSwaps.length === 0) {
    return {
      isLocked: true,
      lockedLabel: 'Factory Twin-Turbo / Turbo (No Conversion)',
      nativeAspiration: 'turbo',
      options: [
        {
          id: 'stock',
          label: 'Factory Twin-Turbo / Turbo (No Conversion)',
          shortTag: '0 kg · Factory Turbocharged',
        },
      ],
    };
  }

  const opts: AspirationOptionItem[] = [
    {
      id: 'stock',
      label:
        nativeAspiration === 'na'
          ? 'Stock (Naturally Aspirated)'
          : nativeAspiration === 'supercharged'
          ? 'Stock (Factory Supercharged)'
          : 'Factory Twin-Turbo / Turbo (Stock)',
      shortTag: '0 kg · Baseline Curve',
    },
  ];

  for (const code of rules.aspSwaps) {
    if (code === 'ST') {
      opts.push({
        id: 'single-turbo',
        label: 'Single Turbo',
        shortTag: '+14 kg · +1% F · Mid/Top Turbo Boost',
      });
    } else if (code === 'TT') {
      opts.push({
        id: 'twin-turbo',
        label: 'Twin Turbo',
        shortTag: '+17 kg · +1% F · Broad Twin-Turbo Surge',
      });
    } else if (code === 'PDSC') {
      opts.push({
        id: 'pd-supercharger',
        label: 'Positive-Displacement Supercharger',
        shortTag: '+22 kg · +1% F · Instant Low-RPM Torque',
      });
    } else if (code === 'CSC') {
      opts.push({
        id: 'centrifugal',
        label: 'Centrifugal Supercharger ("Centri")',
        shortTag: '+18 kg · +1% F · >5,500 RPM Linear Boost',
      });
    }
  }

  return {
    isLocked: false,
    lockedLabel: '',
    nativeAspiration,
    options: opts,
  };
}

export function resolveActiveAspirationCategory(
  stockCar: Car,
  engineSwapName: string,
  aspirationSwap: AspirationSwapOption
): ActiveAspirationCategory {
  if (aspirationSwap === 'single-turbo' || aspirationSwap === 'twin-turbo') {
    return 'turbo';
  }
  if (aspirationSwap === 'pd-supercharger' || aspirationSwap === 'centrifugal') {
    return 'supercharged';
  }
  const spec = lookupEngineSwapSpec(engineSwapName, stockCar);
  return spec.nativeAspiration;
}

export interface BuildTuningUnlocks {
  frontAero: boolean;
  rearAero: boolean;
  brakes: boolean;
  frontArb: boolean;
  rearArb: boolean;
  springsDampingAlignment: boolean;
  finalDrive: boolean;
  fullGears: boolean;
  diffAccel: boolean;
  diffFull: boolean;
}

export interface ConfiguredCarBreakdown {
  effectiveDrivetrain: Drivetrain;
  formulaDrivetrainDeltaKg: number;
  drivetrainDeltaKg: number;
  drivetrainFrontDeltaPct: number;
  engineSpec: EngineSwapSpec;
  engineDeltaKg: number;
  engineFrontDeltaPct: number;
  aspirationDeltaKg: number;
  aspirationFrontDeltaPct: number;
  inductionDeltaKg: number;
  activeAspirationCategory: ActiveAspirationCategory;
  isAspirationLocked: boolean;
  aspirationLockedLabel: string;
  weightReductionDeltaKg: number;
  weightReductionFrontDeltaPct: number;
  extraPartsDeltaKg: number;
  totalWeightDeltaKg: number;
  totalFrontDeltaPct: number;
  isCentriRwdWarning: boolean;
  powerCurveLabel: string;
  stockPi: string;
  stockPiClass: PIClass;
  stockPiNumber: number;
  upgradedPi: string;
  upgradedPiClass: PIClass;
  upgradedPiNumber: number;
  piDelta: number;
  totalCreditCost: number;
  redlineRpm: number;
  stockRedlineRpm: number;
  displacementCc: number;
  gearCount: number;
  unlocks: BuildTuningUnlocks;
}

export function resolvePiClassFromNumber(piNum: number): PIClass {
  if (piNum <= 400) return 'D';
  if (piNum <= 500) return 'C';
  if (piNum <= 600) return 'B';
  if (piNum <= 700) return 'A';
  if (piNum <= 800) return 'S1';
  if (piNum <= 900) return 'S2';
  if (piNum <= 998) return 'R';
  return 'X';
}

/**
 * Smooth, continuous engine upgrade headroom multiplier based on base power and specific output (hp/L).
 * Eliminates the abrupt 400 hp binary cliff while reflecting Forza's diminishing returns on high-output engines.
 */
export function computeEngineHeadroomScale(baseHp: number, baseCc: number): number {
  const liters = Math.max(0.5, (baseCc > 0 ? baseCc : 2000) / 1000);
  const hpPerLiter = baseHp / liters;

  const powerCapFactor =
    baseHp <= 260 ? 1.0 : Math.max(0.30, Math.pow(260 / baseHp, 0.56));
  const specificOutputFactor =
    hpPerLiter <= 115
      ? 1.0
      : Math.max(0.28, 1.0 - (hpPerLiter - 115) / 210);

  return Number(Math.min(1.08, Math.max(0.20, powerCapFactor * specificOutputFactor)).toFixed(3));
}

function resolveStockTireGripIndex(stockCar: Car): number {
  if (stockCar.ha >= 8.2 || stockCar.piClass === 'R' || stockCar.piClass === 'X') {
    return 1.40; // Factory Slicks / Track Hypercar / GT3
  }
  if (
    stockCar.ha >= 6.2 ||
    stockCar.piClass === 'S2' ||
    (stockCar.piClass === 'S1' && stockCar.ha >= 5.7)
  ) {
    return 1.24; // Factory Semi-Slicks / Supercar
  }
  if (stockCar.ha >= 5.0) return 1.08; // Factory Sport / Performance
  if (stockCar.ha >= 4.0) return 0.94; // Factory Street / Touring
  return 0.82; // Vintage / Economy / Off-road stock tires
}

function resolveCompoundGripIndex(
  compound: ShopTireCompoundOption | undefined,
  stockTireGrip: number
): number {
  switch (compound) {
    case 'street':
      return 0.95;
    case 'vintage':
      return 0.97;
    case 'drift':
      return 0.96;
    case 'sport':
      return 1.08;
    case 'rally':
      return 1.14;
    case 'offroad-cc':
      return 0.86;
    case 'snow':
      return 0.92;
    case 'drag':
      return 1.02;
    case 'semi-slick':
      return 1.26;
    case 'slick':
      return 1.42;
    case 'stock':
    default:
      return stockTireGrip;
  }
}

/**
 * Dynamically computes the car's live Weight (kg), Front Balance (%F), Power (hp), Torque (Nm),
 * Drivetrain, Upgraded PI & Class, Redline RPM, Gear Count, Grip Telemetry, and Tuning Unlocks.
 */
export function computeConfiguredCar(
  stockCar: Car,
  config: Partial<InstalledBuildConfig> = DEFAULT_INSTALLED_BUILD_CONFIG
): { configuredCar: Car; breakdown: ConfiguredCarBreakdown } {
  const fullConfig: InstalledBuildConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    ...config,
  };

  let totalCreditCost = 0;

  // 1. Drivetrain Swap
  const effectiveDrivetrain: Drivetrain =
    fullConfig.drivetrainSwap === 'stock'
      ? stockCar.drivetrain
      : fullConfig.drivetrainSwap;

  let formulaDrivetrainDeltaKg = 0;
  let drivetrainFrontDeltaPct = 0;

  if (stockCar.drivetrain !== 'AWD' && effectiveDrivetrain === 'AWD') {
    formulaDrivetrainDeltaKg = Math.round(stockCar.weightKg * 0.0433);
    drivetrainFrontDeltaPct = 2;
    totalCreditCost += 12500;
  } else if (stockCar.drivetrain === 'AWD' && effectiveDrivetrain === 'RWD') {
    formulaDrivetrainDeltaKg = -Math.round(stockCar.weightKg * 0.038);
    drivetrainFrontDeltaPct = -2;
    totalCreditCost += 10000;
  }

  const drivetrainDeltaKg =
    fullConfig.customDrivetrainWeightDeltaKg !== null &&
    fullConfig.customDrivetrainWeightDeltaKg !== undefined
      ? fullConfig.customDrivetrainWeightDeltaKg
      : formulaDrivetrainDeltaKg;

  // 2. Engine Swap (Single Source of Truth from fh6Engines.ts)
  const isEngineSwapped =
    Boolean(fullConfig.engineSwap) &&
    fullConfig.engineSwap !== 'Stock Engine' &&
    !fullConfig.engineSwap.startsWith('Stock');

  const engineSpec = lookupEngineSwapSpec(fullConfig.engineSwap, stockCar);

  const engineDeltaKg = isEngineSwapped ? engineSpec.weightDeltaKg : 0;
  const engineFrontDeltaPct = isEngineSwapped ? engineSpec.frontBalanceDeltaPct : 0;
  if (isEngineSwapped) {
    totalCreditCost += Math.max(15000, Math.round(engineSpec.powerHp * 48));
  }

  const baseHp = isEngineSwapped
    ? engineSpec.powerHp
    : stockCar.stockPowerHp ?? stockCar.powerHp;
  const baseTorque = isEngineSwapped ? engineSpec.torqueNm : stockCar.torqueNm;
  let engineLabel = isEngineSwapped ? `${engineSpec.id} (Swapped)` : stockCar.engine;

  const slots = getEngineSlotAvailability(stockCar, fullConfig);

  const rawBaseCc = resolveEngineBaseDisplacementCc(
    isEngineSwapped ? fullConfig.engineSwap : '',
    stockCar.engine
  );
  const headroomScale = computeEngineHeadroomScale(baseHp, rawBaseCc);

  // 3. Aspiration Conversion
  const aspResolution = resolveEngineAspirationOptions(stockCar, fullConfig.engineSwap);
  const effectiveAspirationSwap: AspirationSwapOption = aspResolution.isLocked
    ? 'stock'
    : fullConfig.aspirationSwap;
  const activeAspirationCategory = resolveActiveAspirationCategory(
    stockCar,
    fullConfig.engineSwap,
    effectiveAspirationSwap
  );

  let aspirationDeltaKg = 0;
  let aspirationFrontDeltaPct = 0;
  let aspPowerMult = 1.0;
  let aspTorqueMult = 1.0;

  const baseLiters = Math.max(0.6, (rawBaseCc > 0 ? rawBaseCc : 2000) / 1000);
  const baseHpPerL = baseHp / baseLiters;
  const lowOutputBonus = baseHpPerL < 85 && baseHp < 280 ? (85 - baseHpPerL) / 250 : 0;

  if (effectiveAspirationSwap === 'centrifugal') {
    aspirationDeltaKg = 18;
    aspirationFrontDeltaPct = 1.0;
    aspPowerMult =
      baseHp >= 400
        ? 1.285
        : Number((1.18 + Math.max(0, (baseHp - 180) / 220) * 0.105).toFixed(4));
    aspTorqueMult = baseHp >= 400 ? 1.15 : 1.16;
    engineLabel = `${engineLabel} + Centrifugal SC`;
    totalCreditCost += 15000;
  } else if (effectiveAspirationSwap === 'twin-turbo') {
    aspirationDeltaKg = 17;
    aspirationFrontDeltaPct = 1.0;
    aspPowerMult =
      baseHp >= 800
        ? 1.26
        : Number((1.20 + (baseHp > 250 ? Math.min(0.06, (baseHp - 250) / 9000) : 0)).toFixed(4));
    aspTorqueMult = baseHp >= 800 ? 1.24 : 1.18;
    engineLabel = `${engineLabel} + Twin Turbo`;
    totalCreditCost += 15000;
  } else if (effectiveAspirationSwap === 'single-turbo') {
    aspirationDeltaKg = 14;
    aspirationFrontDeltaPct = 1.0;
    aspPowerMult = Number((1.16 + Math.min(0.08, lowOutputBonus)).toFixed(4));
    aspTorqueMult = Number((1.16 + Math.min(0.08, lowOutputBonus)).toFixed(4));
    engineLabel = `${engineLabel} + Single Turbo`;
    totalCreditCost += 15000;
  } else if (effectiveAspirationSwap === 'pd-supercharger') {
    aspirationDeltaKg = 22;
    aspirationFrontDeltaPct = 1.2;
    aspPowerMult = Number((1.18 + Math.min(0.06, lowOutputBonus)).toFixed(4));
    aspTorqueMult = Number((1.22 + Math.min(0.06, lowOutputBonus)).toFixed(4));
    engineLabel = `${engineLabel} + PD Supercharger`;
    totalCreditCost += 15000;
  }

  // 4. Engine Upgrades (Continuous specific-output scaling aligned 1:1 with upgradeCatalog.ts)
  let enginePartHpPct = 0;
  let enginePartTorquePct = 0;
  let extraPartsDeltaKg = 0;

  // Exhaust
  if (slots.exhaust) {
    if (fullConfig.exhaust === 'street') {
      enginePartHpPct += 0.03 * headroomScale;
      enginePartTorquePct += 0.025 * headroomScale;
      extraPartsDeltaKg -= 4;
      totalCreditCost += 950;
    } else if (fullConfig.exhaust === 'sport') {
      enginePartHpPct += 0.06 * headroomScale;
      enginePartTorquePct += 0.05 * headroomScale;
      extraPartsDeltaKg -= 8;
      totalCreditCost += 2100;
    } else if (fullConfig.exhaust === 'race') {
      enginePartHpPct += 0.11 * headroomScale;
      enginePartTorquePct += 0.09 * headroomScale;
      extraPartsDeltaKg -= 14;
      totalCreditCost += 4200;
    }
  }

  // Intake
  if (slots.intake) {
    if (fullConfig.intake === 'street') {
      enginePartHpPct += 0.02 * headroomScale;
      enginePartTorquePct += 0.015 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 750;
    } else if (fullConfig.intake === 'sport') {
      enginePartHpPct += 0.04 * headroomScale;
      enginePartTorquePct += 0.03 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 1650;
    } else if (fullConfig.intake === 'race') {
      enginePartHpPct += 0.07 * headroomScale;
      enginePartTorquePct += 0.05 * headroomScale;
      extraPartsDeltaKg -= 4;
      totalCreditCost += 3200;
    }
  }

  // Intake Manifold / Throttle Body (NA builds)
  if (slots.intakeManifold) {
    if (fullConfig.intakeManifold === 'street') {
      enginePartHpPct += 0.025 * headroomScale;
      enginePartTorquePct += 0.02 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 900;
    } else if (fullConfig.intakeManifold === 'sport') {
      enginePartHpPct += 0.05 * headroomScale;
      enginePartTorquePct += 0.035 * headroomScale;
      extraPartsDeltaKg -= 3;
      totalCreditCost += 1950;
    } else if (fullConfig.intakeManifold === 'race') {
      enginePartHpPct += 0.085 * headroomScale;
      enginePartTorquePct += 0.06 * headroomScale;
      extraPartsDeltaKg -= 6;
      totalCreditCost += 3800;
    }
  }

  // Cams & Valves
  if (slots.camshaft) {
    if (fullConfig.camshaft === 'sport') {
      enginePartHpPct += 0.065 * headroomScale;
      enginePartTorquePct += 0.025 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 2800;
    } else if (fullConfig.camshaft === 'race') {
      enginePartHpPct += 0.13 * headroomScale;
      enginePartTorquePct += 0.045 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 5800;
    }
  }

  if (slots.valves) {
    if (fullConfig.valves === 'street') {
      enginePartHpPct += 0.015 * headroomScale;
      enginePartTorquePct += 0.01 * headroomScale;
      totalCreditCost += 800;
    } else if (fullConfig.valves === 'sport') {
      enginePartHpPct += 0.03 * headroomScale;
      enginePartTorquePct += 0.02 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 1700;
    } else if (fullConfig.valves === 'race') {
      enginePartHpPct += 0.05 * headroomScale;
      enginePartTorquePct += 0.035 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 3400;
    }
  }

  // Fuel & Ignition
  if (slots.fuelSystem) {
    if (fullConfig.fuelSystem === 'street') {
      enginePartHpPct += 0.015 * headroomScale;
      enginePartTorquePct += 0.012 * headroomScale;
      totalCreditCost += 800;
    } else if (fullConfig.fuelSystem === 'sport') {
      enginePartHpPct += 0.03 * headroomScale;
      enginePartTorquePct += 0.025 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 1700;
    } else if (fullConfig.fuelSystem === 'race') {
      enginePartHpPct += 0.05 * headroomScale;
      enginePartTorquePct += 0.04 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 3300;
    }
  }
  if (slots.ignition) {
    if (fullConfig.ignition === 'street') {
      enginePartHpPct += 0.012 * headroomScale;
      enginePartTorquePct += 0.01 * headroomScale;
      totalCreditCost += 700;
    } else if (fullConfig.ignition === 'sport') {
      enginePartHpPct += 0.025 * headroomScale;
      enginePartTorquePct += 0.02 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 1500;
    } else if (fullConfig.ignition === 'race') {
      enginePartHpPct += 0.04 * headroomScale;
      enginePartTorquePct += 0.03 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 2900;
    }
  }

  // Forced Induction Tier (NA Manifold via inductionUpgrade, Turbo, or Supercharger)
  let inductionDeltaKg = 0;
  const ind = fullConfig.inductionUpgrade;
  if (activeAspirationCategory === 'na' && slots.intakeManifold) {
    if (ind === 'street-manifold') {
      enginePartHpPct += 0.04;
      enginePartTorquePct += 0.03;
      inductionDeltaKg = -2;
      totalCreditCost += 1500;
    } else if (ind === 'sport-manifold') {
      enginePartHpPct += 0.07;
      enginePartTorquePct += 0.05;
      inductionDeltaKg = -4;
      totalCreditCost += 3000;
    } else if (ind === 'race-manifold') {
      enginePartHpPct += 0.11;
      enginePartTorquePct += 0.08;
      inductionDeltaKg = -6;
      totalCreditCost += 5200;
    }
  } else if (slots.inductionUpgrade) {
    if (activeAspirationCategory === 'turbo') {
      const turboScale =
        baseHp <= 280
          ? Math.min(1.0, headroomScale)
          : baseHp <= 577
          ? 0.50 + 0.50 * ((577 - baseHp) / (577 - 280))
          : 0.50 + 0.05 * Math.min(1, Math.max(0, (baseHp - 720) / 80));
      if (ind === 'street-turbo') {
        enginePartHpPct += 0.07 * turboScale;
        enginePartTorquePct += 0.06 * turboScale;
        inductionDeltaKg = -1;
        totalCreditCost += 1800;
      } else if (ind === 'sport-turbo') {
        enginePartHpPct += 0.13 * turboScale;
        enginePartTorquePct += 0.11 * turboScale;
        inductionDeltaKg = -2;
        totalCreditCost += 3600;
      } else if (ind === 'race-turbo') {
        enginePartHpPct += 0.20 * turboScale;
        enginePartTorquePct += 0.18 * turboScale;
        inductionDeltaKg = -3;
        totalCreditCost += 7200;
      } else if (ind === 'race-antilag-turbo') {
        enginePartHpPct += 0.22 * turboScale;
        enginePartTorquePct += 0.20 * turboScale;
        inductionDeltaKg = -2;
        totalCreditCost += 9500;
      }
    } else if (activeAspirationCategory === 'supercharged') {
      const scScale =
        baseHp <= 280
          ? Math.min(1.0, headroomScale)
          : Math.max(0.50, 1.0 - ((Math.min(baseHp, 650) - 280) / (510 - 280)) * (1 - 8 / 14));
      if (ind === 'street-supercharger') {
        enginePartHpPct += 0.05 * scScale;
        enginePartTorquePct += 0.045 * scScale;
        inductionDeltaKg = -1;
        totalCreditCost += 1700;
      } else if (ind === 'sport-supercharger') {
        enginePartHpPct += 0.09 * scScale;
        enginePartTorquePct += 0.08 * scScale;
        inductionDeltaKg = -2;
        totalCreditCost += 3400;
      } else if (ind === 'race-supercharger') {
        enginePartHpPct += 0.14 * scScale;
        enginePartTorquePct += 0.12 * scScale;
        inductionDeltaKg = -3;
        totalCreditCost += 6800;
      }
    }
  }

  // Intercooler & Flywheel
  if (slots.intercooler) {
    const icScale = Math.max(0.55, headroomScale);
    if (fullConfig.intercooler === 'street') {
      enginePartHpPct += 0.021 * icScale;
      enginePartTorquePct += 0.023 * icScale;
      extraPartsDeltaKg += 3;
      totalCreditCost += 900;
    } else if (fullConfig.intercooler === 'sport') {
      enginePartHpPct += 0.035 * icScale;
      enginePartTorquePct += 0.035 * icScale;
      extraPartsDeltaKg += 5;
      totalCreditCost += 1850;
    } else if (fullConfig.intercooler === 'race') {
      if (baseHp >= 800) {
        enginePartHpPct += 0.048;
        enginePartTorquePct += 0.038;
      } else {
        enginePartHpPct += 0.055 * icScale;
        enginePartTorquePct += 0.05 * icScale;
      }
      extraPartsDeltaKg += 8;
      totalCreditCost += 3600;
    }
  }
  if (slots.flywheel) {
    if (fullConfig.flywheel === 'street') {
      extraPartsDeltaKg -= 1;
      totalCreditCost += 650;
    } else if (fullConfig.flywheel === 'sport') {
      extraPartsDeltaKg -= 2;
      totalCreditCost += 1350;
    } else if (fullConfig.flywheel === 'race') {
      extraPartsDeltaKg -= 4;
      totalCreditCost += 2700;
    }
  }

  // Displacement, Pistons, Oil/Cooling (Gated by per-engine `slots`)
  if (slots.displacement) {
    if (fullConfig.displacement === 'street') {
      enginePartHpPct += (rawBaseCc <= 1600 ? 0.08 : 0.04) * headroomScale;
      enginePartTorquePct += (rawBaseCc <= 1600 ? 0.08 : 0.05) * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 1400;
    } else if (fullConfig.displacement === 'sport') {
      enginePartHpPct += (rawBaseCc <= 1600 ? 0.16 : 0.08) * headroomScale;
      enginePartTorquePct += (rawBaseCc <= 1600 ? 0.15 : 0.09) * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 3100;
    } else if (fullConfig.displacement === 'race') {
      enginePartHpPct += (rawBaseCc <= 1600 ? 0.26 : 0.13) * headroomScale;
      enginePartTorquePct += (rawBaseCc <= 1600 ? 0.24 : 0.15) * headroomScale;
      extraPartsDeltaKg -= 4;
      totalCreditCost += 6200;
    }
  }

  if (slots.pistons) {
    if (fullConfig.pistons === 'street') {
      enginePartHpPct += 0.03 * headroomScale;
      enginePartTorquePct += 0.03 * headroomScale;
      totalCreditCost += 1100;
    } else if (fullConfig.pistons === 'sport') {
      enginePartHpPct += 0.065 * headroomScale;
      enginePartTorquePct += 0.06 * headroomScale;
      extraPartsDeltaKg -= 1;
      totalCreditCost += 2300;
    } else if (fullConfig.pistons === 'race') {
      enginePartHpPct += 0.11 * headroomScale;
      enginePartTorquePct += 0.095 * headroomScale;
      extraPartsDeltaKg -= 2;
      totalCreditCost += 4500;
    }
  }

  if (slots.oilCooling) {
    if (fullConfig.oilCooling === 'street') {
      enginePartHpPct += 0.015 * headroomScale;
      enginePartTorquePct += 0.01 * headroomScale;
      extraPartsDeltaKg += 3;
      totalCreditCost += 850;
    } else if (fullConfig.oilCooling === 'sport') {
      enginePartHpPct += 0.028 * headroomScale;
      enginePartTorquePct += 0.02 * headroomScale;
      extraPartsDeltaKg += 5;
      totalCreditCost += 1750;
    } else if (fullConfig.oilCooling === 'race') {
      enginePartHpPct += 0.04 * headroomScale;
      enginePartTorquePct += 0.03 * headroomScale;
      extraPartsDeltaKg += 7;
      totalCreditCost += 3400;
    }
  }

  // Final Power and Torque
  const powerHp = Math.round(baseHp * (aspPowerMult + enginePartHpPct));
  const torqueNm = Math.round(baseTorque * (aspTorqueMult + enginePartTorquePct));

  // Platform & Handling Weights (Synchronized 1:1 with upgradeCatalog.ts)
  if (fullConfig.brakes === 'street') { extraPartsDeltaKg -= 2; totalCreditCost += 1100; }
  else if (fullConfig.brakes === 'sport') { extraPartsDeltaKg -= 7; totalCreditCost += 2400; }
  else if (fullConfig.brakes === 'race') { extraPartsDeltaKg -= 18; totalCreditCost += 4500; }

  if (fullConfig.springs === 'street') { extraPartsDeltaKg -= 3; totalCreditCost += 1250; }
  else if (fullConfig.springs === 'sport') { extraPartsDeltaKg -= 6; totalCreditCost += 2600; }
  else if (fullConfig.springs === 'race') { extraPartsDeltaKg -= 12; totalCreditCost += 5200; }
  else if (fullConfig.springs === 'rally') { extraPartsDeltaKg -= 8; totalCreditCost += 5200; }
  else if (fullConfig.springs === 'offroad') { extraPartsDeltaKg -= 4; totalCreditCost += 5500; }
  else if (fullConfig.springs === 'drift') { extraPartsDeltaKg -= 10; totalCreditCost += 5200; }

  if (fullConfig.frontArb === 'street') { extraPartsDeltaKg -= 1; totalCreditCost += 800; }
  else if (fullConfig.frontArb === 'sport') { extraPartsDeltaKg -= 2; totalCreditCost += 1500; }
  else if (fullConfig.frontArb === 'race') { extraPartsDeltaKg -= 4; totalCreditCost += 2500; }

  if (fullConfig.rearArb === 'street') { extraPartsDeltaKg -= 1; totalCreditCost += 800; }
  else if (fullConfig.rearArb === 'sport') { extraPartsDeltaKg -= 2; totalCreditCost += 1500; }
  else if (fullConfig.rearArb === 'race') { extraPartsDeltaKg -= 4; totalCreditCost += 2500; }

  if (fullConfig.rollCage === 'sport') { extraPartsDeltaKg += 15; totalCreditCost += 2200; }
  else if (fullConfig.rollCage === 'race') { extraPartsDeltaKg += 37; totalCreditCost += 4800; }

  // Drivetrain & Aero Weights (Synchronized 1:1 with upgradeCatalog.ts)
  if (fullConfig.clutch === 'street') { extraPartsDeltaKg -= 1; totalCreditCost += 950; }
  else if (fullConfig.clutch === 'sport') { extraPartsDeltaKg -= 2; totalCreditCost += 1900; }
  else if (fullConfig.clutch === 'race') { extraPartsDeltaKg -= 4; totalCreditCost += 3600; }

  if (fullConfig.transmission === 'street') { extraPartsDeltaKg -= 2; totalCreditCost += 1500; }
  else if (fullConfig.transmission === 'sport') { extraPartsDeltaKg -= 5; totalCreditCost += 3200; }
  else if (fullConfig.transmission === 'race-6') { extraPartsDeltaKg -= 11; totalCreditCost += 6800; }
  else if (fullConfig.transmission === 'race-7') { extraPartsDeltaKg -= 9; totalCreditCost += 7200; }
  else if (fullConfig.transmission === 'race-8') { extraPartsDeltaKg -= 6; totalCreditCost += 7600; }
  else if (fullConfig.transmission === 'race-9') { extraPartsDeltaKg -= 3; totalCreditCost += 8000; }
  else if (fullConfig.transmission === 'race-10') { extraPartsDeltaKg -= 1; totalCreditCost += 8500; }

  if (fullConfig.driveline === 'street') { extraPartsDeltaKg -= 4; totalCreditCost += 850; }
  else if (fullConfig.driveline === 'sport') { extraPartsDeltaKg -= 8; totalCreditCost += 1800; }
  else if (fullConfig.driveline === 'race') { extraPartsDeltaKg -= 14; totalCreditCost += 3500; }

  if (fullConfig.differential === 'sport') { extraPartsDeltaKg -= 2; totalCreditCost += 1800; }
  else if (fullConfig.differential === 'race' || fullConfig.differential === 'drift') { extraPartsDeltaKg -= 6; totalCreditCost += 3800; }
  else if (fullConfig.differential === 'rally') { extraPartsDeltaKg -= 5; totalCreditCost += 3800; }
  else if (fullConfig.differential === 'offroad') { extraPartsDeltaKg -= 4; totalCreditCost += 3800; }

  if (fullConfig.frontBumper === 'street') { extraPartsDeltaKg += 1; totalCreditCost += 1400; }
  else if (fullConfig.frontBumper === 'race') { extraPartsDeltaKg += 3; totalCreditCost += 3900; }

  if (fullConfig.rearWing === 'street') { extraPartsDeltaKg += 2; totalCreditCost += 1500; }
  else if (fullConfig.rearWing === 'race') { extraPartsDeltaKg += 4; totalCreditCost += 4200; }
  else if (fullConfig.rearWing === 'remove') { extraPartsDeltaKg -= 6; totalCreditCost += 500; }

  if (fullConfig.rearBumper === 'street') { extraPartsDeltaKg -= 1; totalCreditCost += 1200; }
  else if (fullConfig.rearBumper === 'race') { extraPartsDeltaKg -= 4; totalCreditCost += 2400; }

  if (fullConfig.sideSkirts === 'street') { extraPartsDeltaKg += 1; totalCreditCost += 1000; }
  else if (fullConfig.sideSkirts === 'sport') { extraPartsDeltaKg += 2; totalCreditCost += 1600; }

  if (fullConfig.hood === 'street') { extraPartsDeltaKg -= 5; totalCreditCost += 1100; }
  else if (fullConfig.hood === 'sport') { extraPartsDeltaKg -= 8; totalCreditCost += 1800; }
  else if (fullConfig.hood === 'race') { extraPartsDeltaKg -= 12; totalCreditCost += 2900; }

  if (fullConfig.bodyKit === 'widebody') { extraPartsDeltaKg += 18; totalCreditCost += 25000; }

  // Tire, Width, Rim Style, Rim Size & Track Width Weights
  if (fullConfig.tireCompound === 'street') { totalCreditCost += 1800; }
  else if (fullConfig.tireCompound === 'sport') { totalCreditCost += 3600; }
  else if (fullConfig.tireCompound === 'semi-slick') { extraPartsDeltaKg -= 2; totalCreditCost += 7500; }
  else if (fullConfig.tireCompound === 'slick') { extraPartsDeltaKg -= 4; totalCreditCost += 11000; }
  else if (fullConfig.tireCompound === 'drift') { totalCreditCost += 2500; }
  else if (fullConfig.tireCompound === 'rally') { extraPartsDeltaKg += 2; totalCreditCost += 5500; }
  else if (fullConfig.tireCompound === 'offroad-cc') { extraPartsDeltaKg += 8; totalCreditCost += 6000; }
  else if (fullConfig.tireCompound === 'snow') { extraPartsDeltaKg += 4; totalCreditCost += 5000; }
  else if (fullConfig.tireCompound === 'drag') { extraPartsDeltaKg -= 2; totalCreditCost += 8500; }

  const frontWidthSteps = Math.max(0, fullConfig.frontTireWidthStep || 0);
  const rearWidthSteps = Math.max(0, fullConfig.rearTireWidthStep || 0);
  extraPartsDeltaKg += frontWidthSteps + rearWidthSteps;
  totalCreditCost += frontWidthSteps * 1200 + rearWidthSteps * 1200;

  if (fullConfig.rimStyle === 'sport' || fullConfig.rimStyle === 'sport-cast') {
    extraPartsDeltaKg -= 11;
    totalCreditCost += 2800;
  } else if (fullConfig.rimStyle === 'multi-piece') {
    extraPartsDeltaKg -= 5;
    totalCreditCost += 2800;
  } else if (fullConfig.rimStyle === 'specialized-light' || fullConfig.rimStyle === 'forged-race') {
    extraPartsDeltaKg -= 16;
    totalCreditCost += 3500;
  } else if (fullConfig.rimStyle === 'specialized-heavy') {
    extraPartsDeltaKg += 10;
    totalCreditCost += 2200;
  }

  const applyRimSizeWeight = (step: number | undefined): number => {
    if (!step) return 0;
    if (step < 0) return -3;
    return step * 2;
  };
  extraPartsDeltaKg += applyRimSizeWeight(fullConfig.frontRimSizeStep);
  extraPartsDeltaKg += applyRimSizeWeight(fullConfig.rearRimSizeStep);

  const applyTrackWidthWeight = (step: number | undefined): number => {
    if (!step || step <= 0) return 0;
    return step >= 3 ? 2 : 1;
  };
  extraPartsDeltaKg += applyTrackWidthWeight(fullConfig.frontTrackWidthStep);
  extraPartsDeltaKg += applyTrackWidthWeight(fullConfig.rearTrackWidthStep);

  // Weight Reduction Tier
  let weightReductionDeltaKg = 0;
  let weightReductionFrontDeltaPct = 0;
  if (fullConfig.weightReduction === 'street') {
    weightReductionDeltaKg = -Math.round(stockCar.weightKg * 0.05);
    weightReductionFrontDeltaPct = 0;
    totalCreditCost += 2100;
  } else if (fullConfig.weightReduction === 'sport') {
    weightReductionDeltaKg = -Math.round(stockCar.weightKg * 0.10);
    weightReductionFrontDeltaPct = -1;
    totalCreditCost += 4800;
  } else if (fullConfig.weightReduction === 'race') {
    weightReductionDeltaKg = -Math.round(stockCar.weightKg * 0.17);
    weightReductionFrontDeltaPct = -2;
    totalCreditCost += 9800;
  }

  const totalWeightDeltaKg =
    drivetrainDeltaKg +
    engineDeltaKg +
    aspirationDeltaKg +
    inductionDeltaKg +
    weightReductionDeltaKg +
    extraPartsDeltaKg;

  const finalWeightKg = Math.max(420, stockCar.weightKg + totalWeightDeltaKg);

  // Front Weight Balance
  let frontShiftPct = engineFrontDeltaPct + drivetrainFrontDeltaPct;
  if (stockCar.enginePosition === 'Mid' || stockCar.enginePosition === 'Rear') {
    if (fullConfig.frontBumper === 'race') frontShiftPct += 0.5;
  } else {
    frontShiftPct += weightReductionFrontDeltaPct;
    if (
      effectiveAspirationSwap === 'centrifugal' ||
      effectiveAspirationSwap === 'single-turbo' ||
      effectiveAspirationSwap === 'twin-turbo'
    ) {
      frontShiftPct += 1.0;
    }
    if (fullConfig.intercooler === 'street' || fullConfig.intercooler === 'race') frontShiftPct += 0.5;
    if (fullConfig.rollCage === 'race') frontShiftPct -= 2.0;
    if (fullConfig.hood === 'race') frontShiftPct -= 1.0;
    else if (fullConfig.hood === 'sport') frontShiftPct -= 0.5;
  }

  const finalFrontWeightPct = Number(
    Math.min(68, Math.max(38, stockCar.frontWeightPct + frontShiftPct)).toFixed(0)
  );
  const totalFrontDeltaPct = finalFrontWeightPct - stockCar.frontWeightPct;

  const displacementCc = calculateEngineDisplacementCc(
    rawBaseCc,
    fullConfig.displacement,
    !slots.displacement
  );

  // 5. Calibrated Physics-Based Forza Horizon 6 PI Calculation
  const stockPiNumber = extractPINumber(stockCar.pi);
  const stockPwr = stockCar.powerHp / Math.max(420, stockCar.weightKg);
  const newPwr = powerHp / finalWeightKg;

  // Map stock PI onto smooth Test-Track Performance Index T (steep in D/C/B, compressing smoothly in S2/R/X)
  const piToTrackScore = (pi: number): number =>
    (750 * Math.max(0, pi - 100)) / Math.max(100, 1500 - pi);
  const trackScoreToPi = (t: number): number =>
    Math.max(100, Math.min(999, Math.round(100 + (1400 * t) / (t + 750))));

  const stockTrackScore = piToTrackScore(stockPiNumber);

  // Grip Index & Stock Tire Equivalence (eliminates unrealistic tire PI jumps on supercars & offroad downgrades)
  const stockTireGrip = resolveStockTireGripIndex(stockCar);
  const compoundGrip = resolveCompoundGripIndex(fullConfig.tireCompound, stockTireGrip);
  const rawGripDelta = compoundGrip - stockTireGrip;

  const aeroGripBonus =
    (fullConfig.frontBumper === 'race' ? 0.04 : 0) +
    (fullConfig.rearWing === 'race' ? 0.04 : fullConfig.rearWing === 'remove' ? -0.025 : 0);
  const chassisGripBonus =
    frontWidthSteps * 0.025 +
    rearWidthSteps * 0.015 +
    (fullConfig.bodyKit === 'widebody' ? 0.06 : 0) +
    (fullConfig.rollCage === 'race' ? 0.025 : fullConfig.rollCage === 'sport' ? 0.012 : 0) +
    (['race', 'rally', 'drift'].includes(fullConfig.springs || 'stock') ? 0.02 : 0);

  const effectiveGrip = Math.max(0.75, compoundGrip + aeroGripBonus + chassisGripBonus);

  // Smooth Power-to-Weight Score (no binary cliff at 0.50!)
  const pwrScore = (pwr: number): number => 920 * Math.pow(Math.max(0.01, pwr), 0.68);
  const rawDeltaT_pwr = pwrScore(newPwr) - pwrScore(stockPwr);

  const isHeavyOffroadChassis =
    finalWeightKg > 1900 &&
    (fullConfig.tireCompound === 'stock' || fullConfig.tireCompound === 'offroad-cc');
  const isStockTransmissionSpeedCapped =
    !fullConfig.transmission || fullConfig.transmission === 'stock';

  let tractionFactor = 1.0;
  if (isHeavyOffroadChassis) {
    // Heavy trucks on off-road tires cannot deploy 1,200+ hp on tarmac test track
    tractionFactor = isStockTransmissionSpeedCapped ? 0.48 : 0.64;
  } else if (effectiveDrivetrain === 'AWD') {
    tractionFactor = Math.min(1.06, 0.90 + (effectiveGrip - 0.85) * 0.22);
  } else if (effectiveDrivetrain === 'RWD') {
    const gripThreshold = 0.28 * effectiveGrip;
    const excessPwr = Math.max(0, newPwr - gripThreshold);
    tractionFactor = Math.max(0.74, 0.96 - excessPwr * 0.28);
  } else {
    // FWD
    const gripThreshold = 0.22 * effectiveGrip;
    const excessPwr = Math.max(0, newPwr - gripThreshold);
    tractionFactor = Math.max(0.68, 0.94 - excessPwr * 0.36);
  }

  const deltaT_pwr = rawDeltaT_pwr * tractionFactor;

  // Tire grip value scales with vehicle speed/power potential
  const gripValueScale = Math.min(1.15, 0.55 + 1.8 * newPwr);
  const compoundEfficiency =
    fullConfig.tireCompound === 'rally'
      ? 0.90
      : fullConfig.tireCompound === 'drag'
      ? 0.84
      : 1.0;
  const deltaT_tires =
    fullConfig.tireCompound && fullConfig.tireCompound !== 'stock'
      ? rawGripDelta * 160 * compoundEfficiency * gripValueScale
      : 0;

  // Tire Width, Rim Mass & Track Width
  const frontWidthT =
    frontWidthSteps * (effectiveDrivetrain === 'FWD' ? 5.2 : 3.6) * gripValueScale;
  const rearWidthT = rearWidthSteps * 0.9; // Rear width exploit remains cheap
  const trackWidthT =
    ((fullConfig.frontTrackWidthStep || 0) >= 2 ? 0.8 : 0) +
    ((fullConfig.rearTrackWidthStep || 0) >= 3 ? 0.3 : 0);
  const rimInertiaT =
    fullConfig.rimStyle === 'specialized-light' || fullConfig.rimStyle === 'forged-race'
      ? 1.5
      : fullConfig.rimStyle === 'sport' || fullConfig.rimStyle === 'sport-cast'
      ? 1.0
      : fullConfig.rimStyle === 'specialized-heavy'
      ? -1.2
      : 0;

  // Drivetrain Conversion
  let drivetrainT = 0;
  if (stockCar.drivetrain !== 'AWD' && effectiveDrivetrain === 'AWD') {
    drivetrainT = 30;
  } else if (stockCar.drivetrain === 'AWD' && effectiveDrivetrain === 'RWD') {
    drivetrainT = -14;
  }

  // Aero & Body Kit
  let aeroT = 0;
  if (fullConfig.bodyKit === 'widebody') aeroT += 9.5;
  if (fullConfig.frontBumper === 'race') {
    aeroT += stockCar.ha >= 8.2 ? 2.5 : effectiveDrivetrain === 'FWD' ? 9.0 : 5.5;
  }
  if (fullConfig.rearWing === 'race') {
    aeroT += (stockCar.topSpeedKmh ?? 260) >= 325 ? -1.5 : 2.0;
  } else if (fullConfig.rearWing === 'remove') {
    aeroT += stockCar.ha >= 7.5 ? -3.0 : 1.0;
  }
  if (fullConfig.rearBumper === 'race') aeroT += 0.8;
  if (fullConfig.hood === 'race') aeroT += 0.8;

  // Platform & Handling
  let platformT = 0;
  if (fullConfig.brakes === 'street') platformT += stockCar.br >= 8.5 ? 0.5 : 1.5;
  else if (fullConfig.brakes === 'sport') platformT += stockCar.br >= 8.5 ? 1.0 : 3.0;
  else if (fullConfig.brakes === 'race') platformT += stockCar.br >= 8.5 ? 1.5 : 5.0;

  if (fullConfig.springs === 'street') platformT += 1.5;
  else if (fullConfig.springs === 'sport') platformT += 3.0;
  else if (fullConfig.springs === 'race') platformT += stockCar.ha >= 8.2 ? 2.0 : 6.0;
  else if (fullConfig.springs === 'rally') platformT += 4.0;
  else if (fullConfig.springs === 'offroad') platformT += 2.0;
  else if (fullConfig.springs === 'drift') platformT += 4.0;

  if (fullConfig.rollCage === 'sport') platformT += 1.5;
  else if (fullConfig.rollCage === 'race') platformT += 3.0;

  if (stockCar.weightKg > 850) {
    if (fullConfig.weightReduction === 'street') platformT += 1.5;
    else if (fullConfig.weightReduction === 'sport') platformT += 3.0;
    else if (fullConfig.weightReduction === 'race') platformT += 4.5;
  }

  // Transmission & Clutch
  const isTwoPedalGearbox =
    /Dual-Clutch|Sequential|Direct Drive|Automatic|DCT|PDK|F1|7-Speed|8-Speed|9-Speed|10-Speed/i.test(
      stockCar.transmission || ''
    );
  let transT = 0;
  if (fullConfig.clutch === 'sport') transT += isTwoPedalGearbox ? 0 : 0.8;
  else if (fullConfig.clutch === 'race') transT += isTwoPedalGearbox ? 0 : 1.8;

  if (fullConfig.transmission === 'street') transT += 1.0;
  else if (fullConfig.transmission === 'sport') transT += 3.0;
  else if (fullConfig.transmission === 'race-6') transT += isTwoPedalGearbox ? 2.5 : 8.0;
  else if (fullConfig.transmission === 'race-7') transT += isTwoPedalGearbox ? 2.0 : 7.5;
  else if (fullConfig.transmission === 'race-8') transT += isTwoPedalGearbox ? 1.0 : 6.5;
  else if (fullConfig.transmission === 'race-9') transT += isTwoPedalGearbox ? 0.0 : 5.5;
  else if (fullConfig.transmission === 'race-10') transT += isTwoPedalGearbox ? -1.0 : 4.5;

  const isCompletelyStock =
    !isEngineSwapped &&
    effectiveDrivetrain === stockCar.drivetrain &&
    effectiveAspirationSwap === 'stock' &&
    fullConfig.inductionUpgrade === 'stock' &&
    fullConfig.weightReduction === 'stock' &&
    totalWeightDeltaKg === 0 &&
    powerHp === stockCar.powerHp &&
    (!fullConfig.tireCompound || fullConfig.tireCompound === 'stock') &&
    frontWidthSteps === 0 &&
    rearWidthSteps === 0 &&
    fullConfig.frontBumper === 'stock' &&
    fullConfig.rearWing === 'stock' &&
    fullConfig.bodyKit === 'stock' &&
    fullConfig.springs === 'stock' &&
    fullConfig.brakes === 'stock' &&
    fullConfig.transmission === 'stock' &&
    fullConfig.rollCage === 'stock';

  const totalTrackScore =
    stockTrackScore +
    deltaT_pwr +
    deltaT_tires +
    frontWidthT +
    rearWidthT +
    trackWidthT +
    rimInertiaT +
    drivetrainT +
    aeroT +
    platformT +
    transT;

  let upgradedPiNumber = stockPiNumber;
  let upgradedPiClass: PIClass = stockCar.piClass;
  let upgradedPi = stockCar.pi;

  if (fullConfig.targetPiOverride) {
    upgradedPi = fullConfig.targetPiOverride;
    upgradedPiNumber = extractPINumber(upgradedPi);
    upgradedPiClass = resolvePiClassFromNumber(upgradedPiNumber);
  } else if (!isCompletelyStock) {
    upgradedPiNumber = trackScoreToPi(totalTrackScore);
    upgradedPiClass = resolvePiClassFromNumber(upgradedPiNumber);
    upgradedPi = `${upgradedPiClass} ${upgradedPiNumber}`;
  }

  const piDelta = upgradedPiNumber - stockPiNumber;

  const unlocks: BuildTuningUnlocks = {
    frontAero: fullConfig.frontBumper === 'race' || fullConfig.bodyKit === 'widebody',
    rearAero: fullConfig.rearWing === 'race',
    brakes: fullConfig.brakes === 'race',
    frontArb: fullConfig.frontArb === 'race',
    rearArb: fullConfig.rearArb === 'race',
    springsDampingAlignment: ['race', 'rally', 'offroad', 'drift'].includes(
      fullConfig.springs || 'stock'
    ),
    finalDrive:
      fullConfig.transmission === 'sport' || (fullConfig.transmission || '').startsWith('race-'),
    fullGears: (fullConfig.transmission || '').startsWith('race-'),
    diffAccel: Boolean(fullConfig.differential && fullConfig.differential !== 'stock'),
    diffFull: ['race', 'rally', 'offroad', 'drift'].includes(fullConfig.differential || 'stock'),
  };

  const gearMatch = (fullConfig.transmission || '').match(/^race-(\d+)$/);
  const stockGearMatch = (stockCar.transmission || '').match(/(\d+)-Speed/i);
  const gearCount = gearMatch
    ? parseInt(gearMatch[1], 10)
    : stockGearMatch
    ? parseInt(stockGearMatch[1], 10)
    : 6;

  let transmissionLabel = stockCar.transmission;
  if (fullConfig.transmission === 'street') {
    transmissionLabel = `Street ${gearCount}-Speed Transmission`;
  } else if (fullConfig.transmission === 'sport') {
    transmissionLabel = `Sport ${gearCount}-Speed Transmission`;
  } else if (gearMatch) {
    transmissionLabel = `Race ${gearCount}-Speed Transmission`;
  }

  // Dynamic Grip, Telemetry & Rating Updates
  const stockFb = computeFallbackTelemetry(stockCar.sp, stockCar.ha);
  const baseStockTopSpeed = stockCar.stockTopSpeedKmh ?? stockCar.topSpeedKmh ?? stockFb.topSpeedKmh;
  const baseLatG60 = stockCar.latG60 ?? stockFb.latG60;
  const baseLatG120 = stockCar.latG120 ?? stockFb.latG120;

  const gripScale60 = effectiveGrip / Math.max(0.75, stockTireGrip);
  const aero60Delta =
    (fullConfig.frontBumper === 'race' ? 0.03 : 0) +
    (fullConfig.rearWing === 'race' ? 0.03 : fullConfig.rearWing === 'remove' ? -0.02 : 0);
  const aero120Delta =
    (fullConfig.frontBumper === 'race' ? 0.09 : 0) +
    (fullConfig.rearWing === 'race' ? 0.13 : fullConfig.rearWing === 'remove' ? -0.08 : 0);

  const updatedLatG60 = Number(
    Math.max(0.55, Math.min(2.6, baseLatG60 * (0.35 + 0.65 * gripScale60) + aero60Delta)).toFixed(2)
  );
  const updatedLatG120 = Number(
    Math.max(0.60, Math.min(3.2, baseLatG120 * (0.35 + 0.65 * gripScale60) + aero120Delta)).toFixed(2)
  );

  const clampRating = (v: number) => Number(Math.max(1.0, Math.min(10.0, v)).toFixed(1));
  const updatedHa = clampRating(stockCar.ha + (effectiveGrip - stockTireGrip) * 2.8);
  const updatedBr = clampRating(
    stockCar.br +
      (fullConfig.brakes === 'race' ? 1.2 : fullConfig.brakes === 'sport' ? 0.6 : fullConfig.brakes === 'street' ? 0.3 : 0) +
      (effectiveGrip - stockTireGrip) * 1.4
  );
  const updatedAc = clampRating(
    stockCar.ac + (newPwr - stockPwr) * 6.5 + (effectiveDrivetrain === 'AWD' && stockCar.drivetrain !== 'AWD' ? 0.9 : 0)
  );
  const updatedLa = clampRating(
    stockCar.la +
      (effectiveDrivetrain === 'AWD' && stockCar.drivetrain !== 'AWD' ? 2.2 : 0) +
      (effectiveGrip - stockTireGrip) * 1.2 +
      (newPwr - stockPwr) * 2.5
  );
  const aeroSpeedDrag =
    (fullConfig.rearWing === 'race' ? -4 : fullConfig.rearWing === 'remove' ? 6 : 0) +
    (fullConfig.rearBumper === 'race' ? 2 : fullConfig.rearBumper === 'street' ? 1 : 0) +
    (fullConfig.sideSkirts === 'sport' ? 1.5 : fullConfig.sideSkirts === 'street' ? 1 : 0);
  const updatedTopSpeedKmh = Number(
    Math.max(
      140,
      Math.min(485, baseStockTopSpeed + (powerHp - (stockCar.stockPowerHp ?? stockCar.powerHp)) * 0.06 + aeroSpeedDrag)
    ).toFixed(1)
  );
  const updatedSp = clampRating(stockCar.sp + (updatedTopSpeedKmh - baseStockTopSpeed) / 30);

  const configuredCar: Car = {
    ...stockCar,
    pi: upgradedPi,
    piClass: upgradedPiClass,
    drivetrain: effectiveDrivetrain,
    layout: `${stockCar.enginePosition}-Engined, ${
      effectiveDrivetrain === 'FWD'
        ? 'Front-Wheel Drive'
        : effectiveDrivetrain === 'RWD'
        ? 'Rear-Wheel Drive'
        : 'All-Wheel Drive'
    }`,
    engine: engineLabel,
    transmission: transmissionLabel,
    weightKg: finalWeightKg,
    frontWeightPct: finalFrontWeightPct,
    powerHp,
    stockPowerHp: stockCar.stockPowerHp ?? stockCar.powerHp,
    torqueNm,
    topSpeedKmh: updatedTopSpeedKmh,
    stockTopSpeedKmh: baseStockTopSpeed,
    latG60: updatedLatG60,
    latG120: updatedLatG120,
    sp: updatedSp,
    ha: updatedHa,
    ac: updatedAc,
    la: updatedLa,
    br: updatedBr,
  };

  const activeEngineDesc = isEngineSwapped ? fullConfig.engineSwap : stockCar.engine;
  const stockRedlineRpm =
    isEngineSwapped && engineSpec.redlineRpm
      ? engineSpec.redlineRpm
      : inferRedlineFromEngineString(stockCar.engine);
  let camBonus = 0;
  if (!/Electric|BHP Motor/i.test(activeEngineDesc) && slots.camshaft) {
    if (fullConfig.camshaft === 'sport') camBonus = 600;
    else if (fullConfig.camshaft === 'race') camBonus = 1300;
  }
  const redlineRpm = stockRedlineRpm + camBonus;

  return {
    configuredCar,
    breakdown: {
      effectiveDrivetrain,
      formulaDrivetrainDeltaKg,
      drivetrainDeltaKg,
      drivetrainFrontDeltaPct,
      engineSpec,
      engineDeltaKg,
      engineFrontDeltaPct,
      aspirationDeltaKg,
      aspirationFrontDeltaPct,
      inductionDeltaKg,
      activeAspirationCategory,
      isAspirationLocked: aspResolution.isLocked,
      aspirationLockedLabel: aspResolution.lockedLabel,
      weightReductionDeltaKg,
      weightReductionFrontDeltaPct,
      extraPartsDeltaKg,
      totalWeightDeltaKg,
      totalFrontDeltaPct,
      isCentriRwdWarning: effectiveDrivetrain === 'RWD' && effectiveAspirationSwap === 'centrifugal',
      powerCurveLabel: 'Optimized Powerband',
      stockPi: stockCar.pi,
      stockPiClass: stockCar.piClass,
      stockPiNumber,
      upgradedPi,
      upgradedPiClass,
      upgradedPiNumber,
      piDelta,
      totalCreditCost,
      redlineRpm,
      stockRedlineRpm,
      displacementCc,
      gearCount,
      unlocks,
    },
  };
}

/**
 * Single Source of Truth helper for upgradeCatalog.ts previews.
 * Ensures UI part cards display exact HP, Weight, Grip, and PI deltas matching computeConfiguredCar.
 */
export function estimateOptionUpgradeDelta(
  stockCar: Car,
  config: Partial<InstalledBuildConfig>,
  configKey: keyof InstalledBuildConfig,
  optionId: string | number
): {
  piDelta: number;
  powerDeltaHp: number;
  torqueDeltaNm: number;
  weightDeltaKg: number;
  latG120Delta: number;
} {
  const defaultVal = DEFAULT_INSTALLED_BUILD_CONFIG[configKey];
  if (optionId === defaultVal) {
    return {
      piDelta: 0,
      powerDeltaHp: 0,
      torqueDeltaNm: 0,
      weightDeltaKg: 0,
      latG120Delta: 0,
    };
  }

  const baseConfig: InstalledBuildConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    ...config,
    targetPiOverride: null,
    [configKey]: defaultVal,
  };
  const candConfig: InstalledBuildConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    ...config,
    targetPiOverride: null,
    [configKey]: optionId as never,
  };

  if (configKey === 'engineSwap') {
    baseConfig.aspirationSwap = 'stock';
    baseConfig.inductionUpgrade = 'stock';
    candConfig.aspirationSwap = 'stock';
    candConfig.inductionUpgrade = 'stock';
  } else if (configKey === 'aspirationSwap') {
    baseConfig.inductionUpgrade = 'stock';
    candConfig.inductionUpgrade = 'stock';
  }

  const baseRes = computeConfiguredCar(stockCar, baseConfig);
  const candRes = computeConfiguredCar(stockCar, candConfig);

  return {
    piDelta: candRes.breakdown.upgradedPiNumber - baseRes.breakdown.upgradedPiNumber,
    powerDeltaHp: candRes.configuredCar.powerHp - baseRes.configuredCar.powerHp,
    torqueDeltaNm: candRes.configuredCar.torqueNm - baseRes.configuredCar.torqueNm,
    weightDeltaKg: candRes.configuredCar.weightKg - baseRes.configuredCar.weightKg,
    latG120Delta: Number(
      ((candRes.configuredCar.latG120 ?? 0) - (baseRes.configuredCar.latG120 ?? 0)).toFixed(2)
    ),
  };
}

export interface DisciplineInfo {
  id: Discipline;
  name: string;
  shortName: string;
  surface: string;
  description: string;
}

export const DISCIPLINES: DisciplineInfo[] = [
  {
    id: 'circuit',
    name: 'Road / Grip Circuit',
    shortName: 'Road Circuit',
    surface: 'Tarmac',
    description: 'Maximum cornering G-force, crisp turn-in response, and high-speed aero stability.',
  },
  {
    id: 'street',
    name: 'Street & Highway Sprint',
    shortName: 'Street Sprint',
    surface: 'Asphalt / Mixed',
    description: 'High top speed, forgiving bump absorption over curbs, and strong mid-range pull.',
  },
  {
    id: 'touge',
    name: 'Touge / Technical Street',
    shortName: 'Touge / Street',
    surface: 'Technical Tarmac',
    description:
      'Planted rear suspension over street bumps (18/38 ARBs), 62%/15% RWD diff lock, and -0.2° rear toe-in to eliminate mid-corner wheelspin and off-throttle snap oversteer.',
  },
  {
    id: 'rally',
    name: 'Dirt & Rally Stage',
    shortName: 'Dirt Rally',
    surface: 'Gravel / Mud',
    description: 'Pliant suspension travel, loose-surface rotation, and aggressive AWD traction.',
  },
  {
    id: 'offroad',
    name: 'Cross Country',
    shortName: 'Cross Country',
    surface: 'Rough Terrain',
    description: 'Maximum ride height, jump landing absorption, and deep-mud power delivery.',
  },
  {
    id: 'drift',
    name: 'Drift & Angle',
    shortName: 'Drift Spec',
    shortName2: 'Drift',
    surface: 'Asphalt',
    description: 'High front negative camber, locked rear diff, and predictable throttle oversteer.',
  } as any,
  {
    id: 'drag',
    name: 'Drag Launch',
    shortName: 'Drag Strip',
    surface: 'Drag Strip',
    description: 'Maximum rear squat weight transfer, minimum front rolling drag, and 100% diff lock.',
  },
];

export interface PuristTirePressureOption {
  id: PuristTireCompound;
  label: string;
  shortLabel: string;
  bar: number;
  psi: number;
  bestFor: string;
}

export const PURIST_TIRE_PRESSURES: PuristTirePressureOption[] = [
  {
    id: 'rally',
    label: 'Rally Tire Compound',
    shortLabel: 'Rally (2.20 bar)',
    bar: 2.20,
    psi: 32,
    bestFor: 'A Class All-Rounder / FWD B Class / Touge',
  },
  {
    id: 'semi-slick',
    label: 'Semi-Slick Race Tire Compound',
    shortLabel: 'Semi-Slick (2.50 bar)',
    bar: 2.50,
    psi: 36,
    bestFor: 'S1 Class Street-Feel / A Class Touge',
  },
  {
    id: 'street',
    label: 'Street Tire Compound',
    shortLabel: 'Street (2.60 bar)',
    bar: 2.60,
    psi: 38,
    bestFor: 'B Class Sprint / Balanced Road',
  },
  {
    id: 'drift',
    label: 'Drift Tire Compound',
    shortLabel: 'Drift (2.70 bar)',
    bar: 2.70,
    psi: 39,
    bestFor: 'A & S1 Top-End Powerbuilds (Dry Only)',
  },
  {
    id: 'vintage',
    label: 'Vintage Race / White Wall Tire Compound',
    shortLabel: 'Vintage (2.80 bar)',
    bar: 2.80,
    psi: 41,
    bestFor: 'B & A Class Classic Muscle / Retro',
  },
  {
    id: 'slick',
    label: 'Slick Race Tire Compound',
    shortLabel: 'Slick (3.20 bar)',
    bar: 3.20,
    psi: 46,
    bestFor: 'S1 / S2 / R High-Grip & A Class FWD',
  },
  {
    id: 'offroad-cc',
    label: 'Offroad Race Tire Compound (Cross-Country)',
    shortLabel: 'Offroad CC (3.80 bar)',
    bar: 3.80,
    psi: 55,
    bestFor: 'B Circuit Traction / High-DF A & S1 Downgrades',
  },
];

export function getDefaultPuristTireCompound(
  piClass: PIClass,
  discipline: Discipline
): PuristTireCompound {
  if (discipline === 'offroad') return 'offroad-cc';
  if (discipline === 'rally') return 'rally';
  if (discipline === 'drift') return 'drift';
  if (piClass === 'D' || piClass === 'C' || piClass === 'B') return 'street';
  if (piClass === 'A') return 'rally';
  if (piClass === 'S1') return 'semi-slick';
  return 'slick';
}

export interface EngineUpgradePriorityItem {
  rank: number;
  partName: string;
  tierByClass: string;
  piImpact: string;
  whyItMatters: string;
}

export const FORZAFIRE_ENGINE_PRIORITY_11_STEPS: EngineUpgradePriorityItem[] = [
  {
    rank: 1,
    partName: 'Race Exhaust',
    tierByClass: 'Always Race (All Classes)',
    piImpact: 'Best HP-per-PI + Drops Weight (-8 to -18 kg)',
    whyItMatters: 'Single highest-efficiency engine upgrade in FH6; boosts power across the entire RPM band while shedding rear weight.',
  },
  {
    rank: 2,
    partName: 'Race Intake',
    tierByClass: 'Always Race (B / A / S1+)',
    piImpact: '#2 Best HP-per-PI Efficiency',
    whyItMatters: 'Clean horsepower gain with minimal weight impact; staple filler in B and A class builds.',
  },
  {
    rank: 3,
    partName: 'Race Intake Manifold / Throttle Body',
    tierByClass: 'Race (Especially NA Engines)',
    piImpact: 'High mid-to-top RPM power + slight weight drop',
    whyItMatters: 'Pairs directly with Race Intake; mandatory on Naturally Aspirated purist builds.',
  },
  {
    rank: 4,
    partName: 'Race Ignition',
    tierByClass: 'Street / Sport / Race (1–3 PI Filler)',
    piImpact: '+1 to +3 PI across rev range',
    whyItMatters: 'Reliable power curve lift; frequently triggers the 0 PI Free Power Glitch around 0.20–0.21 hp/lb.',
  },
  {
    rank: 5,
    partName: 'Race Fuel System',
    tierByClass: 'Race (A / S1+ Builds)',
    piImpact: 'Broadens torque curve before internal mods',
    whyItMatters: 'Required before installing Pistons or Displacement so the top-end powerband does not flatten out.',
  },
  {
    rank: 6,
    partName: 'Sport / Race Flywheel ("The Flywheel Trick")',
    tierByClass: 'Check Sport & Race on Every Build',
    piImpact: 'Often 0 PI or REDUCES PI (-1 to -2 PI)',
    whyItMatters: 'Drops engine rotational mass and curb weight; because of PI rounding, it frequently grants free weight reduction.',
  },
  {
    rank: 7,
    partName: 'Camshaft (Stock vs. Level 2 Sport vs. Race)',
    tierByClass: 'Race (S1+/Drag) · Sport (Dirt/Drift) · Stock (CC/Centri)',
    piImpact: 'High PI cost (extends redline beyond automatic shift point)',
    whyItMatters: 'Raises redline to hide power from the PI test on NA cars, but SKIP if peak HP drops off early or if using a Centrifugal Supercharger.',
  },
  {
    rank: 8,
    partName: 'Pistons & Compression',
    tierByClass: 'Race (Road/Drag) · Sport (Dirt/Cross Country)',
    piImpact: 'Strong mid-range torque & horsepower',
    whyItMatters: 'Boosts cylinder compression across the mid-range without raising the rev limit.',
  },
  {
    rank: 9,
    partName: 'Valves',
    tierByClass: 'Race (S1+ High-RPM Builds)',
    piImpact: 'Completes Camshaft + Pistons + Valves trio',
    whyItMatters: 'Reduces valvetrain mass and adds top-end breathing once Camshaft and Pistons are installed.',
  },
  {
    rank: 10,
    partName: 'Displacement (Engine Block)',
    tierByClass: 'Max for S1+/CC/Drag · Street/Skip in B Class',
    piImpact: 'Biggest HP + Torque gain & highest PI cost',
    whyItMatters: 'Massive torque multiplier across all RPMs; install in S1/S2/CC/Drag or use Street Block to top off 1–3 PI.',
  },
  {
    rank: 11,
    partName: 'Oil & Cooling / Intercooler',
    tierByClass: 'Endurance Only (or PI Downgrade Weight Trick)',
    piImpact: 'Adds weight (+8 to +15 kg) which can lower PI by 1–2 pts',
    whyItMatters: 'Skip on standard sprints unless adding Oil/Cooling or Intercooler weight lets you squeeze in a better Tire or Turbo tier!',
  },
];

export interface TuningResult {
  philosophy: BuildPhilosophy;
  tires: {
    compoundLabel: string;
    frontBar: number;
    rearBar: number;
    warmTargetBar: number;
    notes: string;
  };
  gearing: {
    finalDrive: number;
    gears: number[];
    estimatedTopSpeedKmh: number;
    stockTopSpeedKmh: number;
    puristTopSpeedKmh: number;
    metaTopSpeedKmh: number;
    classTargetKmh: number;
    notes: string;
  };
  alignment: {
    camberFrontDeg: number;
    camberRearDeg: number;
    toeFrontDeg: number;
    toeRearDeg: number;
    casterDeg: number;
    notes: string;
  };
  antiRollBars: {
    frontArb: number;
    rearArb: number;
    rangeNote: string;
    notes: string;
  };
  springs: {
    frontSpringKgf: number;
    rearSpringKgf: number;
    rideHeightFrontCm: number;
    rideHeightRearCm: number;
    rideHeightLabel: string;
    notes: string;
  };
  damping: {
    reboundFront: number;
    reboundRear: number;
    bumpFront: number;
    bumpRear: number;
    notes: string;
  };
  aero: {
    frontAeroKg: number;
    rearAeroKg: number;
    aeroBalanceTarget: string;
    hasAdjustableAero: boolean;
    notes: string;
  };
  braking: {
    balanceFrontPct: number;
    pressurePct: number;
    absOffPressurePct: number;
    notes: string;
  };
  differential: {
    drivetrain: Drivetrain;
    recommendedDiffPart: string;
    frontAccelPct?: number;
    frontDecelPct?: number;
    rearAccelPct: number;
    rearDecelPct: number;
    centerBalancePct?: number;
    notes: string;
  };
}

export interface UpgradeRuleStep {
  step: number;
  title: string;
  category: string;
  recommendation: string;
  rationale: string;
  priority: 'MANDATORY' | 'HIGH' | 'MEDIUM' | 'OPTIONAL';
  bulletPoints?: string[];
}

export interface TopSpeedTelemetryResult {
  stockTopSpeedKmh: number;
  puristTopSpeedKmh: number;
  metaTopSpeedKmh: number;
  puristClassBaseKmh: number;
  metaClassBaseKmh: number;
  engineAndInductionDeltaKmh: number;
}

const PURIST_CLASS_BASE_SPEED_KMH: Record<PIClass, number> = {
  D: 225,
  C: 255,
  B: 280,
  A: 315,
  S1: 340,
  S2: 370,
  R: 405,
  X: 430,
};

const META_CLASS_BASE_SPEED_KMH: Record<PIClass, number> = {
  D: 230,
  C: 260,
  B: 285,
  A: 318,
  S1: 345,
  S2: 378,
  R: 415,
  X: 445,
};

/**
 * Calculates the 3 distinct Top Speed metrics for a vehicle and active build configuration:
 * 1. `stockTopSpeedKmh` — Unmodified Forza Horizon 6 stock top speed from Forza Wiki (exact decimal preserved)
 * 2. `puristTopSpeedKmh` — Purist Est. Top Speed (Target PI Class base + Centri/Race Turbo pull + discipline aero/gearing)
 * 3. `metaTopSpeedKmh` — Full Meta Est. Top Speed (Target PI Class base + Engine Swap / Aspiration / Turbo HP delta + Discipline aero/gearing)
 */
export function calculateTopSpeedTelemetry(
  car: Car,
  discipline: Discipline = 'circuit',
  buildConfig?: Partial<InstalledBuildConfig>,
  targetClass?: PIClass
): TopSpeedTelemetryResult {
  const activeClass: PIClass = targetClass || car.piClass;
  const fb = computeFallbackTelemetry(car.sp, car.ha);
  const stockTopSpeedKmh =
    car.stockTopSpeedKmh ?? car.topSpeedKmh ?? fb.topSpeedKmh;

  // --- B. Purist Est. Top Speed (puristTopSpeedKmh) ---
  const puristClassBaseKmh = PURIST_CLASS_BASE_SPEED_KMH[activeClass] ?? 340;
  // Never lower than stockTopSpeedKmh if Target Class >= Stock Class
  let puristSpeed = Math.max(puristClassBaseKmh, stockTopSpeedKmh);

  // +6 km/h if Centrifugal Supercharger or Race Turbo is installed (high-RPM top-end pull with low stock aero drag)
  const hasCentriOrRaceTurbo =
    buildConfig?.aspirationSwap === 'centrifugal' ||
    buildConfig?.inductionUpgrade === 'race-turbo' ||
    buildConfig?.inductionUpgrade === 'race-antilag-turbo';
  if (hasCentriOrRaceTurbo) {
    puristSpeed += 6;
  }

  // Discipline adjustments for Purist
  if (discipline === 'street') {
    puristSpeed += 4;
  } else if (discipline === 'touge') {
    puristSpeed -= 6;
  } else if (discipline === 'rally' || discipline === 'offroad') {
    puristSpeed -= 22;
  } else if (discipline === 'drag') {
    puristSpeed += 12;
  } else if (discipline === 'drift') {
    puristSpeed -= 8;
  }

  const puristTopSpeedKmh = Number(puristSpeed.toFixed(1));

  // --- C. Full Meta Est. Top Speed (metaTopSpeedKmh) ---
  const metaClassBaseKmh = META_CLASS_BASE_SPEED_KMH[activeClass] ?? 345;
  // Start from Target Class base speed or stockTopSpeedKmh + 15 (whichever is higher when upgrading)
  let metaSpeed = Math.max(metaClassBaseKmh, stockTopSpeedKmh + 15);

  // Resolve base stock HP vs active build HP (works whether `car` is already `configuredCar` or raw `stockCar`)
  const baseStockHp = car.stockPowerHp ?? car.powerHp;
  let activeBuildHp = car.powerHp;
  if (
    activeBuildHp === baseStockHp &&
    buildConfig &&
    ((buildConfig.engineSwap && buildConfig.engineSwap !== 'stock') ||
      (buildConfig.aspirationSwap && buildConfig.aspirationSwap !== 'stock') ||
      (buildConfig.inductionUpgrade && buildConfig.inductionUpgrade !== 'stock'))
  ) {
    activeBuildHp = computeConfiguredCar(car, buildConfig).configuredCar.powerHp;
  }

  // Engine Swap & Forced Induction Delta: Math.round((activeBuildHp - baseStockHp) * 0.045) km/h
  // Plus Full Meta class-cap camshaft/exhaust powerband baseline (+17 km/h)
  const engineAndInductionDeltaKmh = Math.round((activeBuildHp - baseStockHp) * 0.045);
  metaSpeed += 17 + engineAndInductionDeltaKmh;

  // Drivetrain conversion delta (if swapped from stock)
  if (buildConfig?.drivetrainSwap && buildConfig.drivetrainSwap !== 'stock') {
    metaSpeed += buildConfig.drivetrainSwap === 'RWD' ? 3 : 2;
  }

  // Discipline & Aero Drag Delta:
  // - Road Circuit (Full Race Aero downforce drag): -8 km/h
  // - Street Sprint (Low-drag AWD min rear wing meta): +12 km/h
  // - Touge / Street (Short close-ratio mountain gearing): -14 km/h
  // - Dirt Rally: -28 km/h
  // - Cross Country: -18 km/h
  // - Drag Strip: +25 km/h
  if (discipline === 'circuit') {
    metaSpeed -= 8;
  } else if (discipline === 'street') {
    metaSpeed += 12;
  } else if (discipline === 'touge') {
    metaSpeed -= 14;
  } else if (discipline === 'rally') {
    metaSpeed -= 28;
  } else if (discipline === 'offroad') {
    metaSpeed -= 18;
  } else if (discipline === 'drag') {
    metaSpeed += 25;
  } else if (discipline === 'drift') {
    metaSpeed -= 12;
  }

  const metaTopSpeedKmh = Number(Math.max(195, Math.min(485, metaSpeed)).toFixed(1));

  return {
    stockTopSpeedKmh,
    puristTopSpeedKmh,
    metaTopSpeedKmh,
    puristClassBaseKmh,
    metaClassBaseKmh,
    engineAndInductionDeltaKmh,
  };
}

/**
 * Calculates complete metric Forza Horizon 6 tuning parameters for a vehicle
 * supporting both "Purist Build (Video Meta)" and "ForzaFire Full Meta (Discipline Guide)".
 */
export function calculateTune(
  car: Car,
  discipline: Discipline = 'circuit',
  balanceTrim: number = 0, // -5 (Understeer/Stability) to +5 (Oversteer/Rotation)
  philosophy: BuildPhilosophy = 'purist',
  tireCompound?: PuristTireCompound,
  buildConfig?: Partial<InstalledBuildConfig>
): TuningResult {
  const fwPct = Math.min(Math.max(car.frontWeightPct || 50, 32), 70) / 100;
  const rwPct = 1 - fwPct;
  const weight = Math.max(car.weightKg || 1350, 450);
  const hp = Math.max(car.powerHp || 300, 60);
  const drivetrain: Drivetrain =
    buildConfig?.drivetrainSwap && buildConfig.drivetrainSwap !== 'stock'
      ? buildConfig.drivetrainSwap
      : car.drivetrain;
  const isCentri = buildConfig?.aspirationSwap === 'centrifugal';
  const isTougeOrTameRwd =
    drivetrain === 'RWD' &&
    (discipline === 'touge' || Boolean(buildConfig?.tameTailHappyRwd));

  const topSpeedTelemetry = calculateTopSpeedTelemetry(car, discipline, buildConfig, car.piClass);
  const { stockTopSpeedKmh, puristTopSpeedKmh, metaTopSpeedKmh, puristClassBaseKmh, metaClassBaseKmh } =
    topSpeedTelemetry;

  const classTargetKmh = puristClassBaseKmh;

  const trim = Math.max(-5, Math.min(5, balanceTrim));

  // ============================================================================
  // MODE A: PURIST META (Video Exact Formulas)
  // ============================================================================
  if (philosophy === 'purist') {
    const activeCompoundId =
      tireCompound || getDefaultPuristTireCompound(car.piClass, discipline);
    const compoundOption =
      PURIST_TIRE_PRESSURES.find((c) => c.id === activeCompoundId) ||
      PURIST_TIRE_PRESSURES[0];

    // 1. TIRES (bar)
    // Keep Front at baseline; add +(trim * 0.02) bar to Rear when trim > 0 (up to +0.10 bar at +5 per Ch.7)
    // or -(Math.abs(trim) * 0.01) bar when trim < 0.
    const frontBar = Number(compoundOption.bar.toFixed(2));
    const rearPressureDelta =
      trim > 0 ? trim * 0.02 : trim < 0 ? -(Math.abs(trim) * 0.01) : 0;
    const rearBar = Number((compoundOption.bar + rearPressureDelta).toFixed(2));
    const warmTargetBar = 2.50; // ~36 psi hot racing pressure

    const tireNotes = `Purist Video Baseline for ${compoundOption.label}: ${frontBar.toFixed(
      2
    )} bar F / ${rearBar.toFixed(2)} bar R (${compoundOption.psi} psi base) -> equalizes at ~2.50 bar (36 psi) hot.${
      trim !== 0
        ? ` Trim (${trim > 0 ? '+' + trim : trim}) shifts rear pressure by ${
            rearPressureDelta >= 0 ? '+' : ''
          }${rearPressureDelta.toFixed(2)} bar for ${
            trim > 0 ? 'extra corner-entry rotation' : 'rearward stability'
          }.`
        : ''
    }`;

    // 2. GEARING (Final Drive Top Speed Targets + Centri Tight 2-6 Spacing)
    const estimatedTopSpeedKmh = puristTopSpeedKmh;
    const basePuristFd =
      car.piClass === 'D' || car.piClass === 'C' || car.piClass === 'B'
        ? 4.10
        : car.piClass === 'A'
        ? 3.75
        : car.piClass === 'S1'
        ? 3.45
        : 3.20;
    const finalDrive = Number(
      Math.max(
        2.40,
        Math.min(4.85, basePuristFd - (puristTopSpeedKmh - puristClassBaseKmh) * 0.007)
      ).toFixed(2)
    );

    const base6Gears = isCentri
      ? [2.75, 1.96, 1.56, 1.29, 1.09, 0.94]
      : hp > 500 && drivetrain === 'RWD'
      ? [2.55, 1.92, 1.48, 1.19, 0.97, 0.82]
      : [2.85, 2.05, 1.55, 1.22, 0.98, 0.82];

    const gears =
      buildConfig?.transmission === 'race-7'
        ? isCentri
          ? [2.85, 2.12, 1.72, 1.43, 1.21, 1.04, 0.91]
          : [2.95, 2.18, 1.72, 1.39, 1.15, 0.97, 0.83]
        : buildConfig?.transmission === 'race-8'
        ? [3.10, 2.32, 1.85, 1.52, 1.28, 1.09, 0.94, 0.82]
        : buildConfig?.transmission === 'race-9'
        ? [3.25, 2.46, 1.98, 1.64, 1.39, 1.19, 1.03, 0.90, 0.80]
        : buildConfig?.transmission === 'race-10'
        ? [3.40, 2.62, 2.12, 1.77, 1.51, 1.30, 1.13, 0.99, 0.88, 0.79]
        : base6Gears;

    const gearingNotes = isCentri
      ? `Centrifugal Supercharger Spec: Gears 2–${gears.length} tightly spaced ([${gears[1]} -> ${gears[gears.length - 1]}]) to keep engine above 5,500 RPM in the Centri's high-RPM powerband! Final Drive (${finalDrive.toFixed(
          2
        )}) aimed at ${puristTopSpeedKmh.toFixed(1)} km/h (Stock Wiki: ${stockTopSpeedKmh.toFixed(
          1
        )} km/h).`
      : `Aim Final Drive (${finalDrive.toFixed(2)}) for ${puristTopSpeedKmh.toFixed(
          1
        )} km/h Purist Est. Top Speed (vs ${stockTopSpeedKmh.toFixed(
          1
        )} km/h Stock Wiki). Use tight/skinny gears for peaky VTEC/Centrifugal powerbands; wide gears for broad turbo torque.`;

    // 3. ALIGNMENT (Degrees)
    // Video exact formula at 0 Neutral: Camber -0.9° F / -0.5° R | Toe +0.1° F / -0.1° R | Caster 7.0°
    // For RWD on Touge / Technical Street (or Tame Tail-Happy RWD): Rear Toe set to -0.2° for corner-exit stability!
    const camberFrontDeg = -0.9;
    const camberRearDeg = Number((-0.5 - Math.max(0, trim) * 0.08).toFixed(1));
    const toeFrontDeg = Number((0.1 + (trim / 5) * 0.1).toFixed(1));
    const toeRearDeg = isTougeOrTameRwd
      ? -0.2
      : Number((-0.1 + (trim / 5) * 0.1).toFixed(1));
    const casterDeg = 7.0;

    // 4. ANTI-ROLL BARS (1.0 - 65.0)
    let frontArb = 8.0;
    let rearArb = 65.0;
    let rangeNote = 'RWD Range: 1.5–13.0 Front / 65.0 Rear';

    if (isTougeOrTameRwd) {
      // Touge / Technical Street RWD: Front ARB 18.0 / Rear ARB 38.0 so rear tires stay planted over street bumps
      frontArb = Number(Math.max(10.0, Math.min(26.0, 18.0 - trim * 0.8)).toFixed(1));
      rearArb = Number(Math.max(25.0, Math.min(50.0, 38.0 + trim * 1.2)).toFixed(1));
      rangeNote = 'Touge / Technical Street RWD: 18.0 Front / 38.0 Rear (Planted Rear Over Bumps)';
    } else if (drivetrain === 'RWD') {
      const rawFront = trim <= 0 ? 8.0 - trim * 1.0 : 8.0 - trim * 1.3;
      frontArb = Number(Math.max(1.0, Math.min(13.0, rawFront)).toFixed(1));
      rearArb = 65.0;
      rangeNote = 'RWD Purist Range: 1.5–13.0 Front / 65.0 Rear';
    } else if (drivetrain === 'AWD') {
      const rawFront = trim <= 0 ? 13.5 - trim * 0.3 : 13.5 - trim * 0.3;
      frontArb = Number(Math.max(12.0, Math.min(15.0, rawFront)).toFixed(1));
      rearArb = 65.0;
      rangeNote = 'AWD ARB Formula: 12.0–15.0 Front / 65.0 Rear';
    } else {
      // FWD
      frontArb = 65.0;
      const rawRear = trim <= 0 ? 5.0 + trim * 0.8 : 5.0 + trim * 1.0;
      rearArb = Number(Math.max(1.0, Math.min(10.0, rawRear)).toFixed(1));
      rangeNote = 'FWD Purist Range: 65.0 Front / 1.0–10.0 Rear (or 65/65 with max rear tire width)';
    }

    // 5. SPRINGS & RIDE HEIGHT
    // Soft baseline ("under the F in Soft"), split Front/Rear proportional to Front Balance %
    // Shift Front vs. Rear Spring and Rebound/Bump split by ∓(trim * 1.2)%
    const frontSplitMod = 1 - trim * 0.012;
    const rearSplitMod = 1 + trim * 0.012;
    const totalSoftSpringBudget = (weight / 1360) * 152.6;
    const frontSpringKgf = Number(
      Math.max(18, Math.min(220, totalSoftSpringBudget * fwPct * frontSplitMod)).toFixed(1)
    );
    const rearSpringKgf = Number(
      Math.max(18, Math.min(220, totalSoftSpringBudget * rwPct * rearSplitMod)).toFixed(1)
    );

    // Ride Height: MAXIMUM height (maximizes weight transfer & mechanical grip in Horizon physics)
    const rideHeightFrontCm = 16.5;
    const rideHeightRearCm = 17.0;
    const rideHeightLabel = 'MAX (High)';

    // 6. DAMPING (1.0 - 20.0)
    // Rebound: ~9.0 base at 50% F, split proportional to Front Balance % and shifted by ∓(trim * 1.2)%
    // Bump: ~2.9 (~33% of Rebound)
    const reboundFront = Number(
      Math.max(3.0, Math.min(18.0, 18.0 * fwPct * frontSplitMod)).toFixed(1)
    );
    const reboundRear = Number(
      Math.max(3.0, Math.min(18.0, 18.0 * rwPct * rearSplitMod)).toFixed(1)
    );
    const bumpFront = Number((reboundFront * 0.33).toFixed(1));
    const bumpRear = Number((reboundRear * 0.33).toFixed(1));

    // 7. AERO
    // Shift target Aero Balance from 0.50 (-5 Stable) to 0.45 (+5 Loose) for RWD, or 0.40-0.45 (Max Front / Min Rear) for AWD
    const puristAeroRatio =
      drivetrain === 'AWD'
        ? Number((0.425 - (trim / 5) * 0.025).toFixed(2))
        : Number((0.475 - (trim / 5) * 0.025).toFixed(2));
    const hasAdjustableAero =
      ['S1', 'S2', 'R'].includes(car.piClass) ||
      buildConfig?.frontBumper === 'race' ||
      buildConfig?.rearWing === 'race' ||
      buildConfig?.bodyKit === 'widebody';
    const frontAeroKg = hasAdjustableAero ? 165 : 0;
    const baseRearAero =
      drivetrain === 'FWD' ? 45 : drivetrain === 'AWD' ? 95 : 85;
    const rearAeroKg = hasAdjustableAero
      ? Math.max(25, Math.round(baseRearAero * (1 - (trim / 5) * 0.12)))
      : 0;
    const aeroBalanceTarget =
      drivetrain === 'RWD'
        ? `${puristAeroRatio.toFixed(2)} Target (0.45–0.50 RWD Purist)`
        : drivetrain === 'AWD'
        ? `${puristAeroRatio.toFixed(2)} Target (0.40–0.45 AWD, Max Front / Min Rear)`
        : `${puristAeroRatio.toFixed(2)} Target (Max Front / Min Rear FWD)`;

    // 8. BRAKES
    // Shift Brake Balance between 51% (-5 Stable) and 48% (+5 Loose for trail-braking rotation per Ch.13), 49% at 0
    const balanceFrontPct =
      trim < 0
        ? Math.round(49 + (Math.abs(trim) / 5) * 2)
        : Math.round(49 - (trim / 5) * 1);
    const pressurePct = 160;
    const absOffPressurePct = 95;

    // 9. DIFFERENTIAL
    const puristRearDecel = Math.max(0, Math.min(100, Math.round(5 - (trim / 5) * 3)));
    const puristCenterBalance = Math.max(50, Math.min(95, Math.round(70 + trim * 1)));
    const puristFwdDecel = Math.max(1, Math.min(20, Math.round(4 - (trim / 5) * 3)));

    let diffConfig: TuningResult['differential'];
    if (isTougeOrTameRwd) {
      diffConfig = {
        drivetrain: 'RWD',
        recommendedDiffPart: 'Rally Differential (Touge / Anti-Wheelspin Spec)',
        rearAccelPct: 62,
        rearDecelPct: 15,
        notes:
          'Touge / Tame Tail-Happy RWD: 62% Rear Accel prevents mid-corner wheelspin when a Centrifugal Supercharger spools up; 15% Rear Decel prevents off-throttle snap oversteer when trail-braking into tight hairpins.',
      };
    } else if (drivetrain === 'RWD') {
      diffConfig = {
        drivetrain: 'RWD',
        recommendedDiffPart: 'Rally Differential (or Drift/Offroad Diff — Avoid Race Diff)',
        rearAccelPct: 100,
        rearDecelPct: puristRearDecel,
        notes: `Purist RWD: 100% Accel (never drop below 25% to avoid one-wheel peel) / ${puristRearDecel}% Decel (scaled 8% Stable to 2% Loose) for smooth trail-braking.`,
      };
    } else if (drivetrain === 'FWD') {
      diffConfig = {
        drivetrain: 'FWD',
        recommendedDiffPart: 'Offroad Differential (or Rally Diff — Avoid Race Diff)',
        frontAccelPct: 40,
        frontDecelPct: puristFwdDecel,
        rearAccelPct: 0,
        rearDecelPct: 0,
        notes: `Purist FWD: 40% Accel (33–59% range, or 100% with Offroad Diff) / ${puristFwdDecel}% Decel for crisp corner exit.`,
      };
    } else {
      diffConfig = {
        drivetrain: 'AWD',
        recommendedDiffPart: 'Drift or Rally Differential (Avoid Race Diff)',
        frontAccelPct: 100,
        frontDecelPct: 0,
        rearAccelPct: 100,
        rearDecelPct: puristRearDecel,
        centerBalancePct: puristCenterBalance,
        notes: `Purist AWD (5-Slider): Front 100%/0%, Rear 100%/${puristRearDecel}%, Center Balance ${puristCenterBalance}% Rear (70%–75% Rear target).`,
      };
    }

    return {
      philosophy: 'purist',
      tires: {
        compoundLabel: compoundOption.label,
        frontBar,
        rearBar,
        warmTargetBar,
        notes: tireNotes,
      },
      gearing: {
        finalDrive,
        gears,
        estimatedTopSpeedKmh,
        stockTopSpeedKmh,
        puristTopSpeedKmh,
        metaTopSpeedKmh,
        classTargetKmh,
        notes: gearingNotes,
      },
      alignment: {
        camberFrontDeg,
        camberRearDeg,
        toeFrontDeg,
        toeRearDeg,
        casterDeg,
        notes: isTougeOrTameRwd
          ? `Touge / Tame RWD Alignment: ${camberFrontDeg.toFixed(1)}°/${camberRearDeg.toFixed(
              1
            )}° Camber; ${toeFrontDeg >= 0 ? '+' : ''}${toeFrontDeg.toFixed(
              1
            )}° F / -0.2° R Toe (extra rear toe-in for corner-exit stability); 7.0° Caster.`
          : `Purist Video Alignment: ${camberFrontDeg.toFixed(1)}°/${camberRearDeg.toFixed(
              1
            )}° Camber; ${toeFrontDeg >= 0 ? '+' : ''}${toeFrontDeg.toFixed(1)}° F / ${
              toeRearDeg >= 0 ? '+' : ''
            }${toeRearDeg.toFixed(1)}° R Toe; 7.0° Max Caster.`,
      },
      antiRollBars: {
        frontArb,
        rearArb,
        rangeNote,
        notes: isTougeOrTameRwd
          ? `${rangeNote}. Softened Rear ARB (38.0) and firmer Front ARB (18.0) keep rear tires planted over street bumps and elevation changes!`
          : `${rangeNote}. Max 65.0 Rear ARB cures the understeer caused by the Max Rear Tire Width PI exploit!`,
      },
      springs: {
        frontSpringKgf,
        rearSpringKgf,
        rideHeightFrontCm,
        rideHeightRearCm,
        rideHeightLabel,
        notes: `Soft springs ("under the F in Soft") split by ${car.frontWeightPct}% F / ${
          100 - car.frontWeightPct
        }% R balance (${weight} kg)${
          trim !== 0 ? ` with ${trim > 0 ? '+' + trim : trim} balance trim` : ''
        } and MAXIMUM Ride Height for optimal weight transfer.`,
      },
      damping: {
        reboundFront,
        reboundRear,
        bumpFront,
        bumpRear,
        notes: `Rebound ~9.0 base weighted by ${car.frontWeightPct}% Front balance${
          trim !== 0 ? ` (∓${Math.abs(trim * 1.2).toFixed(1)}% trim split)` : ''
        }; Bump set to ~33% of Rebound so curbs never unsettle the chassis.`,
      },
      aero: {
        frontAeroKg,
        rearAeroKg,
        aeroBalanceTarget,
        hasAdjustableAero,
        notes: `Single wing = Minimum downforce. Dual wings = Max Front downforce, tune Rear wing for ${aeroBalanceTarget} in the tuning stats panel.`,
      },
      braking: {
        balanceFrontPct,
        pressurePct,
        absOffPressurePct,
        notes: `${balanceFrontPct}% Rearward bias (51% Stable to 48% Loose trail-braking rotation per Ch.13); 160% Pressure for ABS On (or 95% for ABS Off).`,
      },
      differential: diffConfig,
    };
  }

  // ============================================================================
  // MODE B: FORZAFIRE FULL META (Discipline-Specific Tables)
  // ============================================================================
  let frontBar = 2.15;
  let rearBar = 2.20;
  let warmTargetBar = 2.35;
  let compoundLabel = 'Race Slick / Semi-Slick Compound';
  let tireNotes = 'ForzaFire Road Circuit baseline (2.14–2.24 bar cold).';

  if (discipline === 'circuit') {
    frontBar = 2.14;
    rearBar = 2.20;
    warmTargetBar = 2.35;
    compoundLabel = car.piClass === 'B' ? 'Street / Offroad Race Compound' : car.piClass === 'A' ? 'Rally / Semi-Slick Compound' : 'Full Race Slicks';
    tireNotes = 'ForzaFire Road Circuit: 2.14 bar Front / 2.20 bar Rear for maximum lateral G consistency.';
  } else if (discipline === 'street' || discipline === 'touge') {
    frontBar = 2.20;
    rearBar = 2.20;
    warmTargetBar = 2.40;
    compoundLabel = car.piClass === 'B' ? 'Street Tire Compound' : 'Rally / Semi-Slick Compound';
    tireNotes =
      discipline === 'touge'
        ? 'Touge / Technical Street: 2.20 bar balanced contact patch for tight hairpins and elevation changes.'
        : 'ForzaFire Street Sprint: 2.20–2.24 bar reduces rolling drag on high-speed straights.';
  } else if (discipline === 'rally') {
    frontBar = 2.00;
    rearBar = 2.00;
    warmTargetBar = 2.15;
    compoundLabel = 'Rally Tire Compound (Mandatory for FH6 Dirt)';
    tireNotes = 'ForzaFire Dirt Rally: 2.00 bar (29 psi) widens footprint on gravel and mud stages.';
  } else if (discipline === 'offroad') {
    frontBar = 1.93;
    rearBar = 1.93;
    warmTargetBar = 2.10;
    compoundLabel = 'Offroad Race Tire Compound (Cross-Country)';
    tireNotes = 'ForzaFire Cross Country: 1.93 bar (28 psi) absorbs heavy jump landings and ruts.';
  } else if (discipline === 'drift') {
    frontBar = 2.20;
    rearBar = 1.50;
    warmTargetBar = 2.00;
    compoundLabel = 'Drift Tire Compound';
    tireNotes = 'ForzaFire Drift Spec: 2.20 bar Front for crisp steering bite; 1.50 bar Rear for controllable forward drive in slides.';
  } else if (discipline === 'drag') {
    frontBar = 3.45;
    rearBar = 1.05;
    warmTargetBar = 1.35;
    compoundLabel = 'Drag / Race Slick Tire Compound';
    tireNotes = 'ForzaFire Drag Spec: 3.45 bar Front minimizes rolling resistance; 1.05 bar Rear maximizes launch wrinkle footprint.';
  }

  // Apply subtle rear tire pressure trim in ForzaFire mode
  rearBar = Number((rearBar + trim * 0.01).toFixed(2));

  // 2. GEARING (Full Meta Est. Top Speed + Dynamic Final Drive Scaling)
  const estimatedTopSpeedKmh = metaTopSpeedKmh;
  const baseMetaFd =
    car.piClass === 'D' || car.piClass === 'C' || car.piClass === 'B'
      ? 4.05
      : car.piClass === 'A'
      ? 3.70
      : car.piClass === 'S1'
      ? 3.40
      : 3.15;
  const finalDrive = Number(
    Math.max(
      2.40,
      Math.min(4.85, baseMetaFd - (metaTopSpeedKmh - (metaClassBaseKmh + 9)) * 0.0075)
    ).toFixed(2)
  );
  const baseFf6Gears = isCentri
    ? [2.75, 1.96, 1.56, 1.29, 1.09, 0.94]
    : [2.85, 2.05, 1.55, 1.22, 0.98, 0.82];
  const gears =
    buildConfig?.transmission === 'race-7'
      ? isCentri
        ? [2.85, 2.12, 1.72, 1.43, 1.21, 1.04, 0.91]
        : [2.95, 2.18, 1.72, 1.39, 1.15, 0.97, 0.83]
      : buildConfig?.transmission === 'race-8'
      ? [3.10, 2.32, 1.85, 1.52, 1.28, 1.09, 0.94, 0.82]
      : buildConfig?.transmission === 'race-9'
      ? [3.25, 2.46, 1.98, 1.64, 1.39, 1.19, 1.03, 0.90, 0.80]
      : buildConfig?.transmission === 'race-10'
      ? [3.40, 2.62, 2.12, 1.77, 1.51, 1.30, 1.13, 0.99, 0.88, 0.79]
      : baseFf6Gears;

  // 3. ALIGNMENT
  let camberFrontDeg = -1.5;
  let camberRearDeg = -1.0;
  let toeFrontDeg = 0.0;
  let toeRearDeg = 0.0;
  let casterDeg = 6.5;

  if (discipline === 'circuit' || discipline === 'street' || discipline === 'touge') {
    camberFrontDeg = -1.5;
    camberRearDeg = -1.0;
    toeFrontDeg = 0.1;
    toeRearDeg = 0.0;
    casterDeg = 6.5;
  } else if (discipline === 'rally') {
    camberFrontDeg = -1.0;
    camberRearDeg = -0.6;
    toeFrontDeg = 0.1;
    toeRearDeg = 0.0;
    casterDeg = 5.8;
  } else if (discipline === 'offroad') {
    camberFrontDeg = -0.5;
    camberRearDeg = -0.5;
    toeFrontDeg = 0.1;
    toeRearDeg = 0.0;
    casterDeg = 5.5;
  } else if (discipline === 'drift') {
    camberFrontDeg = -5.0;
    camberRearDeg = -0.5;
    toeFrontDeg = 1.0;
    toeRearDeg = 0.0;
    casterDeg = 7.0;
  } else if (discipline === 'drag') {
    camberFrontDeg = 0.0;
    camberRearDeg = 0.0;
    toeFrontDeg = 0.0;
    toeRearDeg = 0.0;
    casterDeg = 7.0;
  }

  // Adjust Front/Rear Toe by ±0.1° and Rear Camber by ±0.2° with Handling Balance Trim
  camberRearDeg = Number((camberRearDeg - (trim / 5) * 0.2).toFixed(1));
  toeFrontDeg = Number((toeFrontDeg + (trim / 5) * 0.1).toFixed(1));
  toeRearDeg = isTougeOrTameRwd
    ? -0.2
    : Number((toeRearDeg + (trim / 5) * 0.1).toFixed(1));

  // 4. ANTI-ROLL BARS
  let frontArb: number;
  let rearArb: number;
  let arbRangeNote = 'ForzaFire Proportional ARB Formula';

  if (isTougeOrTameRwd) {
    frontArb = Number(Math.max(10.0, Math.min(26.0, 18.0 - trim * 0.8)).toFixed(1));
    rearArb = Number(Math.max(25.0, Math.min(50.0, 38.0 + trim * 1.2)).toFixed(1));
    arbRangeNote = 'Touge / Technical Street RWD: 18.0 Front / 38.0 Rear (Planted Rear Over Bumps)';
  } else if (buildConfig?.drivetrainSwap === 'AWD' && drivetrain === 'AWD') {
    frontArb = Number(Math.max(12.0, Math.min(15.0, 13.5 - trim * 0.3)).toFixed(1));
    rearArb = 65.0;
    arbRangeNote = 'AWD ARB Formula: 12.0–15.0 Front / 65.0 Rear';
  } else {
    let fArb = 1 + 64 * fwPct - trim * 2.2;
    let rArb = 1 + 64 * rwPct + trim * 2.2;
    if (drivetrain === 'AWD' && (discipline === 'circuit' || discipline === 'street' || discipline === 'touge' || discipline === 'rally')) {
      fArb -= 6.5;
      rArb += 10.5;
      arbRangeNote = 'AWD ARB Formula: 12.0–15.0 Front / 65.0 Rear';
    }
    frontArb = Number(Math.max(1.0, Math.min(65.0, fArb)).toFixed(1));
    rearArb = Number(Math.max(1.0, Math.min(65.0, rArb)).toFixed(1));
  }

  // 5. SPRINGS & RIDE HEIGHT
  // Shift Front/Rear Spring stiffness and Rebound/Bump split by ∓(trim * 1.5)%
  const ffFrontMod = 1 - trim * 0.015;
  const ffRearMod = 1 + trim * 0.015;

  let springMultiplier = 0.115;
  if (discipline === 'street' || discipline === 'touge') springMultiplier = 0.098;
  else if (discipline === 'rally') springMultiplier = 0.068;
  else if (discipline === 'offroad') springMultiplier = 0.052;
  else if (discipline === 'drift') springMultiplier = 0.105;
  else if (discipline === 'drag') springMultiplier = 0.080;

  const totalSpringBudget = weight * springMultiplier;
  let fSpring = totalSpringBudget * fwPct * ffFrontMod;
  let rSpring = totalSpringBudget * rwPct * ffRearMod;
  if (discipline === 'drag') {
    fSpring *= 0.6;
    rSpring *= 1.4;
  }
  const frontSpringKgf = Number(Math.max(15, Math.min(260, fSpring)).toFixed(1));
  const rearSpringKgf = Number(Math.max(15, Math.min(260, rSpring)).toFixed(1));

  let rideHeightFrontCm = 9.0;
  let rideHeightRearCm = 9.5;
  let rideHeightLabel = 'MIN (Low)';
  if (discipline === 'circuit' || discipline === 'drift') {
    rideHeightFrontCm = 8.5;
    rideHeightRearCm = 9.0;
    rideHeightLabel = 'MIN (Low)';
  } else if (discipline === 'street' || discipline === 'touge') {
    rideHeightFrontCm = 11.5;
    rideHeightRearCm = 12.0;
    rideHeightLabel = '25% (Street / Touge)';
  } else if (discipline === 'rally') {
    rideHeightFrontCm = 19.5;
    rideHeightRearCm = 20.5;
    rideHeightLabel = '75% (Dirt)';
  } else if (discipline === 'offroad') {
    rideHeightFrontCm = 28.0;
    rideHeightRearCm = 29.5;
    rideHeightLabel = 'MAX (High)';
  } else if (discipline === 'drag') {
    rideHeightFrontCm = 14.0;
    rideHeightRearCm = 9.0;
    rideHeightLabel = 'Raked (Drag)';
  }

  // 6. DAMPING (Bump = 60% of Rebound per ForzaFire, shifted by ∓(trim * 1.5)%)
  let fReb = (1 + 19 * fwPct + 1.5) * ffFrontMod;
  let rReb = (1 + 19 * rwPct + 1.5) * ffRearMod;
  if (discipline === 'rally' || discipline === 'offroad') {
    fReb *= 0.72;
    rReb *= 0.72;
  }
  const reboundFront = Number(Math.max(3.0, Math.min(19.0, fReb)).toFixed(1));
  const reboundRear = Number(Math.max(3.0, Math.min(19.0, rReb)).toFixed(1));
  const bumpRatio = 0.60;
  const bumpFront = Number((reboundFront * bumpRatio).toFixed(1));
  const bumpRear = Number((reboundRear * bumpRatio).toFixed(1));

  // 7. AERO
  // Shift Rear Downforce / Aero Balance target by -(trim * 0.015)
  const hasAdjustableAero =
    ['A', 'S1', 'S2', 'R'].includes(car.piClass) ||
    buildConfig?.frontBumper === 'race' ||
    buildConfig?.rearWing === 'race' ||
    buildConfig?.bodyKit === 'widebody';
  let frontAeroKg = 0;
  let rearAeroKg = 0;
  const baseFfAeroRatio = drivetrain === 'AWD' ? 0.425 : 0.525;
  const ffAeroRatio = Number((baseFfAeroRatio - trim * 0.015).toFixed(2));
  const aeroBalanceTarget =
    drivetrain === 'AWD'
      ? `${ffAeroRatio.toFixed(2)} Target (0.40–0.45 AWD, Max Front / Min Rear)`
      : `${ffAeroRatio.toFixed(2)} Target (0.50–0.55 RWD Balanced)`;

  if (hasAdjustableAero) {
    if (discipline === 'circuit' || discipline === 'street' || discipline === 'touge') {
      frontAeroKg = 195;
      rearAeroKg = drivetrain === 'AWD' ? 95 : 155;
    } else if (discipline === 'rally') {
      frontAeroKg = 110;
      rearAeroKg = 120;
    } else {
      frontAeroKg = 35;
      rearAeroKg = 35;
    }
    rearAeroKg = Math.max(20, Math.round(rearAeroKg * (1 - trim * 0.015 * 2)));
  }

  // 8. BRAKES
  // Shift Brake Balance from 52% (-5 Stable) to 48% (+5 Loose)
  const balanceFrontPct = Math.round(50 - (trim / 5) * 2);
  const pressurePct = 135;
  const absOffPressurePct = 95;

  // 9. DIFFERENTIAL
  let diffConfig: TuningResult['differential'];
  if (isTougeOrTameRwd) {
    diffConfig = {
      drivetrain: 'RWD',
      recommendedDiffPart: 'Rally / Race Differential (Touge Spec)',
      rearAccelPct: 62,
      rearDecelPct: 15,
      notes:
        'Touge / Tame Tail-Happy RWD: 62% Rear Accel prevents mid-corner wheelspin when a Centrifugal Supercharger spools up; 15% Rear Decel prevents off-throttle snap oversteer when trail-braking into tight hairpins.',
    };
  } else if (drivetrain === 'FWD') {
    const fwdDecel = Math.max(0, Math.min(100, Math.round(5 - trim * 1.0)));
    diffConfig = {
      drivetrain: 'FWD',
      recommendedDiffPart: 'Race Differential',
      frontAccelPct: discipline === 'rally' ? 60 : 45,
      frontDecelPct: fwdDecel,
      rearAccelPct: 0,
      rearDecelPct: 0,
      notes: `ForzaFire FWD: 45% Accel / ${fwdDecel}% Decel prevents corner-exit torque steer and off-throttle push.`,
    };
  } else if (drivetrain === 'RWD') {
    const baseRearDecel = discipline === 'drift' || discipline === 'drag' ? 100 : 20;
    const rwdDecel =
      discipline === 'drift' || discipline === 'drag'
        ? 100
        : Math.max(0, Math.min(100, Math.round(baseRearDecel - trim * 1.5)));
    diffConfig = {
      drivetrain: 'RWD',
      recommendedDiffPart: discipline === 'rally' ? 'Rally Differential' : discipline === 'offroad' ? 'Off-Road Differential' : 'Race Differential',
      rearAccelPct: discipline === 'drift' || discipline === 'drag' ? 100 : 65,
      rearDecelPct: rwdDecel,
      notes: `ForzaFire RWD: 65% Accel / ${rwdDecel}% Decel balances rear traction on corner exit with smooth rotation.`,
    };
  } else {
    const baseRearDecel =
      discipline === 'drift' || discipline === 'drag'
        ? 100
        : discipline === 'offroad'
        ? 30
        : 20;
    const awdRearDecel =
      discipline === 'drift' || discipline === 'drag'
        ? 100
        : Math.max(0, Math.min(100, Math.round(baseRearDecel - trim * 1.5)));
    const baseCenter =
      discipline === 'drift' ? 85 : discipline === 'rally' || discipline === 'offroad' ? 65 : 72;
    const awdCenterBalance =
      discipline === 'drift'
        ? 85
        : trim === 0
        ? baseCenter
        : trim < 0
        ? Math.round(baseCenter + (trim / 5) * (baseCenter - 65))
        : Math.round(baseCenter + (trim / 5) * (80 - baseCenter));
    diffConfig = {
      drivetrain: 'AWD',
      recommendedDiffPart: discipline === 'rally' ? 'Rally Differential' : discipline === 'offroad' ? 'Off-Road Differential' : 'Race Differential',
      frontAccelPct: discipline === 'drift' || discipline === 'drag' ? 95 : discipline === 'rally' ? 55 : discipline === 'offroad' ? 70 : 25,
      frontDecelPct: discipline === 'rally' ? 10 : discipline === 'offroad' ? 15 : 0,
      rearAccelPct: discipline === 'drift' || discipline === 'drag' ? 100 : discipline === 'offroad' ? 85 : 75,
      rearDecelPct: awdRearDecel,
      centerBalancePct: awdCenterBalance,
      notes: `ForzaFire AWD (5-Slider): ${awdCenterBalance}% Rear center split (70%–75% Rear target) with ${awdRearDecel}% rear decel eliminates AWD entry understeer.`,
    };
  }

  return {
    philosophy: 'forzafire',
    tires: {
      compoundLabel,
      frontBar,
      rearBar,
      warmTargetBar,
      notes: tireNotes,
    },
    gearing: {
      finalDrive,
      gears,
      estimatedTopSpeedKmh,
      stockTopSpeedKmh,
      puristTopSpeedKmh,
      metaTopSpeedKmh,
      classTargetKmh,
      notes: isCentri
        ? `Centrifugal Supercharger Spec: Gears 2–6 tightly spaced ([1.96 -> 0.94]) to keep engine above 5,500 RPM in the Centri's high-RPM powerband! Final Drive (${finalDrive.toFixed(
            2
          )}) tuned for Full Meta Est. ${metaTopSpeedKmh.toFixed(
            1
          )} km/h (vs ${stockTopSpeedKmh.toFixed(1)} km/h Stock Wiki).`
        : `ForzaFire Full Meta Gearing: Final Drive (${finalDrive.toFixed(
            2
          )}) dynamically scaled for ${metaTopSpeedKmh.toFixed(
            1
          )} km/h (${discipline.toUpperCase()} profile, ${hp} hp build vs ${stockTopSpeedKmh.toFixed(
            1
          )} km/h Stock Wiki).`,
    },
    alignment: {
      camberFrontDeg,
      camberRearDeg,
      toeFrontDeg,
      toeRearDeg,
      casterDeg,
      notes: isTougeOrTameRwd
        ? `Touge / Tame RWD Alignment: ${camberFrontDeg}°/${camberRearDeg}° Camber, -0.2° Rear Toe-In for corner-exit stability, ${casterDeg}° Caster.`
        : `ForzaFire ${discipline.toUpperCase()} Alignment: ${camberFrontDeg}°/${camberRearDeg}° Camber, ${casterDeg}° Caster.`,
    },
    antiRollBars: {
      frontArb,
      rearArb,
      rangeNote: arbRangeNote,
      notes: isTougeOrTameRwd
        ? `${arbRangeNote}. Softened 38.0 Rear ARB and 18.0 Front ARB keep the rear tires planted over street bumps and elevation changes.`
        : `Weight distribution ratio (${(fwPct * 100).toFixed(0)}% Front / ${(rwPct * 100).toFixed(0)}% Rear) with ${trim >= 0 ? '+' + trim : trim} bias trim.`,
    },
    springs: {
      frontSpringKgf,
      rearSpringKgf,
      rideHeightFrontCm,
      rideHeightRearCm,
      rideHeightLabel,
      notes: `ForzaFire ${discipline.toUpperCase()} Ride Height: ${rideHeightLabel} (${rideHeightFrontCm} cm F / ${rideHeightRearCm} cm R) for ${weight} kg (${car.frontWeightPct}% F).`,
    },
    damping: {
      reboundFront,
      reboundRear,
      bumpFront,
      bumpRear,
      notes: 'ForzaFire Damping: Bump Stiffness tuned to 60% of Rebound Stiffness.',
    },
    aero: {
      frontAeroKg,
      rearAeroKg,
      aeroBalanceTarget,
      hasAdjustableAero,
      notes: `ForzaFire Aero Target: ${aeroBalanceTarget}. Skip Race Aero in B Class, Dirt, CC, & Drag.`,
    },
    braking: {
      balanceFrontPct,
      pressurePct,
      absOffPressurePct,
      notes: `ForzaFire Brakes: ${balanceFrontPct}% Balance (52% Stable to 48% Loose), 135% Pressure (ABS On) / 95% (ABS Off).`,
    },
    differential: diffConfig,
  };
}

/**
 * Returns the 5 Upgrade Rules / ForzaFire 6-Category System dynamically tailored
 * to the selected vehicle, target PI Class (D 400 - R 998), Discipline, and Build Philosophy.
 */
export function getUpgradeRules(
  car: Car,
  targetClass: PIClass,
  discipline: Discipline = 'circuit',
  philosophy: BuildPhilosophy = 'purist',
  buildConfig: InstalledBuildConfig = DEFAULT_INSTALLED_BUILD_CONFIG
): UpgradeRuleStep[] {
  const fb = computeFallbackTelemetry(car.sp, car.ha);
  const latG60 = car.latG60 ?? fb.latG60;
  const latG120 = car.latG120 ?? fb.latG120;
  const aeroDeltaG = Number((latG120 - latG60).toFixed(2));
  const topSpeedKmh = car.topSpeedKmh ?? fb.topSpeedKmh;
  const pwrMetric = Number((car.powerHp / Math.max(car.weightKg, 500)).toFixed(3));
  const pwrImperial = Number((car.powerHp / (Math.max(car.weightKg, 500) * 2.20462)).toFixed(2));
  const isTwoPedalGearbox = /Dual-Clutch|Sequential|Direct Drive|Automatic|DCT|PDK|F1|7-Speed|8-Speed|9-Speed|10-Speed/i.test(
    car.transmission || ''
  );
  const targetCap = FH6_CLASS_PI_CAPS[targetClass];

  const activeAspCat = resolveActiveAspirationCategory(
    car,
    buildConfig.engineSwap,
    buildConfig.aspirationSwap
  );
  const isCentri = buildConfig.aspirationSwap === 'centrifugal';

  const activeInductionRecommendation = isCentri
    ? 'ACTIVE CENTRIFUGAL SUPERCHARGER ("CENTRI"): Install Race Supercharger + Race Camshafts to maximize high-RPM power above the automatic PI test shift points!'
    : activeAspCat === 'turbo'
    ? 'ACTIVE TURBO / TWIN-TURBO BUILD: Install Race Turbo / Twin-Turbo (SKIP Anti-Lag Turbo to save 8–12 PI via turbo spool lag!).'
    : 'ACTIVE NATURALLY ASPIRATED (NA) BUILD: Install Step 3: Race Intake Manifold / Throttle Body (+11% HP, -6 kg) as MANDATORY right after Race Exhaust & Race Intake!';

  if (philosophy === 'purist') {
    return [
      {
        step: 1,
        title: 'Step 1 — Rice (Cosmetics First & Purist Identity)',
        category: 'Category 1: Cosmetics & Conversions',
        priority: 'MANDATORY',
        recommendation:
          'Keep Stock Engine, Stock Drivetrain, and No Forza Aero. Install visual Body Kits, Street/Sport Bumpers, Side Skirts, Visual Spoilers, Race Carbon Hood (-5 to -15 kg off front nose), and Visual Rims FIRST before touching performance parts.',
        rationale:
          'Cosmetic body parts slightly alter curb weight, front/rear weight distribution, and drag for 0 PI. Installing your visual build first locks in your true baseline PI before spending your class budget.',
        bulletPoints: [
          'Purist Golden Rule: NO Engine Swaps, NO Drivetrain Swaps, and NO adjustable Forza Aero wings.',
          'Install Race Carbon Hood first to shave 5–15 kg off the front axle and improve front-heavy weight balance.',
          'Choose your visual Rim Style now (you can fine-tune Rim Weight in Step 5 for ±1–2 PI).',
        ],
      },
      {
        step: 2,
        title: 'Step 2 — Blanket Upgrades (ARBs, Weight, Rear Tire Width Exploit, Tires & Diff)',
        category: 'Category 2: Tires, ARBs, Weight & Diff',
        priority: 'MANDATORY',
        recommendation:
          targetClass === 'B' || targetClass === 'C' || targetClass === 'D'
            ? `Install Race Front & Rear ARBs (~0 PI), Max Weight Reduction, MAX Rear Tire Width (keep Front Width STOCK), equip Rally Differential (${car.drivetrain}), and select ${
                latG120 >= 0.98
                  ? `Stock Tire Compound (since 120 mph Lat G is already ${latG120.toFixed(2)}g > 0.90g)`
                  : 'Street Tire Compound (sprints), Offroad Race Tire Compound (Cross-Country) (circuits/traction), or Vintage Race Tire Compound (classics)'
              }.`
            : targetClass === 'A'
            ? `Install Race Front & Rear ARBs (~0 PI), Max Weight Reduction, MAX Rear Tire Width (keep Front Width STOCK), equip ${
                car.drivetrain === 'AWD' ? 'Drift or Rally Differential' : 'Rally Differential'
              }, and select Rally Tire Compound (all-rounder), Drift Tire Compound (dry top-end speed), or Offroad Race Tire Compound (Cross-Country) (high-downforce / S1 downgrades).`
            : `Install Race Front & Rear ARBs (~0 PI), Max Weight Reduction, MAX Rear Tire Width, equip ${
                car.drivetrain === 'AWD' ? 'Drift or Rally Differential' : 'Rally Differential'
              }, and select Slick / Semi-Slick Race Tire Compound (if <1.50g), Rally Tire Compound, or Offroad Race Tire Compound (Cross-Country) (for high-downforce cars).`,
        rationale:
          'Because the PI system tests cars on a Stock Tune, widening ONLY the Rear Tires makes the test bot understeer—costing almost 0 PI! You then cure the understeer for free in Tuning with a 65.0 Rear ARB. Avoid Race Differential (causes sudden snap-oversteer and brake lockup).',
        bulletPoints: [
          'Target 120 mph Lateral Gs by Class: B (600) ~0.90g+ | A (700) ~1.20g | S1 (800) ~1.50g (Note: Offroad Race Tire Compound (Cross-Country) displays lower stat-screen Gs but grips hard on circuits!).',
          'Differential Spectrum: Drift Diff (Max Rotation) <-> Rally Diff (Balanced Sweet Spot) <-> Offroad Diff (Max Traction). Avoid Race Diff!',
          'Skip Sport Tire Compound in Purist builds—Rally, Street, Drift, Vintage, or Offroad Race Tire Compound (Cross-Country) are far more PI-efficient.',
        ],
      },
      {
        step: 3,
        title: 'Step 3 — Handling (Natural Aero Check, Roll Cage, Front Width, Suspension & Brakes)',
        category: 'Category 3: Platform & Handling',
        priority: 'HIGH',
        recommendation: `${car.name} Telemetry: ${latG60.toFixed(2)}g @ 60 mph -> ${latG120.toFixed(
          2
        )}g @ 120 mph (Aero Δ: ${aeroDeltaG >= 0 ? '+' : ''}${aeroDeltaG.toFixed(2)}g). ${
          targetClass === 'S1' || targetClass === 'S2' || targetClass === 'R'
            ? 'Install Race Springs & Dampers for high-speed stability.'
            : 'Keep Stock/Street Suspension (for longitudinal weight transfer with wide rear tires) or install Rally Springs & Dampers (saves PI and boosts low-speed rotation).'
        } Keep Front Tire Width STOCK and Brakes STOCK.`,
        rationale:
          aeroDeltaG >= 0.15
            ? `Strong natural downforce (+${aeroDeltaG.toFixed(2)}g jump at 120 mph)! You do not need a Roll Cage unless on Dirt/CC.`
            : `Low natural aero delta (${aeroDeltaG >= 0 ? '+' : ''}${aeroDeltaG.toFixed(2)}g). On older/heavy cars, test Street/Sport/Race Roll Cage—install if each level adds >=0.02g Lat G for reasonable PI.`,
        bulletPoints: [
          `Natural Aero Check: 60 mph (${latG60.toFixed(2)}g) vs. 120 mph (${latG120.toFixed(2)}g). Greater positive difference = stronger natural downforce.`,
          'Suspension Graph: Stock/Street Sus = Low PI + Longitudinal Weight Transfer | Rally Sus = Low-Speed Rotation + Ride Height | Race Sus = High-Speed S1/S2 Cornering.',
          'Keep Front Tire Width STOCK (heavily penalized by PI; only upgrade on FWD or Touge builds). Keep STOCK Brakes (0 PI wasted) & max out cosmetic Track Width (0 PI).',
        ],
      },
      {
        step: 4,
        title: 'Step 4 — Power & Drivetrain (Hiding Power from the Automatic PI Test)',
        category: 'Category 4: Power & Transmission',
        priority: 'MANDATORY',
        recommendation: `${activeInductionRecommendation} Gearbox (${
          car.transmission
        }): ${
          isTwoPedalGearbox
            ? '2-Pedal Sequential/DCT detected — Race Transmission (6–10 Speed) costs only ~1–3 PI (or -2 PI!) and is worth installing.'
            : '3-Pedal Manual w/ Clutch detected — SKIP Race Transmission ("9 bajillion PI cost") & SKIP Clutch! Use Stock/Street/Sport Transmission and play on Manual w/ Clutch.'
        }`,
        rationale:
          'Forza grades PI using an Automatic Transmission that shifts 500+ RPM early and suffers slow shift penalties on 3-pedal cars. Playing on Manual w/ Clutch (M/C) gives instant shifts for 0 PI and unlocks the top 500–1,000 RPM of hidden Centrifugal Supercharger / Camshaft power!',
        bulletPoints: [
          activeInductionRecommendation,
          'Centrifugal Supercharger ("Literally OP"): Pair with Race Supercharger + Camshafts so peak horsepower hides above the automatic PI test shift point.',
          'Race Turbo vs. Anti-Lag: Always pick standard Race Turbo over Race Turbo with Anti-Lag to save 8–12 PI for identical peak power!',
          `Target Top Speeds on Stock/Street/Sport Gearbox: B (600) ~280 km/h (175 mph) | A (700) ~315 km/h (195 mph) | S1 (800) ~340 km/h (210 mph). Current: ${topSpeedKmh} km/h.`,
        ],
      },
      {
        step: 5,
        title: `Step 5 — Topping Off to ${targetClass} ${targetCap} (Free PI Glitch & Rim Weights)`,
        category: 'Category 5: Topping Off & 11-Step Engine Order',
        priority: 'HIGH',
        recommendation: `Current Power-to-Weight: ${pwrImperial} hp/lb (${pwrMetric} hp/kg). ${activeInductionRecommendation} Spend your final 1–5 PI points to hit ${targetClass} ${targetCap} using Driveline, Flywheel, Rim Styles, or Street/Sport Engine parts. Watch for the Free PI Glitch around 0.20–0.21 hp/lb (~0.44–0.46 hp/kg)!`,
        rationale:
          'Around 0.20–0.21 hp/lb, Forza Horizon 6 PI rounding frequently allows you to install Street/Race Intake, Ignition, Level 2 Camshafts, Sport Driveline, or Sport Flywheel for 0 PI cost on the Buy & Install confirmation table!',
        bulletPoints: [
          'Free PI Glitch Check: Always preview the "Buy and Install" stat table—often +10 to +15 hp or -5 lbs costs 0 PI when PWR sits near 0.20–0.21 hp/lb.',
          'The Flywheel & Driveline Trick: Sport/Race Driveline and Flywheel drop weight in 1–2 lb increments to hit exact class caps (or even drop 1 PI via Oil/Intercooler weight).',
          'Rim Weight Fine-Tuning: Swap between heavy rims (Cragar) to drop 1–2 PI or forged race rims (BBS/Wedssport) to spend your last 1–2 PI.',
        ],
      },
    ];
  }

  // ============================================================================
  // FORZAFIRE FULL META 6-CATEGORY UPGRADE SYSTEM
  // ============================================================================
  return [
    {
      step: 1,
      title: 'Category 1 — Conversions & Aspiration (ForzaFire Conversion Guide)',
      category: '1. Conversions & Cosmetics',
      priority: 'MANDATORY',
      recommendation:
        discipline === 'circuit' || discipline === 'street' || discipline === 'touge'
          ? targetClass === 'D' || targetClass === 'C' || targetClass === 'B'
            ? `Keep ${car.drivetrain} stock (avoid AWD swap in D/C/B Road — costs 30–80 PI). Car-Specific Engine Swaps: ${(car.availableEngines || ['Stock Engine']).join(', ')}. ${activeInductionRecommendation}`
            : `Drivetrain: ${
                targetClass === 'A' ? 'RWD for agile A-700 Road or keep factory AWD' : 'AWD Conversion for S1-800 / S2-900 launch & corner-exit traction'
              }. Car-Specific Engine Swaps: ${(car.availableEngines || ['Stock Engine']).join(', ')}. ${activeInductionRecommendation}`
          : discipline === 'rally'
          ? `Convert to AWD Drivetrain (mandatory for Dirt). Car-Specific Engine Swaps: ${(car.availableEngines || ['Stock Engine']).join(', ')}. Aspiration: Single Turbo (mid-range torque) or Positive-Displacement Supercharger.`
          : `Convert to AWD Drivetrain (mandatory for Cross Country / Drag) or RWD (for Drift). Car-Specific Engine Swaps: ${(car.availableEngines || ['Stock Engine']).join(', ')}. Aspiration: Positive-Displacement Supercharger (PD SC) for instant zero-lag torque.`,
      rationale:
        'ForzaFire Rule: Always check the Buy & Install comparison table when swapping engines—only keep an engine swap if Power-to-Weight (PWR) increases! Install Race Carbon Hood first to remove 5–15 kg from the front nose.',
      bulletPoints: [
        'Factory AWD Rule: Keep factory AWD stock on Quattro, GT-R, Lancer Evo, WRX STI, and xDrive cars.',
        `Supported Engine Swaps for ${car.name}: ${(car.availableEngines || ['Stock Engine']).join(' · ')}.`,
        'Aspiration by Discipline: Road = Centrifugal SC or Twin/Single Turbo | Dirt = Single Turbo or PD SC | CC / Drift / Drag = Positive-Displacement SC.',
      ],
    },
    {
      step: 2,
      title: `Category 2 — Tires & Rims for ${targetClass} ${targetCap} (FH6 Dirt Penalty Aware)`,
      category: '2. Tires, Width & Rims',
      priority: 'MANDATORY',
      recommendation:
        discipline === 'rally'
          ? 'Equip Rally Tire Compound (MANDATORY—FH6 heavily penalizes Slicks on dirt), widen Rear Tire Width, and run 15"–16" Single-piece Forged Rims for maximum sidewall flex over ruts.'
          : discipline === 'offroad'
          ? 'Equip Offroad Race Tire Compound (Cross-Country) (MANDATORY), widen Front & Rear Tire Width, and run 15"–16" Forged Rims to absorb huge jump landings.'
          : discipline === 'drift'
          ? 'Equip Drift Tire Compound (or Sport Compound), keep rear width moderate for angle control, and run 17"–18" Forged Rims.'
          : discipline === 'drag'
          ? 'Equip Drag / Full Race Slicks, maximize Rear Tire Width, keep Front Tire Width narrow, and run lightweight 16"–17" Forged Rims.'
          : targetClass === 'B' || targetClass === 'C' || targetClass === 'D'
          ? 'Road B (600): Equip Street or Sport Tire Compound, Offroad Race Tire Compound (Cross-Country) for circuits, or Vintage Race for classics. Max Rear Tire Width (keep Front Width stock) + 17"–18" Forged Rims.'
          : targetClass === 'A'
          ? 'Road A (700): Equip Rally Tire Compound (best all-rounder), Semi-Slick, Drift Tire Compound (powerbuilds), or Offroad Race Tire Compound (Cross-Country). Max Rear Tire Width + 17"–18" Forged Rims.'
          : 'Road S1 (800) / S2 (900) / R (998): Equip Semi-Slick or Full Race Slicks, widen both Front & Rear Tire Widths, and equip 17"–18" Single-piece Forged Race Rims.',
      rationale:
        'Tire compound is the largest PI multiplier in FH6. Matching compound to class Lateral G targets (B ~0.90g+, A ~1.20g, S1 ~1.50g) prevents over-tiring your build.',
      bulletPoints: [
        'Rim Size Rule: 17"–18" rims for Road, Street, Drift & Drag (crisp sidewall response); 15"–16" rims for Dirt & Cross Country (absorbs bumps/jumps).',
        'Rim Style Rule: Pick Single-piece forged race rims (lightest unsprung mass) or use rim weights to fine-tune 1–2 PI.',
        'Tire Width Exploit: In B/A classes, max out Rear Tire Width and leave Front Tire Width stock for ~0 PI cost.',
      ],
    },
    {
      step: 3,
      title: 'Category 3 — Platform & Handling (ARBs, Weight, Springs, Roll Cage, Brakes)',
      category: '3. Platform & Handling',
      priority: 'MANDATORY',
      recommendation: `Always install Race Front & Rear ARBs (~0 PI). ${
        car.weightKg > 1200
          ? `Install Race Weight Reduction (${car.weightKg} kg > 1,200 kg threshold).`
          : car.weightKg < 800
          ? `Skip Weight Reduction on featherweight chassis (${car.weightKg} kg < 800 kg) if PWR drops.`
          : 'Install Sport or Race Weight Reduction.'
      } Suspension: ${
        discipline === 'rally'
          ? 'Rally Springs & Dampers + Roll Cage.'
          : discipline === 'offroad'
          ? 'Off-Road Springs & Dampers + Race Roll Cage.'
          : targetClass === 'S1' || targetClass === 'S2' || targetClass === 'R'
          ? 'Race Springs & Dampers + Race Brakes.'
          : 'Stock/Street or Rally Springs & Dampers; keep Stock Brakes to save PI.'
      }`,
      rationale: `Active Telemetry: ${latG60.toFixed(2)}g @ 60 mph · ${latG120.toFixed(
        2
      )}g @ 120 mph · Top Speed ${topSpeedKmh} km/h. Race ARBs unlock full cornering balance sliders for almost zero PI.`,
      bulletPoints: [
        'Anti-Roll Bars: Mandatory Race Front & Rear on 100% of builds.',
        'Roll Cage: Mandatory on Dirt & Cross Country (prevents chassis flex on jump landings) and heavy low-aero cars; skip on light cars (<1,000 kg) & Drag.',
        'Brakes: Keep Stock Brakes in D/C/B/A to save PI; install Race Brakes in S1/S2/R Full Meta when custom brake bias/pressure is needed.',
      ],
    },
    {
      step: 4,
      title: 'Category 4 — Drivetrain (Differential, Transmission Gear Count, Clutch, Driveline)',
      category: '4. Drivetrain & Gearbox',
      priority: 'HIGH',
      recommendation: `Differential: Equip ${
        discipline === 'rally'
          ? 'Rally Differential'
          : discipline === 'offroad'
          ? 'Off-Road Differential'
          : 'Race Differential (or Rally/Drift Diff for smoother Purist breakaway)'
      }. Transmission: ${
        targetClass === 'B' || targetClass === 'A'
          ? 'Sport Transmission (unlocks Final Drive) or Race 6/7-Speed if 2-pedal.'
          : 'Race 6–7 Speed Transmission for Road (or 8–10 Speed for Drag / narrow powerband).'
      } Skip Clutch upgrades when using Manual w/ Clutch (M/C)!`,
      rationale:
        'Heavier 8, 9, and 10-speed Race Transmissions add slight gearbox weight, which can actually REDUCE PI by 1–2 points! Always re-check Transmission PI cost AFTER installing your engine upgrades.',
      bulletPoints: [
        'Manual w/ Clutch Rule: Skip Clutch upgrades completely—M/C shifts instantly for free.',
        'Gearbox Selection: 6–7 speeds for Road/Rally; 8–10 speeds for Drag or narrow-powerband engines.',
        'Driveline: Use Street/Sport/Race Driveline as a 1–3 PI weight-reduction filler (-10 to -25 kg).',
      ],
    },
    {
      step: 5,
      title: `Category 5 — Engine (Strict 11-Step Install Priority Order to ${targetClass} ${targetCap})`,
      category: '5. Engine (1–11 Priority Order)',
      priority: 'HIGH',
      recommendation: `${activeInductionRecommendation} Follow ForzaFire's strict 11-Step Engine Install Order (${
        targetClass === 'B' || targetClass === 'C' || targetClass === 'D'
          ? 'install Steps 1–4 for B 600'
          : targetClass === 'A'
          ? 'install Steps 1–7 for A 700'
          : 'install Steps 1–10 for S1 800 / S2 900'
      }) until hitting ${targetClass} ${targetCap}. Current Power-to-Weight: ${pwrImperial} hp/lb (${pwrMetric} hp/kg).`,
      rationale:
        'Installing Engine upgrades in strict 1-to-11 PI-efficiency order maximizes horsepower at every class ceiling while adapting Step 3 to Naturally Aspirated vs. Forced Induction.',
      bulletPoints: [
        activeInductionRecommendation,
        'Steps 1–4 (B Class Core): 1. Race Exhaust -> 2. Race Intake -> 3. Race Intake Manifold (NA) or Race Turbo/Supercharger -> 4. Race Ignition.',
        'Steps 5–7 (A Class Core): 5. Race Fuel System -> 6. Sport/Race Flywheel (0 PI / -PI Trick!) -> 7. Race Camshafts (Mandatory with Centri SC!).',
        'Steps 8–11 (S1+ Power): 8. Pistons -> 9. Valves -> 10. Displacement (Engine Block) -> 11. Oil & Cooling (Endurance / Weight Trick).',
      ],
    },
    {
      step: 6,
      title: `Category 6 — Aero & Appearance (Aero Balance Ratio 0.40–0.45 & Carbon Hood)`,
      category: '6. Aero & Appearance',
      priority: targetClass === 'S1' || targetClass === 'S2' || targetClass === 'R' ? 'MANDATORY' : 'OPTIONAL',
      recommendation:
        discipline === 'rally' || discipline === 'offroad' || discipline === 'drag' || targetClass === 'B' || targetClass === 'C' || targetClass === 'D'
          ? 'SKIP Race Front Bumper & Rear Wing (saves PI and top-speed drag in B Class, Dirt, Cross Country, and Drag). Install Race Carbon Hood (-5 to -15 kg off front nose).'
          : 'Install Race Front Bumper (tune to Max Front Downforce) and set Race Rear Wing to Minimum (or skip Rear Wing) to achieve a 0.40–0.45 front-biased Aero Balance Ratio!',
      rationale:
        'A front-biased Aero Balance Ratio (0.40–0.45 on AWD, 0.50–0.55 on RWD) pins the front nose at high speed while minimizing straight-line drag on the rear wing.',
      bulletPoints: [
        'Skip Race Aero in D/C/B Road, Dirt Rally, Cross Country, Drift, and Drag.',
        'For A-700 High-Speed Circuits & S1-800/S2-900: Max Front Downforce + Min Rear Wing prevents high-speed understeer.',
        'Install Race Carbon Hood first to shift weight distribution rearward by removing 5–15 kg from the front axle.',
      ],
    },
  ];
}

/**
 * Automatically selects the optimal Purist or ForzaFire/HokiHoshi 6-Category parts
 * to build a car to the exact ceiling of the chosen target class (D 400 | C 500 | B 600 | A 700 | S1 800 | S2 900 | R 998).
 */
export function autoBuildToTargetClass(
  stockCar: Car,
  targetClass: PIClass,
  philosophy: BuildPhilosophy = 'purist',
  discipline: Discipline = 'circuit'
): InstalledBuildConfig {
  const targetCap = FH6_CLASS_PI_CAPS[targetClass] ?? 700;
  const stockPiNum = extractPINumber(stockCar.pi);
  const piGap = targetCap - stockPiNum;

  // Base blanket parts recommended on every HokiHoshi / Purist / ForzaFire build
  const next: InstalledBuildConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    frontArb: 'race',
    rearArb: 'race',
    rearTireWidthStep: 3, // Max Rear Tire Width exploit
    frontTrackWidthStep: 3,
    rearTrackWidthStep: 3,
    hood: 'race', // Carbon Hood (-9 kg off front nose)
    differential:
      discipline === 'rally'
        ? 'rally'
        : discipline === 'offroad'
        ? 'offroad'
        : discipline === 'drift'
        ? 'drift'
        : philosophy === 'purist'
        ? 'rally'
        : 'race',
    springs:
      discipline === 'rally'
        ? 'rally'
        : discipline === 'offroad'
        ? 'offroad'
        : discipline === 'drift'
        ? 'drift'
        : targetClass === 'D' || targetClass === 'C' || (philosophy === 'purist' && targetClass === 'B')
        ? 'rally'
        : 'race',
    transmission:
      discipline === 'drag'
        ? 'race-8'
        : targetClass === 'S1' || targetClass === 'S2' || targetClass === 'R'
        ? 'race-7'
        : 'race-6',
    brakes:
      philosophy === 'forzafire' ||
      targetClass === 'S1' ||
      targetClass === 'S2' ||
      targetClass === 'R' ||
      piGap >= 80
        ? 'race'
        : 'stock',
    rimStyle: 'specialized-light',
    targetPiOverride: `${targetClass} ${targetCap}`,
  };

  // Tire Compound by Discipline & Target Class
  if (discipline === 'rally') {
    next.tireCompound = 'rally';
  } else if (discipline === 'offroad') {
    next.tireCompound = 'offroad-cc';
  } else if (discipline === 'drift') {
    next.tireCompound = 'drift';
  } else if (discipline === 'drag') {
    next.tireCompound = 'drag';
  } else if (targetClass === 'D' || targetClass === 'C') {
    next.tireCompound = piGap > 40 ? 'street' : 'stock';
  } else if (targetClass === 'B') {
    next.tireCompound = 'street';
  } else if (targetClass === 'A') {
    next.tireCompound = 'rally';
  } else if (targetClass === 'S1') {
    next.tireCompound = 'semi-slick';
    next.frontTireWidthStep = 2;
  } else {
    next.tireCompound = 'slick';
    next.frontTireWidthStep = 3;
  }

  // Weight Reduction Tier
  if (piGap >= 90 || ['A', 'S1', 'S2', 'R'].includes(targetClass)) {
    next.weightReduction = 'race';
  } else if (piGap >= 45 || targetClass === 'B') {
    next.weightReduction = 'sport';
  } else if (piGap >= 15) {
    next.weightReduction = 'street';
  }

  // Conversions in ForzaFire Mode (or when jumping multiple classes)
  if (philosophy === 'forzafire') {
    if (
      (discipline === 'rally' ||
        discipline === 'offroad' ||
        discipline === 'drag' ||
        ['S1', 'S2', 'R'].includes(targetClass)) &&
      stockCar.drivetrain !== 'AWD' &&
      (stockCar.availableDrivetrains || ['Stock', 'AWD']).includes('AWD')
    ) {
      next.drivetrainSwap = 'AWD';
    }
    if (
      ['S1', 'S2', 'R'].includes(targetClass) &&
      (discipline === 'circuit' || discipline === 'street' || discipline === 'touge')
    ) {
      next.frontBumper = 'race';
      next.rearWing = 'race';
    }
    // Engine Swap if jumping 180+ PI
    const swaps = (stockCar.availableEngines || ['Stock Engine']).filter(
      (e) => e !== 'Stock Engine'
    );
    if (piGap >= 180 && swaps.length > 0) {
      next.engineSwap = swaps[swaps.length - 1];
    }
    // Aspiration Swap if supported
    const aspOpts = resolveEngineAspirationOptions(stockCar, next.engineSwap);
    if (!aspOpts.isLocked && piGap >= 110) {
      if (
        (discipline === 'circuit' || discipline === 'street' || discipline === 'touge') &&
        aspOpts.options.some((o) => o.id === 'centrifugal')
      ) {
        next.aspirationSwap = 'centrifugal';
      } else if (aspOpts.options.some((o) => o.id === 'twin-turbo')) {
        next.aspirationSwap = 'twin-turbo';
      } else if (aspOpts.options.some((o) => o.id === 'single-turbo')) {
        next.aspirationSwap = 'single-turbo';
      } else if (aspOpts.options.some((o) => o.id === 'pd-supercharger')) {
        next.aspirationSwap = 'pd-supercharger';
      }
    }
  } else {
    // Purist Mode: if jumping 140+ PI, allow Centrifugal SC if available on stock engine
    const aspOpts = resolveEngineAspirationOptions(stockCar, 'Stock Engine');
    if (!aspOpts.isLocked && piGap >= 140 && aspOpts.options.some((o) => o.id === 'centrifugal')) {
      next.aspirationSwap = 'centrifugal';
    }
  }

  const activeAspCat = resolveActiveAspirationCategory(
    stockCar,
    next.engineSwap,
    next.aspirationSwap
  );

  // Follow ForzaFire 11-Step Engine Priority Order based on PI gap (gated by per-engine slots)
  const autoSlots = getEngineSlotAvailability(stockCar, next);
  if (piGap >= 15) {
    if (autoSlots.exhaust) next.exhaust = 'race'; // Step 1
    if (autoSlots.flywheel) next.flywheel = 'sport'; // Step 6 (Free PI trick)
    next.driveline = 'sport';
  }
  if (piGap >= 35) {
    if (autoSlots.intake) next.intake = 'race'; // Step 2
    if (autoSlots.ignition) next.ignition = 'race'; // Step 4
  }
  if (piGap >= 60) {
    // Step 3: NA Manifold or Forced Induction
    if (activeAspCat === 'na' && autoSlots.intakeManifold) {
      next.inductionUpgrade = 'race-manifold';
      next.intakeManifold = 'race';
    } else if (activeAspCat === 'turbo' && autoSlots.inductionUpgrade) {
      next.inductionUpgrade = 'race-turbo';
    } else if (autoSlots.inductionUpgrade) {
      next.inductionUpgrade = 'race-supercharger';
    }
    if (autoSlots.fuelSystem) next.fuelSystem = 'race'; // Step 5
  }
  if (piGap >= 100 || next.aspirationSwap === 'centrifugal') {
    if (autoSlots.camshaft) next.camshaft = 'race'; // Step 7
    if (autoSlots.flywheel) next.flywheel = 'race';
    next.driveline = 'race';
  }
  if (piGap >= 140 || ['S1', 'S2', 'R'].includes(targetClass)) {
    if (autoSlots.pistons) next.pistons = 'race'; // Step 8
    if (autoSlots.valves) next.valves = 'race'; // Step 9
    if (autoSlots.displacement) next.displacement = 'race'; // Step 10
  }

  return next;
}

/**
 * Computes drag-limited estimated top speed (km/h) from baseline top speed,
 * Final Drive ratio, and top gear ratio.
 */
export function computeGearingAdjustedSpeed(
  baseHeadlineSpeed: number,
  baseFinalDrive: number,
  activeFinalDrive: number,
  baseTopGear: number,
  activeTopGear: number
): number {
  const safeBaseTop = Math.max(0.45, baseTopGear || 0.85);
  const safeActiveTop = Math.max(0.45, activeTopGear || safeBaseTop);
  const fdRatioScale = Math.max(2.0, baseFinalDrive) / Math.max(2.0, activeFinalDrive);
  const gearRatioScale = safeBaseTop / safeActiveTop;
  const aeroCeilingSpeed = Math.min(485, baseHeadlineSpeed * 1.12);
  return Number(
    Math.min(
      aeroCeilingSpeed,
      Math.max(120, baseHeadlineSpeed * (0.65 + 0.35 * fdRatioScale * gearRatioScale))
    ).toFixed(1)
  );
}

/**
 * Computes 0-97 km/h and 0-161 km/h acceleration times (seconds) dynamically
 * responding to Final Drive and lower forward gear ratios while preserving
 * baseline times when ratios match baseTune.gearing.
 */
export function computeGearingAdjustedAccel(
  powerHp: number,
  weightKg: number,
  drivetrain: Drivetrain,
  baseFinalDrive: number,
  activeFinalDrive: number,
  baseGears: number[],
  activeGears: number[]
): { accel0_100: number; accel0_160: number } {
  const pwr = powerHp / Math.max(weightKg, 500);
  const awdBonus = drivetrain === 'AWD' ? 0.35 : 0;
  const raw0_100 = 12.5 / (pwr * 14 + awdBonus * 4);

  const safeBaseFd = Math.max(2.0, baseFinalDrive);
  const safeActiveFd = Math.max(2.0, activeFinalDrive);
  const b1 = Math.max(0.48, baseGears[0] ?? 2.89);
  const b2 = Math.max(0.48, baseGears[1] ?? 1.99);
  const b3 = Math.max(0.48, baseGears[2] ?? b2 * 0.78);
  const c1 = Math.max(0.48, activeGears[0] ?? b1);
  const c2 = Math.max(0.48, activeGears[1] ?? b2);
  const c3 = Math.max(0.48, activeGears[2] ?? b3);

  const fdScale = safeActiveFd / safeBaseFd;
  const lowGearScale = (c1 * 0.55 + c2 * 0.45) / (b1 * 0.55 + b2 * 0.45);
  const midGearScale =
    (c1 * 0.25 + c2 * 0.4 + c3 * 0.35) / (b1 * 0.25 + b2 * 0.4 + b3 * 0.35);

  const launchFactor = Math.max(
    0.82,
    Math.min(1.32, Math.pow(1 / Math.max(0.4, fdScale * lowGearScale), 0.32))
  );
  const midFactor = Math.max(
    0.8,
    Math.min(1.35, Math.pow(1 / Math.max(0.4, fdScale * midGearScale), 0.36))
  );

  const accel0_100 = Math.max(1.8, Number((raw0_100 * launchFactor).toFixed(2)));
  const accel0_160 = Math.max(3.8, Number((raw0_100 * 2.22 * midFactor).toFixed(2)));
  return { accel0_100, accel0_160 };
}


