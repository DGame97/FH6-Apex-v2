import { Car, FH6_CLASS_PI_CAPS, PIClass } from '../data/cars';
import {
  autoBuildToTargetClass,
  BuildPhilosophy,
  computeConfiguredCar,
  DEFAULT_INSTALLED_BUILD_CONFIG,
  Discipline,
  InstalledBuildConfig,
  resolveActiveAspirationCategory,
} from './tuningCalculations';
import { FH6_MASTER_CATEGORIES, getVisibleSubCategories } from './upgradeCatalog';

export interface AutoBuildOptimizerOptions {
  /** Maximum number of full build evaluations across all starting points. */
  maxEvaluations?: number;
  /** Maximum coordinate-improvement sweeps per starting point. */
  maxPasses?: number;
}

export interface AutoBuildOptimizationResult {
  config: InstalledBuildConfig;
  targetClass: PIClass;
  targetCap: number;
  calculatedPi: number;
  calculatedClass: PIClass;
  /** True when the calculated PI does not exceed the requested class ceiling. */
  withinTarget: boolean;
  /** True when the result is in the requested class, not merely a lower class. */
  inTargetClass: boolean;
  /** Positive means unused PI remains; negative means the target could not be met. */
  remainingPi: number;
  evaluatedCandidates: number;
  completedPasses: number;
}

interface Candidate {
  config: InstalledBuildConfig;
  pi: number;
  piClass: PIClass;
  quality: number;
  cost: number;
  key: string;
}

const ENGINE_PART_KEYS = [
  'intake',
  'intakeManifold',
  'fuelSystem',
  'ignition',
  'exhaust',
  'camshaft',
  'valves',
  'displacement',
  'pistons',
  'inductionUpgrade',
  'intercooler',
  'oilCooling',
  'flywheel',
] as const;

/**
 * Apply one catalog option and clear dependent selections when changing engine
 * or aspiration. This mirrors the Upgrade Advisor's existing reset behaviour
 * and prevents parts from the previous engine remaining selected as ghost parts.
 */
function applyOption(
  car: Car,
  current: InstalledBuildConfig,
  configKey: keyof InstalledBuildConfig,
  optionId: string | number
): InstalledBuildConfig {
  const next = {
    ...current,
    [configKey]: optionId,
  } as InstalledBuildConfig;

  if (configKey === 'engineSwap' && optionId !== current.engineSwap) {
    for (const key of ENGINE_PART_KEYS) {
      (next as unknown as Record<string, unknown>)[key] =
        DEFAULT_INSTALLED_BUILD_CONFIG[key];
    }
    next.aspirationSwap = 'stock';
  } else if (configKey === 'aspirationSwap' && optionId !== current.aspirationSwap) {
    next.inductionUpgrade = 'stock';
    next.intakeManifold = 'stock';
  } else if (configKey === 'inductionUpgrade') {
    const activeAspiration = resolveActiveAspirationCategory(
      car,
      next.engineSwap,
      next.aspirationSwap
    );
    if (activeAspiration === 'na') {
      next.intakeManifold =
        optionId === 'race-manifold'
          ? 'race'
          : optionId === 'sport-manifold'
          ? 'sport'
          : optionId === 'street-manifold'
          ? 'street'
          : 'stock';
    } else {
      next.intakeManifold = 'stock';
    }
  }

  return next;
}

/** A small discipline-aware tie-breaker, used only when PI is identical. */
function scoreBuildQuality(car: Car, configuredCar: Car, discipline: Discipline): number {
  const powerToWeight = configuredCar.powerHp / Math.max(450, configuredCar.weightKg);
  const latG60 = configuredCar.latG60 ?? car.latG60 ?? 0;
  const latG120 = configuredCar.latG120 ?? car.latG120 ?? 0;
  const topSpeed = configuredCar.topSpeedKmh ?? car.topSpeedKmh ?? 0;
  const awdBonus = configuredCar.drivetrain === 'AWD' ? 1 : 0;
  const rwdBonus = configuredCar.drivetrain === 'RWD' ? 1 : 0;

  switch (discipline) {
    case 'drag':
      return powerToWeight * 100 + awdBonus * 2 + topSpeed * 0.005;
    case 'drift':
      return powerToWeight * 70 + rwdBonus * 2 + latG60 * 3;
    case 'rally':
    case 'offroad':
      return powerToWeight * 35 + latG60 * 25 + latG120 * 15 + awdBonus * 2;
    case 'touge':
      return latG60 * 35 + latG120 * 25 + powerToWeight * 30;
    case 'street':
      return powerToWeight * 50 + topSpeed * 0.04 + latG120 * 15;
    case 'circuit':
    default:
      return latG120 * 35 + powerToWeight * 35 + topSpeed * 0.01;
  }
}

/**
 * Prefer the closest valid PI to the requested cap. While a starting build is
 * over-cap, prefer progressively lower PI until it becomes legal. Once a valid
 * build is found, never replace it with an over-cap candidate.
 */
