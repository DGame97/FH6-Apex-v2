import React from 'react';
import { useInputMode } from '../hooks/useInputMode';
import { Car } from '../data/cars';
import {
  TuningResult,
  ConfiguredCarBreakdown,
} from '../utils/tuningCalculations';
import { ForzaPiBadge } from './ForzaPiBadge';
import { Activity, Info, ChevronLeft, ChevronRight } from 'lucide-react';

export interface GearingGraphData {
  maxGraphSpeedKmh: number;
  maxGraphRpmK: number;
  redlineRpmK: number;
  gearLines: Array<{
    gearNumber: number;
    maxSpeedKmh: number;
    endRpmK: number;
    startSpeedKmh: number;
    startRpmK: number;
  }>;
}

export interface SimulatedTelemetryData {
  brakeDist100: number;
  brakeDist160: number;
  latG100: number;
  latG200: number;
  accel0_100: number;
  accel0_160: number;
  topSpeed: number;
  mechBalance: number;
  aeroBalanceRatio: number;
  aeroBalancePct: number;
  aeroEfficiency: number;
}

export interface ActiveBoxDescription {
  title: string;
  role: string;
  stiffer: string;
  softer: string;
  guidance: string;
}

/**
 * Computes inline background fill style for .fh-slider so the active track to the left of the thumb is Forza Hot Pink (#FF006E).
 */
export function getFhSliderTrackStyle(
  value: number,
  min: number,
  max: number,
  theme: 'light' | 'dark' = 'dark'
): React.CSSProperties {
  const span = Math.max(0.0001, max - min);
  const pct = Math.min(100, Math.max(0, ((value - min) / span) * 100));
  const inactiveTrack = theme === 'light' ? '#d4d4d8' : '#52525b';
  return {
    background: `linear-gradient(to right, #FF006E 0%, #FF006E ${pct}%, ${inactiveTrack} ${pct}%, ${inactiveTrack} 100%)`,
  };
}

/**
 * Forza Horizon 6 LB / RB Horizontal Category Tab Strip
 * Active tab uses crisp Studio White (#FFFFFF) with black text and Acid Lime (#D4FF00) bottom accent.
 */
