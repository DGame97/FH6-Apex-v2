import React, { useState } from 'react';
import { Car } from '../data/cars';
import { HandlingIssue } from '../types';
import { Stethoscope, CheckCircle, ArrowRight, AlertTriangle, ShieldCheck, Wrench } from 'lucide-react';

interface HandlingDoctorProps {
  car: Car;
  onApplyFixToTuner: (balanceTrimDelta: number) => void;
  onNavigateToTuner: () => void;
  theme?: 'light' | 'dark';
}

export const HANDLING_ISSUES: HandlingIssue[] = [
  {
    id: 'entry-understeer',
    title: 'Corner Entry Understeer (Car plows wide when turning into the corner)',
    stage: 'Corner Entry',
    symptom: 'When you turn the wheel at the entry point of the corner, the front tires push wide and refuse to bite.',
    diagnosis: 'Excessive front anti-roll bar stiffness, insufficient front negative camber, or too high front tire pressure preventing full contact patch under initial lateral load.',
    remedies: [
      {
        system: 'Anti-Roll Bars',
        action: 'Soften Front ARB by 2.0 to 5.0 points',
        impact: 'Increases front mechanical grip during turn-in transition.',
        applyTrimDelta: 2,
      },
      {
        system: 'Tires',
        action: 'Lower Front Tire Pressure by 0.1 to 0.15 bar',
        impact: 'Enlarges the front tire footprint upon turn-in.',
      },
      {
        system: 'Alignment',
        action: 'Increase Front Negative Camber (e.g. from -1.8° to -2.3°)',
        impact: 'Keeps outside front tire flat on asphalt when loaded in roll.',
      },
      {
        system: 'Differential',
        action: 'Lower Decel Lockup on Front Diff (FWD/AWD: 0-10%)',
        impact: 'Allows wheels to rotate at different speeds under trail-braking.',
      },
    ],
  },
  {
    id: 'exit-oversteer',
    title: 'Corner Exit Snap Oversteer (Car spins out when applying throttle on exit)',
    stage: 'Corner Exit',
    symptom: 'As you power out of the corner apex, the rear end breaks loose abruptly and fish-tails or spins.',
    diagnosis: 'Rear acceleration differential locked too high, rear anti-roll bar too stiff, or rear rebound damping too harsh.',
    remedies: [
      {
        system: 'Anti-Roll Bars',
        action: 'Soften Rear ARB by 3.0 to 6.0 points',
        impact: 'Allows rear suspension to articulate and transfer weight to both rear tires.',
        applyTrimDelta: -2,
      },
      {
        system: 'Differential',
        action: 'Lower Rear Accel Differential by 10% to 15% (e.g. from 70% to 55%)',
        impact: 'Prevents inside rear tire from breaking both tires loose simultaneously.',
      },
      {
        system: 'Springs & Height',
        action: 'Soften Rear Springs by 5% and lower Rear Ride Height by 0.5 cm',
        impact: 'Increases rear squat and mechanical bite under hard acceleration.',
      },
      {
        system: 'Tires',
        action: 'Lower Rear Tire Pressure by 0.1 bar',
        impact: 'Increases warm rear contact patch on corner exit.',
      },
    ],
  },
  {
    id: 'mid-corner-understeer',
    title: 'Mid-Corner Apex Understeer (Car pushes wide while coasting or maintaining throttle)',
    stage: 'Corner Mid / Apex',
    symptom: 'Through the apex of long sweeping corners, the car gradually drifts outward toward the track edge.',
    diagnosis: 'Front springs too stiff relative to rear, or inadequate front downforce compared to rear aero wing.',
    remedies: [
      {
        system: 'Springs',
        action: 'Soften Front Springs by 5-10% or Stiffen Rear Springs',
        impact: 'Shifts dynamic roll stiffness rearward to promote mid-corner yaw.',
        applyTrimDelta: 2,
      },
      {
        system: 'Aerodynamics',
        action: 'Increase Front Aero Downforce by 10 to 20 kg',
        impact: 'Pins the front axle to the track at speeds above 120 km/h.',
      },
      {
        system: 'Alignment',
        action: 'Add 0.1° Front Toe-Out',
        impact: 'Sharpens steering responsiveness and apex turn-in.',
      },
    ],
  },
  {
    id: 'high-speed-float',
    title: 'High-Speed Instability & Wandering (Car feels nervous / twitchy above 250 km/h)',
    stage: 'High Speed',
    symptom: 'On long straights or fast gentle bends, the car feels light, floats, or darts unpredictably.',
    diagnosis: 'Too low front caster angle, zero rear downforce, or rear toe-out creating directional instability.',
    remedies: [
      {
        system: 'Alignment',
        action: 'Increase Front Caster to 6.0° - 6.8°',
        impact: 'Creates strong self-centering force and high-speed directional stability.',
      },
      {
        system: 'Alignment',
        action: 'Add -0.1° to -0.2° Rear Toe-In',
        impact: 'Stabilizes the rear axle under high-speed aerodynamic draft.',
      },
      {
        system: 'Aerodynamics',
        action: 'Increase Rear Wing Downforce by 15-25 kg',
        impact: 'Prevents rear lift at triple-digit speeds.',
        applyTrimDelta: -1,
      },
    ],
  },
  {
    id: 'curb-bounce',
    title: 'Severe Bouncing & Chattering over curbs / rumble strips',
    stage: 'Bumps & Curbing',
    symptom: 'Hitting apex curbing or road crests causes the car to bounce uncontrollably or deflect off the road.',
    diagnosis: 'Bump damping (compression) set too stiff, or ride height so low that the chassis is bottoming out on the bump stops.',
    remedies: [
      {
        system: 'Damping',
        action: 'Lower Bump Damping by 1.5 to 2.5 points front and rear',
        impact: 'Allows shocks to compress rapidly without shocking the chassis.',
      },
      {
        system: 'Springs',
        action: 'Raise Ride Height by 0.5 to 1.0 cm',
        impact: 'Restores suspension stroke buffer before bottoming out.',
      },
      {
        system: 'Damping',
        action: 'Slightly decrease Rebound Damping to match lower bump',
        impact: 'Maintains balanced ~55% bump-to-rebound ratio.',
      },
    ],
  },
  {
    id: 'launch-wheelspin',
    title: 'Severe Wheelspin During Standing Launch (Bogging or smoking tires)',
    stage: 'Launch',
    symptom: 'At the start line, the drive wheels spin excessively, losing several positions before gaining traction.',
    diagnosis: '1st gear ratio too short, rear tire pressure too high, or rear suspension too stiff to squat.',
    remedies: [
      {
        system: 'Gearing',
        action: 'Lengthen 1st Gear (e.g. from 2.85 to 2.30 - 2.45)',
        impact: 'Reduces excessive torque multiplication in first gear.',
      },
      {
        system: 'Tires',
        action: 'Lower Rear Tire Pressure by 0.15 to 0.20 bar',
        impact: 'Expands longitudinal tire footprint for instant dig.',
      },
      {
        system: 'Springs',
        action: 'Soften Rear Springs and soften Rear Bump damping',
        impact: 'Encourages rear squat, pressing tires firmly into the pavement.',
      },
    ],
  },
];

