import React from 'react';
import { ActiveTab } from '../types';
import { PIClass } from '../data/cars';
import { ForzaPiBadge } from './ForzaPiBadge';
import {
  Upload,
  Car as CarIcon,
  Sliders,
  Wrench,
  Stethoscope,
  BookmarkCheck,
  Star,
  Sun,
  Moon,
} from 'lucide-react';
import { useInputMode } from '../hooks/useInputMode';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenImport: () => void;
  selectedCarName?: string;
  selectedCarYear?: number;
  selectedCarPi?: string;
  selectedCarPiClass?: PIClass;
  savedCount: number;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

const MODE_ORDER: ActiveTab[] = [
  'roster',
  'upgrade-rules',
  'calculator',
  'doctor',
  'saved-tunes',
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenImport,
  selectedCarName,
  selectedCarYear,
  selectedCarPi,
  selectedCarPiClass,
  savedCount,
  theme = 'light',
  onToggleTheme,
}) => {
  const isLight = theme === 'light';
  const { isTouch } = useInputMode();

  const handleCycleMode = (dir: -1 | 1) => {
    const idx = MODE_ORDER.indexOf(activeTab);
    const nextIdx = (idx + dir + MODE_ORDER.length) % MODE_ORDER.length;
    onTabChange(MODE_ORDER[nextIdx]);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors ${
          isLight
            ? 'bg-white/95 border-zinc-300 text-[#18181B] shadow-sm'
            : 'bg-[#0b0c10]/95 border-white/15 text-white shadow-lg'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 min-h-14 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          {/* Zone 1: Brand Mark + Active Car HUD (Split PI + Active Car Name) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => onTabChange('roster')}
              className="flex items-center gap-2 text-left group cursor-pointer focus:outline-none shrink-0"
              title="FH6 Apex — Return to Autoshow"
            >
              <div className="w-8 h-8 rounded-none bg-[#D4FF00] text-black flex items-center justify-center font-display font-black italic text-lg tracking-tighter border border-black/40 shadow-[0_0_12px_rgba(212,255,0,0.35)]">
                6
              </div>
              <div className="hidden sm:block">
                <span
                  className={`font-display font-black italic tracking-tight text-base transition-colors uppercase leading-none block ${
                    isLight
                      ? 'text-[#18181B] group-hover:text-black'
                      : 'text-white group-hover:text-[#D4FF00]'
                  }`}
                >
                  FH6 APEX
                </span>
                <span
                  className={`text-[9px] font-mono tracking-widest uppercase block ${
                    isLight ? 'text-zinc-500' : 'text-zinc-400'
                  }`}
                >
                  HORIZON STUDIO
                </span>
              </div>
            </button>

            {selectedCarName && (
              <button
                onClick={() => onTabChange(activeTab === 'roster' ? 'calculator' : 'roster')}
                className={`hidden xl:flex items-center gap-2 pl-2.5 border-l text-left cursor-pointer group min-w-0 max-w-[170px] 2xl:max-w-[225px] ${
                  isLight ? 'border-zinc-300' : 'border-white/15'
                }`}
                title={`Active Car: ${selectedCarYear ? `${selectedCarYear} ` : ''}${selectedCarName}`}
              >
                {selectedCarPi && (
                  <ForzaPiBadge pi={selectedCarPi} piClass={selectedCarPiClass} size="sm" />
                )}
                <span
                  className={`truncate font-display font-black italic uppercase tracking-wide text-xs 2xl:text-sm transition-colors ${
                    isLight
                      ? 'text-[#18181B] group-hover:text-[#FF006E]'
                      : 'text-[#FACC15] group-hover:text-[#D4FF00]'
                  }`}
                >
                  {selectedCarYear ? `${selectedCarYear} ` : ''}
                  {selectedCarName}
                </span>
              </button>
            )}
          </div>

          {/* Zone 2: Authentic Forza LB / RB Mode Navigation */}
          <nav
            aria-label="Primary Modes"
            className={`hidden md:flex items-center border rounded-none shrink-0 ${
              isLight
                ? 'bg-[#E6E8EC] border-zinc-300'
                : 'bg-zinc-950 border-white/15'
            }`}
          >
            <button
              type="button"
              onClick={() => handleCycleMode(-1)}
              className={`px-2 py-2 font-mono text-[10px] font-black tracking-wider border-r cursor-pointer transition-colors ${
                isLight
                  ? 'bg-zinc-200 hover:bg-zinc-300 text-zinc-800 border-zinc-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-white/10'
              }`}
              title={isTouch ? 'Previous Mode' : 'Previous Mode (LB)'}
            >
              {isTouch ? '◀' : 'LB'}
            </button>

            <button
              onClick={() => onTabChange('roster')}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] xl:text-xs font-display font-black italic uppercase tracking-wider rounded-none transition-all cursor-pointer border-r whitespace-nowrap ${
                isLight ? 'border-zinc-300' : 'border-white/10'
              } ${
                activeTab === 'roster'
                  ? 'bg-white text-black border-b-[3px] border-b-[#D4FF00] shadow-xs'
                  : isLight
                  ? 'text-zinc-700 hover:text-black hover:bg-white/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <CarIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Autoshow</span>
            </button>

            <button
              onClick={() => onTabChange('upgrade-rules')}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] xl:text-xs font-display font-black italic uppercase tracking-wider rounded-none transition-all cursor-pointer border-r whitespace-nowrap ${
                isLight ? 'border-zinc-300' : 'border-white/10'
              } ${
                activeTab === 'upgrade-rules'
                  ? 'bg-white text-black border-b-[3px] border-b-[#D4FF00] shadow-xs'
                  : isLight
                  ? 'text-zinc-700 hover:text-black hover:bg-white/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>Upgrade Shop</span>
            </button>

            <button
              onClick={() => onTabChange('calculator')}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] xl:text-xs font-display font-black italic uppercase tracking-wider rounded-none transition-all cursor-pointer border-r whitespace-nowrap ${
                isLight ? 'border-zinc-300' : 'border-white/10'
              } ${
                activeTab === 'calculator'
                  ? 'bg-white text-black border-b-[3px] border-b-[#D4FF00] shadow-xs'
                  : isLight
                  ? 'text-zinc-700 hover:text-black hover:bg-white/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>Tuning Garage</span>
            </button>

            <button
              onClick={() => onTabChange('doctor')}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] xl:text-xs font-display font-black italic uppercase tracking-wider rounded-none transition-all cursor-pointer border-r whitespace-nowrap ${
                isLight ? 'border-zinc-300' : 'border-white/10'
              } ${
                activeTab === 'doctor'
                  ? 'bg-white text-black border-b-[3px] border-b-[#D4FF00] shadow-xs'
                  : isLight
                  ? 'text-zinc-700 hover:text-black hover:bg-white/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5 shrink-0" />
              <span>Doctor</span>
            </button>

            <button
              onClick={() => onTabChange('saved-tunes')}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[11px] xl:text-xs font-display font-black italic uppercase tracking-wider rounded-none transition-all cursor-pointer border-r whitespace-nowrap ${
                isLight ? 'border-zinc-300' : 'border-white/10'
              } ${
                activeTab === 'saved-tunes'
                  ? 'bg-white text-black border-b-[3px] border-b-[#D4FF00] shadow-xs'
                  : isLight
                  ? 'text-zinc-700 hover:text-black hover:bg-white/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
              <span>My Garage ({savedCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleCycleMode(1)}
              className={`px-2 py-2 font-mono text-[10px] font-black tracking-wider cursor-pointer transition-colors ${
                isLight
                  ? 'bg-zinc-200 hover:bg-zinc-300 text-zinc-800'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
              }`}
              title={isTouch ? 'Next Mode' : 'Next Mode (RB)'}
            >
              {isTouch ? '▶' : 'RB'}
            </button>
          </nav>

          {/* Zone 3: Player Level + Credits + Import + Light/Dark Studio Theme Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`flex items-center gap-1 px-2 py-1 border rounded-none font-mono font-black text-xs ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300 text-[#18181B]'
                  : 'bg-zinc-900 border-white/15 text-white'
              }`}
              title="Horizon Prestige Level"
            >
              <Star className="w-3.5 h-3.5 text-[#D97706] fill-[#FACC15]" />
              <span className="tabular-nums">142</span>
            </div>

            <div
              className={`flex items-center gap-1 px-2 py-1 border rounded-none font-mono font-black text-xs tabular-nums ${
                isLight
                  ? 'bg-[#18181B] border-black text-[#D4FF00]'
                  : 'bg-zinc-950 border-[#FACC15]/40 text-[#FACC15]'
              }`}
              title="Player Horizon Credits"
            >
              <span className="text-[10px] font-extrabold uppercase tracking-tight">
                CR
              </span>
              <span>45,417,100</span>
            </div>

            <button
              onClick={onOpenImport}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs font-mono font-bold uppercase tracking-wider border rounded-none transition-all whitespace-nowrap cursor-pointer ${
                isLight
                  ? 'bg-[#F4F5F7] hover:bg-[#D4FF00] text-[#18181B] border-zinc-300 hover:border-black'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-white/15 hover:border-[#D4FF00]'
              }`}
              title="Import or paste additional car roster data"
            >
              <Upload className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-[#FF006E]' : 'text-[#D4FF00]'}`} />
              <span className="hidden sm:inline">Import</span>
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                data-testid="theme-toggle-btn"
                aria-label={`Switch to ${isLight ? 'Dark Carbon' : 'Light Studio'} theme`}
                title={`Switch to ${isLight ? 'Dark Carbon' : 'Light Studio'} mode`}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-black uppercase tracking-wider border rounded-none transition-all whitespace-nowrap cursor-pointer ${
                  isLight
                    ? 'bg-[#18181B] text-[#D4FF00] border-black hover:bg-black'
                    : 'bg-white text-black border-white hover:bg-[#D4FF00]'
                }`}
              >
                {isLight ? (
                  <>
                    <Moon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">DARK</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 shrink-0 text-[#E86510]" />
                    <span className="hidden sm:inline">LIGHT</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sticky Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile Navigation"
        data-testid="mobile-bottom-nav"
        className={`md:hidden fixed bottom-0 inset-x-0 z-50 backdrop-blur-lg border-t flex justify-around py-1.5 px-1 pb-[env(safe-area-inset-bottom)] ${
          isLight
            ? 'bg-white/95 border-zinc-300'
            : 'bg-[#0b0c10]/95 border-white/15'
        }`}
      >
        <button
          onClick={() => onTabChange('roster')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-none text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer ${
            activeTab === 'roster'
              ? 'text-black bg-[#D4FF00]'
              : isLight
              ? 'text-zinc-600 hover:text-black'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <CarIcon className="w-4 h-4" />
          <span>Autoshow</span>
        </button>

        <button
          onClick={() => onTabChange('upgrade-rules')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-none text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer ${
            activeTab === 'upgrade-rules'
              ? 'text-black bg-[#D4FF00]'
              : isLight
              ? 'text-zinc-600 hover:text-black'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Upgrades</span>
        </button>

        <button
          onClick={() => onTabChange('calculator')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-none text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer ${
            activeTab === 'calculator'
              ? 'text-black bg-[#D4FF00]'
              : isLight
              ? 'text-zinc-600 hover:text-black'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Tuning</span>
        </button>

        <button
          onClick={() => onTabChange('doctor')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-none text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer ${
            activeTab === 'doctor'
              ? 'text-black bg-[#D4FF00]'
              : isLight
              ? 'text-zinc-600 hover:text-black'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
          <span>Doctor</span>
        </button>

        <button
          onClick={() => onTabChange('saved-tunes')}
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-none text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer ${
            activeTab === 'saved-tunes'
              ? 'text-black bg-[#D4FF00]'
              : isLight
              ? 'text-zinc-600 hover:text-black'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>Garage</span>
        </button>
      </nav>
    </>
  );
};
