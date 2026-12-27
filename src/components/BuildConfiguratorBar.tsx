import React from 'react';
import { Car, lookupEngineSwapSpec } from '../data/cars';
import {
  InstalledBuildConfig,
  DrivetrainSwapOption,
  AspirationSwapOption,
  InductionUpgradeOption,
  WeightReductionTier,
  ConfiguredCarBreakdown,
  DEFAULT_INSTALLED_BUILD_CONFIG,
  resolveEngineAspirationOptions,
  resolveActiveAspirationCategory,
} from '../utils/tuningCalculations';
import {
  Wrench,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Zap,
  Scale,
  Cpu,
  GitBranch,
  Flame,
  Lock,
} from 'lucide-react';

interface BuildConfiguratorBarProps {
  stockCar: Car;
  configuredCar: Car;
  buildConfig: InstalledBuildConfig;
  breakdown: ConfiguredCarBreakdown;
  onChangeConfig: (next: InstalledBuildConfig) => void;
  onSelectTougeDiscipline?: () => void;
  activeDiscipline?: string;
  theme?: 'light' | 'dark';
}

const NA_MANIFOLD_OPTIONS: Array<{
  id: InductionUpgradeOption;
  label: string;
  shortTag: string;
}> = [
  {
    id: 'stock',
    label: 'Stock Manifold',
    shortTag: '0% HP · 0 kg · Factory Intake Runner',
  },
  {
    id: 'street-manifold',
    label: 'Street Manifold (+3% HP)',
    shortTag: '+3% HP · -1 kg · Street Plenum',
  },
  {
    id: 'sport-manifold',
    label: 'Sport Manifold (+6% HP, -3 kg)',
    shortTag: '+6% HP · -3 kg · High-Flow Throttle Body',
  },
  {
    id: 'race-manifold',
    label: 'Race Intake Manifold & Throttle Body (+11% HP, -6 kg — #3 NA Priority)',
    shortTag: '+11% HP · -6 kg · Mandatory #3 NA Engine Upgrade',
  },
];

const TURBO_UPGRADE_OPTIONS: Array<{
  id: InductionUpgradeOption;
  label: string;
  shortTag: string;
}> = [
  {
    id: 'stock',
    label: 'Stock Turbocharger',
    shortTag: '0% HP · Factory Boost Pressure',
  },
  {
    id: 'street-turbo',
    label: 'Street Turbo (+7% HP)',
    shortTag: '+7% HP · -1 kg · Mild Boost Increase',
  },
  {
    id: 'sport-turbo',
    label: 'Sport Turbo (+14% HP)',
    shortTag: '+14% HP · -2 kg · Upgraded Impeller',
  },
  {
    id: 'race-turbo',
    label: 'Race Turbo / Twin-Turbo (+26% HP — Meta: Saves 8–12 PI via lag)',
    shortTag: '+26% HP · -4 kg · Meta Choice (Saves 8–12 PI vs Anti-Lag!)',
  },
  {
    id: 'race-antilag-turbo',
    label: 'Race Anti-Lag Turbo (+28% HP — Warning: Costs +8–12 extra PI!)',
    shortTag: '+28% HP · -3 kg · Warning: Heavy +8–12 PI Penalty!',
  },
];

const SUPERCHARGER_UPGRADE_OPTIONS: Array<{
  id: InductionUpgradeOption;
  label: string;
  shortTag: string;
}> = [
  {
    id: 'stock',
    label: 'Stock Supercharger',
    shortTag: '0% HP · Baseline Pulley Ratio',
  },
  {
    id: 'street-supercharger',
    label: 'Street Supercharger (+6% HP)',
    shortTag: '+6% HP · -1 kg · Street Pulley Upgrade',
  },
  {
    id: 'sport-supercharger',
    label: 'Sport Supercharger (+12% HP)',
    shortTag: '+12% HP · -2 kg · High-Flow Rotor Pack',
  },
  {
    id: 'race-supercharger',
    label: 'Race Supercharger (+24% HP — Max High-RPM Centri Boost)',
    shortTag: '+24% HP · -4 kg · Max High-RPM Boost Above PI Shift Point',
  },
];

