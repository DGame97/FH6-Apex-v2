import React, { useState, useMemo } from 'react';
import { useInputMode } from '../hooks/useInputMode';
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Flame,
  ShieldCheck,
  Gauge,
  Scale,
  ArrowRight,
  Compass,
  Sliders,
  Lock,
  Unlock,
  RotateCcw,
  ShoppingCart,
  Activity,
  BarChart3,
  Zap,
  Disc,
  Settings2,
  Wind,
  Layers,
  X,
} from 'lucide-react';
import { Car, PIClass, FH6_CLASS_PI_CAPS } from '../data/cars';
import {
  Discipline,
  DISCIPLINES,
  BuildPhilosophy,
  getUpgradeRules,
  FORZAFIRE_ENGINE_PRIORITY_11_STEPS,
  InstalledBuildConfig,
  DEFAULT_INSTALLED_BUILD_CONFIG,
  computeConfiguredCar,
  autoBuildToTargetClass,
} from '../utils/tuningCalculations';
import {
  MasterCategoryId,
  FH6_MASTER_CATEGORIES,
  getVisibleSubCategories,
  generateDynoCurves,
  UpgradePartOption,
} from '../utils/upgradeCatalog';
import { ForzaPiBadge } from './ForzaPiBadge';

interface UpgradeAdvisorProps {
  car: Car;
  allCars?: Car[];
  onSelectCar?: (c: Car) => void;
  discipline: Discipline;
  onSelectDiscipline?: (d: Discipline) => void;
  onChangeDiscipline?: (d: Discipline) => void;
  philosophy?: BuildPhilosophy;
  buildPhilosophy?: BuildPhilosophy;
  onSelectPhilosophy?: (p: BuildPhilosophy) => void;
  onChangePhilosophy?: (p: BuildPhilosophy) => void;
  buildConfig: InstalledBuildConfig;
  onChangeBuildConfig: (next: InstalledBuildConfig) => void;
  onNavigateToTune?: () => void;
  onNavigateToTuner?: () => void;
  theme?: 'light' | 'dark';
}

const TARGET_CLASSES: PIClass[] = ['D', 'C', 'B', 'A', 'S1', 'S2', 'R'];

const TIER_BADGE_STYLES: Record<UpgradePartOption['tierLabel'], string> = {
  STOCK: 'bg-white/10 text-zinc-300 border-white/20',
  STREET: 'bg-[#2B9FD9]/20 text-[#38bdf8] border-[#2B9FD9]/40',
  SPORT: 'bg-[#E5A910]/20 text-[#facc15] border-[#E5A910]/40',
  RACE: 'bg-[#FF0055]/20 text-[#ff4d88] border-[#FF0055]/50',
  RALLY: 'bg-[#E86510]/20 text-[#fb923c] border-[#E86510]/50',
  OFFROAD: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  DRIFT: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  CONVERSION: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
};

const MASTER_ICONS: Record<MasterCategoryId, React.ReactNode> = {
  engine: <Zap className="w-5 h-5" />,
  platform: <Sliders className="w-5 h-5" />,
  drivetrain: <Settings2 className="w-5 h-5" />,
  tires: <Disc className="w-5 h-5" />,
  aero: <Wind className="w-5 h-5" />,
  conversions: <Layers className="w-5 h-5" />,
};

