import { useEffect, useState } from 'react';

export type InputMode = 'touch' | 'keyboard';

export interface TouchDetectionEnv {
  coarsePointer?: boolean;
  hasTouch?: boolean;
  innerWidth?: number;
}

export function detectTouchInput(env?: TouchDetectionEnv): boolean {
  if (env) {
    const coarse = Boolean(env.coarsePointer);
    const smallViewport = (env.innerWidth ?? 1280) < 1024;
    return Boolean(coarse || (Boolean(env.hasTouch) && smallViewport));
  }
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches;
  const hasTouch =
    'ontouchstart' in window || (navigator?.maxTouchPoints ?? 0) > 0;
  const smallViewport = window.innerWidth < 1024;
  return Boolean(coarsePointer || (hasTouch && smallViewport));
}

let sharedAutoTouch: boolean = detectTouchInput();
let sharedManualMode: InputMode | null = null;
const listeners = new Set<() => void>();
let globalListenersAttached = false;

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function attachGlobalListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  const mq = window.matchMedia?.('(pointer: coarse)');
  const update = () => {
    sharedAutoTouch = detectTouchInput();
    notifyListeners();
  };

  // Dynamically switch if user taps screen vs presses keyboard shortcuts
  const onTouch = () => {
    if (!sharedAutoTouch) {
      sharedAutoTouch = true;
      notifyListeners();
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const key = e.key.toLowerCase();
    if (
      ['q', 'e', 't', 'escape', '1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(
        key
      )
    ) {
      if (sharedAutoTouch) {
        sharedAutoTouch = false;
        notifyListeners();
      }
    }
  };

  mq?.addEventListener?.('change', update);
  window.addEventListener('resize', update);
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('keydown', onKey);
}

export function useInputMode(): {
  isTouch: boolean;
  inputMode: InputMode;
  setManualMode: (mode: InputMode | null) => void;
} {
  const [, setVersion] = useState(0);

  useEffect(() => {
    attachGlobalListeners();
    const cb = () => setVersion((v) => v + 1);
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  }, []);

  const setManualMode = (mode: InputMode | null) => {
    sharedManualMode = mode;
    notifyListeners();
  };

  const isTouch = sharedManualMode ? sharedManualMode === 'touch' : sharedAutoTouch;
  return {
    isTouch,
    inputMode: isTouch ? 'touch' : 'keyboard',
    setManualMode,
  };
}