const WEIGHT_REDUCTION_OPTIONS: Array<{
  id: WeightReductionTier;
  label: string;
  pctLabel: string;
}> = [
  { id: 'stock', label: 'Stock (0%)', pctLabel: '0%' },
  { id: 'street', label: 'Street (-5%)', pctLabel: '-5%' },
  { id: 'sport', label: 'Sport (-10%)', pctLabel: '-10%' },
  { id: 'race', label: 'Race (-17%)', pctLabel: '-17%' },
];

export const BuildConfiguratorBar: React.FC<BuildConfiguratorBarProps> = ({
  stockCar,
  configuredCar,
  buildConfig,
  breakdown,
  onChangeConfig,
  onSelectTougeDiscipline,
  activeDiscipline,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  // 1. Strict Per-Car Engine Swaps (NEVER append generic fallback engines!)
  const engineOptions = React.useMemo(() => {
    const raw = stockCar.availableEngines?.length
      ? stockCar.availableEngines
      : ['Stock Engine'];
    const set = new Set<string>(['Stock Engine']);
    raw.forEach((e) => {
      if (e && e !== 'Stock Engine') set.add(e);
    });
    return Array.from(set);
  }, [stockCar.availableEngines]);

  // 2. Per-Engine Aspiration Swaps
  const aspirationMeta = React.useMemo(
    () => resolveEngineAspirationOptions(stockCar, buildConfig.engineSwap),
    [stockCar, buildConfig.engineSwap]
  );

  // 3. Dynamic Slot 4 Induction / Manifold Options based on Active Aspiration Category
  const activeAspCat = breakdown.activeAspirationCategory;
  const slot4Header =
    activeAspCat === 'na'
      ? '4. NA INTAKE MANIFOLD / THROTTLE BODY'
      : activeAspCat === 'turbo'
      ? '4. ENGINE -> TURBO / TWIN-TURBO UPGRADE'
      : '4. ENGINE -> SUPERCHARGER UPGRADE';

  const slot4Options =
    activeAspCat === 'na'
      ? NA_MANIFOLD_OPTIONS
      : activeAspCat === 'turbo'
      ? TURBO_UPGRADE_OPTIONS
      : SUPERCHARGER_UPGRADE_OPTIONS;

  const currentSlot4Selection = slot4Options.some(
    (o) => o.id === buildConfig.inductionUpgrade
  )
    ? buildConfig.inductionUpgrade
    : 'stock';

  // Supported Drivetrain Swaps
  const supportedDrivetrains = stockCar.availableDrivetrains || ['Stock', 'AWD'];
  const canSwapAwd =
    stockCar.drivetrain !== 'AWD' && supportedDrivetrains.includes('AWD');
  const canSwapRwd =
    stockCar.drivetrain !== 'RWD' && supportedDrivetrains.includes('RWD');

  const hasActiveModifications =
    buildConfig.drivetrainSwap !== 'stock' ||
    buildConfig.engineSwap !== 'Stock Engine' ||
    buildConfig.aspirationSwap !== 'stock' ||
    buildConfig.inductionUpgrade !== 'stock' ||
    buildConfig.weightReduction !== 'stock' ||
    buildConfig.tameTailHappyRwd ||
    buildConfig.customDrivetrainWeightDeltaKg !== null;

  const handleDrivetrainChange = (nextSwap: DrivetrainSwapOption) => {
    onChangeConfig({
      ...buildConfig,
      drivetrainSwap: nextSwap,
      customDrivetrainWeightDeltaKg: null,
      tameTailHappyRwd: nextSwap === 'AWD' ? false : buildConfig.tameTailHappyRwd,
    });
  };

  const handleEngineSwapChange = (nextEngine: string) => {
    const nextAspMeta = resolveEngineAspirationOptions(stockCar, nextEngine);
    const isCurrentAspStillValid =
      !nextAspMeta.isLocked &&
      nextAspMeta.options.some((o) => o.id === buildConfig.aspirationSwap);
    const nextAspiration: AspirationSwapOption = isCurrentAspStillValid
      ? buildConfig.aspirationSwap
      : 'stock';

    const nextCat = resolveActiveAspirationCategory(
      stockCar,
      nextEngine,
      nextAspiration
    );
    const nextInduction: InductionUpgradeOption =
      nextCat === activeAspCat ? buildConfig.inductionUpgrade : 'stock';

    onChangeConfig({
      ...buildConfig,
      engineSwap: nextEngine,
      aspirationSwap: nextAspiration,
      inductionUpgrade: nextInduction,
    });
  };

  const handleAspirationSwapChange = (nextAsp: AspirationSwapOption) => {
    const nextCat = resolveActiveAspirationCategory(
      stockCar,
      buildConfig.engineSwap,
      nextAsp
    );
    const nextInduction: InductionUpgradeOption =
      nextCat === activeAspCat ? buildConfig.inductionUpgrade : 'stock';

    onChangeConfig({
      ...buildConfig,
      aspirationSwap: nextAsp,
      inductionUpgrade: nextInduction,
    });
  };

  const handleResetAll = () => {
    onChangeConfig({ ...DEFAULT_INSTALLED_BUILD_CONFIG });
  };

  const isSwappedDrivetrain = breakdown.effectiveDrivetrain !== stockCar.drivetrain;

  return (
    <div
      data-testid="build-configurator-bar"
      className={`fh6-glass border rounded-none p-4 shadow-xl space-y-4 ${
        isLight ? 'border-zinc-300 text-[#18181B]' : 'border-white/15 text-white'
      }`}
    >
      {/* Top Header Strip */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b ${
          isLight ? 'border-zinc-200' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="p-2 rounded-none bg-[#D4FF00] text-black shrink-0 border border-black/15">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className={`text-sm sm:text-base font-display font-black italic uppercase tracking-wider ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                Active Build Conversions &amp; Upgrades
              </h2>
              <span className="px-2 py-0.5 rounded-none text-[10px] font-mono font-black bg-[#FF006E] text-white uppercase tracking-wider">
                5-Slot Sync · Upgrade Shop ↔ Tuner
              </span>
            </div>
            <p className={`text-[11px] mt-0.5 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Per-car Conversions, Engine Swaps, Aspiration &amp; Weight Reduction dynamically recalculate Mass (kg), Front Balance (%F), Dyno Power, and all 9 Tuning Modules.
            </p>
          </div>
        </div>

        {hasActiveModifications && (
          <button
            type="button"
            onClick={handleResetAll}
            className={`px-3 py-1.5 rounded-none border text-xs font-mono font-bold uppercase flex items-center gap-1.5 self-start sm:self-center transition-colors cursor-pointer ${
              isLight
                ? 'bg-[#F4F5F7] hover:bg-[#18181B] text-[#18181B] hover:text-white border-zinc-300'
                : 'bg-zinc-900 hover:bg-white text-zinc-200 hover:text-black border-white/20'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#FF006E]" />
            Reset Build to Stock
          </button>
        )}
      </div>

      {/* 5 Interactive Conversion & Upgrade Selectors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {/* 1. DRIVETRAIN SWAP */}
        <div
          className={`border rounded-none p-3 flex flex-col justify-between space-y-2.5 ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/60 border-white/15'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5 shrink-0" />
                <span>1. Drivetrain Swap</span>
              </label>
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-none border ${
                  isLight
                    ? 'bg-white text-zinc-700 border-zinc-300'
                    : 'bg-zinc-900 text-zinc-300 border-white/10'
                }`}
              >
                Stock: {stockCar.drivetrain}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'stock', label: `Stock (${stockCar.drivetrain})`, enabled: true },
                  { id: 'AWD', label: 'AWD Swap', enabled: canSwapAwd },
                  { id: 'RWD', label: 'RWD Swap', enabled: canSwapRwd },
                ] as Array<{
                  id: DrivetrainSwapOption;
                  label: string;
                  enabled: boolean;
                }>
              ).map((opt) => {
                const active = buildConfig.drivetrainSwap === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!opt.enabled}
                    onClick={() => opt.enabled && handleDrivetrainChange(opt.id)}
                    className={`py-2 px-1.5 rounded-none text-[10px] font-mono font-bold border-b-[3px] transition-all ${
                      active
                        ? 'bg-white text-black border-[#D4FF00] shadow-sm cursor-pointer ring-1 ring-black/15'
                        : opt.enabled
                        ? isLight
                          ? 'bg-zinc-200/80 border border-zinc-300 border-b-transparent text-[#18181B] hover:bg-white cursor-pointer'
                          : 'bg-zinc-900 border border-white/10 border-b-transparent text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer'
                        : isLight
                        ? 'bg-zinc-100 border border-zinc-200 border-b-transparent text-zinc-400 cursor-not-allowed opacity-65'
                        : 'bg-zinc-950 border border-white/10 border-b-transparent text-zinc-500 cursor-not-allowed opacity-60'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Swap Weight & Balance Delta + ± kg Fine-Tune Input */}
          <div
            className={`pt-2 border-t flex items-center justify-between gap-1.5 text-[10px] font-mono ${
              isLight ? 'border-zinc-300' : 'border-white/10'
            }`}
          >
            <div className={`truncate tabular-nums ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
              {isSwappedDrivetrain ? (
                <span className={`font-bold ${isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'}`}>
                  {breakdown.effectiveDrivetrain}:{' '}
                  {breakdown.drivetrainDeltaKg >= 0
                    ? `+${breakdown.drivetrainDeltaKg}`
                    : breakdown.drivetrainDeltaKg}{' '}
                  kg,{' '}
                  {breakdown.drivetrainFrontDeltaPct >= 0
                    ? `+${breakdown.drivetrainFrontDeltaPct}%`
                    : `${breakdown.drivetrainFrontDeltaPct}%`}{' '}
                  F
                </span>
              ) : (
                <span className="text-zinc-500">0 kg · Factory {stockCar.drivetrain}</span>
              )}
            </div>

            {isSwappedDrivetrain && (
              <div className="flex items-center gap-1 shrink-0">
                <label
                  htmlFor="drivetrain-delta-kg-input"
                  className="text-[10px] text-zinc-500"
                >
                  ±kg:
                </label>
                <input
                  id="drivetrain-delta-kg-input"
                  aria-label="Fine-Tune Drivetrain Swap Weight Delta (kg)"
                  type="number"
                  step={1}
                  value={breakdown.drivetrainDeltaKg}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onChangeConfig({
                      ...buildConfig,
                      customDrivetrainWeightDeltaKg: isNaN(val) ? 0 : val,
                    });
                  }}
                  className={`w-14 border rounded-none px-1 py-0.5 text-base sm:text-[10px] font-mono text-right focus:outline-none focus:border-[#D4FF00] ${
                    isLight
                      ? 'bg-white border-zinc-300 text-[#18181B]'
                      : 'bg-zinc-900 border-white/20 text-white'
                  }`}
                />
              </div>
            )}
          </div>
        </div>

        {/* 2. ENGINE SWAP */}
        <div
          className={`border rounded-none p-3 flex flex-col justify-between space-y-2.5 ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/60 border-white/15'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="engine-swap-select"
                className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                <span>2. Engine Swap</span>
              </label>
              <span
                className={`text-[10px] font-mono font-bold tabular-nums ${
                  isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
                }`}
              >
                {breakdown.engineDeltaKg === 0
                  ? `${engineOptions.length - 1} Swaps`
                  : `${breakdown.engineDeltaKg > 0 ? '+' : ''}${breakdown.engineDeltaKg} kg`}
              </span>
            </div>

            <select
              id="engine-swap-select"
              data-testid="engine-swap-select"
              aria-label="Installed Engine Swap"
              value={buildConfig.engineSwap}
              onChange={(e) => handleEngineSwapChange(e.target.value)}
              className={`w-full border rounded-none px-2 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-mono focus:outline-none focus:border-[#D4FF00] ${
                isLight
                  ? 'bg-white border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 border-white/20 text-white'
              }`}
            >
              {engineOptions.map((eng) => {
                const spec = lookupEngineSwapSpec(eng, stockCar);
                const optionLabel =
                  eng === 'Stock Engine'
                    ? `Stock Engine (${stockCar.engine})`
                    : `${spec.id} — ${spec.powerHp} hp / ${spec.torqueNm} Nm (${
                        spec.weightDeltaKg >= 0 ? '+' : ''
                      }${spec.weightDeltaKg} kg)`;
                return (
                  <option key={eng} value={eng}>
                    {optionLabel}
                  </option>
                );
              })}
            </select>
          </div>

          <div
            className={`pt-2 border-t text-[10px] font-mono truncate ${
              isLight
                ? 'border-zinc-300 text-zinc-600'
                : 'border-white/10 text-zinc-400'
            }`}
          >
            {breakdown.engineSpec.description}
          </div>
        </div>

        {/* 3. ASPIRATION SWAP */}
        <div
          className={`border rounded-none p-3 flex flex-col justify-between space-y-2.5 ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/60 border-white/15'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="aspiration-swap-select"
                className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>3. Aspiration Swap</span>
              </label>
              {aspirationMeta.isLocked ? (
                <span
                  className={`inline-flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-none border ${
                    isLight
                      ? 'bg-[#18181B] text-[#FACC15] border-black'
                      : 'bg-zinc-900 text-[#FACC15] border-[#FACC15]/30'
                  }`}
                >
                  <Lock className="w-2.5 h-2.5" />
                  LOCKED
                </span>
              ) : (
                <span
                  className={`text-[10px] font-mono font-semibold tabular-nums ${
                    isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'
                  }`}
                >
                  {breakdown.aspirationDeltaKg > 0
                    ? `+${breakdown.aspirationDeltaKg} kg, +${breakdown.aspirationFrontDeltaPct}% F`
                    : 'Conversions'}
                </span>
              )}
            </div>

            <select
              id="aspiration-swap-select"
              data-testid="aspiration-swap-select"
              aria-label="Installed Aspiration Swap"
              disabled={aspirationMeta.isLocked}
              value={aspirationMeta.isLocked ? 'stock' : buildConfig.aspirationSwap}
              onChange={(e) =>
                handleAspirationSwapChange(e.target.value as AspirationSwapOption)
              }
              className={`w-full border rounded-none px-2 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-mono focus:outline-none ${
                aspirationMeta.isLocked
                  ? isLight
                    ? 'bg-zinc-200 border-zinc-300 text-zinc-500 cursor-not-allowed'
                    : 'bg-zinc-950 border-white/10 text-zinc-400 cursor-not-allowed'
                  : isLight
                  ? 'bg-white border-zinc-300 text-[#18181B] focus:border-[#D4FF00]'
                  : 'bg-zinc-900 border-white/20 text-white focus:border-[#D4FF00]'
              }`}
            >
              {aspirationMeta.options.map((asp) => (
                <option key={asp.id} value={asp.id}>
                  {asp.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className={`pt-2 border-t text-[10px] font-mono truncate ${
              isLight
                ? 'border-zinc-300 text-zinc-600'
                : 'border-white/10 text-zinc-300'
            }`}
          >
            {aspirationMeta.isLocked
              ? 'Factory Twin-Turbo / Turbo (No Conversion)'
              : aspirationMeta.options.find((a) => a.id === buildConfig.aspirationSwap)
                  ?.shortTag || '0 kg · Factory Aspiration'}
          </div>
        </div>

        {/* 4. DYNAMIC ENGINE INDUCTION / MANIFOLD UPGRADE */}
        <div
          data-testid="slot-4-induction-box"
          className={`border rounded-none p-3 flex flex-col justify-between space-y-2.5 ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-400'
              : 'bg-black/60 border-[#D4FF00]/40'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5 gap-1">
              <label
                htmlFor="induction-upgrade-select"
                data-testid="slot-4-induction-header"
                className={`text-[10px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 truncate ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
                title={slot4Header}
              >
                <Flame className="w-3.5 h-3.5 shrink-0 text-[#FF006E]" />
                <span className="truncate">{slot4Header}</span>
              </label>
            </div>

            <select
              id="induction-upgrade-select"
              data-testid="induction-upgrade-select"
              aria-label={slot4Header}
              value={currentSlot4Selection}
              onChange={(e) =>
                onChangeConfig({
                  ...buildConfig,
                  inductionUpgrade: e.target.value as InductionUpgradeOption,
                })
              }
              className={`w-full border rounded-none px-2 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-mono focus:outline-none focus:border-[#D4FF00] ${
                isLight
                  ? 'bg-white border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 border-white/20 text-white'
              }`}
            >
              {slot4Options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className={`pt-2 border-t text-[10px] font-mono truncate ${
              isLight
                ? 'border-zinc-300 text-[#18181B] font-semibold'
                : 'border-white/10 text-[#FACC15]'
            }`}
          >
            {slot4Options.find((o) => o.id === currentSlot4Selection)?.shortTag}
          </div>
        </div>

        {/* 5. WEIGHT REDUCTION TIER SELECTOR */}
        <div
          className={`border rounded-none p-3 flex flex-col justify-between space-y-2.5 ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/60 border-white/15'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>5. Weight Reduction</span>
              </label>
              <span
                className={`text-[10px] font-mono font-bold tabular-nums ${
                  isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
                }`}
              >
                {breakdown.weightReductionDeltaKg < 0
                  ? `${breakdown.weightReductionDeltaKg} kg`
                  : '0%'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
              {WEIGHT_REDUCTION_OPTIONS.map((tier) => {
                const active = buildConfig.weightReduction === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...buildConfig,
                        weightReduction: tier.id,
                      })
                    }
                    className={`py-1.5 px-1 rounded-none text-[10px] font-mono border-b-[3px] transition-all cursor-pointer ${
                      active
                        ? isLight
                          ? 'bg-[#D4FF00] text-black font-black border-black shadow-sm'
                          : 'bg-[#D4FF00] text-black font-black border-white shadow-sm'
                        : isLight
                        ? 'bg-white font-bold border border-zinc-300 border-b-transparent text-[#18181B] hover:bg-zinc-200'
                        : 'bg-zinc-900 font-bold border border-white/10 border-b-transparent text-zinc-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <div>{tier.id === 'stock' ? 'Stock' : tier.id.toUpperCase()}</div>
                    <div className={`text-[9px] ${active ? 'font-black text-black' : 'opacity-85'}`}>
                      {tier.pctLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`pt-2 border-t text-[10px] font-mono truncate ${
              isLight
                ? 'border-zinc-300 text-zinc-600'
                : 'border-white/10 text-zinc-400'
            }`}
          >
            Recalculates Springs &amp; Damping live
          </div>
        </div>
      </div>

      {/* Live Configured Telemetry Summary Strip */}
      <div
        className={`border rounded-none px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono ${
          isLight
            ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B]'
            : 'bg-black/75 border-white/15 text-white'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums">
          <div>
            <span className="text-zinc-500">DRIVETRAIN: </span>
            <span
              className={`font-black ${
                isLight ? 'bg-[#18181B] text-[#D4FF00] px-1.5 py-0.5' : 'text-[#D4FF00]'
              }`}
            >
              {configuredCar.drivetrain}
            </span>
            {isSwappedDrivetrain && (
              <span className={`text-[10px] ml-1 ${isLight ? 'text-zinc-600' : 'text-[#FACC15]'}`}>
                (from {stockCar.drivetrain})
              </span>
            )}
          </div>

          <div>
            <span className="text-zinc-500">WEIGHT: </span>
            <span className="font-black" data-testid="configured-weight-kg">
              {configuredCar.weightKg} kg
            </span>
            {breakdown.totalWeightDeltaKg !== 0 && (
              <span
                className={`ml-1 text-[11px] font-bold ${
                  breakdown.totalWeightDeltaKg < 0
                    ? isLight
                      ? 'text-emerald-700'
                      : 'text-[#D4FF00]'
                    : isLight
                    ? 'text-amber-700'
                    : 'text-[#FACC15]'
                }`}
              >
                ({breakdown.totalWeightDeltaKg > 0 ? '+' : ''}
                {breakdown.totalWeightDeltaKg} kg vs {stockCar.weightKg} kg)
              </span>
            )}
          </div>

          <div>
            <span className="text-zinc-500">BALANCE: </span>
            <span className="font-black" data-testid="configured-front-pct">
              {configuredCar.frontWeightPct}% F / {100 - configuredCar.frontWeightPct}% R
            </span>
            {breakdown.totalFrontDeltaPct !== 0 && (
              <span className={`ml-1 text-[11px] font-bold ${isLight ? 'text-sky-700' : 'text-cyan-400'}`}>
                ({breakdown.totalFrontDeltaPct > 0 ? '+' : ''}
                {breakdown.totalFrontDeltaPct}% F)
              </span>
            )}
          </div>

          <div>
            <span className="text-zinc-500">OUTPUT: </span>
            <span className="font-black text-[#FF006E]">
              {configuredCar.powerHp} hp / {configuredCar.torqueNm} Nm
            </span>
          </div>
        </div>

        <div className={`text-[11px] font-bold ${isLight ? 'text-zinc-700' : 'text-[#FACC15]'}`}>
          {breakdown.powerCurveLabel}
        </div>
      </div>

      {/* HIGH-RPM CENTRI RWD TRACTION WARNING & 1-CLICK "TAME TAIL-HAPPY RWD" TOGGLE */}
      {(breakdown.isCentriRwdWarning ||
        (configuredCar.drivetrain === 'RWD' && buildConfig.tameTailHappyRwd)) && (
        <div
          data-testid="centri-rwd-warning-banner"
          className={`rounded-none p-3.5 border-l-4 border flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-all ${
            buildConfig.tameTailHappyRwd || activeDiscipline === 'touge'
              ? isLight
                ? 'bg-white border-zinc-300 border-l-[#D4FF00] text-[#18181B]'
                : 'bg-zinc-950/95 border-white/15 border-l-[#D4FF00] text-zinc-200'
              : isLight
              ? 'bg-white border-zinc-300 border-l-[#FF006E] text-[#18181B]'
              : 'bg-zinc-950/95 border-white/15 border-l-[#FF006E] text-zinc-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {buildConfig.tameTailHappyRwd || activeDiscipline === 'touge' ? (
              <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${isLight ? 'text-emerald-700' : 'text-[#D4FF00]'}`} />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#FF006E] shrink-0 mt-0.5" />
            )}
            <div className="text-xs font-mono space-y-1">
              <div className="font-extrabold uppercase tracking-wider flex items-center gap-2 flex-wrap">
                <span
                  className={
                    buildConfig.tameTailHappyRwd || activeDiscipline === 'touge'
                      ? isLight
                        ? 'text-emerald-700'
                        : 'text-[#D4FF00]'
                      : 'text-[#FF006E]'
                  }
                >
                  High-RPM Centri RWD Traction Warning ({configuredCar.powerHp} hp RWD + Centrifugal SC)
                </span>
                {(buildConfig.tameTailHappyRwd || activeDiscipline === 'touge') && (
                  <span className="px-2 py-0.5 rounded-none bg-[#D4FF00] text-black font-black text-[10px]">
                    TOUGE / TAME RWD SPEC ACTIVE
                  </span>
                )}
              </div>
              <p className={`leading-relaxed font-sans ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                Centrifugal Superchargers surge aggressively above 5,500 RPM while Gears 2–6 are tightly spaced—which can trigger mid-corner wheelspin and off-throttle snap oversteer on a 100% locked RWD Diff and 65.0 Rear ARB. Enable{' '}
                <strong className={isLight ? 'text-black' : 'text-white'}>&ldquo;Tame Tail-Happy RWD&rdquo;</strong> to lock in{' '}
                <span className={`font-bold ${isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'}`}>
                  62% Accel / 15% Decel Diff · 18.0F / 38.0R ARBs · -0.2° Rear Toe
                </span>
                !
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChangeConfig({
                  ...buildConfig,
                  tameTailHappyRwd: !buildConfig.tameTailHappyRwd,
                })
              }
              className={`px-3.5 py-2 rounded-none text-xs font-mono font-black uppercase border transition-all flex items-center gap-1.5 cursor-pointer ${
                buildConfig.tameTailHappyRwd
                  ? 'bg-[#D4FF00] text-black border-black shadow-md'
                  : 'bg-[#FF006E] hover:bg-[#e00060] text-white border-white shadow-md'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              {buildConfig.tameTailHappyRwd
                ? 'Tame Tail-Happy RWD: ENABLED'
                : 'Tame Tail-Happy RWD (1-Click Fix)'}
            </button>

            {onSelectTougeDiscipline && activeDiscipline !== 'touge' && (
              <button
                type="button"
                onClick={onSelectTougeDiscipline}
                className={`px-3 py-2 rounded-none text-xs font-mono font-bold uppercase border cursor-pointer ${
                  isLight
                    ? 'bg-[#F4F5F7] hover:bg-[#18181B] hover:text-white text-[#18181B] border-zinc-300'
                    : 'bg-zinc-900 hover:bg-white hover:text-black text-zinc-200 border-white/20'
                }`}
              >
                Switch to Touge / Street Profile
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
