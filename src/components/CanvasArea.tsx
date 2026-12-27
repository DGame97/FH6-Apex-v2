import React, { useRef, useEffect } from 'react';
import { CanvasBackground, ThemeMode } from '../utils/workspace';
import { Sparkles, CheckSquare, Edit3, Compass } from 'lucide-react';

interface CanvasAreaProps {
  content: string;
  onChange: (value: string) => void;
  bgPattern: CanvasBackground;
  theme: ThemeMode;
  isFocusMode: boolean;
  onSelectTemplate: (templateId: 'blank' | 'todo' | 'scratchpad' | 'ideas') => void;
}

export const CanvasArea: React.FC<CanvasAreaProps> = ({
  content,
  onChange,
  bgPattern,
  theme,
  isFocusMode,
  onSelectTemplate,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus on load or when entering focus mode
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isFocusMode]);

  const getContainerPatternClass = () => {
    if (bgPattern === 'plain') return '';
    if (bgPattern === 'dots') {
      if (theme === 'dark') return 'bg-pattern-dots-dark';
      if (theme === 'sepia') return 'bg-pattern-dots-sepia';
      return 'bg-pattern-dots-light';
    }
    if (bgPattern === 'grid') {
      if (theme === 'dark') return 'bg-pattern-grid-dark';
      if (theme === 'sepia') return 'bg-pattern-grid-sepia';
      return 'bg-pattern-grid-light';
    }
    if (bgPattern === 'ruled') {
      if (theme === 'dark') return 'bg-pattern-ruled-dark';
      if (theme === 'sepia') return 'bg-pattern-ruled-sepia';
      return 'bg-pattern-ruled-light';
    }
    return '';
  };

  const getThemeTextClass = () => {
    if (theme === 'dark') {
      return 'text-zinc-100 placeholder:text-zinc-600 caret-zinc-200';
    }
    if (theme === 'sepia') {
      return 'text-[#362718] placeholder:text-[#9e8f79] caret-[#56422f]';
    }
    return 'text-zinc-900 placeholder:text-zinc-400 caret-zinc-800';
  };

  return (
    <div
      className={`flex-1 relative flex flex-col items-center overflow-y-auto px-4 sm:px-8 py-6 transition-colors duration-200 ${getContainerPatternClass()}`}
    >
      <div
        className={`w-full max-w-3xl flex-1 flex flex-col transition-all duration-300 ${
          isFocusMode ? 'my-2 max-w-4xl' : 'my-0'
        }`}
      >
        <textarea
          ref={textareaRef}
          aria-label="Blank Canvas Workspace"
          data-testid="canvas-textarea"
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Start typing your notes, code, thoughts, or outline here..."
          spellCheck={false}
          className={`w-full flex-1 min-h-[460px] p-4 sm:p-6 bg-transparent resize-none focus:outline-none text-base sm:text-lg leading-relaxed font-sans transition-colors ${getThemeTextClass()} ${
            bgPattern === 'ruled' ? 'leading-[32px] pt-[7px]' : ''
          }`}
        />

        {/* Empty Slate Friendly Guide */}
        {content.trim().length === 0 && (
          <div
            className={`mt-4 mb-8 p-5 rounded-xl border border-dashed text-sm transition-all ${
              theme === 'dark'
                ? 'border-zinc-800 bg-zinc-900/30 text-zinc-400'
                : theme === 'sepia'
                ? 'border-[#e0d4be] bg-[#f8f1df]/60 text-[#6d5b45]'
                : 'border-zinc-200 bg-zinc-50/70 text-zinc-500'
            }`}
          >
            <div className="flex items-center gap-2 font-medium mb-2 text-zinc-700 dark:text-zinc-300">
              <Compass className="w-4 h-4 text-indigo-500" />
              <span>Blank Canvas Ready</span>
            </div>
            <p className="text-xs mb-3 leading-relaxed">
              This is a clean, minimal workspace. You can type freely, paste snippets, or choose a quick starter template below:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={() => onSelectTemplate('scratchpad')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  theme === 'dark'
                    ? 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                    : theme === 'sepia'
                    ? 'border-[#e4d8c2] hover:border-[#cfc1a5] bg-[#fffcf7] text-[#483724] hover:bg-[#faf4e6]'
                    : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 shadow-xs'
                }`}
              >
                <Edit3 className="w-4 h-4 mt-0.5 text-zinc-400 shrink-0" />
                <div>
                  <div className="font-medium text-xs">Scratchpad</div>
                  <div className="text-[11px] opacity-70">Quick bulleted notes</div>
                </div>
              </button>

              <button
                onClick={() => onSelectTemplate('todo')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  theme === 'dark'
                    ? 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                    : theme === 'sepia'
                    ? 'border-[#e4d8c2] hover:border-[#cfc1a5] bg-[#fffcf7] text-[#483724] hover:bg-[#faf4e6]'
                    : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 shadow-xs'
                }`}
              >
                <CheckSquare className="w-4 h-4 mt-0.5 text-zinc-400 shrink-0" />
                <div>
                  <div className="font-medium text-xs">Checklist</div>
                  <div className="text-[11px] opacity-70">To-do list format</div>
                </div>
              </button>

              <button
                onClick={() => onSelectTemplate('ideas')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  theme === 'dark'
                    ? 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                    : theme === 'sepia'
                    ? 'border-[#e4d8c2] hover:border-[#cfc1a5] bg-[#fffcf7] text-[#483724] hover:bg-[#faf4e6]'
                    : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 shadow-xs'
                }`}
              >
                <Sparkles className="w-4 h-4 mt-0.5 text-zinc-400 shrink-0" />
                <div>
                  <div className="font-medium text-xs">Idea Outline</div>
                  <div className="text-[11px] opacity-70">Concept & audience</div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