export const HandlingDoctor: React.FC<HandlingDoctorProps> = ({
  car,
  onApplyFixToTuner,
  onNavigateToTuner,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const [selectedIssueId, setSelectedIssueId] = useState<string>(HANDLING_ISSUES[0].id);
  const [appliedIssues, setAppliedIssues] = useState<Record<string, boolean>>({});

  const activeIssue = HANDLING_ISSUES.find((i) => i.id === selectedIssueId) || HANDLING_ISSUES[0];

  const handleApplyFix = (delta: number = 0) => {
    if (delta !== 0) {
      onApplyFixToTuner(delta);
    }
    setAppliedIssues((prev) => ({ ...prev, [activeIssue.id]: true }));
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div
        className={`border rounded-none p-5 lg:p-6 shadow-sm ${
          isLight
            ? 'bg-white border-zinc-300 text-[#18181B]'
            : 'fh6-glass border-white/15 text-white'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-none border ${
                isLight
                  ? 'bg-[#D4FF00] border-black text-black'
                  : 'bg-[#D4FF00]/15 border-[#D4FF00]/50 text-[#D4FF00]'
              }`}
            >
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h1
                className={`text-xl font-display font-black italic uppercase tracking-tight flex items-center flex-wrap gap-2 ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                <span>Handling Doctor &amp; Diagnostics</span>
                <span
                  className={`text-[11px] font-mono not-italic font-bold px-2 py-0.5 rounded-none border ${
                    isLight
                      ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300'
                      : 'bg-zinc-900 text-zinc-300 border-white/15'
                  }`}
                >
                  TELEMETRY TROUBLESHOOTER
                </span>
              </h1>
              <p
                className={`text-xs mt-1 max-w-2xl ${
                  isLight ? 'text-zinc-600' : 'text-zinc-400'
                }`}
              >
                Diagnose understeer, snap oversteer, curb bounce, and high-speed instability. Apply mechanical fixes directly to your active tune setup.
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 text-xs font-mono px-3 py-2 rounded-none border ${
              isLight
                ? 'bg-[#F4F5F7] border-zinc-300 text-zinc-600'
                : 'bg-black/40 border-white/15 text-zinc-400'
            }`}
          >
            <span>ACTIVE CAR:</span>
            <span
              className={`font-bold ${
                isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
              }`}
            >
              {car.name}
            </span>
          </div>
        </div>
      </div>

      {/* Main Diagnostic Workspace: Left Issues Menu / Right Solution Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Issue Selectors */}
        <div className="lg:col-span-5 space-y-2">
          <div className="bg-[#D4FF00] text-black px-3 py-1.5 font-display font-black italic text-xs tracking-wider uppercase border border-black/20">
            Common Handling Symptoms
          </div>
          {HANDLING_ISSUES.map((issue) => {
            const isSelected = issue.id === activeIssue.id;
            const isApplied = !!appliedIssues[issue.id];
            return (
              <button
                key={issue.id}
                onClick={() => setSelectedIssueId(issue.id)}
                className={`w-full text-left p-3.5 rounded-none border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? isLight
                      ? 'bg-white border-2 border-[#FF006E] shadow-md text-[#18181B]'
                      : 'bg-zinc-900 border-2 border-[#D4FF00] shadow-md text-white'
                    : isLight
                    ? 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:bg-[#F4F5F7]'
                    : 'bg-zinc-950/80 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-none border ${
                        isSelected
                          ? 'bg-[#D4FF00] text-black border-black/30'
                          : isLight
                          ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300'
                          : 'bg-zinc-800 text-zinc-300 border-white/10'
                      }`}
                    >
                      {issue.stage}
                    </span>
                    {isApplied && (
                      <span
                        className={`text-[10px] font-mono font-bold flex items-center gap-1 ${
                          isLight ? 'text-emerald-700' : 'text-emerald-400'
                        }`}
                      >
                        <CheckCircle className="w-3 h-3" />
                        Applied
                      </span>
                    )}
                  </div>
                  <h4
                    className={`text-xs font-bold line-clamp-1 ${
                      isLight ? 'text-[#18181B]' : 'text-white'
                    }`}
                  >
                    {issue.title}
                  </h4>
                </div>
                <ArrowRight
                  className={`w-4 h-4 shrink-0 mt-1 ${
                    isSelected
                      ? isLight
                        ? 'text-[#FF006E]'
                        : 'text-[#D4FF00]'
                      : isLight
                      ? 'text-zinc-400'
                      : 'text-zinc-600'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Right Column: Detailed Diagnostic Solution */}
        <div
          className={`lg:col-span-7 border rounded-none p-5 lg:p-6 space-y-5 shadow-sm ${
            isLight
              ? 'bg-white border-zinc-300 text-[#18181B]'
              : 'fh6-glass border-white/15 text-white'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className={`text-xs font-mono font-bold uppercase tracking-wider px-2 py-0.5 ${
                  isLight
                    ? 'bg-[#18181B] text-[#D4FF00]'
                    : 'bg-[#D4FF00]/15 text-[#D4FF00] border border-[#D4FF00]/40'
                }`}
              >
                STAGE: {activeIssue.stage}
              </span>
              <span
                className={`text-xs font-mono ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                ID: {activeIssue.id}
              </span>
            </div>
            <h2
              className={`text-lg font-display font-black italic uppercase mb-2.5 ${
                isLight ? 'text-[#18181B]' : 'text-white'
              }`}
            >
              {activeIssue.title}
            </h2>
            <div
              className={`p-3 rounded-none border text-xs leading-relaxed font-mono ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B]'
                  : 'bg-black/40 border-white/10 text-zinc-300'
              }`}
            >
              <span
                className={`block mb-0.5 text-[10px] font-bold uppercase ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                WHAT YOU EXPERIENCE:
              </span>
              {activeIssue.symptom}
            </div>
          </div>

          <div>
            <h3
              className={`text-xs font-mono font-bold uppercase tracking-wider mb-2 ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              Root Mechanical Cause
            </h3>
            <p
              className={`text-xs leading-relaxed p-3 rounded-none border ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300 text-zinc-800'
                  : 'bg-black/30 border-white/10 text-zinc-300'
              }`}
            >
              {activeIssue.diagnosis}
            </p>
          </div>

          <div>
            <h3
              className={`text-xs font-mono font-bold uppercase tracking-wider mb-2.5 ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              Step-by-Step Mechanical Remedies
            </h3>

            <div className="space-y-2">
              {activeIssue.remedies.map((remedy, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-none border text-xs flex items-start gap-3 ${
                    isLight
                      ? 'bg-[#F4F5F7] border-zinc-300'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-none border shrink-0 uppercase ${
                      isLight
                        ? 'bg-white text-[#FF006E] border-zinc-300'
                        : 'bg-zinc-900 text-[#D4FF00] border-white/15'
                    }`}
                  >
                    {remedy.system}
                  </span>
                  <div className="flex-1">
                    <p
                      className={`font-bold ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-100'
                      }`}
                    >
                      {remedy.action}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        isLight ? 'text-zinc-600' : 'text-zinc-400'
                      }`}
                    >
                      {remedy.impact}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Row */}
          <div
            className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
              isLight ? 'border-zinc-200' : 'border-white/10'
            }`}
          >
            <button
              onClick={() => {
                const remedyWithTrim = activeIssue.remedies.find((r) => r.applyTrimDelta !== undefined);
                handleApplyFix(remedyWithTrim?.applyTrimDelta || 0);
              }}
              className={`px-4 py-2 rounded-none text-xs font-mono font-bold uppercase transition-colors flex items-center gap-2 cursor-pointer border ${
                isLight
                  ? 'bg-[#D4FF00] hover:bg-[#c3eb00] text-black border-black/30'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-white border-white/20'
              }`}
            >
              <Wrench
                className={`w-4 h-4 ${
                  isLight ? 'text-black' : 'text-[#D4FF00]'
                }`}
              />
              <span>Apply Fix to Tuner Bias Trim</span>
            </button>

            <button
              onClick={onNavigateToTuner}
              className="px-4 py-2 bg-[#FF006E] hover:bg-[#e00060] text-white rounded-none text-xs font-mono font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span>View Tuner Telemetry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