export const ForzaTuningTabStrip: React.FC<{
  tabNames: string[];
  activeTab: number;
  onSelectTab: (idx: number) => void;
  theme?: 'light' | 'dark';
}> = ({ tabNames, activeTab, onSelectTab, theme = 'light' }) => {
  const isLight = theme === 'light';
  const { isTouch } = useInputMode();
  const handleCycle = (dir: -1 | 1) => {
    const next = (activeTab + dir + tabNames.length) % tabNames.length;
    onSelectTab(next);
  };

  return (
    <div
      className={`border rounded-none p-1 flex items-center gap-1 shadow-md ${
        isLight
          ? 'bg-[#D8DCE3] border-zinc-300'
          : 'fh6-glass border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={() => handleCycle(-1)}
        className={`px-2.5 py-2 font-mono text-xs font-black tracking-wider rounded-none shrink-0 flex items-center gap-0.5 cursor-pointer border active:scale-95 ${
          isLight
            ? 'bg-white hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-white/10'
        }`}
        title={isTouch ? 'Previous Tuning Category' : 'Previous Tuning Category (LB)'}
        aria-label="Previous Tuning Category"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        {!isTouch && <span>LB</span>}
      </button>

      <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {tabNames.map((name, idx) => {
          const isTabActive = activeTab === idx;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectTab(idx)}
              className={`px-3 py-2 rounded-none font-display font-black italic text-xs uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 border-b-[3px] ${
                isTabActive
                  ? 'bg-white text-black border-[#D4FF00] shadow-sm'
                  : isLight
                  ? 'bg-[#E6E8EC] text-zinc-700 hover:text-black hover:bg-white/80 border-transparent'
                  : 'bg-zinc-950/80 text-zinc-300 hover:text-white hover:bg-white/10 border-transparent'
              }`}
            >
              {idx > 0 && (
                <span
                  className={`font-mono not-italic text-[10px] ${
                    isTabActive
                      ? 'text-[#FF006E] font-black'
                      : isLight
                      ? 'text-zinc-500'
                      : 'text-zinc-500'
                  }`}
                >
                  {idx}
                </span>
              )}
              <span>{name}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => handleCycle(1)}
        className={`px-2.5 py-2 font-mono text-xs font-black tracking-wider rounded-none shrink-0 flex items-center gap-0.5 cursor-pointer border active:scale-95 ${
          isLight
            ? 'bg-white hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-white/10'
        }`}
        title={isTouch ? 'Next Tuning Category' : 'Next Tuning Category (RB)'}
        aria-label="Next Tuning Category"
      >
        {!isTouch && <span>RB</span>}
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

/**
 * Forza Tuning Slider Row:
 * Highlights cleanly in Crisp Studio White (#FFFFFF) when selected/active,
 * uses .fh-slider with Forza Hot Pink (#FF006E) fill & thumb.
 */
export const ForzaSliderRow: React.FC<{
  rowKey: string;
  label: string;
  valueDisplay: string;
  value: number;
  min: number;
  max: number;
  step: number;
  leftLabel?: string;
  rightLabel?: string;
  isSelected?: boolean;
  onSelect?: (key: string) => void;
  onChange?: (val: number) => void;
  readOnly?: boolean;
  testId?: string;
  theme?: 'light' | 'dark';
}> = ({
  rowKey,
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  leftLabel,
  rightLabel,
  isSelected = false,
  onSelect,
  onChange,
  readOnly = false,
  testId,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const trackStyle = getFhSliderTrackStyle(
    value,
    min,
    max,
    isSelected || isLight ? 'light' : 'dark'
  );

  return (
    <div
      onClick={() => onSelect?.(rowKey)}
      onFocus={() => onSelect?.(rowKey)}
      className={`px-3 py-2.5 rounded-none border-b transition-colors cursor-pointer ${
        isSelected
          ? 'bg-white text-black border-[#D4FF00] border-l-4 border-l-[#D4FF00]'
          : isLight
          ? 'bg-[#F4F5F7] text-[#18181B] border-zinc-300 hover:bg-white'
          : 'bg-zinc-950/75 text-white border-white/10 hover:bg-white/5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`text-xs font-display font-black italic uppercase tracking-wide ${
            isSelected || isLight ? 'text-[#18181B]' : 'text-zinc-200'
          }`}
        >
          {label}
        </span>
        <span
          className={`text-sm font-mono font-black tabular-nums ${
            isSelected || isLight ? 'text-[#18181B]' : 'text-white'
          }`}
        >
          {valueDisplay}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange?.(Number(e.target.value))}
        data-testid={testId}
        style={trackStyle}
        aria-label={label}
        className={`fh-slider w-full ${readOnly ? 'opacity-90 cursor-default' : 'cursor-pointer'}`}
      />

      {(leftLabel || rightLabel) && (
        <div
          className={`flex justify-between text-[10px] font-mono mt-1 ${
            isSelected
              ? 'text-zinc-700 font-bold'
              : isLight
              ? 'text-zinc-600'
              : 'text-zinc-500'
          }`}
        >
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      )}
    </div>
  );
};

/**
 * Authentic Forza Horizon 6 Sawtooth Gearing Graph:
 * Crisp White diagonal gear lines + Hot Pink (#FF006E) horizontal redline bar.
 */
export const ForzaGearingSawtoothGraph: React.FC<{
  tune: TuningResult;
  redlineRpm: number;
  topSpeedKmh: number;
  gearingGraphData: GearingGraphData;
  compact?: boolean;
}> = ({ tune, redlineRpm, topSpeedKmh, gearingGraphData, compact = false }) => {
  const width = 340;
  const height = compact ? 155 : 185;
  const padL = 28;
  const padR = 16;
  const padT = 14;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxSpd = gearingGraphData.maxGraphSpeedKmh;
  const maxRpmK = gearingGraphData.maxGraphRpmK;
  const toX = (spd: number) => padL + (spd / Math.max(1, maxSpd)) * plotW;
  const toY = (rpmK: number) => padT + plotH - (rpmK / Math.max(1, maxRpmK)) * plotH;
  const redlineY = toY(gearingGraphData.redlineRpmK);

  return (
    <div
      className="bg-[#111318] rounded-none p-2.5 border border-zinc-700/80 text-white"
      data-testid="tuning-gearing-graph"
    >
      <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
        <span className="text-[#D4FF00] font-bold uppercase">
          {tune.gearing.gears.length}-SPEED · FD {tune.gearing.finalDrive.toFixed(2)}
        </span>
        <span className="text-[#FF006E] font-black tabular-nums">
          REDLINE: {redlineRpm.toLocaleString()} RPM
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
        {/* Horizontal RPM grid lines */}
        {[2, 4, 6, 8, 10]
          .filter((k) => k <= maxRpmK)
          .map((k) => {
            const y = toY(k);
            return (
              <g key={k}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="2,2"
                />
                <text
                  x={padL - 5}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.65)"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {k}
                </text>
              </g>
            );
          })}

        {/* Vertical Speed grid lines */}
        {[80, 160, 240, 320, 400]
          .filter((s) => s <= maxSpd)
          .map((s) => {
            const x = toX(s);
            return (
              <g key={s}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={height - padB}
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="2,2"
                />
                <text
                  x={x}
                  y={height - 7}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.65)"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {s}
                </text>
              </g>
            );
          })}

        {/* Forza Hot Pink Redline Horizontal Bar (#FF006E) */}
        <line
          x1={padL}
          y1={redlineY}
          x2={width - padR}
          y2={redlineY}
          stroke="#FF006E"
          strokeWidth="2.2"
        />

        {/* Crisp White Gear Diagonal Sawtooth Lines */}
        {gearingGraphData.gearLines.map((gl, i) => {
          const x1 = toX(0);
          const y1 = toY(0);
          const x2 = toX(gl.maxSpeedKmh);
          const y2 = toY(gl.endRpmK);
          const shiftStartX = toX(gl.startSpeedKmh);
          const shiftStartY = toY(gl.startRpmK);

          return (
            <g key={gl.gearNumber}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1"
              />
              {i > 0 && (
                <line
                  x1={shiftStartX}
                  y1={redlineY}
                  x2={shiftStartX}
                  y2={shiftStartY}
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              )}
              <line
                x1={shiftStartX}
                y1={shiftStartY}
                x2={x2}
                y2={y2}
                stroke="#FFFFFF"
                strokeWidth="2.4"
              />
              <text
                x={x2}
                y={Math.max(padT + 8, y2 - 4)}
                textAnchor="middle"
                fill="#D4FF00"
                fontSize="8"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {gl.gearNumber}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex justify-between text-[9px] font-mono text-zinc-400 mt-0.5 tabular-nums">
        <span>Y: RPM (x1000)</span>
        <span>X: Speed (km/h) — Max {topSpeedKmh.toFixed(1)} km/h</span>
      </div>
    </div>
  );
};

/**
 * Left Column: Forza Acid Lime "Performance" Header + Glass/White Telemetry Rows
 */
export const ForzaPerformanceColumn: React.FC<{
  workingCar: Car;
  simulatedTelemetry: SimulatedTelemetryData;
  telemetryTopSpeed: number;
  theme?: 'light' | 'dark';
}> = ({ workingCar, simulatedTelemetry, telemetryTopSpeed, theme = 'light' }) => {
  const isLight = theme === 'light';
  const metricTileClass = isLight
    ? 'p-2.5 bg-[#F4F5F7] rounded-none border border-zinc-300'
    : 'p-2.5 bg-black/50 rounded-none border border-white/10';
  const sectionLabelClass = isLight
    ? 'text-[10px] text-[#18181B] font-black uppercase block mb-1 tracking-wider'
    : 'text-[10px] text-[#D4FF00] font-bold uppercase block mb-1';
  const subLabelClass = isLight ? 'text-zinc-600 text-[11px]' : 'text-zinc-400 text-[11px]';

  return (
    <div
      className={`lg:col-span-3 fh6-glass border rounded-none overflow-hidden shadow-xl font-mono ${
        isLight ? 'border-zinc-300 text-[#18181B]' : 'border-white/15 text-white'
      }`}
      data-testid="tuning-performance-panel"
    >
      {/* Solid Acid Lime Header */}
      <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
        <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-black" />
          <span>Performance</span>
        </span>
        <ForzaPiBadge pi={workingCar.pi} piClass={workingCar.piClass} size="sm" />
      </div>

      <div className={`p-3 space-y-2.5 ${isLight ? 'bg-white' : 'bg-zinc-950/90'}`}>
        {/* Metric 1: Braking Distance */}
        <div className={metricTileClass}>
          <span className={sectionLabelClass}>Braking Distance</span>
          <div className="flex items-baseline justify-between">
            <span className={subLabelClass}>97–0 km/h:</span>
            <span className="font-black text-sm tabular-nums">
              {simulatedTelemetry.brakeDist100} m
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className={subLabelClass}>161–0 km/h:</span>
            <span className={`font-bold text-xs tabular-nums ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
              {simulatedTelemetry.brakeDist160} m
            </span>
          </div>
        </div>

        {/* Metric 2: Lateral Gs */}
        <div className={metricTileClass}>
          <span className={sectionLabelClass}>Lateral Gs</span>
          <div className="flex items-baseline justify-between">
            <span className={subLabelClass}>@ 97 km/h:</span>
            <span className="font-black text-sm tabular-nums">
              {simulatedTelemetry.latG100} G
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className={subLabelClass}>@ 193 km/h:</span>
            <span className={`font-bold text-xs tabular-nums ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
              {simulatedTelemetry.latG200} G
            </span>
          </div>
        </div>

        {/* Metric 3: Acceleration */}
        <div className={metricTileClass}>
          <span className={sectionLabelClass}>Acceleration</span>
          <div className="flex items-baseline justify-between">
            <span className={subLabelClass}>0–97 km/h:</span>
            <span className={`font-black text-sm tabular-nums ${isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'}`}>
              {simulatedTelemetry.accel0_100} s
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <span className={subLabelClass}>0–161 km/h:</span>
            <span className={`font-bold text-xs tabular-nums ${isLight ? 'text-zinc-800' : 'text-[#FACC15]'}`}>
              {simulatedTelemetry.accel0_160} s
            </span>
          </div>
        </div>

        {/* Metric 4: Top Speed */}
        <div className={metricTileClass}>
          <span className={sectionLabelClass}>Top Speed</span>
          <div className="flex items-baseline justify-between">
            <span className={subLabelClass}>Est. Top Speed:</span>
            <span
              className={`font-black text-sm tabular-nums ${isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'}`}
              data-testid="telemetry-top-speed"
            >
              {simulatedTelemetry.topSpeed.toFixed(1)} km/h
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-0.5 text-[10px]">
            <span className="text-zinc-500">Stock Wiki:</span>
            <span className="text-zinc-500 tabular-nums">
              {telemetryTopSpeed.toFixed(1)} km/h
            </span>
          </div>
        </div>

        {/* Metric 5: Mechanical Balance */}
        <div className={metricTileClass}>
          <div className="flex items-center justify-between mb-1">
            <span className={isLight ? 'text-[10px] text-[#18181B] font-black uppercase' : 'text-[10px] text-[#D4FF00] font-bold uppercase'}>
              Mech. Balance
            </span>
            <span className="text-[10px] text-zinc-500 font-bold">
              Target 0.55–0.62
            </span>
          </div>
          <div
            className="text-base font-black tabular-nums"
            data-testid="telemetry-mech-balance"
          >
            {simulatedTelemetry.mechBalance.toFixed(2)}
          </div>
          <div className={`h-1.5 rounded-none overflow-hidden mt-1 ${isLight ? 'bg-zinc-300' : 'bg-zinc-800'}`}>
            <div
              className="h-full bg-[#FF006E]"
              style={{
                width: `${Math.min(100, (simulatedTelemetry.mechBalance / 0.8) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Metric 6: Aero Balance & Efficiency */}
        <div className={metricTileClass}>
          <div className="flex items-center justify-between mb-1">
            <span className={isLight ? 'text-[10px] text-[#18181B] font-black uppercase' : 'text-[10px] text-[#D4FF00] font-bold uppercase'}>
              Aero Balance
            </span>
            <span
              className={`text-[10px] font-bold tabular-nums ${isLight ? 'text-[#FF006E]' : 'text-[#FACC15]'}`}
              data-testid="telemetry-aero-efficiency"
            >
              Eff. {simulatedTelemetry.aeroEfficiency}
            </span>
          </div>
          <div className="flex items-baseline justify-between text-xs font-bold tabular-nums">
            <span data-testid="telemetry-aero-balance">
              {simulatedTelemetry.aeroBalanceRatio.toFixed(2)} ({simulatedTelemetry.aeroBalancePct}% F)
            </span>
            <span className="text-zinc-500">
              {100 - simulatedTelemetry.aeroBalancePct}% Rear
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Right Column: Forza Acid Lime "Description" Header + Gearing Sawtooth Graph + Guidance
 */
export const ForzaDescriptionColumn: React.FC<{
  activeTab: number;
  activeBoxDescription: ActiveBoxDescription;
  tune: TuningResult;
  breakdown: ConfiguredCarBreakdown;
  simulatedTelemetry: SimulatedTelemetryData;
  gearingGraphData: GearingGraphData;
  theme?: 'light' | 'dark';
}> = ({
  activeTab,
  activeBoxDescription,
  tune,
  breakdown,
  simulatedTelemetry,
  gearingGraphData,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const { isTouch } = useInputMode();

  return (
    <div
      className={`lg:col-span-3 fh6-glass border rounded-none overflow-hidden shadow-xl font-mono ${
        isLight ? 'border-zinc-300 text-[#18181B]' : 'border-white/15 text-white'
      }`}
    >
      {/* Solid Acid Lime Header */}
      <div className="bg-[#D4FF00] text-black px-3.5 py-2 flex items-center justify-between">
        <span className="text-sm font-display font-black italic uppercase tracking-wider flex items-center gap-1.5">
          <Info className="w-4 h-4 text-black" />
          <span>Description</span>
        </span>
        <span className="text-[10px] font-black uppercase">
          {activeTab === 0 ? 'ALL' : `TAB ${activeTab}`}
        </span>
      </div>

      <div className={`p-3.5 space-y-3 ${isLight ? 'bg-white' : 'bg-zinc-950/90'}`}>
        <div>
          <h3
            className={`text-sm font-display font-black italic uppercase tracking-wide mb-1 ${
              isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
            }`}
          >
            {activeBoxDescription.title}
          </h3>
          <p className={`text-xs leading-relaxed font-sans ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
            {activeBoxDescription.role}
          </p>
        </div>

        {/* When on Gearing Tab (Tab 2), display the full Sawtooth Gearing Graph right inside Description */}
        {activeTab === 2 && (
          <ForzaGearingSawtoothGraph
            tune={tune}
            redlineRpm={breakdown.redlineRpm}
            topSpeedKmh={simulatedTelemetry.topSpeed}
            gearingGraphData={gearingGraphData}
            compact={false}
          />
        )}

        <div
          className={`p-3 rounded-none border space-y-2 text-xs font-sans ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/50 border-white/10'
          }`}
        >
          <div>
            <span className="text-[#FF006E] font-mono font-black block text-[10px] uppercase">
              ▲ STIFFENING / INCREASING VALUE:
            </span>
            <p className={`text-[11px] leading-relaxed mt-0.5 ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
              {activeBoxDescription.stiffer}
            </p>
          </div>

          <div className={`pt-2 border-t ${isLight ? 'border-zinc-300' : 'border-white/10'}`}>
            <span className={`font-mono font-black block text-[10px] uppercase ${isLight ? 'text-sky-700' : 'text-cyan-400'}`}>
              ▼ SOFTENING / LOWERING VALUE:
            </span>
            <p className={`text-[11px] leading-relaxed mt-0.5 ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
              {activeBoxDescription.softer}
            </p>
          </div>
        </div>

        <div
          className={`p-3 rounded-none border-l-4 border-l-[#D4FF00] border text-xs font-sans ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300'
              : 'bg-black/60 border-white/10'
          }`}
        >
          <span
            className={`font-mono font-black block text-[10px] uppercase mb-1 ${
              isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
            }`}
          >
            ★ FORZA HORIZON 6 SWEET-SPOT RULE:
          </span>
          <p className={`text-[11px] leading-relaxed ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
            {activeBoxDescription.guidance}
          </p>
        </div>

        {!isTouch && (
          <div
            className={`p-2.5 rounded-none border text-[10px] ${
              isLight
                ? 'bg-[#F4F5F7] border-zinc-300 text-zinc-600'
                : 'bg-zinc-900 border-white/10 text-zinc-400'
            }`}
          >
            <span className={`font-bold block mb-0.5 ${isLight ? 'text-[#18181B]' : 'text-white'}`}>
              KEYBOARD SHORTCUTS:
            </span>
            <span>
              • Press <kbd className="px-1 bg-black text-[#D4FF00]">1</kbd>–
              <kbd className="px-1 bg-black text-[#D4FF00]">9</kbd> to jump across tabs
            </span>
            <br />
            <span>
              • Press <kbd className="px-1 bg-black text-[#D4FF00]">Esc</kbd> to return to Autoshow
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