function compareCandidates(
  a: Candidate,
  b: Candidate,
  cap: number,
  targetClass: PIClass
): number {
  const aValid = a.pi <= cap;
  const bValid = b.pi <= cap;

  if (aValid !== bValid) return aValid ? 1 : -1;
  if (aValid && bValid && (a.piClass === targetClass) !== (b.piClass === targetClass)) {
    return a.piClass === targetClass ? 1 : -1;
  }
  if (a.pi !== b.pi) return aValid ? a.pi - b.pi : b.pi - a.pi;
  if (Math.abs(a.quality - b.quality) > 0.000001) return a.quality - b.quality;
  if (a.cost !== b.cost) return b.cost - a.cost;
  return 0;
}

function configKey(config: InstalledBuildConfig): string {
  return JSON.stringify(config);
}

/**
 * Builds an upgrade configuration using a bounded, deterministic coordinate
 * search. Every trial is evaluated by computeConfiguredCar; catalog PI deltas
 * are display estimates only and are never trusted for cap decisions.
 *
 * The search starts from both the existing recommendation and a stock build,
 * so it can repair an over-cap recommendation without losing the option to
 * find a better result from stock. It returns the best candidate found within
 * the evaluation budget, not a proof of global optimality.
 */
export function optimizeAutoBuildToTargetClass(
  car: Car,
  targetClass: PIClass,
  philosophy: BuildPhilosophy = 'purist',
  discipline: Discipline = 'circuit',
  options: AutoBuildOptimizerOptions = {}
): AutoBuildOptimizationResult {
  const targetCap = FH6_CLASS_PI_CAPS[targetClass] ?? 700;
  const maxEvaluations = Math.max(100, options.maxEvaluations ?? 1200);
  const maxPasses = Math.max(1, options.maxPasses ?? 3);
  const perStartBudget = Math.ceil(maxEvaluations / 2);
  const cache = new Map<string, Candidate>();
  let evaluatedCandidates = 0;
  let completedPasses = 0;

  const evaluate = (config: InstalledBuildConfig): Candidate => {
    const key = configKey(config);
    const cached = cache.get(key);
    if (cached) return cached;

    const { configuredCar, breakdown } = computeConfiguredCar(car, config);
    const candidate: Candidate = {
      config,
      pi: breakdown.upgradedPiNumber,
      piClass: configuredCar.piClass,
      quality: scoreBuildQuality(car, configuredCar, discipline),
      cost: breakdown.totalCreditCost,
      key,
    };
    cache.set(key, candidate);
    evaluatedCandidates += 1;
    return candidate;
  };

  const seeds = [
    autoBuildToTargetClass(car, targetClass, philosophy, discipline),
    { ...DEFAULT_INSTALLED_BUILD_CONFIG },
  ];

  let best: Candidate | undefined;

  for (const seed of seeds) {
    const startEvaluationCount = evaluatedCandidates;
    let current = evaluate({ ...DEFAULT_INSTALLED_BUILD_CONFIG, ...seed });
    if (!best || compareCandidates(current, best, targetCap, targetClass) > 0) best = current;

    for (let pass = 0; pass < maxPasses; pass += 1) {
      if (evaluatedCandidates - startEvaluationCount >= perStartBudget) break;
      completedPasses += 1;
      let changedThisPass = false;

      for (const master of FH6_MASTER_CATEGORIES) {
        const subCategories = getVisibleSubCategories(master.id, car, current.config);

        for (const subCategory of subCategories) {
          if (evaluatedCandidates - startEvaluationCount >= perStartBudget) break;

          const optionsForCategory = subCategory.getOptions(car, current.config);
          let categoryBest = current;

          for (const option of optionsForCategory) {
            if (option.id === current.config[subCategory.configKey]) continue;
            if (evaluatedCandidates - startEvaluationCount >= perStartBudget) break;

            const nextConfig = applyOption(
              car,
              current.config,
              subCategory.configKey,
              option.id
            );
            const candidate = evaluate(nextConfig);

            if (compareCandidates(candidate, categoryBest, targetCap, targetClass) > 0) {
              categoryBest = candidate;
            }
            if (!best || compareCandidates(candidate, best, targetCap, targetClass) > 0) {
              best = candidate;
            }
            if (best.pi === targetCap) break;
          }

          if (categoryBest.key !== current.key) {
            current = categoryBest;
            changedThisPass = true;
            if (!best || compareCandidates(current, best, targetCap, targetClass) > 0) {
              best = current;
            }
          }
          if (best?.pi === targetCap) break;
        }
        if (evaluatedCandidates - startEvaluationCount >= perStartBudget || best?.pi === targetCap) {
          break;
        }
      }

      if (!changedThisPass || best?.pi === targetCap) break;
    }

    if (best?.pi === targetCap) break;
  }

  // At least the seed configurations are evaluated, so best is always set.
  const finalCandidate = best!;
  return {
    config: finalCandidate.config,
    targetClass,
    targetCap,
    calculatedPi: finalCandidate.pi,
    calculatedClass: finalCandidate.piClass,
    withinTarget: finalCandidate.pi <= targetCap,
    inTargetClass: finalCandidate.piClass === targetClass,
    remainingPi: targetCap - finalCandidate.pi,
    evaluatedCandidates,
    completedPasses,
  };
}
