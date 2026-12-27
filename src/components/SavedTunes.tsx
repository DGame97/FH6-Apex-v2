import React, { useState } from 'react';
import { SavedTune } from '../types';
import { Car } from '../data/cars';
import { getPIBadgeColor } from './CarRoster';
import { ForzaPiBadge } from './ForzaPiBadge';
import { BookmarkCheck, Trash2, Copy, Check, ArrowRight, Gauge, FileText, Download } from 'lucide-react';

interface SavedTunesProps {
  savedTunes: SavedTune[];
  allCars: Car[];
  onLoadTune: (savedTune: SavedTune) => void;
  onDeleteTune: (tuneId: string) => void;
  theme?: 'light' | 'dark';
}

export const SavedTunes: React.FC<SavedTunesProps> = ({
  savedTunes,
  allCars,
  onLoadTune,
  onDeleteTune,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyTune = (tune: SavedTune) => {
    const text = `
=== FORZA HORIZON 6 SAVED SETUP ===
Setup Name: ${tune.tuneName}
Vehicle: ${tune.carName} (${tune.carYear})
Class: ${tune.piClass} | Discipline: ${tune.discipline.toUpperCase()}
Drivetrain: ${tune.drivetrain} | Weight: ${tune.weightKg} kg (${tune.frontWeightPct}% Front)
Power: ${tune.powerHp} hp | Torque: ${tune.torqueNm} Nm

[TIRES] Front: ${tune.tune.tires.frontBar} bar | Rear: ${tune.tune.tires.rearBar} bar
[GEARING] Final Drive: ${tune.tune.gearing.finalDrive} | Top Speed: ${tune.tune.gearing.estimatedTopSpeedKmh} km/h
[ALIGNMENT] Camber: F ${tune.tune.alignment.camberFrontDeg}° / R ${tune.tune.alignment.camberRearDeg}° | Caster: ${tune.tune.alignment.casterDeg}°
[ARBs] Front: ${tune.tune.antiRollBars.frontArb} | Rear: ${tune.tune.antiRollBars.rearArb}
[SPRINGS] F: ${tune.tune.springs.frontSpringKgf} kgf/mm | R: ${tune.tune.springs.rearSpringKgf} kgf/mm
[HEIGHT] F: ${tune.tune.springs.rideHeightFrontCm} cm | R: ${tune.tune.springs.rideHeightRearCm} cm
[DAMPING] Reb: F ${tune.tune.damping.reboundFront} / R ${tune.tune.damping.reboundRear} | Bump: F ${tune.tune.damping.bumpFront} / R ${tune.tune.damping.bumpRear}
[AERO] Front: ${tune.tune.aero.frontAeroKg} kg | Rear: ${tune.tune.aero.rearAeroKg} kg
[BRAKING] Balance: ${tune.tune.braking.balanceFrontPct}% Front | Pressure: ${tune.tune.braking.pressurePct}%
====================================
`.trim();

    navigator.clipboard.writeText(text);
    setCopiedId(tune.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportAllJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(savedTunes, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'fh6_apex_saved_tunes.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-none border ${
                isLight
                  ? 'bg-[#D4FF00] border-black text-black'
                  : 'bg-[#D4FF00]/15 border-[#D4FF00]/50 text-[#D4FF00]'
              }`}
            >
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <div>
              <h1
                className={`text-xl font-display font-black italic uppercase tracking-tight flex items-center flex-wrap gap-2 ${
                  isLight ? 'text-[#18181B]' : 'text-white'
                }`}
              >
                <span>My Saved Setups Garage</span>
                <span
                  className={`text-[11px] font-mono not-italic font-bold px-2 py-0.5 rounded-none border ${
                    isLight
                      ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300'
                      : 'bg-zinc-900 text-zinc-300 border-white/15'
                  }`}
                >
                  {savedTunes.length} {savedTunes.length === 1 ? 'TUNE' : 'TUNES'}
                </span>
              </h1>
              <p className={`text-xs mt-1 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                Your custom saved setups and telemetry tunes stored locally in your browser.
              </p>
            </div>
          </div>

          {savedTunes.length > 0 && (
            <button
              onClick={handleExportAllJson}
              className={`px-3 py-1.5 border rounded-none text-xs font-mono font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-zinc-200 text-[#18181B] border-zinc-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-white/15'
              }`}
            >
              <Download
                className={`w-3.5 h-3.5 ${
                  isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
                }`}
              />
              <span>Export Garage (JSON)</span>
            </button>
          )}
        </div>
      </div>

      {/* Tunes List */}
      {savedTunes.length === 0 ? (
        <div
          className={`p-12 text-center border rounded-none ${
            isLight
              ? 'bg-white border-zinc-300 text-[#18181B]'
              : 'fh6-glass border-white/15 text-white'
          }`}
        >
          <FileText
            className={`w-10 h-10 mx-auto mb-3 ${
              isLight ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          />
          <h3
            className={`text-base font-display font-black italic uppercase ${
              isLight ? 'text-[#18181B]' : 'text-zinc-200'
            }`}
          >
            No saved setups yet
          </h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
            Go to the Tuning Garage tab, adjust your vehicle parameters, and click &quot;Save Setup&quot; to build your garage.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savedTunes.map((tune) => (
            <div
              key={tune.id}
              className={`border rounded-none p-4 flex flex-col justify-between transition-all ${
                isLight
                  ? 'bg-white border-zinc-300 hover:border-[#FF006E] shadow-sm text-[#18181B]'
                  : 'fh6-glass border-white/15 hover:border-[#D4FF00]/60 text-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <ForzaPiBadge piClass={tune.piClass} piNumber={tune.piNumber} />
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span
                      className={`font-bold uppercase px-1.5 py-0.5 ${
                        isLight
                          ? 'bg-[#D4FF00] text-black'
                          : 'bg-[#D4FF00]/15 text-[#D4FF00]'
                      }`}
                    >
                      {tune.discipline}
                    </span>
                    <span className={isLight ? 'text-zinc-400' : 'text-zinc-600'}>·</span>
                    <span
                      className={`font-bold ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.drivetrain}
                    </span>
                  </div>
                </div>

                <h3
                  className={`font-display font-black italic uppercase text-base line-clamp-1 ${
                    isLight ? 'text-[#18181B]' : 'text-white'
                  }`}
                >
                  {tune.tuneName}
                </h3>
                <p
                  className={`text-xs font-mono mt-0.5 ${
                    isLight ? 'text-zinc-600' : 'text-zinc-400'
                  }`}
                >
                  {tune.carName} ({tune.carYear})
                </p>

                {/* Quick specs strip */}
                <div
                  className={`grid grid-cols-3 gap-2 text-center py-2 px-2 rounded-none border my-3 text-xs font-mono ${
                    isLight
                      ? 'bg-[#F4F5F7] border-zinc-300'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div>
                    <span className="text-[10px] text-zinc-500 block">WEIGHT</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.weightKg} kg
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block">POWER</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.powerHp} hp
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block">TOP SPD</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'
                      }`}
                    >
                      {tune.tune.gearing.estimatedTopSpeedKmh} km/h
                    </span>
                  </div>
                </div>

                {/* Metric key readouts */}
                <div
                  className={`space-y-1 text-xs font-mono p-2.5 rounded-none border mb-3 ${
                    isLight
                      ? 'bg-[#F4F5F7]/70 border-zinc-200 text-zinc-600'
                      : 'bg-black/30 border-white/10 text-zinc-400'
                  }`}
                >
                  <div className="flex justify-between">
                    <span>Tires:</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.tune.tires.frontBar} / {tune.tune.tires.rearBar} bar
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>ARBs:</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.tune.antiRollBars.frontArb} / {tune.tune.antiRollBars.rearArb}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Springs:</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLight ? 'text-[#18181B]' : 'text-zinc-200'
                      }`}
                    >
                      {tune.tune.springs.frontSpringKgf} / {tune.tune.springs.rearSpringKgf} kgf/mm
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div
                className={`pt-3 border-t flex items-center justify-between gap-2 ${
                  isLight ? 'border-zinc-200' : 'border-white/10'
                }`}
              >
                <button
                  onClick={() => onLoadTune(tune)}
                  className="flex-1 py-1.5 px-3 bg-[#FF006E] hover:bg-[#e00060] text-white rounded-none text-xs font-mono font-bold uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>Load Setup</span>
                </button>

                <button
                  onClick={() => handleCopyTune(tune)}
                  className={`p-1.5 rounded-none text-xs transition-colors cursor-pointer border ${
                    isLight
                      ? 'bg-[#F4F5F7] hover:bg-zinc-200 text-[#18181B] border-zinc-300'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-white/15'
                  }`}
                  title="Copy Tune Sheet"
                  aria-label="Copy Tune Sheet"
                >
                  {copiedId === tune.id ? (
                    <Check
                      className={`w-4 h-4 ${
                        isLight ? 'text-emerald-700' : 'text-emerald-400'
                      }`}
                    />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>

                <button
                  onClick={() => onDeleteTune(tune.id)}
                  className={`p-1.5 rounded-none text-xs transition-colors cursor-pointer border ${
                    isLight
                      ? 'bg-[#F4F5F7] hover:bg-rose-50 hover:border-rose-400 text-zinc-600 hover:text-rose-700 border-zinc-300'
                      : 'bg-zinc-900 hover:bg-rose-950/50 hover:border-rose-800 text-zinc-400 hover:text-rose-400 border-white/15'
                  }`}
                  title="Delete setup"
                  aria-label="Delete setup"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