export const UpgradeAdvisor: React.FC<UpgradeAdvisorProps> = ({
  car,
  discipline,
  onSelectDiscipline,
  onChangeDiscipline,
  philosophy: philosophyProp,
  buildPhilosophy,
  onSelectPhilosophy: onSelectPhilosophyProp,
  onChangePhilosophy,
  buildConfig,
  onChangeBuildConfig,
  onNavigateToTune: onNavigateToTuneProp,
  onNavigateToTuner,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const { isTouch } = useInputMode();
  const philosophy = philosophyProp || buildPhilosophy || 'purist';
  const handleSelectDiscipline = onSelectDiscipline || onChangeDiscipline || (() => {});
  const onSelectPhilosophy = onSelectPhilosophyProp || onChangePhilosophy || (() => {});
  const onNavigateToTune = onNavigateToTuneProp || onNavigateToTuner;

  const { configuredCar, breakdown } = useMemo(
    () => computeConfiguredCar(car, buildConfig),
    [car, buildConfig]
  );

  const [targetClass, setTargetClass] = useState<PIClass>(configuredCar.piClass);
  const [activeMaster, setActiveMaster] = useState<MasterCategoryId>('engine');
  const [activeSubId, setActiveSubId] = useState<string>('exhaust');
  const [inspectorMode, setInspectorMode] = useState<'bars' | 'dyno'>('dyno');
  const [showBuyModal, setShowBuyModal] = useState<boolean>(false);

  // Visible sub-categories for the selected Master Category
  const visibleSubs = useMemo(
    () => getVisibleSubCategories(activeMaster, car, buildConfig),
    [activeMaster, car, buildConfig]
  );

  const currentSub = useMemo(
    () => visibleSubs.find((s) => s.id === activeSubId) || visibleSubs[0],
    [visibleSubs, activeSubId]
  );

  const currentPartOptions = useMemo(
    () => (currentSub ? currentSub.getOptions(car, buildConfig) : []),
    [currentSub, car, buildConfig]
  );

  const handleSelectMaster = (masterId: MasterCategoryId) => {
    setActiveMaster(masterId);
    const subs = getVisibleSubCategories(masterId, car, buildConfig);
    if (subs.length > 0) {
      setActiveSubId(subs[0].id);
    }
  };

  // Count how many non-stock parts are installed in a Master Category
  const getInstalledCountForMaster = (masterId: MasterCategoryId): number => {
    const subs = getVisibleSubCategories(masterId, car, buildConfig);
    let count = 0;
    for (const sub of subs) {
      const val = buildConfig[sub.configKey];
      const defVal = DEFAULT_INSTALLED_BUILD_CONFIG[sub.configKey];
      if (val !== undefined && val !== defVal) {
        count++;
      }
    }
    return count;
  };

  const handleSelectPartOption = (option: UpgradePartOption) => {
    if (!currentSub) return;
    const key = currentSub.configKey;

    const next: InstalledBuildConfig = {
      ...buildConfig,
      [key]: option.id,
      // Clear targetPiOverride when user manually selects individual parts
      targetPiOverride: null,
    };

    // Sync intakeManifold <-> inductionUpgrade for NA builds
    if (key === 'intakeManifold' && breakdown.activeAspirationCategory === 'na') {
      next.inductionUpgrade =
        option.id === 'race'
          ? 'race-manifold'
          : option.id === 'sport'
          ? 'sport-manifold'
          : option.id === 'street'
          ? 'street-manifold'
          : 'stock';
    }
    if (key === 'inductionUpgrade' && breakdown.activeAspirationCategory === 'na') {
      next.intakeManifold =
        option.id === 'race-manifold'
          ? 'race'
          : option.id === 'sport-manifold'
          ? 'sport'
          : option.id === 'street-manifold'
          ? 'street'
          : 'stock';
    }
    // If Engine Swap changes, reset aspirationSwap & inductionUpgrade to valid defaults
    if (key === 'engineSwap') {
      next.aspirationSwap = 'stock';
      next.inductionUpgrade = 'stock';
    }
    if (key === 'aspirationSwap') {
      next.inductionUpgrade = 'stock';
    }
    onChangeBuildConfig(next);
  };

  const handleAutoBuild = (cls: PIClass) => {
    setTargetClass(cls);
    const autoCfg = autoBuildToTargetClass(car, cls, philosophy, discipline);
    onChangeBuildConfig(autoCfg);
  };

  const handleResetStock = () => {
    onChangeBuildConfig(DEFAULT_INSTALLED_BUILD_CONFIG);
    setTargetClass(car.piClass);
  };

  // Dyno curve data for bottom-left SVG Dyno Graph
  const dynoData = useMemo(
    () => generateDynoCurves(car, configuredCar, buildConfig),
    [car, configuredCar, buildConfig]
  );

  const rules = useMemo(
    () => getUpgradeRules(configuredCar, targetClass, discipline, philosophy, buildConfig),
    [configuredCar, targetClass, discipline, philosophy, buildConfig]
  );

  const stockPwrMetric = Number((car.powerHp / Math.max(car.weightKg, 450)).toFixed(3));
  const upgradedPwrMetric = Number(
    (configuredCar.powerHp / Math.max(configuredCar.weightKg, 450)).toFixed(3)
  );
  const stockPwrImperial = Number(
    (car.powerHp / (Math.max(car.weightKg, 450) * 2.20462)).toFixed(2)
  );
  const upgradedPwrImperial = Number(
    (configuredCar.powerHp / (Math.max(configuredCar.weightKg, 450) * 2.20462)).toFixed(2)
  );
  const isFreePiSweetSpot = upgradedPwrImperial >= 0.19 && upgradedPwrImperial <= 0.22;

  // Build SVG polylines for Dyno Graph
  const dynoSvg = useMemo(() => {
    const width = 340;
    const height = 145;
    const padL = 28;
    const padR = 28;
    const padT = 14;
    const padB = 22;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxHp = Math.max(
      300,
      ...dynoData.points.map((p) => Math.max(p.stockHp, p.upgradedHp))
    ) * 1.08;
    const maxTq = Math.max(
      300,
      ...dynoData.points.map((p) => Math.max(p.stockTorqueNm, p.upgradedTorqueNm))
    ) * 1.08;
    const minRpmK = 1.0;
    const maxRpmK = dynoData.maxGraphRpmK;

    const toX = (rpmK: number) =>
      padL + ((rpmK - minRpmK) / Math.max(1, maxRpmK - minRpmK)) * plotW;
    const toYHp = (hp: number) => padT + plotH - (hp / maxHp) * plotH;
    const toYTq = (tq: number) => padT + plotH - (tq / maxTq) * plotH;

    const stockHpPts = dynoData.points
      .filter((p) => p.rpmK <= dynoData.stockRedlineK)
      .map((p) => `${toX(p.rpmK).toFixed(1)},${toYHp(p.stockHp).toFixed(1)}`)
      .join(' ');
    const stockTqPts = dynoData.points
      .filter((p) => p.rpmK <= dynoData.stockRedlineK)
      .map((p) => `${toX(p.rpmK).toFixed(1)},${toYTq(p.stockTorqueNm).toFixed(1)}`)
      .join(' ');
    const upgHpPts = dynoData.points
      .filter((p) => p.rpmK <= dynoData.upgradedRedlineK)
      .map((p) => `${toX(p.rpmK).toFixed(1)},${toYHp(p.upgradedHp).toFixed(1)}`)
      .join(' ');
    const upgTqPts = dynoData.points
      .filter((p) => p.rpmK <= dynoData.upgradedRedlineK)
      .map((p) => `${toX(p.rpmK).toFixed(1)},${toYTq(p.upgradedTorqueNm).toFixed(1)}`)
      .join(' ');

    const redlineX = toX(dynoData.upgradedRedlineK);
    const stockRedlineX = toX(dynoData.stockRedlineK);

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      stockHpPts,
      stockTqPts,
      upgHpPts,
      upgTqPts,
      redlineX,
      stockRedlineX,
      maxRpmK,
    };
  }, [dynoData]);

  return (
    <div className="space-y-5">
      {/* TOP UPGRADE SHOP HEADER & AUTO-BUILD BAR */}
      <div
        className={`fh6-glass rounded-none p-4 sm:p-5 border ${
          isLight
            ? 'border-zinc-300 text-[#18181B] shadow-sm'
            : 'border-white/15 text-white'
        }`}
      >
        <div
          className={`flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b ${
            isLight ? 'border-zinc-200' : 'border-white/10'
          }`}
        >
          {/* Active Vehicle + Stock -> Upgraded PI Badge */}
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div
                className={`flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                <span
                  className={
                    isLight
                      ? 'bg-[#D4FF00] text-black px-1.5 py-0.5 font-black'
                      : 'text-[#D4FF00] font-bold'
                  }
                >
                  CUSTOM UPGRADE SHOP
                </span>
                <span>•</span>
                <span className={isLight ? 'text-[#18181B] font-bold' : 'text-white font-bold'}>
                  {car.make}
                </span>
                <span>•</span>
                <span>{configuredCar.layout}</span>
              </div>
              <h2
                className={`text-xl sm:text-2xl font-display font-black italic uppercase tracking-tight truncate mt-0.5 ${
                  isLight ? 'text-[#18181B]' : 'text-[#FACC15]'
                }`}
              >
                {car.year} {car.name}
              </h2>
            </div>

            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-none border shrink-0 ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300'
                  : 'bg-black/60 border-white/15'
              }`}
              data-testid="upgrade-shop-pi-transition"
            >
              <div
                className={`text-[10px] font-mono uppercase ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                STOCK
              </div>
              <ForzaPiBadge pi={car.pi} piClass={car.piClass} size="sm" />
              <ArrowRight className="w-4 h-4 text-[#FF006E]" />
              <div
                className={`text-[10px] font-mono uppercase font-bold ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                BUILD
              </div>
              <ForzaPiBadge
                pi={configuredCar.pi}
                piClass={configuredCar.piClass}
                size="md"
              />
              <span
                className={`ml-1 px-2 py-0.5 rounded-none border font-mono text-xs font-bold ${
                  isLight
                    ? 'bg-[#18181B] border-black text-[#D4FF00]'
                    : 'bg-zinc-900 border-white/15 text-[#D4FF00]'
                }`}
              >
                {configuredCar.drivetrain}
              </span>
            </div>
          </div>

          {/* Right Action Buttons: Buy & Install Modal, Reset, Go to Tuning Garage */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetStock}
              data-testid="upgrade-reset-stock-btn"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-none border text-xs font-display font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-zinc-200 text-[#18181B] border-zinc-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-white/15'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Stock
            </button>

            <button
              type="button"
              onClick={() => setShowBuyModal(true)}
              data-testid="buy-and-install-btn"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#D4FF00] hover:bg-[#c2eb00] text-black font-display font-black italic uppercase tracking-wider text-xs border border-black/15 shadow-[0_0_18px_rgba(212,255,0,0.3)] transition-all cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Buy & Install (CR {breakdown.totalCreditCost.toLocaleString()})
            </button>

            {onNavigateToTune && (
              <button
                type="button"
                onClick={onNavigateToTune}
                data-testid="go-to-tuning-garage-btn"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-[#FF006E] hover:bg-[#e60062] text-white font-display font-black italic uppercase tracking-wider text-xs shadow-[0_0_18px_rgba(255,0,110,0.4)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Sliders className="w-3.5 h-3.5" />
                Tune Active Build ➔
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Auto-Build to Target Class + Philosophy & Discipline */}
        <div className="pt-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Auto-Build to Target Class Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1.5 mr-1 ${
                isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'}`} />
              Auto-Build to Target Class:
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {TARGET_CLASSES.map((cls) => {
                const cap = FH6_CLASS_PI_CAPS[cls];
                const isCurrentBuildClass =
                  configuredCar.pi === `${cls} ${cap}` ||
                  (targetClass === cls && buildConfig.targetPiOverride === `${cls} ${cap}`);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => handleAutoBuild(cls)}
                    data-testid={`autobuild-class-${cls}`}
                    className={`px-2.5 py-1 rounded-none text-xs font-mono font-bold transition-all border cursor-pointer ${
                      isCurrentBuildClass
                        ? 'bg-[#FF006E] text-white border-[#D4FF00] shadow-[0_0_12px_rgba(255,0,110,0.45)]'
                        : isLight
                        ? 'bg-[#F4F5F7] text-[#18181B] border-zinc-300 hover:bg-[#D4FF00] hover:border-black'
                        : 'bg-zinc-950 text-zinc-300 border-white/15 hover:border-[#D4FF00] hover:text-white'
                    }`}
                  >
                    {cls} {cap}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Philosophy & Discipline Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex rounded-none p-0.5 border ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300'
                  : 'bg-zinc-950 border-white/15'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectPhilosophy('purist')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[11px] font-display font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  philosophy === 'purist'
                    ? 'bg-[#D4FF00] text-black font-black'
                    : isLight
                    ? 'text-zinc-600 hover:text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Purist Meta
              </button>
              <button
                type="button"
                onClick={() => onSelectPhilosophy('forzafire')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[11px] font-display font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  philosophy === 'forzafire'
                    ? 'bg-[#FF006E] text-white font-black'
                    : isLight
                    ? 'text-zinc-600 hover:text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                ForzaFire Meta
              </button>
            </div>

            <select
              value={discipline}
              onChange={(e) => handleSelectDiscipline(e.target.value as Discipline)}
              aria-label="Select Build Discipline"
              className={`border rounded-none px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#D4FF00] ${
                isLight
                  ? 'bg-white border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-950 border-white/15 text-white'
              }`}
            >
              {DISCIPLINES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName} ({d.surface})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* MAIN FH6 UPGRADE SHOP WORKSPACE: LEFT (WHITE 3x2 TILES + PERFORMANCE DYNO) | RIGHT (SUB-CATEGORIES & PARTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5 Cols): 6 CRISP WHITE MASTER CATEGORY TILES (3x2) + DESCRIPTION + PERFORMANCE COMPARISON */}
        <div className="lg:col-span-5 space-y-4">
          {/* 3x2 Master Category Tile Grid (Crisp Studio White Tiles) */}
          <div
            className={`fh6-glass rounded-none border overflow-hidden ${
              isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
            }`}
          >
            <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
              <span className="font-display font-black italic uppercase tracking-wider text-sm">
                1. Upgrade Categories
              </span>
              <span className="text-[10px] font-mono font-black uppercase">
                FH6 Custom Shop
              </span>
            </div>

            <div className="p-3">
              <div
                className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                data-testid="master-category-grid"
              >
                {FH6_MASTER_CATEGORIES.map((cat) => {
                  const isSelected = activeMaster === cat.id;
                  const installedCount = getInstalledCountForMaster(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectMaster(cat.id)}
                      data-testid={`master-cat-${cat.id}`}
                      className={`relative flex flex-col justify-between p-3 rounded-none text-left transition-all cursor-pointer min-h-[92px] bg-white text-black ${
                        isSelected
                          ? 'border-[3px] border-[#D4FF00] shadow-[0_0_18px_rgba(212,255,0,0.35)]'
                          : 'border-2 border-zinc-300 hover:border-[#D4FF00] opacity-95 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div
                          className={`p-1.5 rounded-none ${
                            isSelected
                              ? 'bg-[#D4FF00] text-black'
                              : 'bg-zinc-900 text-white'
                          }`}
                        >
                          {MASTER_ICONS[cat.id]}
                        </div>
                        {installedCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-none text-[10px] font-mono font-black bg-zinc-950 text-[#D4FF00]">
                            {installedCount} MOD{installedCount > 1 ? 'S' : ''}
                          </span>
                        )}
                      </div>

                      <div className="mt-2">
                        <div className="text-xs font-display font-black italic uppercase tracking-wide leading-tight text-black">
                          {cat.shortTitle}
                        </div>
                        <div className="text-[10px] mt-0.5 line-clamp-1 text-zinc-600 font-medium">
                          {cat.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Part / Slot Acid Lime Header & Description Box */}
          {currentSub && (
            <div
              className={`fh6-glass rounded-none border overflow-hidden ${
                isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
              }`}
            >
              <div className="bg-[#D4FF00] text-black px-3.5 py-1.5 flex items-center justify-between">
                <span className="font-display font-black italic uppercase tracking-wider text-sm">
                  {currentSub.title}
                </span>
                <span className="font-mono text-[10px] font-black uppercase">
                  ACTIVE SLOT
                </span>
              </div>
              <div
                className={`p-3 text-xs leading-relaxed ${
                  isLight
                    ? 'bg-white text-zinc-700'
                    : 'bg-zinc-950/90 text-zinc-200'
                }`}
              >
                {currentSub.description}
              </div>
            </div>
          )}

          {/* BOTTOM-LEFT FORZA PERFORMANCE COMPARISON BOX (Ratings + Split PI + Dark Dyno Chart) */}
          <div
            className={`fh6-glass rounded-none border overflow-hidden ${
              isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
            }`}
            data-testid="upgrade-live-inspector"
          >
            {/* Acid Lime Performance Header */}
            <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-display font-black italic uppercase tracking-wider text-sm">
                  Performance
                </span>
                <ForzaPiBadge
                  pi={configuredCar.pi}
                  piClass={configuredCar.piClass}
                  size="sm"
                />
                <span className="px-1.5 py-0.5 rounded-none bg-black text-[#D4FF00] text-[10px] font-mono font-black">
                  {configuredCar.drivetrain}
                </span>
                {breakdown.piDelta !== 0 && (
                  <span className="text-[11px] font-mono font-black text-black">
                    ({breakdown.piDelta > 0 ? `+${breakdown.piDelta}` : breakdown.piDelta} PI)
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setInspectorMode((prev) => (prev === 'bars' ? 'dyno' : 'bars'))
                }
                data-testid="toggle-inspector-view-btn"
                className="flex items-center gap-1 px-2 py-1 rounded-none bg-zinc-950 hover:bg-zinc-800 text-[#D4FF00] text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                {inspectorMode === 'dyno' ? (
                  <>
                    <BarChart3 className="w-3 h-3" />
                    {isTouch ? '⇄ Bars' : '[T] Bars'}
                  </>
                ) : (
                  <>
                    <Activity className="w-3 h-3 text-[#FF006E]" />
                    {isTouch ? '⇄ Dyno' : '[T] Dyno'}
                  </>
                )}
              </button>
            </div>

            <div className={`p-3.5 ${isLight ? 'bg-white' : 'bg-zinc-950/90'}`}>
              {inspectorMode === 'bars' ? (
                /* VIEW 1: 0-10 RATING BARS WITH DELTAS */
                <div className="space-y-2.5" data-testid="inspector-bars-view">
                  {(
                    [
                      { label: 'SPEED', stock: car.sp, upg: configuredCar.sp },
                      { label: 'HANDLING', stock: car.ha, upg: configuredCar.ha },
                      { label: 'ACCELERATION', stock: car.ac, upg: configuredCar.ac },
                      { label: 'LAUNCH', stock: car.la, upg: configuredCar.la },
                      { label: 'BRAKING', stock: car.br, upg: configuredCar.br },
                      { label: 'OFFROAD', stock: car.of, upg: configuredCar.of },
                    ] as const
                  ).map((stat) => {
                    const delta = Number((stat.upg - stat.stock).toFixed(1));
                    return (
                      <div key={stat.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span
                            className={`font-bold tracking-wider ${
                              isLight ? 'text-zinc-700' : 'text-zinc-300'
                            }`}
                          >
                            {stat.label}
                          </span>
                          <div className="flex items-center gap-2 tabular-nums">
                            {delta !== 0 && (
                              <span
                                className={`text-[11px] font-bold ${
                                  delta > 0
                                    ? isLight
                                      ? 'text-emerald-700'
                                      : 'text-[#D4FF00]'
                                    : 'text-[#FF006E]'
                                }`}
                              >
                                {delta > 0 ? `▲ +${delta.toFixed(1)}` : `▼ ${delta.toFixed(1)}`}
                              </span>
                            )}
                            <span
                              className={`font-black text-sm ${
                                isLight ? 'text-[#18181B]' : 'text-white'
                              }`}
                            >
                              {stat.upg.toFixed(1)}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`h-2 rounded-none overflow-hidden relative border ${
                            isLight
                              ? 'bg-zinc-200 border-zinc-300'
                              : 'bg-zinc-900 border-white/10'
                          }`}
                        >
                          <div
                            className={`h-full absolute left-0 top-0 ${
                              isLight ? 'bg-zinc-400' : 'bg-white/30'
                            }`}
                            style={{ width: `${Math.min(100, stat.stock * 10)}%` }}
                          />
                          <div
                            className={`h-full relative transition-all duration-300 ${
                              delta > 0
                                ? 'bg-[#D4FF00]'
                                : delta < 0
                                ? 'bg-[#FF006E]'
                                : isLight
                                ? 'bg-[#18181B]'
                                : 'bg-white'
                            }`}
                            style={{ width: `${Math.min(100, stat.upg * 10)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* VIEW 2: FORZA PERFORMANCE COMPARISON BOX (0-10 MINI RATINGS + SPECS + DYNO CHART) */
                <div className="space-y-3" data-testid="inspector-dyno-view">
                  {/* Compact 0-10 Ratings Comparison Strip + Mechanical Stats */}
                  <div className="grid grid-cols-12 gap-2.5">
                    <div
                      className={`col-span-5 p-2 border rounded-none space-y-1.5 font-mono text-[10px] ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-300'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      {(
                        [
                          { label: 'SPD', val: configuredCar.sp, base: car.sp },
                          { label: 'HDL', val: configuredCar.ha, base: car.ha },
                          { label: 'ACC', val: configuredCar.ac, base: car.ac },
                          { label: 'LNC', val: configuredCar.la, base: car.la },
                          { label: 'BRK', val: configuredCar.br, base: car.br },
                          { label: 'OFF', val: configuredCar.of, base: car.of },
                        ] as const
                      ).map((r) => (
                        <div key={r.label} className="flex items-center gap-1.5">
                          <span
                            className={`w-7 font-bold ${
                              isLight ? 'text-zinc-600' : 'text-zinc-400'
                            }`}
                          >
                            {r.label}
                          </span>
                          <div
                            className={`flex-1 h-1.5 rounded-none overflow-hidden ${
                              isLight ? 'bg-zinc-300' : 'bg-zinc-800'
                            }`}
                          >
                            <div
                              className={`h-full ${
                                r.val > r.base
                                  ? 'bg-[#D4FF00]'
                                  : r.val < r.base
                                  ? 'bg-[#FF006E]'
                                  : isLight
                                  ? 'bg-[#18181B]'
                                  : 'bg-white'
                              }`}
                              style={{ width: `${Math.min(100, r.val * 10)}%` }}
                            />
                          </div>
                          <span
                            className={`font-bold tabular-nums w-6 text-right ${
                              isLight ? 'text-[#18181B]' : 'text-white'
                            }`}
                          >
                            {r.val.toFixed(1)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="col-span-7 grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">POWER</span>
                        <span
                          className={`font-black tabular-nums ${
                            isLight ? 'text-amber-700' : 'text-[#FACC15]'
                          }`}
                        >
                          {configuredCar.powerHp} hp
                        </span>
                      </div>
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">TORQUE</span>
                        <span className="font-black text-[#FF006E] tabular-nums">
                          {configuredCar.torqueNm} N·m
                        </span>
                      </div>
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">WEIGHT</span>
                        <span
                          className={`font-black tabular-nums ${
                            isLight ? 'text-[#18181B]' : 'text-white'
                          }`}
                        >
                          {configuredCar.weightKg} kg
                        </span>
                      </div>
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">FRONT %</span>
                        <span
                          className={`font-black tabular-nums ${
                            isLight ? 'text-[#18181B]' : 'text-white'
                          }`}
                        >
                          {configuredCar.frontWeightPct}% F
                        </span>
                      </div>
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">PWR RATIO</span>
                        <span
                          className={`font-black tabular-nums ${
                            isLight ? 'text-emerald-700' : 'text-[#D4FF00]'
                          }`}
                        >
                          {upgradedPwrMetric} hp/kg
                        </span>
                      </div>
                      <div
                        className={`p-2 border rounded-none flex flex-col justify-between ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/50 border-white/10'
                        }`}
                      >
                        <span className="text-zinc-500 text-[9px]">DISP.</span>
                        <span
                          className={`font-black tabular-nums ${
                            isLight ? 'text-[#18181B]' : 'text-white'
                          }`}
                        >
                          {breakdown.displacementCc > 0
                            ? `${breakdown.displacementCc} cc`
                            : 'EV Motor'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Live SVG Torque (#FF006E) & Power (#FACC15) vs. RPM (x1000) Dyno Graph */}
                  <div className="bg-black/80 rounded-none p-2.5 border border-white/15">
                    <div className="flex items-center justify-between text-[10px] font-mono mb-1.5 flex-wrap gap-1">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-[#FACC15] font-bold">
                          <span className="w-2.5 h-0.5 bg-[#FACC15] inline-block" />
                          POWER ({configuredCar.powerHp} hp)
                        </span>
                        <span className="flex items-center gap-1 text-[#FF006E] font-bold">
                          <span className="w-2.5 h-0.5 bg-[#FF006E] inline-block" />
                          TORQUE ({configuredCar.torqueNm} N·m)
                        </span>
                      </div>
                      <span className="text-zinc-400 tabular-nums">
                        REDLINE:{' '}
                        <strong className="text-[#FF006E]">
                          {breakdown.redlineRpm.toLocaleString()} RPM
                        </strong>
                      </span>
                    </div>

                    <svg
                      viewBox={`0 0 ${dynoSvg.width} ${dynoSvg.height}`}
                      className="w-full h-36 overflow-visible"
                      data-testid="upgrade-dyno-svg"
                    >
                      {/* Grid lines */}
                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = dynoSvg.padT + dynoSvg.plotH * (1 - frac);
                        return (
                          <line
                            key={frac}
                            x1={dynoSvg.padL}
                            y1={y}
                            x2={dynoSvg.width - dynoSvg.padR}
                            y2={y}
                            stroke="rgba(255,255,255,0.08)"
                            strokeDasharray="2,2"
                          />
                        );
                      })}

                      {/* Stock Redline Marker (if different) */}
                      {dynoData.upgradedRedlineK !== dynoData.stockRedlineK && (
                        <line
                          x1={dynoSvg.stockRedlineX}
                          y1={dynoSvg.padT}
                          x2={dynoSvg.stockRedlineX}
                          y2={dynoSvg.height - dynoSvg.padB}
                          stroke="rgba(255,255,255,0.28)"
                          strokeDasharray="3,3"
                        />
                      )}

                      {/* Active Redline Hot Pink Bar (#FF006E) */}
                      <line
                        x1={dynoSvg.redlineX}
                        y1={dynoSvg.padT}
                        x2={dynoSvg.redlineX}
                        y2={dynoSvg.height - dynoSvg.padB}
                        stroke="#FF006E"
                        strokeWidth="2"
                      />

                      {/* Dotted Baseline Curves (Stock) */}
                      <polyline
                        fill="none"
                        stroke="rgba(255,0,110,0.35)"
                        strokeWidth="1.5"
                        strokeDasharray="3,3"
                        points={dynoSvg.stockTqPts}
                      />
                      <polyline
                        fill="none"
                        stroke="rgba(250,204,21,0.35)"
                        strokeWidth="1.5"
                        strokeDasharray="3,3"
                        points={dynoSvg.stockHpPts}
                      />

                      {/* Solid Upgraded Curves: Pink Torque (#FF006E) & Yellow Power (#FACC15) */}
                      <polyline
                        fill="none"
                        stroke="#FF006E"
                        strokeWidth="2.4"
                        points={dynoSvg.upgTqPts}
                      />
                      <polyline
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth="2.5"
                        points={dynoSvg.upgHpPts}
                      />

                      {/* RPM X-Axis Labels (x1000) */}
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
                        .filter((k) => k <= dynoSvg.maxRpmK)
                        .map((k) => {
                          const x =
                            dynoSvg.padL +
                            ((k - 1) / Math.max(1, dynoSvg.maxRpmK - 1)) * dynoSvg.plotW;
                          return (
                            <text
                              key={k}
                              x={x}
                              y={dynoSvg.height - 6}
                              textAnchor="middle"
                              fill="rgba(255,255,255,0.55)"
                              fontSize="8.5"
                              fontFamily="monospace"
                            >
                              {k}
                            </text>
                          );
                        })}
                      <text
                        x={dynoSvg.width / 2}
                        y={dynoSvg.height + 3}
                        textAnchor="middle"
                        fill="rgba(255,255,255,0.45)"
                        fontSize="7.5"
                        fontFamily="monospace"
                      >
                        RPM (x1000) — Dotted: Stock | Solid: Active Build
                      </text>
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 Cols): CRISP WHITE SUB-CATEGORY TILES + SELECTABLE PART TIER CARDS */}
        <div className="lg:col-span-7 space-y-4">
          {/* Sub-Category Horizontal Tile Selector */}
          <div
            className={`fh6-glass rounded-none border overflow-hidden ${
              isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
            }`}
          >
            <div className="bg-[#D4FF00] text-black px-4 py-2 flex items-center justify-between">
              <h3 className="text-sm font-display font-black italic uppercase tracking-wide">
                2. {FH6_MASTER_CATEGORIES.find((m) => m.id === activeMaster)?.title} ({visibleSubs.length} Slots)
              </h3>
              {currentSub && (
                <span className="text-[11px] font-mono font-black uppercase">
                  {currentSub.shortTitle}
                </span>
              )}
            </div>

            <div className="p-3.5">
              <div
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2"
                data-testid="subcategory-tile-grid"
              >
                {visibleSubs.map((sub) => {
                  const isSelected = currentSub?.id === sub.id;
                  const installedVal = buildConfig[sub.configKey];
                  const defaultVal = DEFAULT_INSTALLED_BUILD_CONFIG[sub.configKey];
                  const isUpgraded =
                    installedVal !== undefined && installedVal !== defaultVal;
                  const opts = sub.getOptions(car, buildConfig);
                  const activeOpt =
                    opts.find((o) => o.id === installedVal) || opts[0];

                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveSubId(sub.id)}
                      data-testid={`subcat-${sub.id}`}
                      className={`p-2.5 rounded-none text-left transition-all cursor-pointer flex flex-col justify-between min-h-[68px] bg-white text-black ${
                        isSelected
                          ? 'border-[3px] border-[#D4FF00] shadow-[0_0_16px_rgba(212,255,0,0.3)]'
                          : isUpgraded
                          ? 'border-2 border-[#FF006E]'
                          : 'border-2 border-zinc-300 hover:border-[#D4FF00] opacity-95 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-display font-black italic uppercase tracking-wide leading-tight text-black">
                          {sub.shortTitle}
                        </span>
                        {isUpgraded && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#FF006E]" />
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between">
                        <span
                          className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-none font-black ${
                            isUpgraded
                              ? 'bg-[#FF006E] text-white'
                              : isSelected
                              ? 'bg-[#D4FF00] text-black'
                              : 'bg-zinc-900 text-zinc-200'
                          }`}
                        >
                          {activeOpt?.tierLabel || 'STOCK'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Part Tier Cards for Current Sub-Category */}
          {currentSub && (
            <div
              className={`fh6-glass rounded-none p-4 sm:p-5 border space-y-4 ${
                isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
              }`}
            >
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b ${
                  isLight ? 'border-zinc-200' : 'border-white/10'
                }`}
              >
                <div>
                  <h4
                    className={`text-lg font-display font-black italic uppercase tracking-wide ${
                      isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                    }`}
                  >
                    {currentSub.title}
                  </h4>
                  <p className={`text-xs mt-0.5 ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}>
                    {currentSub.description}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-mono shrink-0 tabular-nums ${
                    isLight ? 'text-zinc-500' : 'text-zinc-400'
                  }`}
                >
                  {currentPartOptions.length} Available Tiers
                </span>
              </div>

              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                data-testid="part-options-grid"
              >
                {currentPartOptions.map((opt) => {
                  const currentVal =
                    buildConfig[currentSub.configKey] ??
                    DEFAULT_INSTALLED_BUILD_CONFIG[currentSub.configKey];
                  const isInstalled = currentVal === opt.id;

                  return (
                    <button
                      key={String(opt.id)}
                      type="button"
                      onClick={() => handleSelectPartOption(opt)}
                      data-testid={`part-option-${currentSub.id}-${opt.id}`}
                      className={`p-3.5 rounded-none text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isInstalled
                          ? 'bg-white text-black border-[3px] border-[#D4FF00] shadow-[0_0_18px_rgba(212,255,0,0.3)]'
                          : isLight
                          ? 'bg-[#F4F5F7] text-[#18181B] border border-zinc-300 hover:bg-white hover:border-[#FF006E]'
                          : 'bg-zinc-950/85 text-white border border-white/15 hover:border-[#D4FF00]'
                      }`}
                    >
                      <div className="space-y-1.5 w-full">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-none text-[10px] font-mono font-bold uppercase border ${
                              isInstalled || isLight
                                ? 'bg-[#18181B] text-white border-[#18181B]'
                                : TIER_BADGE_STYLES[opt.tierLabel]
                            }`}
                          >
                            {opt.tierLabel}
                          </span>

                          {isInstalled ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none bg-[#FF006E] text-white text-[10px] font-mono font-bold uppercase">
                              <CheckCircle2 className="w-3 h-3" />
                              INSTALLED
                            </span>
                          ) : (
                            <span
                              className={`text-xs font-mono font-bold tabular-nums ${
                                isLight ? 'text-zinc-800' : 'text-[#FACC15]'
                              }`}
                            >
                              {opt.costCr === 0
                                ? 'FREE'
                                : `CR ${opt.costCr.toLocaleString()}`}
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-display font-black italic uppercase tracking-wide">
                          {opt.name}
                        </div>

                        {/* Weight Delta & Stat Badge */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-none tabular-nums ${
                              isInstalled || isLight
                                ? 'bg-black/10 text-zinc-800 font-bold'
                                : opt.weightDeltaKg < 0
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : opt.weightDeltaKg > 0
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-white/5 text-zinc-400'
                            }`}
                          >
                            {opt.weightDeltaKg > 0
                              ? `+${opt.weightDeltaKg} kg`
                              : opt.weightDeltaKg < 0
                              ? `${opt.weightDeltaKg} kg`
                              : '0 kg'}
                          </span>

                          {opt.statBadge && (
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-none font-bold ${
                                isInstalled || isLight
                                  ? 'bg-[#FF006E]/15 text-[#FF006E]'
                                  : 'bg-[#D4FF00]/15 text-[#D4FF00]'
                              }`}
                            >
                              {opt.statBadge}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Unlocks Tuning Banner */}
                      {opt.unlocksBanner && (
                        <div
                          className={`w-full px-2.5 py-1.5 rounded-none text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                            isInstalled || isLight
                              ? 'bg-[#D4FF00]/45 text-black border border-black/25'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          <Unlock className="w-3.5 h-3.5 shrink-0" />
                          <span>{opt.unlocksBanner}</span>
                        </div>
                      )}

                      {opt.hokihoshiNote && (
                        <p
                          className={`text-[11px] leading-snug ${
                            isInstalled
                              ? 'text-zinc-700 font-medium'
                              : isLight
                              ? 'text-zinc-600'
                              : 'text-zinc-400'
                          }`}
                        >
                          {opt.hokihoshiNote}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* COLLAPSIBLE / SCROLLABLE UPGRADE STRATEGY RULES & 11-STEP ENGINE PRIORITY REFERENCE */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3
            className={`text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-2 ${
              isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
            }`}
          >
            <Wrench className={`w-4 h-4 ${isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'}`} />
            {philosophy === 'purist'
              ? 'Purist 5-Step Upgrade Order Reference'
              : 'ForzaFire 6-Category Meta Build Reference'}
          </h3>
          {isFreePiSweetSpot && (
            <span className="px-2.5 py-0.5 rounded-none bg-[#D4FF00] text-black text-[11px] font-mono font-black border border-black/15">
              ⚡ Free PI Glitch Zone Active ({upgradedPwrImperial} hp/lb)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rules.map((rule) => (
            <div
              key={rule.step}
              className={`fh6-glass rounded-none p-4 border space-y-2 ${
                isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-mono uppercase tracking-widest font-bold ${
                    isLight
                      ? 'bg-[#D4FF00] text-black px-1.5 py-0.5'
                      : 'text-[#D4FF00]'
                  }`}
                >
                  {rule.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-none text-[10px] font-mono font-bold ${
                    isLight
                      ? 'bg-[#18181B] text-white'
                      : 'bg-white/10 text-white'
                  }`}
                >
                  {rule.priority}
                </span>
              </div>
              <h4
                className={`text-sm font-display font-bold uppercase ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                {rule.title}
              </h4>
              <p
                className={`text-xs leading-relaxed ${
                  isLight ? 'text-zinc-600' : 'text-zinc-300'
                }`}
              >
                {rule.recommendation}
              </p>
            </div>
          ))}
        </div>

        {/* 11-Step Engine Upgrade Priority Order Table */}
        <div
          data-testid="category-5-engine-priority-section"
          className={`fh6-glass rounded-none border overflow-hidden ${
            isLight ? 'border-zinc-300 shadow-sm' : 'border-white/15'
          }`}
        >
          <div className="bg-[#D4FF00] text-black px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-black" />
              <h3 className="text-sm font-display font-black italic uppercase tracking-wider">
                ForzaFire 11-Step Engine Upgrade Priority Order (1 → 11)
              </h3>
            </div>
            <span className="text-[11px] font-mono font-black uppercase">
              Highest HP-per-PI Efficiency
            </span>
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {FORZAFIRE_ENGINE_PRIORITY_11_STEPS.map((item) => (
              <div
                key={item.rank}
                className={`rounded-none p-3 border space-y-1 ${
                  isLight
                    ? 'bg-[#F4F5F7] border-zinc-300'
                    : 'bg-black/50 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-mono font-bold ${
                      isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                    }`}
                  >
                    #{item.rank} · {item.partName}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'
                    }`}
                  >
                    {item.piImpact}
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-snug ${
                    isLight ? 'text-zinc-600' : 'text-zinc-400'
                  }`}
                >
                  {item.whyItMatters}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* "BUY AND INSTALL" SUMMARY MODAL */}
      {showBuyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          data-testid="buy-and-install-modal"
        >
          <div
            className={`fh6-glass max-w-lg w-full rounded-none border-2 border-[#D4FF00] overflow-hidden shadow-2xl ${
              isLight ? 'text-[#18181B]' : 'text-white'
            }`}
          >
            <div className="bg-[#D4FF00] text-black px-5 py-3 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono font-black uppercase tracking-widest">
                  FORZA HORIZON 6 UPGRADE CONFIRMATION
                </div>
                <h3 className="text-xl font-display font-black italic uppercase">
                  Buy and Install Parts Summary
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBuyModal(false)}
                className="p-1.5 rounded-none bg-black text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Previous (Stock) vs New (Upgraded) Comparison Table */}
              <div className="space-y-2.5 font-mono text-xs">
                <div
                  className={`grid grid-cols-3 text-[10px] uppercase tracking-wider pb-1 border-b ${
                    isLight
                      ? 'text-zinc-500 border-zinc-200'
                      : 'text-zinc-400 border-white/10'
                  }`}
                >
                  <span>METRIC</span>
                  <span className="text-center">PREVIOUS (STOCK)</span>
                  <span
                    className={`text-right font-bold ${
                      isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
                    }`}
                  >
                    NEW (UPGRADED)
                  </span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                    Performance Class
                  </span>
                  <div className="flex justify-center">
                    <ForzaPiBadge pi={car.pi} piClass={car.piClass} size="sm" />
                  </div>
                  <div className="flex justify-end">
                    <ForzaPiBadge
                      pi={configuredCar.pi}
                      piClass={configuredCar.piClass}
                      size="sm"
                    />
                  </div>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>Drivetrain</span>
                  <span className="text-center text-zinc-500">{car.drivetrain}</span>
                  <span className="text-right font-bold">{configuredCar.drivetrain}</span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>Curb Weight</span>
                  <span className="text-center text-zinc-500 tabular-nums">{car.weightKg} kg</span>
                  <span className="text-right font-bold tabular-nums">
                    {configuredCar.weightKg} kg (
                    {breakdown.totalWeightDeltaKg > 0 ? '+' : ''}
                    {breakdown.totalWeightDeltaKg} kg)
                  </span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                    Front Balance
                  </span>
                  <span className="text-center text-zinc-500 tabular-nums">
                    {car.frontWeightPct}% F
                  </span>
                  <span className="text-right font-bold tabular-nums">
                    {configuredCar.frontWeightPct}% F
                  </span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>Peak Power</span>
                  <span className="text-center text-zinc-500 tabular-nums">{car.powerHp} hp</span>
                  <span
                    className={`text-right font-bold tabular-nums ${
                      isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'
                    }`}
                  >
                    {configuredCar.powerHp} hp
                  </span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                    Power-to-Weight
                  </span>
                  <span className="text-center text-zinc-500 tabular-nums">
                    {stockPwrMetric} hp/kg ({stockPwrImperial} hp/lb)
                  </span>
                  <span
                    className={`text-right font-bold tabular-nums ${
                      isLight ? 'text-emerald-700' : 'text-[#D4FF00]'
                    }`}
                  >
                    {upgradedPwrMetric} hp/kg ({upgradedPwrImperial} hp/lb)
                  </span>
                </div>

                <div
                  className={`grid grid-cols-3 items-center py-1.5 border-b ${
                    isLight ? 'border-zinc-200' : 'border-white/5'
                  }`}
                >
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                    Lateral Gs (120 mph)
                  </span>
                  <span className="text-center text-zinc-500 tabular-nums">
                    {(car.latG120 ?? 1.15).toFixed(2)} G
                  </span>
                  <span
                    className={`text-right font-bold tabular-nums ${
                      isLight ? 'text-emerald-700' : 'text-emerald-400'
                    }`}
                  >
                    {(configuredCar.latG120 ?? 1.25).toFixed(2)} G
                  </span>
                </div>

                <div className="grid grid-cols-3 items-center pt-2 text-sm">
                  <span className="font-bold">Total Cost</span>
                  <span />
                  <span
                    className={`text-right font-black tabular-nums ${
                      isLight ? 'text-[#18181B]' : 'text-[#FACC15]'
                    }`}
                  >
                    CR {breakdown.totalCreditCost.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBuyModal(false)}
                  className={`px-4 py-2 rounded-none border text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                    isLight
                      ? 'bg-[#F4F5F7] hover:bg-zinc-200 border-zinc-300 text-[#18181B]'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-white/15 text-zinc-200'
                  }`}
                >
                  Keep Shopping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBuyModal(false);
                    if (onNavigateToTune) onNavigateToTune();
                  }}
                  data-testid="confirm-install-and-tune-btn"
                  className="flex items-center gap-2 px-5 py-2 rounded-none bg-[#FF006E] hover:bg-[#e60062] text-white text-xs font-display font-black italic uppercase tracking-wider shadow-lg cursor-pointer"
                >
                  Install & Open Tuning Garage ➔
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
