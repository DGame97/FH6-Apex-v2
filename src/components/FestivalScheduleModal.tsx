import React, { useState, useMemo } from 'react';
import { X, Clock, Trophy, CheckCircle2, Lock, ArrowRight, Calendar, Sparkles } from 'lucide-react';
import {
  ScheduledFestivalCarWithStatus,
  getFestivalPlaylistScheduleWithStatus,
  getTimeUntilNextReset,
} from '../services/festivalPlaylistService';
import { ForzaPiBadge } from './ForzaPiBadge';
import { getCurrentActivePlaylist } from '../data/festivalPlaylists';

interface FestivalScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCarInAutoshow?: (carName: string, year: number) => void;
  theme?: 'light' | 'dark';
}

export const FestivalScheduleModal: React.FC<FestivalScheduleModalProps> = ({
  isOpen,
  onClose,
  onSelectCarInAutoshow,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'AVAILABLE' | 'UPCOMING'>('ALL');

  const activePlaylist = useMemo(() => getCurrentActivePlaylist(), [isOpen]);
  const scheduleList = useMemo(() => {
    const raw = getFestivalPlaylistScheduleWithStatus();
    return [...raw].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'UPCOMING' ? -1 : 1;
      }
      const timeA = Date.parse(a.unlockUtc);
      const timeB = Date.parse(b.unlockUtc);
      // Upcoming: soonest first; Available: newest series first
      return a.status === 'UPCOMING' ? timeA - timeB : timeB - timeA;
    });
  }, [isOpen]);
  const resetCountdown = useMemo(() => getTimeUntilNextReset(), [isOpen]);

  const filteredSchedule = useMemo(() => {
    if (activeFilter === 'AVAILABLE') {
      return scheduleList.filter((s) => s.status === 'AVAILABLE_NOW');
    }
    if (activeFilter === 'UPCOMING') {
      return scheduleList.filter((s) => s.status === 'UPCOMING');
    }
    return scheduleList;
  }, [scheduleList, activeFilter]);

  const availableCount = useMemo(
    () => scheduleList.filter((s) => s.status === 'AVAILABLE_NOW').length,
    [scheduleList]
  );
  const upcomingCount = useMemo(
    () => scheduleList.filter((s) => s.status === 'UPCOMING').length,
    [scheduleList]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="festival-schedule-title"
      data-testid="festival-schedule-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        className={`w-full max-w-4xl max-h-[92vh] flex flex-col rounded-none border shadow-2xl overflow-hidden ${
          isLight
            ? 'bg-[#E6E8EC] border-zinc-400 text-[#18181B]'
            : 'bg-[#0F1115] border-white/20 text-white'
        }`}
      >
        {/* MODAL HEADER */}
        <div
          className={`px-4 sm:px-6 py-3.5 border-b flex items-center justify-between shrink-0 ${
            isLight ? 'bg-white border-zinc-300' : 'bg-zinc-950 border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-[#FF006E] text-white">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#FF006E]">
                  PLAYGROUND GAMES GLOBAL CALENDAR
                </span>
                <span className="text-[10px] font-mono opacity-60">·</span>
                <span className="text-[10px] font-mono opacity-70">Weekly Thursday Drops</span>
              </div>
              <h2
                id="festival-schedule-title"
                className="text-lg sm:text-xl font-display font-black italic uppercase tracking-wider"
              >
                FESTIVAL PLAYLIST SCHEDULE &amp; REWARD DROPS
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Festival Playlist Schedule"
            data-testid="close-festival-modal-btn"
            className={`p-1.5 border rounded-none cursor-pointer transition-colors ${
              isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 text-black border-zinc-300'
                : 'bg-zinc-900 hover:bg-zinc-800 text-white border-white/15'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RESET INFO & COUNTDOWN CALLOUT BANNER */}
        <div
          className={`px-4 sm:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 text-xs font-mono ${
            isLight
              ? 'bg-[#F4F5F7] border-zinc-300 text-zinc-700'
              : 'bg-black/40 border-white/10 text-zinc-300'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-[#FF006E] shrink-0" />
            <span
              data-testid="modal-active-series-banner"
              className="px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider bg-[#FF006E] text-white shrink-0"
            >
              Series {activePlaylist.activeSeries.seriesNumber} · {activePlaylist.activeSeries.seriesTitle}
            </span>
            <span className="truncate">
              Reset Cycle:{' '}
              <strong className={isLight ? 'text-black' : 'text-white'}>
                Every Thursday at 14:30 UTC
              </strong>{' '}
              (15:30 Hungary CET / 16:30 CEST)
            </span>
          </div>

          <div
            data-testid="modal-reset-countdown"
            className={`inline-flex items-center gap-2 px-3 py-1 font-mono font-black border tabular-nums shrink-0 ${
              isLight
                ? 'bg-white border-zinc-300 text-[#18181B]'
                : 'bg-zinc-900 border-white/15 text-[#D4FF00]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#FF006E] shrink-0" />
            <span>Next Series Reset: {resetCountdown.formatted}</span>
          </div>
        </div>

        {/* FILTER BUTTON TABS */}
        <div
          className={`px-4 sm:px-6 py-2 border-b flex items-center gap-2 shrink-0 ${
            isLight ? 'bg-white border-zinc-300' : 'bg-zinc-950/70 border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            data-testid="modal-tab-all"
            className={`px-3 py-1 text-xs font-mono font-black uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              activeFilter === 'ALL'
                ? isLight
                  ? 'bg-black text-[#D4FF00] border-black'
                  : 'bg-[#D4FF00] text-black border-[#D4FF00]'
                : isLight
                ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
            }`}
          >
            All Rewards ({scheduleList.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('AVAILABLE')}
            data-testid="modal-tab-available"
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-black uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              activeFilter === 'AVAILABLE'
                ? 'bg-[#10B981] text-white border-[#10B981]'
                : isLight
                ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Available Now ({availableCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('UPCOMING')}
            data-testid="modal-tab-upcoming"
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-black uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              activeFilter === 'UPCOMING'
                ? 'bg-[#FF006E] text-white border-[#FF006E]'
                : isLight
                ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-300 hover:bg-zinc-200'
                : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Upcoming Drops ({upcomingCount})</span>
          </button>
        </div>

        {/* SCHEDULE CARS LIST (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 fh-vscroll">
          {filteredSchedule.map((entry) => {
            const isUnlocked = entry.status === 'AVAILABLE_NOW';

            return (
              <div
                key={entry.id}
                data-testid={`schedule-entry-${entry.id}`}
                className={`p-3.5 sm:p-4 border rounded-none transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  isLight
                    ? 'bg-white border-zinc-300 text-[#18181B]'
                    : 'bg-zinc-900/90 border-white/15 text-white'
                } ${
                  !isUnlocked
                    ? isLight
                      ? 'border-l-4 border-l-[#FF006E]'
                      : 'border-l-4 border-l-[#FF006E]'
                    : isLight
                    ? 'border-l-4 border-l-[#10B981]'
                    : 'border-l-4 border-l-[#10B981]'
                }`}
              >
                {/* Left: Series & Season + Name + PI */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider ${
                        isLight
                          ? 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                          : 'bg-black text-zinc-300 border border-white/10'
                      }`}
                    >
                      {entry.series} · {entry.season}
                    </span>

                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider ${
                        entry.category === 'Series History' || entry.points === 0
                          ? entry.category === 'Series History'
                            ? 'bg-amber-500 text-black'
                            : 'bg-violet-600 text-white'
                          : isLight
                          ? 'bg-zinc-900 text-[#D4FF00]'
                          : 'bg-zinc-800 text-[#D4FF00] border border-white/10'
                      }`}
                    >
                      {entry.category === 'Series History'
                        ? 'HISTORY'
                        : entry.points > 0
                        ? `${entry.points} PTS`
                        : entry.category.toUpperCase()}
                    </span>

                    {entry.isNewToHorizon && (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider bg-indigo-600 text-white">
                        NEW TO HORIZON
                      </span>
                    )}

                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider bg-[#10B981] text-white">
                        <CheckCircle2 className="w-3 h-3" />
                        AVAILABLE NOW
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-black uppercase tracking-wider bg-[#FF006E] text-white">
                        <Lock className="w-3 h-3" />
                        DROPS IN {entry.countdown.toUpperCase()}
                      </span>
                    )}

                    <span className="text-[10px] font-mono opacity-65">
                      {entry.hungaryTimeLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <ForzaPiBadge
                      pi={entry.pi}
                      piClass={entry.piClass}
                      size="sm"
                    />
                    <h3 className="text-base sm:text-lg font-display font-black italic uppercase tracking-wider truncate">
                      {entry.year} {entry.carName}
                    </h3>
                  </div>

                  {/* Telemetry Snapshot Chips */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono mt-2 opacity-85">
                    <span className="font-bold">{entry.engine}</span>
                    <span>·</span>
                    <span className="font-black text-[#FF006E]">{entry.powerHp} hp</span>
                    <span>·</span>
                    <span>{entry.torqueNm} Nm</span>
                    <span>·</span>
                    <span>{entry.weightKg} kg</span>
                    <span>·</span>
                    <span className="font-bold">{entry.drivetrain}</span>
                    <span>·</span>
                    <span className="opacity-75">{entry.country}</span>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="shrink-0 flex items-center gap-2">
                  {isUnlocked && onSelectCarInAutoshow ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCarInAutoshow(entry.carName, entry.year);
                        onClose();
                      }}
                      data-testid={`select-car-btn-${entry.id}`}
                      className="w-full md:w-auto px-3.5 py-2 bg-[#D4FF00] hover:bg-[#c2eb00] text-black font-display font-black italic uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 border border-black/20 cursor-pointer transition-all"
                    >
                      <span>VIEW IN AUTOSHOW</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div
                      className={`px-3 py-1.5 text-[11px] font-mono border text-center ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-300 text-zinc-600'
                          : 'bg-black/50 border-white/10 text-zinc-400'
                      }`}
                    >
                      <span className="block font-black text-[#FF006E]">
                        UNLOCKS {entry.countdown}
                      </span>
                      <span className="text-[10px] opacity-75">
                        Auto-added {entry.hungaryTimeLabel.replace('· ', 'at ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* MODAL FOOTER */}
        <div
          className={`px-4 sm:px-6 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
            isLight
              ? 'bg-white border-zinc-300 text-zinc-600'
              : 'bg-zinc-950 border-white/10 text-zinc-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#FF006E]" />
            <span>
              All unlocked cars automatically receive verified Forza Wiki specs and infobox thumbnails.
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-1.5 text-xs font-mono font-bold uppercase rounded-none border cursor-pointer ${
              isLight
                ? 'bg-[#F4F5F7] hover:bg-zinc-200 text-black border-zinc-300'
                : 'bg-zinc-900 hover:bg-zinc-800 text-white border-white/15'
            }`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
