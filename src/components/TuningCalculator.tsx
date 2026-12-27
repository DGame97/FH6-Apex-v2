import React, { useState, useMemo, useEffect } from 'react';
import {
  Car,
  PIClass,
  FH6_CLASS_PI_CAPS,
  computeFallbackTelemetry,
  extractPINumber,
} from '../data/cars';
import {
  Discipline,
  DISCIPLINES,
  BuildPhilosophy,
  PuristTireCompound,
  PURIST_TIRE_PRESSURES,
  getDefaultPuristTireCompound,
  calculateTune,
  TuningResult,
  InstalledBuildConfig,
  DEFAULT_INSTALLED_BUILD_CONFIG,
  computeConfiguredCar,
  TransmissionPartOption,
  computeGearingAdjustedSpeed,
  computeGearingAdjustedAccel,
} from '../utils/tuningCalculations';
import { generateGearingGraphData } from '../utils/upgradeCatalog';
import { ActiveTab } from '../types';
import { WikiCarImage } from './WikiCarImage';
import { getDirectWikiImageUrl } from '../services/forzaWikiApi';
import { ForzaPiBadge } from './ForzaPiBadge';
import { DlcBadge } from './DlcBadge';
import { optimizeAutoBuildToTargetClass } from '../utils/autoBuildOptimizer';
import { BuildConfiguratorBar } from './BuildConfiguratorBar';
import {
  ForzaTuningTabStrip,
  ForzaSliderRow,
  ForzaGearingSawtoothGraph,
  ForzaPerformanceColumn,
  ForzaDescriptionColumn,
  getFhSliderTrackStyle,
} from './TuningGarage';
import {
  Sliders,
  Gauge,
  Compass,
  MoveVertical,
  ArrowUpDown,
  Activity,
  Wind,
  Disc,
  GitMerge,
  Copy,
  Check,
  Stethoscope,
  ListChecks,
  Flame,
  ShieldCheck,
  Lock,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface TuningCalculatorProps {
  car: Car;
  allCars: Car[];
  onSelectCar: (car: Car) => void;
  onUpdateCarSpecs: (updated: Car) => void;
  onResetCarSpecs: (carId: string) => void;
  onSaveTune: (
    tuneName: string,
    tune: TuningResult,
    discipline: Discipline,
    balanceTrim: number
  ) => void;
  onNavigateToTab: (tab: ActiveTab) => void;
  onSyncCarFromWiki: (car: Car, forceRefresh?: boolean) => void;
  isSyncingWiki: boolean;
  buildPhilosophy: BuildPhilosophy;
  onChangePhilosophy: (philosophy: BuildPhilosophy) => void;
  buildConfig: InstalledBuildConfig;
  onChangeBuildConfig: (next: InstalledBuildConfig) => void;
  discipline: Discipline;
  onChangeDiscipline: (d: Discipline) => void;
  activeTuningTab?: number;
  onSelectTuningTab?: (tabIdx: number) => void;
  theme?: 'light' | 'dark';
}

export const TUNING_TAB_NAMES = [
  'ALL BOXES',
  'TIRES',
  'GEARING',
  'ALIGNMENT',
  'ANTIROLL BARS',
  'SPRINGS',
  'DAMPING',
  'AERO',
  'BRAKE',
  'DIFFERENTIAL',
];

const TARGET_CLASSES: PIClass[] = ['D', 'C', 'B', 'A', 'S1', 'S2', 'R', 'X'];

export const TuningCalculator: React.FC<TuningCalculatorProps> = ({
  car,
  allCars,
  onSelectCar,
  onSaveTune,
  onNavigateToTab,
  buildPhilosophy,
  onChangePhilosophy,
  buildConfig = DEFAULT_INSTALLED_BUILD_CONFIG,
  onChangeBuildConfig,
  discipline = 'circuit',
  onChangeDiscipline,
  activeTuningTab: propActiveTab,
  onSelectTuningTab,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const [localActiveTab, setLocalActiveTab] = useState<number>(0);
  const activeTab = propActiveTab !== undefined ? propActiveTab : localActiveTab;
  const setActiveTab = (idx: number) => {
    setLocalActiveTab(idx);
    onSelectTuningTab?.(idx);
  };

  const [balanceTrim, setBalanceTrim] = useState<number>(0); // -5 (Understeer) to +5 (Oversteer)
  const [puristCompound, setPuristCompound] = useState<PuristTireCompound>(() =>
    getDefaultPuristTireCompound(car.piClass, discipline)
  );
  const [saveName, setSaveName] = useState('');
  const [copiedSheet, setCopiedSheet] = useState(false);
  const [selectedSliderKey, setSelectedSliderKey] = useState<string>('tire-front');

  // Compute upgraded car & breakdown from unified activeBuild (`buildConfig`)
  const { configuredCar: workingCar, breakdown: buildBreakdown } = useMemo(
    () => computeConfiguredCar(car, buildConfig),
    [car, buildConfig]
  );

  // Sync purist compound when upgraded car class/discipline changes
  useEffect(() => {
    setPuristCompound(getDefaultPuristTireCompound(workingCar.piClass, discipline));
  }, [workingCar.piClass, discipline]);

  const baseTune = useMemo(
    () =>
      calculateTune(
        workingCar,
        discipline,
        balanceTrim,
        buildPhilosophy,
        puristCompound,
        buildConfig
      ),
    [workingCar, discipline, balanceTrim, buildPhilosophy, puristCompound, buildConfig]
  );

  // Interactive fine-tuning slider states (initialized from calculated baseTune)
  const [customFinalDrive, setCustomFinalDrive] = useState<number>(
    baseTune.gearing.finalDrive
  );
  const [customGears, setCustomGears] = useState<number[]>(baseTune.gearing.gears);
  const [customFrontArb, setCustomFrontArb] = useState<number>(
    baseTune.antiRollBars.frontArb
  );
  const [customRearArb, setCustomRearArb] = useState<number>(
    baseTune.antiRollBars.rearArb
  );
  const [customFrontSpring, setCustomFrontSpring] = useState<number>(
    baseTune.springs.frontSpringKgf
  );
  const [customRearSpring, setCustomRearSpring] = useState<number>(
    baseTune.springs.rearSpringKgf
  );
  const [customFrontAero, setCustomFrontAero] = useState<number>(
    baseTune.aero.frontAeroKg
  );
  const [customRearAero, setCustomRearAero] = useState<number>(
    baseTune.aero.rearAeroKg
  );
  const [customBrakeBalance, setCustomBrakeBalance] = useState<number>(
    baseTune.braking.balanceFrontPct
  );
  const [customBrakePressure, setCustomBrakePressure] = useState<number>(
    baseTune.braking.pressurePct
  );

  useEffect(() => {
    setCustomFinalDrive(baseTune.gearing.finalDrive);
    setCustomGears(baseTune.gearing.gears);
    setCustomFrontArb(baseTune.antiRollBars.frontArb);
    setCustomRearArb(baseTune.antiRollBars.rearArb);
    setCustomFrontSpring(baseTune.springs.frontSpringKgf);
    setCustomRearSpring(baseTune.springs.rearSpringKgf);
    setCustomFrontAero(baseTune.aero.frontAeroKg);
    setCustomRearAero(baseTune.aero.rearAeroKg);
    setCustomBrakeBalance(baseTune.braking.balanceFrontPct);
    setCustomBrakePressure(baseTune.braking.pressurePct);
  }, [baseTune]);

  // Merge interactive slider tweaks into active tune
  const tune: TuningResult = useMemo(
    () => ({
      ...baseTune,
      gearing: {
        ...baseTune.gearing,
        finalDrive: customFinalDrive,
        gears: customGears,
      },
      antiRollBars: {
        ...baseTune.antiRollBars,
        frontArb: customFrontArb,
        rearArb: customRearArb,
      },
      springs: {
        ...baseTune.springs,
        frontSpringKgf: customFrontSpring,
        rearSpringKgf: customRearSpring,
      },
      aero: {
        ...baseTune.aero,
        frontAeroKg: customFrontAero,
        rearAeroKg: customRearAero,
      },
      braking: {
        ...baseTune.braking,
        balanceFrontPct: customBrakeBalance,
        pressurePct: customBrakePressure,
      },
    }),
    [
      baseTune,
      customFinalDrive,
      customGears,
      customFrontArb,
      customRearArb,
      customFrontSpring,
      customRearSpring,
      customFrontAero,
      customRearAero,
      customBrakeBalance,
      customBrakePressure,
    ]
  );

  const fallbackTelemetry = useMemo(
    () => computeFallbackTelemetry(workingCar.sp, workingCar.ha),
    [workingCar.sp, workingCar.ha]
  );
  const telemetryTopSpeed =
    workingCar.stockTopSpeedKmh ?? workingCar.topSpeedKmh ?? fallbackTelemetry.topSpeedKmh;
  const telemetryLatG60 = workingCar.latG60 ?? fallbackTelemetry.latG60;
  const telemetryLatG120 = workingCar.latG120 ?? fallbackTelemetry.latG120;

  const baseHeadlineSpeed =
    buildPhilosophy === 'purist'
      ? tune.gearing.puristTopSpeedKmh
      : tune.gearing.metaTopSpeedKmh;

  // Adjust live estimated top speed based on Final Drive + Top Gear ratio, capped by aero drag ceiling
  const baseTopGear =
    baseTune.gearing.gears[baseTune.gearing.gears.length - 1] || 0.85;
  const activeTopGear = customGears[customGears.length - 1] || baseTopGear;
  const activeHeadlineSpeed = computeGearingAdjustedSpeed(
    baseHeadlineSpeed,
    baseTune.gearing.finalDrive,
    customFinalDrive,
    baseTopGear,
    activeTopGear
  );
  const classCap = FH6_CLASS_PI_CAPS[workingCar.piClass];

  // REAL-TIME SIMULATED TELEMETRY PANEL CALCULATIONS (HokiHoshi FH6 Performance Box)
  const simulatedTelemetry = useMemo(() => {
    // 1. Braking Distance (97-0 km/h and 161-0 km/h)
    const massFactor = workingCar.weightKg / 1400;
    const gripFactor = Math.max(0.7, (telemetryLatG60 + telemetryLatG120) / 2.3);
    const pressureEff = Math.min(1.22, tune.braking.pressurePct / 100);
    const biasPenalty = 1 + Math.abs(tune.braking.balanceFrontPct - 49) * 0.004;
    const base100 = 31.5 * massFactor * (1 / gripFactor) * (1 / pressureEff) * biasPenalty;
    const brakeDist100 = Math.max(24.5, Math.min(49.0, Number(base100.toFixed(1))));
    const brakeDist160 = Math.max(64.0, Math.min(128.0, Number((brakeDist100 * 2.54).toFixed(1))));

    // 2. Lateral Gs @ 97 km/h and 193 km/h
    const latG100 = Number(
      (telemetryLatG60 + (tune.aero.frontAeroKg + tune.aero.rearAeroKg) * 0.0004).toFixed(2)
    );
    const latG200 = Number(
      (telemetryLatG120 + (tune.aero.frontAeroKg + tune.aero.rearAeroKg) * 0.0009).toFixed(2)
    );

    // 3. Accel (0-97 km/h and 0-161 km/h) dynamically linked to Final Drive + Lower Gears
    const { accel0_100: base0_100, accel0_160: base0_160 } =
      computeGearingAdjustedAccel(
        workingCar.powerHp,
        workingCar.weightKg,
        workingCar.drivetrain,
        baseTune.gearing.finalDrive,
        tune.gearing.finalDrive,
        baseTune.gearing.gears,
        tune.gearing.gears
      );

    // 4. Mechanical Balance (HokiHoshi 0.55 - 0.65 scale):
    // Reflects Front vs Rear roll/spring stiffness & weight distribution
    const frontStiffness = tune.springs.frontSpringKgf * 1.8 + tune.antiRollBars.frontArb * 2.4;
    const rearStiffness = tune.springs.rearSpringKgf * 1.8 + tune.antiRollBars.rearArb * 2.4;
    const rawMechRatio = frontStiffness / Math.max(1, frontStiffness + rearStiffness);
    const mechBalance = Number(
      Math.max(0.35, Math.min(0.85, 0.42 + rawMechRatio * 0.36)).toFixed(2)
    );

    // 5. Aero Balance (HokiHoshi 0.40 - 0.55 decimal ratio) & Aero Efficiency (0.738 - 0.780)
    const totalAero = Math.max(1, tune.aero.frontAeroKg + tune.aero.rearAeroKg);
    const aeroBalanceRatio =
      tune.aero.frontAeroKg + tune.aero.rearAeroKg > 0
        ? Number((tune.aero.frontAeroKg / totalAero).toFixed(2))
        : Number((workingCar.frontWeightPct / 100).toFixed(2));
    const aeroBalancePct = Math.round(aeroBalanceRatio * 100);

    const aeroEfficiency = Number(
      (
        0.768 -
        tune.aero.rearAeroKg * 0.00018 +
        (tune.aero.frontAeroKg / totalAero) * 0.014
      ).toFixed(3)
    );

    return {
      brakeDist100,
      brakeDist160,
      latG100,
      latG200,
      accel0_100: base0_100,
      accel0_160: base0_160,
      topSpeed: activeHeadlineSpeed,
      mechBalance,
      aeroBalanceRatio,
      aeroBalancePct,
      aeroEfficiency,
    };
  }, [
    workingCar,
    telemetryLatG60,
    telemetryLatG120,
    tune,
    baseTune,
    activeHeadlineSpeed,
  ]);

  // Live RPM (x1000) vs Speed (km/h) Gearing Graph Data
  const gearingGraphData = useMemo(
    () =>
      generateGearingGraphData(
        tune.gearing.gears,
        tune.gearing.finalDrive,
        simulatedTelemetry.topSpeed,
        buildBreakdown.redlineRpm
      ),
    [
      tune.gearing.gears,
      tune.gearing.finalDrive,
      simulatedTelemetry.topSpeed,
      buildBreakdown.redlineRpm,
    ]
  );

  // Quick-Install helper for Lock Banners
  const handleQuickInstallPart = (patch: Partial<InstalledBuildConfig>) => {
    onChangeBuildConfig({
      ...buildConfig,
      ...patch,
    });
  };

  const handleAutoBuildClass = (cls: PIClass) => {
    const optimized = optimizeAutoBuildToTargetClass(car, cls, buildPhilosophy, discipline);
    onChangeBuildConfig(optimized.config);
  };

  // Dynamic Setting Mechanical Descriptions for Right-Hand Box
  const activeBoxDescription = useMemo(() => {
    switch (activeTab) {
      case 1:
        return {
          title: 'Tires & Pressures (bar)',
          role: 'Contact patch compliance and tire temperature build-up.',
          stiffer:
            'Higher pressure reduces rolling resistance and sharpens steering response, but reduces max grip and overheats.',
          softer:
            'Lower pressure increases contact patch and lateral grip, but induces sluggish steering response and sidewall squirm.',
          guidance:
            buildPhilosophy === 'purist'
              ? 'Purist Video Meta: Set compound cold pressure for ~2.50 bar (36 PSI) warm. Maximize rear tire width to exploit FH6 PI test.'
              : 'ForzaFire Meta: 1.9–2.2 bar front/rear for tarmac grip and rapid heat stabilization.',
        };
      case 2:
        return {
          title: 'Gearing & Live RPM vs. Speed Graph',
          role: 'Powerband delivery across RPM range and top speed limit.',
          stiffer:
            'Moving Final Drive toward Speed (left / lower ratio) stretches gear lines to the right for higher Top Speed.',
          softer:
            'Moving Final Drive toward Acceleration (right / higher ratio) compresses gear lines for explosive corner-exit punch.',
          guidance: `Final Drive (${tune.gearing.finalDrive.toFixed(
            2
          )}) targets ${simulatedTelemetry.topSpeed.toFixed(
            1
          )} km/h at ${buildBreakdown.redlineRpm.toLocaleString()} RPM redline (${
            tune.gearing.gears.length
          }-Speed Gearbox).`,
        };
      case 3:
        return {
          title: 'Alignment (Camber, Toe, Caster)',
          role: 'Tire footprint angle during cornering lean and straight-line stability.',
          stiffer:
            'More negative camber increases mid-corner apex grip, but lengthens braking distance.',
          softer:
            'Toe-out up front gives razor-sharp turn-in; rear toe-in (-0.2°) stabilizes high-speed RWD exit.',
          guidance: `Caster is set to ${tune.alignment.casterDeg.toFixed(
            1
          )}° to maximize dynamic negative camber gain in tight hairpins.`,
        };
      case 4:
        return {
          title: 'Anti-Roll Bars (ARBs)',
          role: 'Controls Mechanical Balance (0.55–0.65) and mid-corner rotation.',
          stiffer:
            'Stiffer Front ARB raises Mech. Balance (more stability/understeer); stiffer Rear ARB lowers Mech. Balance (more rotation/oversteer).',
          softer: 'Soft front ARB lets front tires bite on trail-braking.',
          guidance:
            workingCar.drivetrain === 'AWD'
              ? 'FH6 AWD Oversteer Meta: 12.0–15.0 Front / 65.0 Rear completely cures AWD push!'
              : 'HokiHoshi & Purist Rule: Adjust ARBs while watching Mech. Balance in the left panel!',
        };
      case 5:
        return {
          title: 'Springs & Ride Height',
          role: 'Vertical chassis support, pitch control under braking, and curb compliance.',
          stiffer:
            'Stiff springs limit roll and dive on smooth tarmac, but skip over bumps and kerbs.',
          softer: 'Soft springs maximize tire compliance and mechanical weight transfer.',
          guidance:
            buildPhilosophy === 'purist'
              ? 'Purist Video Formula: Soft springs + MAXIMUM ride height gives maximum suspension travel and zero bottoming out.'
              : 'ForzaFire Meta: Match spring stiffness ratio to Front Weight Balance (%F).',
        };
      case 6:
        return {
          title: 'Damping (Rebound & Bump)',
          role: 'Oscillation control and shock absorption rate over curbs.',
          stiffer: 'High rebound holds the chassis down; high bump resists rapid impacts.',
          softer: 'Low bump absorbs harsh curbs without upsetting vehicle attitude.',
          guidance:
            'Purist 33% / ForzaFire 60% Bump Rule: Keep Bump Stiffness markedly softer than Rebound so the tires never bounce off curbs.',
        };
      case 7:
        return {
          title: 'Aerodynamics (Aero Balance & Efficiency)',
          role: 'High-speed aerodynamic grip (Aero Balance 0.40–0.50 & Aero Efficiency).',
          stiffer:
            'Max Front Downforce shifts Aero Balance forward (0.40–0.45) for crisp high-speed turn-in.',
          softer:
            'Lowering Rear Wing increases Aero Efficiency (0.750+) and unlocks straight-line top speed.',
          guidance:
            'FH6 Meta Aero: Max Front Downforce + Min Rear Wing achieves a 0.40–0.45 Aero Balance Ratio with minimal drag.',
        };
      case 8:
        return {
          title: 'Braking (Rear Left < 50% | Front Right > 50%)',
          role: 'In Forza Horizon 6, moving the Brake Balance slider LEFT shifts bias REARWARD (<50% Front) and moving RIGHT shifts bias FORWARD (>50% Front).',
          stiffer:
            '48%–49% (Slightly Rearward) helps rotate the nose into the apex under trail-braking.',
          softer:
            '140%–160% Pressure (ABS On) or 95% (ABS Off) eliminates pedal deadzone.',
          guidance:
            'HokiHoshi Rule: Verify whether moving the slider toward Rear or Front locks the front vs. rear wheels first—48%–49% Front is the trail-braking sweet spot.',
        };
      case 9:
        return {
          title: 'Differential (Accel, Decel, Center)',
          role: 'Wheel speed differential during power application and off-throttle corner entry.',
          stiffer:
            'Higher Accel lock (65%–100%) locks inside/outside wheels together for maximum drive out of turns.',
          softer:
            'Lower Decel lock (2%–15%) allows the car to rotate smoothly on off-throttle turn-in without snap oversteer.',
          guidance:
            workingCar.drivetrain === 'AWD'
              ? 'AWD 5-Slider Diff Meta: Front 100/0, Rear 100/5, Center Balance 70%–75% Rear.'
              : 'RWD Diff Meta: 62%–100% Accel / 5%–15% Decel for predictable corner exit.',
        };
      default:
        return {
          title: 'Horizon Master Telemetry & Gearing Graph',
          role: 'Unified chassis telemetry across all 9 tuning modules synced with your Upgrade Shop build.',
          stiffer:
            'Drag any slider in Boxes 2, 4, 5, 7, or 8 to see real-time updates to Mech. Balance, Aero Balance, Aero Efficiency, and the Gearing Graph.',
          softer:
            'Click any yellow Lock Banner button to Quick-Install missing adjustable parts in 1 click.',
          guidance:
            'All conversions, engine swaps, tire compounds, and gear counts carry over automatically between Upgrade Shop and Tuning Garage.',
        };
    }
  }, [
    activeTab,
    buildPhilosophy,
    workingCar.drivetrain,
    tune,
    simulatedTelemetry.topSpeed,
    buildBreakdown.redlineRpm,
  ]);

  const handleQuickSave = (e: React.FormEvent) => {
    e.preventDefault();
    const discObj = DISCIPLINES.find((d) => d.id === discipline);
    const modeTag = buildPhilosophy === 'purist' ? 'Purist' : 'ForzaFire';
    const finalName =
      saveName.trim() ||
      `${workingCar.pi} ${discObj?.shortName || 'Road'} (${modeTag})`;
    onSaveTune(finalName, tune, discipline, balanceTrim);
    setSaveName('');
  };

  const handleCopySetupSheet = () => {
    const discName = DISCIPLINES.find((d) => d.id === discipline)?.name || discipline;
    const modeLabel =
      buildPhilosophy === 'purist'
        ? 'PURIST META (Video Guide)'
        : 'FORZAFIRE FULL META (Discipline Guide)';
    const text = [
      `=== FH6 APEX TUNE SHEET: ${workingCar.year} ${workingCar.name} ===`,
      `Philosophy: ${modeLabel}`,
      `Build Class: ${car.pi} (Stock) -> ${workingCar.pi} (Active Build) | Layout: ${workingCar.layout} | Gearbox: ${workingCar.transmission}`,
      `Engine: ${workingCar.engine} (Redline: ${buildBreakdown.redlineRpm} RPM)`,
      `Weight: ${workingCar.weightKg} kg (${workingCar.frontWeightPct}% Front) | Power: ${workingCar.powerHp} hp / ${workingCar.torqueNm} Nm`,
      `Telemetry: Stock ${telemetryTopSpeed.toFixed(1)} km/h | Active Est.: ${simulatedTelemetry.topSpeed.toFixed(1)} km/h | Mech. Balance: ${simulatedTelemetry.mechBalance} | Aero Balance: ${simulatedTelemetry.aeroBalanceRatio.toFixed(2)} (Eff: ${simulatedTelemetry.aeroEfficiency})`,
      `Discipline: ${discName} | Handling Bias Trim: ${balanceTrim >= 0 ? '+' + balanceTrim : balanceTrim}`,
      ``,
      `[TIRES (bar) — ${tune.tires.compoundLabel}]`,
      `Front: ${tune.tires.frontBar.toFixed(2)} bar | Rear: ${tune.tires.rearBar.toFixed(2)} bar (Warm Target: ~${tune.tires.warmTargetBar.toFixed(2)} bar)`,
      ``,
      `[GEARING (${tune.gearing.gears.length}-Speed)]`,
      `Final Drive: ${tune.gearing.finalDrive.toFixed(2)} (Est. Top Speed: ${simulatedTelemetry.topSpeed.toFixed(1)} km/h)`,
      tune.gearing.gears.map((g, i) => `Gear ${i + 1}: ${g.toFixed(2)}`).join(' | '),
      ``,
      `[ALIGNMENT]`,
      `Camber: ${tune.alignment.camberFrontDeg.toFixed(1)}° Front / ${tune.alignment.camberRearDeg.toFixed(1)}° Rear`,
      `Toe: ${tune.alignment.toeFrontDeg >= 0 ? '+' : ''}${tune.alignment.toeFrontDeg.toFixed(1)}° Front / ${tune.alignment.toeRearDeg >= 0 ? '+' : ''}${tune.alignment.toeRearDeg.toFixed(1)}° Rear`,
      `Front Caster: ${tune.alignment.casterDeg.toFixed(1)}°`,
      ``,
      `[ANTI-ROLL BARS (1.0 - 65.0)]`,
      `Front: ${tune.antiRollBars.frontArb.toFixed(1)} | Rear: ${tune.antiRollBars.rearArb.toFixed(1)}`,
      ``,
      `[SPRINGS & RIDE HEIGHT (kgf/mm & cm)]`,
      `Springs: ${tune.springs.frontSpringKgf.toFixed(1)} kgf/mm Front | ${tune.springs.rearSpringKgf.toFixed(1)} kgf/mm Rear`,
      `Ride Height: ${tune.springs.rideHeightFrontCm.toFixed(1)} cm Front | ${tune.springs.rideHeightRearCm.toFixed(1)} cm Rear (${tune.springs.rideHeightLabel})`,
      ``,
      `[DAMPING (Rebound / Bump)]`,
      `Rebound: ${tune.damping.reboundFront.toFixed(1)} Front / ${tune.damping.reboundRear.toFixed(1)} Rear`,
      `Bump: ${tune.damping.bumpFront.toFixed(1)} Front / ${tune.damping.bumpRear.toFixed(1)} Rear`,
      ``,
      `[AERO (kgf) — Aero Balance: ${simulatedTelemetry.aeroBalanceRatio.toFixed(2)} | Eff: ${simulatedTelemetry.aeroEfficiency}]`,
      `Downforce: ${tune.aero.frontAeroKg} kgf Front / ${tune.aero.rearAeroKg} kgf Rear`,
      ``,
      `[BRAKING]`,
      `Balance: ${tune.braking.balanceFrontPct}% Front | Pressure: ${tune.braking.pressurePct}% (ABS Off: ${tune.braking.absOffPressurePct}%)`,
      ``,
      `[DIFFERENTIAL (${tune.differential.drivetrain}) — ${tune.differential.recommendedDiffPart}]`,
      tune.differential.drivetrain === 'AWD'
        ? `Front: ${tune.differential.frontAccelPct}% Accel / ${tune.differential.frontDecelPct}% Decel | Rear: ${tune.differential.rearAccelPct}% Accel / ${tune.differential.rearDecelPct}% Decel | Center: ${tune.differential.centerBalancePct}% Rear`
        : tune.differential.drivetrain === 'FWD'
        ? `Front: ${tune.differential.frontAccelPct}% Accel / ${tune.differential.frontDecelPct}% Decel`
        : `Rear: ${tune.differential.rearAccelPct}% Accel / ${tune.differential.rearDecelPct}% Decel`,
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopiedSheet(true);
    setTimeout(() => setCopiedSheet(false), 2000);
  };

  const moduleCardClass = `fh6-glass border rounded-none overflow-hidden shadow-xl font-mono ${
    isLight ? 'border-zinc-300 text-[#18181B]' : 'border-white/15 text-white'
  }`;
  const moduleBodyClass = isLight ? 'bg-white' : 'bg-zinc-950/90';
  const sliderBoxClass = `border ${isLight ? 'border-zinc-300' : 'border-white/10'}`;
  const notesClass = `text-[11px] leading-relaxed pt-1 border-t font-sans ${
    isLight ? 'text-zinc-600 border-zinc-200' : 'text-zinc-400 border-white/10'
  }`;
  const lockBannerClass = `p-2.5 rounded-none border-l-4 border-l-[#FACC15] border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
    isLight
      ? 'bg-amber-50 border-amber-300 text-amber-900'
      : 'bg-amber-500/15 border-amber-500/40 text-[#FACC15]'
  }`;

  return (
    <div className="space-y-4">
      {/* 1. TOP VEHICLE BANNER & UNIFIED ACTIVE BUILD HEADER */}
      <div
        className={`fh6-glass border rounded-none p-4 shadow-xl ${
          isLight
            ? 'border-zinc-300 text-[#18181B]'
            : 'border-white/15 text-white'
        }`}
      >
        <div
          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b ${
            isLight ? 'border-zinc-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-center gap-3 flex-wrap">
            <div
              className={`w-20 h-13 rounded-none overflow-hidden border shrink-0 hidden sm:block ${
                isLight ? 'bg-zinc-100 border-zinc-300' : 'bg-zinc-950 border-white/15'
              }`}
            >
              <WikiCarImage
                src={workingCar.imageUrl || getDirectWikiImageUrl(workingCar.name)}
                alt={workingCar.name}
                className="w-full h-full object-cover"
                theme={theme}
              />
            </div>

            {/* Stock -> Upgraded PI Badge */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-none border ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300'
                  : 'bg-black/60 border-white/15'
              }`}
              data-testid="tuning-header-pi-badge"
            >
              {car.pi !== workingCar.pi && (
                <>
                  <ForzaPiBadge pi={car.pi} piClass={car.piClass} size="sm" />
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF006E]" />
                </>
              )}
              <ForzaPiBadge
                pi={`${workingCar.piClass} ${extractPINumber(workingCar.pi)}`}
                piClass={workingCar.piClass}
                size="lg"
              />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <DlcBadge car={workingCar} />
                <span
                  className={`text-xs font-mono font-bold uppercase tracking-wider ${
                    isLight ? 'text-zinc-600' : 'text-zinc-300'
                  }`}
                >
                  {workingCar.year} · {workingCar.layout} · {workingCar.transmission}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-none text-[10px] font-mono font-bold border tabular-nums ${
                    isLight
                      ? 'bg-[#18181B] text-[#D4FF00] border-black'
                      : 'bg-black/70 text-[#D4FF00] border-white/15'
                  }`}
                >
                  {workingCar.drivetrain} · {workingCar.weightKg} kg ({workingCar.frontWeightPct}% F) ·{' '}
                  {workingCar.powerHp} hp / {workingCar.torqueNm} N·m
                </span>
              </div>
              <h1
                className={`text-xl sm:text-2xl font-display font-black italic tracking-wide uppercase mt-0.5 ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                {workingCar.name}
              </h1>
              <div
                className={`text-xs font-mono flex flex-wrap items-center gap-2 mt-0.5 tabular-nums ${
                  isLight ? 'text-zinc-600' : 'text-zinc-400'
                }`}
              >
                <span className={`font-bold ${isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'}`}>
                  Est. Top Speed: {simulatedTelemetry.topSpeed.toFixed(1)} km/h
                </span>
                <span>·</span>
                <span className={`font-bold ${isLight ? 'text-[#18181B]' : 'text-white'}`}>
                  Mech. Balance: {simulatedTelemetry.mechBalance}
                </span>
                <span>·</span>
                <span className={isLight ? 'text-amber-700 font-bold' : 'text-[#FACC15]'}>
                  Aero Balance: {simulatedTelemetry.aeroBalanceRatio.toFixed(2)} (Eff.{' '}
                  {simulatedTelemetry.aeroEfficiency})
                </span>
                <span>·</span>
                <span className="text-[#FF006E] font-bold">
                  Redline: {buildBreakdown.redlineRpm.toLocaleString()} RPM
                </span>
              </div>
            </div>
          </div>

          {/* Quick Select & Mode Switch */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Switch Active Vehicle"
              value={car.id}
              onChange={(e) => {
                const found = allCars.find((c) => c.id === e.target.value);
                if (found) onSelectCar(found);
              }}
              className={`border rounded-none px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-[#D4FF00] max-w-xs truncate ${
                isLight
                  ? 'bg-white border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 border-white/20 text-white'
              }`}
            >
              {allCars.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.pi}] {c.name} ({c.year})
                </option>
              ))}
            </select>

            <button
              onClick={() => onNavigateToTab('upgrade-rules')}
              className="px-3.5 py-2 rounded-none text-xs font-display font-black italic uppercase tracking-wider bg-[#D4FF00] text-black hover:bg-[#e4ff54] border border-black/15 flex items-center gap-1.5 cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Upgrade Shop ({buildBreakdown.upgradedPi})</span>
            </button>

            <button
              onClick={() => onNavigateToTab('doctor')}
              className={`px-3 py-2 rounded-none text-xs font-mono font-bold uppercase border flex items-center gap-1.5 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B] hover:bg-[#18181B] hover:text-white'
                  : 'bg-zinc-900 border-white/20 text-zinc-200 hover:bg-white hover:text-black'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5 text-[#FF006E]" />
              <span>Handling Doctor</span>
            </button>
          </div>
        </div>

        {/* Auto-Build to Target Class Quick Bar (Synced with Upgrade Shop) */}
        <div
          className={`py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
            isLight ? 'border-zinc-200' : 'border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`text-[11px] font-display font-black italic uppercase tracking-wider flex items-center gap-1 mr-1 ${
                isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLight ? 'text-[#FF006E]' : ''}`} />
              Auto-Build to Target Class:
            </span>
            {TARGET_CLASSES.map((cls) => {
              const cap = FH6_CLASS_PI_CAPS[cls];
              const isCurrent = workingCar.pi === `${cls} ${cap}`;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => handleAutoBuildClass(cls)}
                  data-testid={`tune-autobuild-${cls}`}
                  className={`px-2.5 py-1 rounded-none text-[11px] font-mono font-black border transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#FF006E] text-white border-[#D4FF00] shadow-sm'
                      : isLight
                      ? 'bg-[#F4F5F7] text-[#18181B] border-zinc-300 hover:bg-[#D4FF00] hover:border-black'
                      : 'bg-black/60 text-zinc-300 border-white/15 hover:border-[#D4FF00] hover:text-white'
                  }`}
                >
                  {cls} {cap}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select Tuning Discipline"
              value={discipline}
              onChange={(e) => onChangeDiscipline(e.target.value as Discipline)}
              className={`border rounded-none px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-[#D4FF00] ${
                isLight
                  ? 'bg-white border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 border-white/20 text-white'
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

        {/* Philosophy Toggle & Handling Bias Trim Slider */}
        <div className="pt-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Philosophy Switch */}
          <div className="md:col-span-6 flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-zinc-500 uppercase shrink-0">
              FORMULA:
            </span>
            <div
              className={`grid grid-cols-2 gap-1 p-1 rounded-none border w-full ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300'
                  : 'bg-black/70 border-white/15'
              }`}
            >
              <button
                onClick={() => onChangePhilosophy('purist')}
                className={`px-2 py-1.5 rounded-none text-[11px] font-mono font-black uppercase transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  buildPhilosophy === 'purist'
                    ? 'bg-[#D4FF00] text-black shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Purist Video Meta</span>
              </button>
              <button
                onClick={() => onChangePhilosophy('forzafire')}
                className={`px-2 py-1.5 rounded-none text-[11px] font-mono font-black uppercase transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  buildPhilosophy === 'forzafire'
                    ? 'bg-[#FF006E] text-white shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>ForzaFire Full Meta</span>
              </button>
            </div>
          </div>

          {/* Handling Bias Trim */}
          <div
            className={`md:col-span-6 p-2.5 rounded-none border ${
              isLight
                ? 'bg-[#F4F5F7] border-zinc-300'
                : 'bg-black/70 border-white/15'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono font-bold mb-1.5">
              <span className={`flex items-center gap-1 ${isLight ? 'text-[#18181B]' : 'text-zinc-300'}`}>
                <Sliders className="w-3.5 h-3.5 text-[#FF006E]" />
                <span>Handling Bias Trim (-5 Stable to +5 Loose)</span>
              </span>
              <span className="text-[#FF006E] font-black tabular-nums">
                {balanceTrim === 0
                  ? '0 (Neutral Apex)'
                  : balanceTrim > 0
                  ? `+${balanceTrim} (Oversteer)`
                  : `${balanceTrim} (Stability)`}
              </span>
            </div>
            <input
              type="range"
              min={-5}
              max={5}
              step={1}
              value={balanceTrim}
              onChange={(e) => setBalanceTrim(Number(e.target.value))}
              style={getFhSliderTrackStyle(balanceTrim, -5, 5, theme)}
              aria-label="Handling Bias Trim"
              className="fh-slider w-full cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Synced Build Configurator Bar (Engine Swap, Drivetrain Swap, Aspiration Swap, Induction, Weight Reduction) */}
      <BuildConfiguratorBar
        stockCar={car}
        configuredCar={workingCar}
        breakdown={buildBreakdown}
        buildConfig={buildConfig}
        onChangeConfig={onChangeBuildConfig}
        activeDiscipline={discipline}
        onSelectTougeDiscipline={() => onChangeDiscipline('touge')}
        theme={theme}
      />

      {/* 2. FORZA LB / RB TOP TABS (TIRES | GEARING | ALIGNMENT | ARBs | SPRINGS | DAMPING | AERO | BRAKE | DIFF) */}
      <ForzaTuningTabStrip
        tabNames={TUNING_TAB_NAMES}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={theme}
      />

      {/* 3. THREE-COLUMN HORIZON GARAGE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: FORZA ACID LIME PERFORMANCE PANEL */}
        <ForzaPerformanceColumn
          workingCar={workingCar}
          simulatedTelemetry={simulatedTelemetry}
          telemetryTopSpeed={telemetryTopSpeed}
          theme={theme}
        />

        {/* CENTER COLUMN: AUTHENTIC FORZA SLIDERS, LOCK BANNERS & ACTIVE TUNING MODULES */}
        <div className="lg:col-span-6 space-y-4">
          {/* Action Bar: Copy Tune Sheet & Save Setup */}
          <div
            className={`fh6-glass border rounded-none p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 ${
              isLight ? 'border-zinc-300' : 'border-white/15'
            }`}
          >
            <form onSubmit={handleQuickSave} className="flex-1 flex items-center gap-2 w-full">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder={`Save setup name (${workingCar.pi})`}
                className={`flex-1 border rounded-none px-2.5 py-2 text-xs font-mono focus:outline-none focus:border-[#D4FF00] ${
                  isLight
                    ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B] placeholder-zinc-500'
                    : 'bg-black/70 border-white/20 text-white placeholder-zinc-500'
                }`}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-none bg-[#FF006E] hover:bg-[#e00060] text-white font-display font-black italic uppercase tracking-wider text-xs shrink-0 cursor-pointer transition-colors"
              >
                Save Tune
              </button>
            </form>

            <button
              onClick={handleCopySetupSheet}
              className={`px-3.5 py-2 rounded-none border font-mono text-xs font-bold uppercase shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-[#18181B] text-[#18181B] hover:text-white border-zinc-300'
                  : 'bg-zinc-900 hover:bg-white text-zinc-200 hover:text-black border-white/20'
              }`}
            >
              {copiedSheet ? (
                <Check className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#D4FF00]'}`} />
              ) : (
                <Copy className={`w-3.5 h-3.5 ${isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'}`} />
              )}
              <span>{copiedSheet ? 'Copied Sheet!' : 'Copy Sheet'}</span>
            </button>
          </div>

          {/* 1. TIRES BOX */}
          {(activeTab === 0 || activeTab === 1) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between gap-2">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-black" />
                  <span>1. Tires (bar) — {tune.tires.compoundLabel}</span>
                </span>
                <span className="text-[10px] font-black uppercase tabular-nums">
                  Warm: ~{tune.tires.warmTargetBar.toFixed(2)} bar
                </span>
              </div>

              <div className={moduleBodyClass}>
                {buildPhilosophy === 'purist' && (
                  <div
                    className={`flex flex-wrap items-center gap-1.5 p-3 border-b ${
                      isLight ? 'border-zinc-200' : 'border-white/10'
                    }`}
                  >
                    {PURIST_TIRE_PRESSURES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPuristCompound(opt.id)}
                        className={`px-2.5 py-1 rounded-none text-[10px] font-bold border-b-2 transition-all cursor-pointer ${
                          puristCompound === opt.id
                            ? isLight
                              ? 'bg-[#18181B] text-[#D4FF00] border-[#D4FF00]'
                              : 'bg-white text-black border-[#D4FF00]'
                            : isLight
                            ? 'bg-[#F4F5F7] text-[#18181B] border-zinc-300 hover:bg-zinc-200'
                            : 'bg-zinc-900 text-zinc-300 border-white/10 hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                )}

                <ForzaSliderRow
                  rowKey="tire-front"
                  label="Front Tire Pressure"
                  valueDisplay={`${tune.tires.frontBar.toFixed(2)} bar`}
                  value={tune.tires.frontBar}
                  min={1.0}
                  max={4.0}
                  step={0.05}
                  leftLabel="1.0 bar (Grip)"
                  rightLabel="4.0 bar (Speed)"
                  isSelected={selectedSliderKey === 'tire-front'}
                  onSelect={setSelectedSliderKey}
                  readOnly
                  theme={theme}
                />
                <ForzaSliderRow
                  rowKey="tire-rear"
                  label="Rear Tire Pressure"
                  valueDisplay={`${tune.tires.rearBar.toFixed(2)} bar`}
                  value={tune.tires.rearBar}
                  min={1.0}
                  max={4.0}
                  step={0.05}
                  leftLabel="1.0 bar (Grip)"
                  rightLabel="4.0 bar (Speed)"
                  isSelected={selectedSliderKey === 'tire-rear'}
                  onSelect={setSelectedSliderKey}
                  readOnly
                  theme={theme}
                />

                <p className={`text-[11px] leading-relaxed p-3 font-sans ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  {tune.tires.notes}
                </p>
              </div>
            </div>
          )}

          {/* 2. GEARING BOX (With Part-Based Lock Banner, Gear Count Switcher, Interactive Final Drive & Live RPM vs Speed Graph) */}
          {(activeTab === 0 || activeTab === 2) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-black" />
                  <span>2. Gearing ({workingCar.transmission})</span>
                </span>
                <span className="text-xs font-black uppercase tabular-nums">
                  Final Drive: {tune.gearing.finalDrive.toFixed(2)}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {/* Part-Based Lock Banner if Sport/Race Transmission not installed */}
                {!buildBreakdown.unlocks.fullGears && (
                  <div className={lockBannerClass} data-testid="lock-banner-gearing">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        {buildBreakdown.unlocks.finalDrive
                          ? 'SPORT TRANSMISSION INSTALLED (FINAL DRIVE ONLY) — INSTALL RACE TRANSMISSION TO UNLOCK 1ST–10TH GEARS'
                          : 'UNLOCKED BY INSTALLING SPORT OR RACE TRANSMISSION'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'race-6', label: 'Race 6-Spd' },
                          { id: 'race-7', label: 'Race 7-Spd' },
                          { id: 'race-8', label: 'Race 8-Spd' },
                        ] as const
                      ).map((tr) => (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() =>
                            handleQuickInstallPart({ transmission: tr.id })
                          }
                          data-testid={`quick-install-${tr.id}`}
                          className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer border border-black/15"
                        >
                          + {tr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gear Count Quick Selector when Race Transmission is installed */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-none border ${
                    isLight
                      ? 'bg-[#F4F5F7] border-zinc-300'
                      : 'bg-black/60 border-white/10'
                  }`}
                >
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">
                    Gearbox Speeds:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'stock', label: 'Stock' },
                        { id: 'sport', label: 'Sport (FD)' },
                        { id: 'race-6', label: '6-Spd' },
                        { id: 'race-7', label: '7-Spd' },
                        { id: 'race-8', label: '8-Spd' },
                        { id: 'race-9', label: '9-Spd' },
                        { id: 'race-10', label: '10-Spd' },
                      ] as { id: TransmissionPartOption; label: string }[]
                    ).map((item) => {
                      const isSelected =
                        (buildConfig.transmission || 'stock') === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            handleQuickInstallPart({ transmission: item.id })
                          }
                          data-testid={`select-gearbox-${item.id}`}
                          className={`px-2 py-1 rounded-none text-[10px] font-bold border-b-2 cursor-pointer transition-colors ${
                            isSelected
                              ? isLight
                                ? 'bg-[#18181B] text-[#D4FF00] border-[#D4FF00]'
                                : 'bg-white text-black border-[#D4FF00]'
                              : isLight
                              ? 'bg-white text-[#18181B] border-zinc-300 hover:bg-zinc-200'
                              : 'bg-zinc-900 text-zinc-300 border-white/10 hover:text-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive Final Drive Slider (Speed <-- --> Acceleration) */}
                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="gear-fd"
                    label="Final Drive Ratio (Speed ◄ ► Accel)"
                    valueDisplay={tune.gearing.finalDrive.toFixed(2)}
                    value={tune.gearing.finalDrive}
                    min={2.2}
                    max={6.1}
                    step={0.01}
                    leftLabel="2.20 (Speed)"
                    rightLabel="6.10 (Acceleration)"
                    isSelected={selectedSliderKey === 'gear-fd'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomFinalDrive}
                    testId="slider-final-drive"
                    theme={theme}
                  />
                </div>

                {/* Individual Gear Ratio Sliders (Unlocked by Race 6–10 Speed Transmission) */}
                {buildBreakdown.unlocks.fullGears ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        Individual Gear Ratios (1st–{tune.gearing.gears.length}th)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomFinalDrive(baseTune.gearing.finalDrive);
                          setCustomGears(baseTune.gearing.gears);
                        }}
                        data-testid="reset-gears-btn"
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase border cursor-pointer transition-colors ${
                          isLight
                            ? 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-200'
                            : 'bg-zinc-900 border-white/15 text-zinc-300 hover:text-white'
                        }`}
                      >
                        Reset Gears
                      </button>
                    </div>
                    <div className={sliderBoxClass}>
                      {tune.gearing.gears.map((ratio, idx) => {
                        const gearLabel =
                          idx === 0
                            ? '1st'
                            : idx === 1
                            ? '2nd'
                            : idx === 2
                            ? '3rd'
                            : `${idx + 1}th`;
                        return (
                          <ForzaSliderRow
                            key={`gear-${idx + 1}`}
                            rowKey={`gear-${idx + 1}`}
                            label={`${gearLabel} Gear`}
                            valueDisplay={ratio.toFixed(2)}
                            value={ratio}
                            min={0.48}
                            max={6.0}
                            step={0.01}
                            leftLabel="0.48 (Speed)"
                            rightLabel="6.00 (Accel)"
                            isSelected={selectedSliderKey === `gear-${idx + 1}`}
                            onSelect={setSelectedSliderKey}
                            onChange={(val) => {
                              setCustomGears((prev) =>
                                prev.map((g, i) => (i === idx ? val : g))
                              );
                            }}
                            testId={`slider-gear-${idx + 1}`}
                            theme={theme}
                          />
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Read-only preview boxes when Sport or Stock transmission is fitted */
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 tabular-nums opacity-75">
                    {tune.gearing.gears.map((ratio, idx) => (
                      <div
                        key={idx}
                        className={`p-2 rounded-none border text-center ${
                          isLight
                            ? 'bg-[#F4F5F7] border-zinc-300'
                            : 'bg-black/60 border-white/10'
                        }`}
                      >
                        <span className="text-[10px] text-zinc-500 block">
                          GEAR {idx + 1}
                        </span>
                        <span
                          className={`text-xs font-black ${
                            isLight ? 'text-[#18181B]' : 'text-white'
                          }`}
                        >
                          {ratio.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Live SVG RPM vs Speed Sawtooth Gearing Graph */}
                {activeTab === 0 && (
                  <ForzaGearingSawtoothGraph
                    tune={tune}
                    redlineRpm={buildBreakdown.redlineRpm}
                    topSpeedKmh={simulatedTelemetry.topSpeed}
                    gearingGraphData={gearingGraphData}
                    compact={true}
                  />
                )}

                <p className={notesClass}>{tune.gearing.notes}</p>
              </div>
            </div>
          )}

          {/* 3. ALIGNMENT BOX */}
          {(activeTab === 0 || activeTab === 3) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-black" />
                  <span>3. Alignment (deg)</span>
                </span>
                <span className="text-xs font-black uppercase tabular-nums">
                  Caster: {tune.alignment.casterDeg.toFixed(1)}°
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {!buildBreakdown.unlocks.springsDampingAlignment && (
                  <div className={lockBannerClass} data-testid="lock-banner-alignment">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        UNLOCKED BY INSTALLING RACE, RALLY, OR OFFROAD SPRINGS AND DAMPERS
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickInstallPart({ springs: 'race' })}
                        className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer border border-black/15"
                      >
                        + Race Springs
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickInstallPart({ springs: 'rally' })}
                        className="px-2.5 py-1 rounded-none bg-white hover:bg-zinc-200 text-black text-[10px] font-black uppercase cursor-pointer border border-zinc-300"
                      >
                        + Rally Springs
                      </button>
                    </div>
                  </div>
                )}

                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="align-camber-f"
                    label="Front Camber"
                    valueDisplay={`${tune.alignment.camberFrontDeg.toFixed(1)}°`}
                    value={tune.alignment.camberFrontDeg}
                    min={-5.0}
                    max={5.0}
                    step={0.1}
                    leftLabel="-5.0°"
                    rightLabel="+5.0°"
                    isSelected={selectedSliderKey === 'align-camber-f'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="align-camber-r"
                    label="Rear Camber"
                    valueDisplay={`${tune.alignment.camberRearDeg.toFixed(1)}°`}
                    value={tune.alignment.camberRearDeg}
                    min={-5.0}
                    max={5.0}
                    step={0.1}
                    leftLabel="-5.0°"
                    rightLabel="+5.0°"
                    isSelected={selectedSliderKey === 'align-camber-r'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="align-toe-f"
                    label="Front Toe"
                    valueDisplay={`${tune.alignment.toeFrontDeg >= 0 ? '+' : ''}${tune.alignment.toeFrontDeg.toFixed(1)}°`}
                    value={tune.alignment.toeFrontDeg}
                    min={-5.0}
                    max={5.0}
                    step={0.1}
                    leftLabel="-5.0° In"
                    rightLabel="+5.0° Out"
                    isSelected={selectedSliderKey === 'align-toe-f'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="align-toe-r"
                    label="Rear Toe"
                    valueDisplay={`${tune.alignment.toeRearDeg >= 0 ? '+' : ''}${tune.alignment.toeRearDeg.toFixed(1)}°`}
                    value={tune.alignment.toeRearDeg}
                    min={-5.0}
                    max={5.0}
                    step={0.1}
                    leftLabel="-5.0° In"
                    rightLabel="+5.0° Out"
                    isSelected={selectedSliderKey === 'align-toe-r'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="align-caster"
                    label="Front Caster"
                    valueDisplay={`${tune.alignment.casterDeg.toFixed(1)}°`}
                    value={tune.alignment.casterDeg}
                    min={1.0}
                    max={7.0}
                    step={0.1}
                    leftLabel="1.0°"
                    rightLabel="7.0°"
                    isSelected={selectedSliderKey === 'align-caster'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                </div>

                <p className={notesClass}>{tune.alignment.notes}</p>
              </div>
            </div>
          )}

          {/* 4. ANTI-ROLL BARS BOX */}
          {(activeTab === 0 || activeTab === 4) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <MoveVertical className="w-4 h-4 text-black" />
                  <span>4. Anti-Roll Bars</span>
                </span>
                <span className="text-[10px] font-black uppercase">
                  {tune.antiRollBars.rangeNote}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {(!buildBreakdown.unlocks.frontArb || !buildBreakdown.unlocks.rearArb) && (
                  <div className={lockBannerClass} data-testid="lock-banner-arbs">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        UNLOCKED BY INSTALLING RACE FRONT &amp; REAR ANTI-ROLL BARS (~0 PI)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickInstallPart({ frontArb: 'race', rearArb: 'race' })
                      }
                      data-testid="quick-install-race-arbs"
                      className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer shrink-0 border border-black/15"
                    >
                      + Quick-Install Race ARBs
                    </button>
                  </div>
                )}

                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="arb-front"
                    label="Front Anti-Roll Bar"
                    valueDisplay={tune.antiRollBars.frontArb.toFixed(1)}
                    value={tune.antiRollBars.frontArb}
                    min={1.0}
                    max={65.0}
                    step={0.5}
                    leftLabel="1.0 (Softer)"
                    rightLabel="65.0 (Stiffer)"
                    isSelected={selectedSliderKey === 'arb-front'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomFrontArb}
                    testId="slider-front-arb"
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="arb-rear"
                    label="Rear Anti-Roll Bar"
                    valueDisplay={tune.antiRollBars.rearArb.toFixed(1)}
                    value={tune.antiRollBars.rearArb}
                    min={1.0}
                    max={65.0}
                    step={0.5}
                    leftLabel="1.0 (Softer)"
                    rightLabel="65.0 (Stiffer)"
                    isSelected={selectedSliderKey === 'arb-rear'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomRearArb}
                    testId="slider-rear-arb"
                    theme={theme}
                  />
                </div>

                <p className={notesClass}>{tune.antiRollBars.notes}</p>
              </div>
            </div>
          )}

          {/* 5. SPRINGS & RIDE HEIGHT BOX */}
          {(activeTab === 0 || activeTab === 5) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <ArrowUpDown className="w-4 h-4 text-black" />
                  <span>5. Springs &amp; Ride Height</span>
                </span>
                <span className="text-[10px] font-black uppercase">
                  {tune.springs.rideHeightLabel}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {!buildBreakdown.unlocks.springsDampingAlignment && (
                  <div className={lockBannerClass} data-testid="lock-banner-springs">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        UNLOCKED BY INSTALLING RACE, RALLY, OR OFFROAD SPRINGS AND DAMPERS
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickInstallPart({ springs: 'race' })}
                      data-testid="quick-install-race-springs"
                      className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer shrink-0 border border-black/15"
                    >
                      + Quick-Install Race Springs
                    </button>
                  </div>
                )}

                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="springs-front"
                    label="Front Springs"
                    valueDisplay={`${tune.springs.frontSpringKgf.toFixed(1)} kgf/mm`}
                    value={tune.springs.frontSpringKgf}
                    min={15}
                    max={250}
                    step={0.5}
                    leftLabel="15.0 (Soft)"
                    rightLabel="250.0 (Stiff)"
                    isSelected={selectedSliderKey === 'springs-front'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomFrontSpring}
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="springs-rear"
                    label="Rear Springs"
                    valueDisplay={`${tune.springs.rearSpringKgf.toFixed(1)} kgf/mm`}
                    value={tune.springs.rearSpringKgf}
                    min={15}
                    max={250}
                    step={0.5}
                    leftLabel="15.0 (Soft)"
                    rightLabel="250.0 (Stiff)"
                    isSelected={selectedSliderKey === 'springs-rear'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomRearSpring}
                    theme={theme}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div
                    className={`p-2.5 rounded-none border flex items-center justify-between ${
                      isLight
                        ? 'bg-[#F4F5F7] border-zinc-300'
                        : 'bg-black/60 border-white/10'
                    }`}
                  >
                    <span className="text-[10px] text-zinc-500 uppercase font-bold">
                      Front Ride Height
                    </span>
                    <span className={`text-sm font-black ${isLight ? 'text-[#18181B]' : 'text-white'}`}>
                      {tune.springs.rideHeightFrontCm.toFixed(1)} cm
                    </span>
                  </div>
                  <div
                    className={`p-2.5 rounded-none border flex items-center justify-between ${
                      isLight
                        ? 'bg-[#F4F5F7] border-zinc-300'
                        : 'bg-black/60 border-white/10'
                    }`}
                  >
                    <span className="text-[10px] text-zinc-500 uppercase font-bold">
                      Rear Ride Height
                    </span>
                    <span className={`text-sm font-black ${isLight ? 'text-[#18181B]' : 'text-white'}`}>
                      {tune.springs.rideHeightRearCm.toFixed(1)} cm
                    </span>
                  </div>
                </div>

                <p className={notesClass}>{tune.springs.notes}</p>
              </div>
            </div>
          )}

          {/* 6. DAMPING BOX */}
          {(activeTab === 0 || activeTab === 6) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-black" />
                  <span>6. Damping (Rebound &amp; Bump)</span>
                </span>
                <span className="text-[10px] font-black uppercase">
                  {buildPhilosophy === 'purist'
                    ? '33% Bump Rule'
                    : '60% ForzaFire Bump'}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="damp-reb-f"
                    label="Front Rebound Stiffness"
                    valueDisplay={tune.damping.reboundFront.toFixed(1)}
                    value={tune.damping.reboundFront}
                    min={1.0}
                    max={20.0}
                    step={0.1}
                    leftLabel="1.0 (Soft)"
                    rightLabel="20.0 (Stiff)"
                    isSelected={selectedSliderKey === 'damp-reb-f'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="damp-reb-r"
                    label="Rear Rebound Stiffness"
                    valueDisplay={tune.damping.reboundRear.toFixed(1)}
                    value={tune.damping.reboundRear}
                    min={1.0}
                    max={20.0}
                    step={0.1}
                    leftLabel="1.0 (Soft)"
                    rightLabel="20.0 (Stiff)"
                    isSelected={selectedSliderKey === 'damp-reb-r'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="damp-bump-f"
                    label="Front Bump Stiffness"
                    valueDisplay={tune.damping.bumpFront.toFixed(1)}
                    value={tune.damping.bumpFront}
                    min={1.0}
                    max={20.0}
                    step={0.1}
                    leftLabel="1.0 (Soft)"
                    rightLabel="20.0 (Stiff)"
                    isSelected={selectedSliderKey === 'damp-bump-f'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="damp-bump-r"
                    label="Rear Bump Stiffness"
                    valueDisplay={tune.damping.bumpRear.toFixed(1)}
                    value={tune.damping.bumpRear}
                    min={1.0}
                    max={20.0}
                    step={0.1}
                    leftLabel="1.0 (Soft)"
                    rightLabel="20.0 (Stiff)"
                    isSelected={selectedSliderKey === 'damp-bump-r'}
                    onSelect={setSelectedSliderKey}
                    readOnly
                    theme={theme}
                  />
                </div>

                <p className={notesClass}>{tune.damping.notes}</p>
              </div>
            </div>
          )}

          {/* 7. AERO BOX */}
          {(activeTab === 0 || activeTab === 7) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Wind className="w-4 h-4 text-black" />
                  <span>7. Aero Downforce (kgf)</span>
                </span>
                <span className="text-[10px] font-black uppercase tabular-nums">
                  Target: {tune.aero.aeroBalanceTarget}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {(!buildBreakdown.unlocks.frontAero || !buildBreakdown.unlocks.rearAero) && (
                  <div className={lockBannerClass} data-testid="lock-banner-aero">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        UNLOCKED BY INSTALLING RACE FRONT BUMPER &amp; RACE REAR WING
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickInstallPart({
                          frontBumper: 'race',
                          rearWing: 'race',
                        })
                      }
                      data-testid="quick-install-race-aero"
                      className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer shrink-0 border border-black/15"
                    >
                      + Quick-Install Race Aero
                    </button>
                  </div>
                )}

                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="aero-front"
                    label="Front Downforce"
                    valueDisplay={`${tune.aero.frontAeroKg} kgf`}
                    value={tune.aero.frontAeroKg}
                    min={0}
                    max={300}
                    step={5}
                    leftLabel="0 kgf (Speed)"
                    rightLabel="300 kgf (Cornering)"
                    isSelected={selectedSliderKey === 'aero-front'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomFrontAero}
                    testId="slider-front-aero"
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="aero-rear"
                    label="Rear Downforce"
                    valueDisplay={`${tune.aero.rearAeroKg} kgf`}
                    value={tune.aero.rearAeroKg}
                    min={0}
                    max={350}
                    step={5}
                    leftLabel="0 kgf (Speed)"
                    rightLabel="350 kgf (Cornering)"
                    isSelected={selectedSliderKey === 'aero-rear'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomRearAero}
                    testId="slider-rear-aero"
                    theme={theme}
                  />
                </div>

                <p className={notesClass}>{tune.aero.notes}</p>
              </div>
            </div>
          )}

          {/* 8. BRAKE BOX */}
          {(activeTab === 0 || activeTab === 8) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <Disc className="w-4 h-4 text-black" />
                  <span>8. Brake Balance &amp; Pressure</span>
                </span>
                <span className="text-[10px] font-black uppercase tabular-nums">
                  ABS On: {tune.braking.pressurePct}% · Off: {tune.braking.absOffPressurePct}%
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {!buildBreakdown.unlocks.brakes && (
                  <div className={lockBannerClass} data-testid="lock-banner-brakes">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>UNLOCKED BY INSTALLING RACE BRAKES</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickInstallPart({ brakes: 'race' })}
                      data-testid="quick-install-race-brakes"
                      className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer shrink-0 border border-black/15"
                    >
                      + Quick-Install Race Brakes
                    </button>
                  </div>
                )}

                <div className={sliderBoxClass}>
                  <ForzaSliderRow
                    rowKey="brake-balance"
                    label="Braking Force Balance"
                    valueDisplay={`${tune.braking.balanceFrontPct}% Front`}
                    value={tune.braking.balanceFrontPct}
                    min={0}
                    max={100}
                    step={1}
                    leftLabel="◄ Rear (<50%)"
                    rightLabel="Front (>50%) ►"
                    isSelected={selectedSliderKey === 'brake-balance'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomBrakeBalance}
                    testId="slider-brake-balance"
                    theme={theme}
                  />
                  <ForzaSliderRow
                    rowKey="brake-pressure"
                    label="Braking Force Pressure"
                    valueDisplay={`${tune.braking.pressurePct}%`}
                    value={tune.braking.pressurePct}
                    min={50}
                    max={200}
                    step={5}
                    leftLabel="50% (Light)"
                    rightLabel="200% (Max Force)"
                    isSelected={selectedSliderKey === 'brake-pressure'}
                    onSelect={setSelectedSliderKey}
                    onChange={setCustomBrakePressure}
                    testId="slider-brake-pressure"
                    theme={theme}
                  />
                </div>

                <p className={notesClass}>{tune.braking.notes}</p>
              </div>
            </div>
          )}

          {/* 9. DIFFERENTIAL BOX */}
          {(activeTab === 0 || activeTab === 9) && (
            <div className={moduleCardClass}>
              <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
                <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
                  <GitMerge className="w-4 h-4 text-black" />
                  <span>9. Differential ({tune.differential.drivetrain})</span>
                </span>
                <span className="text-[10px] font-black uppercase">
                  {tune.differential.recommendedDiffPart}
                </span>
              </div>

              <div className={`${moduleBodyClass} space-y-3 p-3`}>
                {!buildBreakdown.unlocks.diffFull && (
                  <div className={lockBannerClass} data-testid="lock-banner-diff">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        UNLOCKED BY INSTALLING RALLY, RACE, DRIFT, OR OFFROAD DIFFERENTIAL
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickInstallPart({ differential: 'rally' })}
                        data-testid="quick-install-rally-diff"
                        className="px-2.5 py-1 rounded-none bg-[#D4FF00] hover:bg-[#e4ff54] text-black text-[10px] font-black uppercase cursor-pointer border border-black/15"
                      >
                        + Rally Diff
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickInstallPart({ differential: 'race' })}
                        data-testid="quick-install-race-diff"
                        className="px-2.5 py-1 rounded-none bg-white hover:bg-zinc-200 text-black text-[10px] font-black uppercase cursor-pointer border border-zinc-300"
                      >
                        + Race Diff
                      </button>
                    </div>
                  </div>
                )}

                {tune.differential.drivetrain === 'AWD' ? (
                  <div className={sliderBoxClass} data-testid="diff-awd-5-sliders">
                    <ForzaSliderRow
                      rowKey="diff-front-accel"
                      label="Front Acceleration"
                      valueDisplay={`${tune.differential.frontAccelPct ?? 0}%`}
                      value={tune.differential.frontAccelPct ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Open)"
                      rightLabel="100% (Locked)"
                      isSelected={selectedSliderKey === 'diff-front-accel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                    <ForzaSliderRow
                      rowKey="diff-front-decel"
                      label="Front Deceleration"
                      valueDisplay={`${tune.differential.frontDecelPct ?? 0}%`}
                      value={tune.differential.frontDecelPct ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Turn-In)"
                      rightLabel="100% (Stability)"
                      isSelected={selectedSliderKey === 'diff-front-decel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                    <ForzaSliderRow
                      rowKey="diff-rear-accel"
                      label="Rear Acceleration"
                      valueDisplay={`${tune.differential.rearAccelPct ?? 0}%`}
                      value={tune.differential.rearAccelPct ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Open)"
                      rightLabel="100% (Locked)"
                      isSelected={selectedSliderKey === 'diff-rear-accel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                    <ForzaSliderRow
                      rowKey="diff-rear-decel"
                      label="Rear Deceleration"
                      valueDisplay={`${tune.differential.rearDecelPct ?? 0}%`}
                      value={tune.differential.rearDecelPct ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Rotation)"
                      rightLabel="100% (Stability)"
                      isSelected={selectedSliderKey === 'diff-rear-decel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                    <ForzaSliderRow
                      rowKey="diff-center"
                      label="Center Balance"
                      valueDisplay={`${tune.differential.centerBalancePct ?? 70}% Rear`}
                      value={tune.differential.centerBalancePct ?? 70}
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Front)"
                      rightLabel="100% (Rear)"
                      isSelected={selectedSliderKey === 'diff-center'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                  </div>
                ) : (
                  <div className={sliderBoxClass} data-testid="diff-2-sliders">
                    <ForzaSliderRow
                      rowKey="diff-2w-accel"
                      label="Acceleration"
                      valueDisplay={`${
                        (tune.differential.drivetrain === 'FWD'
                          ? tune.differential.frontAccelPct
                          : tune.differential.rearAccelPct) ?? 0
                      }%`}
                      value={
                        (tune.differential.drivetrain === 'FWD'
                          ? tune.differential.frontAccelPct
                          : tune.differential.rearAccelPct) ?? 0
                      }
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Open)"
                      rightLabel="100% (Locked)"
                      isSelected={selectedSliderKey === 'diff-2w-accel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                    <ForzaSliderRow
                      rowKey="diff-2w-decel"
                      label="Deceleration"
                      valueDisplay={`${
                        (tune.differential.drivetrain === 'FWD'
                          ? tune.differential.frontDecelPct
                          : tune.differential.rearDecelPct) ?? 0
                      }%`}
                      value={
                        (tune.differential.drivetrain === 'FWD'
                          ? tune.differential.frontDecelPct
                          : tune.differential.rearDecelPct) ?? 0
                      }
                      min={0}
                      max={100}
                      step={1}
                      leftLabel="0% (Rotation)"
                      rightLabel="100% (Stability)"
                      isSelected={selectedSliderKey === 'diff-2w-decel'}
                      onSelect={setSelectedSliderKey}
                      readOnly
                      theme={theme}
                    />
                  </div>
                )}

                <p className={notesClass}>{tune.differential.notes}</p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: FORZA ACID LIME DESCRIPTION + SAWTOOTH GEARING GRAPH */}
        <ForzaDescriptionColumn
          activeTab={activeTab}
          activeBoxDescription={activeBoxDescription}
          tune={tune}
          breakdown={buildBreakdown}
          simulatedTelemetry={simulatedTelemetry}
          gearingGraphData={gearingGraphData}
          theme={theme}
        />
      </div>
    </div>
  );
};
