import React from 'react';
import { DocumentStats, ThemeMode } from '../utils/workspace';

interface StatusFooterProps {
  stats: DocumentStats;
  theme: ThemeMode;
  lastSaved: Date | null;
  isFocusMode: boolean;
  setIsFocusMode: (val: boolean) => void;
}

export const StatusFooter: React.FC<StatusFooterProps> = ({
  stats,
  theme,
  lastSaved,
  isFocusMode,
  setIsFocusMode,
}) => {
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return 'border-zinc-800 bg-zinc-950/70 text-zinc-400';
    }
    if (theme === 'sepia') {
      return 'border-[#ebdcc5] bg-[#f7f0e0]/80 text-[#78654d]';
    }
    return 'border-zinc-200 bg-zinc-50/80 text-zinc-500';
  };

  return (
    <footer
      className={`border-t py-2 px-4 text-xs transition-colors backdrop-blur-sm ${getThemeClasses()}`}
      data-testid="status-footer"
    >
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left: Document text statistics */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">
              {stats.words.toLocaleString()}
            </span>
            <span>{stats.words === 1 ? 'word' : 'words'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">
              {stats.characters.toLocaleString()}
            </span>
            <span>chars</span>
          </div>

          {stats.readingTimeMinutes > 0 && (
            <div className="hidden sm:flex items-center gap-1.5">
              <span>~{stats.readingTimeMinutes} min read</span>
            </div>
          )}
        </div>

        {/* Right: Saving state & helper shortcuts */}
        <div className="flex items-center gap-3">
          {lastSaved && (
            <span className="text-[11px] opacity-75">
              Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
          {isFocusMode ? (
            <button
              onClick={() => setIsFocusMode(false)}
              className="text-[11px] underline hover:opacity-100 transition-opacity"
            >
              Exit Focus Mode (Esc)
            </button>
          ) : (
            <span className="hidden md:inline text-[11px] opacity-60">
              Clean distraction-free canvas &middot; Auto-saved locally
            </span>
          )}
        </div>
      </div>
    </footer>
  );
};
