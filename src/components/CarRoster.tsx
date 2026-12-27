import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Car,
  Drivetrain,
  EnginePosition,
  PIClass,
  extractManufacturer,
  extractPIClass,
  extractPINumber,
} from '../data/cars';
import { ForzaPiBadge, resolveRarityBannerClass } from './ForzaPiBadge';
import { WikiCarImage } from './WikiCarImage';
import { DlcBadge } from './DlcBadge';
import { ManufacturerLogo } from './ManufacturerLogo';
import {
  Wrench,
  Sliders,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Trophy,
  Clock,
  Calendar,
  ArrowUpDown,
  RotateCcw,
} from 'lucide-react';
import {
  getTimeUntilNextReset,
  getNextUpcomingReward,
  getCurrentSeasonHeadlineReward,
  getCarUnlockCountdown,
  formatHungaryTimeLabel,
  isFestivalPlaylistCar,
  getFestivalPlaylistBadgeStatus,
} from '../services/festivalPlaylistService';
import { getDirectWikiImageUrl } from '../services/forzaWikiApi';
import { useInputMode } from '../hooks/useInputMode';
import { FestivalScheduleModal } from './FestivalScheduleModal';
import { PI_CLASS_OPTIONS } from '../utils/piClassOptions';
import {
  CarSortOption,
  sortRosterCars,
  filterRosterCars,
  computeRosterFacets,
  upgradeWikiImageResolution,
} from '../utils/carRosterSortFilter';

export type { CarSortOption };
export { upgradeWikiImageResolution };

const FILTER_CLASSES: PIClass[] = [...PI_CLASS_OPTIONS];
const FILTER_DRIVES: Drivetrain[] = ['FWD', 'RWD', 'AWD'];
const FILTER_ENGINE_POSITIONS: EnginePosition[] = ['Front', 'Mid', 'Rear'];

export const getPIBadgeColor = (piClass: PIClass | string) => {
  switch (piClass) {
    case 'D':
      return 'bg-[#38BDF8] text-black border-black/20';
    case 'C':
      return 'bg-[#FACC15] text-black border-black/20';
    case 'B':
      return 'bg-[#F97316] text-white border-black/20';
    case 'A':
      return 'bg-[#EF4444] text-white border-black/20';
    case 'S1':
      return 'bg-[#8B5CF6] text-white border-black/20';
    case 'S2':
      return 'bg-[#2563EB] text-white border-black/20';
    case 'R':
      return 'bg-[#D81B60] text-white border-black/20';
    case 'X':
      return 'bg-emerald-500 text-black border-black/20';
    default:
      return 'bg-zinc-600 text-white border-black/20';
  }
};

interface CarRosterProps {
  cars: Car[];
  selectedCar?: Car;
  selectedCarId?: string;
  onSelectCar: (car: Car, action?: 'tune' | 'upgrade') => void;
  onTuneCar?: (car: Car) => void;
  onUpgradeCar?: (car: Car) => void;
  theme?: 'light' | 'dark';
  onUpdateCar?: (updatedCar: Car) => void;
  onResetCar?: (carId: string) => void;
  onSyncCarFromWiki?: (car: Car, forceRefresh?: boolean) => void;
  onBatchSyncFromWiki?: (carsToSync: Car[]) => void;
  onStopBatchSync?: () => void;
  syncingCarIds?: Record<string, boolean>;
  isBatchSyncing?: boolean;
  batchSyncProgress?: { done: number; total: number } | null;
  inspectorView?: 'stats' | 'detail';
  onToggleInspectorView?: () => void;
}

export const CarRoster: React.FC<CarRosterProps> = ({
  cars,
  selectedCar: selectedCarProp,
  selectedCarId,
  onSelectCar,
  onTuneCar,
  onUpgradeCar,
  theme = 'light',
  onBatchSyncFromWiki,
  onStopBatchSync,
  isBatchSyncing = false,
  batchSyncProgress = null,
}) => {
  const isLight = theme === 'light';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMake, setSelectedMake] = useState<string>('ALL');
  const [selectedDlcFilter, setSelectedDlcFilter] = useState<
    'ALL' | 'FESTIVAL_PLAYLIST' | 'CAR_PASS'
  >('ALL');
  const [selectedClasses, setSelectedClasses] = useState<PIClass[]>([]);
  const [selectedDrives, setSelectedDrives] = useState<Drivetrain[]>([]);
  const [selectedEnginePositions, setSelectedEnginePositions] = useState<EnginePosition[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<CarSortOption>('make-year-desc');

  const [isMakePickerOpen, setIsMakePickerOpen] = useState(false);
  const [makeSearchQuery, setMakeSearchQuery] = useState('');

  const [inspectorMode, setInspectorMode] = useState<'ratings' | 'specs'>('ratings');
  const [resetCountdown, setResetCountdown] = useState(() => getTimeUntilNextReset());
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  const isSyncingAll = Boolean(isBatchSyncing);
  const syncProgress = batchSyncProgress
    ? { current: batchSyncProgress.done, total: batchSyncProgress.total }
    : null;
  const unsyncedCount = useMemo(
    () => cars.filter((c) => !c.wikiVerified || !c.imageUrl).length,
    [cars]
  );

  const handleSyncAllWiki = useCallback(() => {
    if (isSyncingAll) return;
    const unsynced = cars.filter((c) => !c.wikiVerified || !c.imageUrl);
    onBatchSyncFromWiki?.(unsynced.length > 0 ? unsynced : cars);
  }, [cars, isSyncingAll, onBatchSyncFromWiki]);

  const { isTouch } = useInputMode();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const makeBarRef = useRef<HTMLDivElement>(null);
  const makePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (makePickerRef.current && !makePickerRef.current.contains(e.target as Node)) {
        setIsMakePickerOpen(false);
      }
    };
    if (isMakePickerOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isMakePickerOpen]);

  const handleInspectorTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleInspectorTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (touch) {
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
        setInspectorMode((prev) => (prev === 'specs' ? 'ratings' : 'specs'));
      }
    }
    touchStartRef.current = null;
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setResetCountdown(getTimeUntilNextReset());
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Sort all cars (Default: Manufacturer A-Z -> Year Newest-to-Oldest -> Name A-Z)
  const sortedCars = useMemo(() => sortRosterCars(cars, sortBy), [cars, sortBy]);

  const activeCar = useMemo(() => {
    if (selectedCarProp) return selectedCarProp;
    if (selectedCarId) {
      const found = sortedCars.find((c) => c.id === selectedCarId);
      if (found) return found;
    }
    return sortedCars[0];
  }, [selectedCarProp, selectedCarId, sortedCars]);

  const activeFestivalBadgeStatus = activeCar?.festivalPlaylistSeries
    ? getFestivalPlaylistBadgeStatus(activeCar)
    : undefined;

  // 2. Manufacturer & Country counts
  const { manufacturers, makeCounts, countries, countryCounts } = useMemo(
    () => computeRosterFacets(sortedCars),
    [sortedCars]
  );

  const pickerManufacturers = useMemo(() => {
    const q = makeSearchQuery.trim().toLowerCase();
    return manufacturers.filter((mk) => {
      if (!q) return true;
      return mk.toLowerCase().includes(q);
    });
  }, [manufacturers, makeSearchQuery]);

  const festivalCarsCount = useMemo(
    () => sortedCars.filter((car) => isFestivalPlaylistCar(car)).length,
    [sortedCars]
  );

  const carPassCarsCount = useMemo(
    () =>
      sortedCars.filter(
        (car) => car.dlcPack === 'Car Pass' || /car pass/i.test(car.obtain || '')
      ).length,
    [sortedCars]
  );

  const liveSeasonReward = useMemo(() => getCurrentSeasonHeadlineReward(), [resetCountdown]);
  const nextUpcomingReward = useMemo(() => getNextUpcomingReward(), [resetCountdown]);
  const nextDropCountdown = useMemo(
    () => (nextUpcomingReward ? getCarUnlockCountdown(nextUpcomingReward.unlockUtc) : null),
    [nextUpcomingReward, resetCountdown]
  );
  const nextResetHungaryClock = useMemo(() => {
    const label = formatHungaryTimeLabel(resetCountdown.nextResetUtcIso);
    return label.split('·')[1]?.trim() || '15:30 CET';
  }, [resetCountdown.nextResetUtcIso]);

  // 3. Filter cars by Pack, Make, Class, Drivetrain, Engine Position, Country & Search
  const filteredCars = useMemo(
    () =>
      filterRosterCars(sortedCars, {
        searchQuery,
        selectedMake,
        selectedDlcFilter,
        selectedClasses,
        selectedDrives,
        selectedEnginePositions,
        selectedCountry,
      }),
    [
      sortedCars,
      selectedMake,
      selectedDlcFilter,
      selectedClasses,
      selectedDrives,
      selectedEnginePositions,
      selectedCountry,
      searchQuery,
    ]
  );

  const hasActiveFilters =
    selectedMake !== 'ALL' ||
    selectedDlcFilter !== 'ALL' ||
    selectedClasses.length > 0 ||
    selectedDrives.length > 0 ||
    selectedEnginePositions.length > 0 ||
    selectedCountry !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'make-year-desc';

  const resetAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedMake('ALL');
    setSelectedDlcFilter('ALL');
    setSelectedClasses([]);
    setSelectedDrives([]);
    setSelectedEnginePositions([]);
    setSelectedCountry('ALL');
    setSortBy('make-year-desc');
    if (gridRef.current) {
      gridRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, []);

  const toggleClassFilter = (cls: PIClass) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
    gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const toggleDriveFilter = (drv: Drivetrain) => {
    setSelectedDrives((prev) =>
      prev.includes(drv) ? prev.filter((d) => d !== drv) : [...prev, drv]
    );
    gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const toggleEnginePosFilter = (pos: EnginePosition) => {
    setSelectedEnginePositions((prev) =>
      prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
    );
    gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const handleSelectDlcFilter = useCallback(
    (nextFilter: 'ALL' | 'FESTIVAL_PLAYLIST' | 'CAR_PASS') => {
      setSelectedDlcFilter(nextFilter);
      if (nextFilter === 'CAR_PASS') {
        setSelectedMake('ALL');
        setSortBy('car-pass-release');
        const carPassList = [...cars]
          .filter((car) => car.dlcPack === 'Car Pass' || /car pass/i.test(car.obtain || ''))
          .sort((a, b) => {
            const dA = a.carPassDate || '9999-12-31';
            const dB = b.carPassDate || '9999-12-31';
            if (dA !== dB) return dA.localeCompare(dB);
            const wA = a.carPassWeek ?? a.carPassBadgeNumber ?? 999;
            const wB = b.carPassWeek ?? b.carPassBadgeNumber ?? 999;
            return wA - wB;
          });
        if (carPassList[0]) onSelectCar(carPassList[0]);
      } else {
        setSortBy((prev) => (prev === 'car-pass-release' ? 'make-year-desc' : prev));
        if (nextFilter === 'FESTIVAL_PLAYLIST') {
          setSelectedMake('ALL');
          const firstFestival = sortedCars.find((car) => isFestivalPlaylistCar(car));
          if (firstFestival) onSelectCar(firstFestival);
        }
      }
      gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
    },
    [cars, sortedCars, onSelectCar]
  );

  const handleSelectCarInAutoshow = useCallback(
    (carName: string, year: number) => {
      setSelectedDlcFilter('FESTIVAL_PLAYLIST');
      setSelectedMake('ALL');
      const target =
        sortedCars.find(
          (c) => c.name.toLowerCase() === carName.toLowerCase() && c.year === year
        ) || sortedCars.find((c) => c.name.toLowerCase() === carName.toLowerCase());
      if (target) onSelectCar(target);
      gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
    },
    [sortedCars, onSelectCar]
  );

  const selectManufacturer = useCallback(
    (nextMake: string) => {
      setSelectedMake(nextMake);
      setIsMakePickerOpen(false);
      if (gridRef.current) {
        gridRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      }
      if (nextMake !== 'ALL') {
        const currentMake = activeCar
          ? activeCar.make || extractManufacturer(activeCar.name)
          : '';
        if (currentMake !== nextMake) {
          const firstInMake = sortedCars.find(
            (c) => (c.make || extractManufacturer(c.name)) === nextMake
          );
          if (firstInMake) onSelectCar(firstInMake);
        }
      }
    },
    [activeCar, sortedCars, onSelectCar]
  );

  const stepManufacturer = useCallback(
    (dir: -1 | 1) => {
      const idx = manufacturers.indexOf(selectedMake);
      const nextIdx = (idx + dir + manufacturers.length) % manufacturers.length;
      selectManufacturer(manufacturers[nextIdx]);
    },
    [manufacturers, selectedMake, selectManufacturer]
  );

  useEffect(() => {
    if (!makeBarRef.current) return;
    const activeBtn = makeBarRef.current.querySelector<HTMLElement>(
      `[data-make="${CSS.escape(selectedMake)}"]`
    );
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedMake]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        stepManufacturer(-1);
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        stepManufacturer(1);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setInspectorMode((prev) => (prev === 'ratings' ? 'specs' : 'ratings'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepManufacturer]);

  useEffect(() => {
    let rafId: number;
    let lastLb = false;
    let lastRb = false;
    let lastR3 = false;

    const pollGamepad = () => {
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0];
      if (gp) {
        const lb = gp.buttons[4]?.pressed ?? false;
        const rb = gp.buttons[5]?.pressed ?? false;
        const r3 = gp.buttons[11]?.pressed ?? false;
        if (lb && !lastLb) stepManufacturer(-1);
        if (rb && !lastRb) stepManufacturer(1);
        if (r3 && !lastR3) {
          setInspectorMode((prev) => (prev === 'ratings' ? 'specs' : 'ratings'));
        }
        lastLb = lb;
        lastRb = rb;
        lastR3 = r3;
      }
      rafId = requestAnimationFrame(pollGamepad);
    };
    rafId = requestAnimationFrame(pollGamepad);
    return () => cancelAnimationFrame(rafId);
  }, [stepManufacturer]);

  const scrollGridBy = (px: number) => {
    gridRef.current?.scrollBy({ left: px, behavior: 'smooth' });
  };

  const handleUpgradeAction = (c: Car) => {
    if (onUpgradeCar) onUpgradeCar(c);
    else onSelectCar(c, 'upgrade');
  };

  const handleTuneAction = (c: Car) => {
    if (onTuneCar) onTuneCar(c);
    else onSelectCar(c, 'tune');
  };

  const activeMakeLabel = activeCar
    ? activeCar.make || extractManufacturer(activeCar.name)
    : '';
  const activePiClass = activeCar ? activeCar.piClass || extractPIClass(activeCar.pi) : 'A';
  const activePiNum = activeCar ? extractPINumber(activeCar.pi) : 700;

  return (
    <div
      data-testid="autoshow-roster"
      className={`rounded-none border overflow-hidden shadow-xl transition-colors ${
        isLight
          ? 'bg-[#E6E8EC] border-zinc-300 text-[#18181B]'
          : 'bg-[#0F1115] border-white/15 text-white'
      }`}
    >
      {/* TOP BAR: SEARCHABLE MAKE DROPDOWN + MANUFACTURER TABS WITH LOGOS (LB [Q] ... [E] RB) */}
      <div
        className={`flex items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b ${
          isLight ? 'bg-white border-zinc-300' : 'bg-zinc-950/90 border-white/10'
        }`}
      >
        {/* Searchable Make Dropdown (KudosPrime Style with Brand Logos) */}
        <div ref={makePickerRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsMakePickerOpen((o) => !o)}
            data-testid="make-dropdown-btn"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono font-black border rounded-none cursor-pointer transition-all ${
              isMakePickerOpen || selectedMake !== 'ALL'
                ? 'bg-[#18181B] text-[#D4FF00] border-black'
                : isLight
                ? 'bg-[#F4F5F7] hover:bg-zinc-200 text-[#18181B] border-zinc-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-white border-white/15'
            }`}
            title="Filter / Jump to Manufacturer"
          >
            {selectedMake !== 'ALL' && (
              <ManufacturerLogo
                make={selectedMake}
                sizeClass="w-5 h-5"
                surface={
                  isMakePickerOpen || selectedMake !== 'ALL'
                    ? 'dark'
                    : isLight
                    ? 'light'
                    : 'dark'
                }
              />
            )}
            <span className="max-w-[110px] truncate uppercase">
              {selectedMake === 'ALL' ? 'Make: Any' : selectedMake}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>

          {isMakePickerOpen && (
            <div
              data-testid="make-dropdown-menu"
              className={`absolute left-0 top-full mt-1 w-72 max-h-80 flex flex-col z-40 border shadow-2xl ${
                isLight
                  ? 'bg-white border-zinc-400 text-[#18181B]'
                  : 'bg-[#12141A] border-white/20 text-white'
              }`}
            >
              <div
                className={`p-2 border-b ${
                  isLight ? 'border-zinc-200 bg-zinc-50' : 'border-white/10 bg-black/40'
                }`}
              >
                <input
                  type="text"
                  value={makeSearchQuery}
                  onChange={(e) => setMakeSearchQuery(e.target.value)}
                  placeholder="Filter make..."
                  autoFocus
                  className={`w-full px-2.5 py-1 text-xs font-mono border outline-none ${
                    isLight
                      ? 'bg-white border-zinc-300 text-black focus:border-[#FF006E]'
                      : 'bg-zinc-950 border-zinc-700 text-white focus:border-[#D4FF00]'
                  }`}
                />
              </div>
              <div className="overflow-y-auto flex-1 divide-y divide-zinc-200/40 dark:divide-white/5">
                {pickerManufacturers.map((mk) => {
                  const count = mk === 'ALL' ? sortedCars.length : makeCounts.get(mk) || 0;
                  const isActive = selectedMake === mk;
                  return (
                    <button
                      key={mk}
                      type="button"
                      onClick={() => selectManufacturer(mk)}
                      className={`w-full px-3 py-1.5 flex items-center justify-between text-xs font-mono text-left cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#D4FF00] text-black font-black'
                          : isLight
                          ? 'hover:bg-zinc-100 text-zinc-800'
                          : 'hover:bg-zinc-800 text-zinc-200'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {mk !== 'ALL' && (
                          <ManufacturerLogo
                            make={mk}
                            sizeClass="w-7 h-7"
                            surface={isActive ? 'light' : isLight ? 'light' : 'dark'}
                          />
                        )}
                        <span className="truncate font-semibold">
                          {mk === 'ALL' ? 'All Manufacturers' : mk}
                        </span>
                      </span>
                      <span className="opacity-70 tabular-nums shrink-0 ml-2">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Manufacturer Horizontal Selector */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => stepManufacturer(-1)}
            data-testid="make-prev-btn"
            className={`px-2.5 py-1.5 text-[11px] font-mono font-black border rounded-none cursor-pointer shrink-0 transition-all active:scale-95 ${
              isLight
                ? 'bg-[#F4F5F7] hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-white border-white/15'
            }`}
            title={isTouch ? 'Previous Manufacturer' : 'Previous Manufacturer (Q / LB)'}
          >
            {isTouch ? '◀ PREV' : 'LB [Q]'}
          </button>

          <div
            ref={makeBarRef}
            data-testid="manufacturer-tabs-strip"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 flex-1"
          >
            {manufacturers.map((mk) => {
              const isActive = selectedMake === mk;
              const count = mk === 'ALL' ? sortedCars.length : makeCounts.get(mk) || 0;
              return (
                <button
                  key={mk}
                  type="button"
                  data-make={mk}
                  data-testid={`make-tab-${mk}`}
                  onClick={() => selectManufacturer(mk)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-display font-black italic uppercase tracking-wider whitespace-nowrap rounded-none border-b-[3px] transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#D4FF00] text-black border-black shadow-xs'
                      : isLight
                      ? 'bg-[#F4F5F7] text-zinc-700 border-transparent hover:bg-zinc-200 hover:text-black'
                      : 'bg-zinc-900 text-zinc-300 border-transparent hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  {mk !== 'ALL' && (
                    <ManufacturerLogo
                      make={mk}
                      sizeClass="w-6 h-6"
                      surface={isActive ? 'light' : isLight ? 'light' : 'dark'}
                    />
                  )}
                  <span>
                    {mk} <span className="font-mono not-italic opacity-70">({count})</span>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepManufacturer(1)}
            data-testid="make-next-btn"
            className={`px-2.5 py-1.5 text-[11px] font-mono font-black border rounded-none cursor-pointer shrink-0 transition-all active:scale-95 ${
              isLight
                ? 'bg-[#F4F5F7] hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-white border-white/15'
            }`}
            title={isTouch ? 'Next Manufacturer' : 'Next Manufacturer (E / RB)'}
          >
            {isTouch ? 'NEXT ▶' : '[E] RB'}
          </button>
        </div>
      </div>

      {/* Toolbar: Search + Sort By + Country + WIKI SYNC BUTTON */}
      <div
        className={`px-3 py-2.5 border-b flex flex-wrap items-center justify-between gap-2.5 ${
          isLight ? 'bg-zinc-200 border-zinc-300' : 'bg-zinc-900 border-zinc-800'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search make, model, engine, or DLC..."
            data-testid="autoshow-search-input"
            aria-label="Search Autoshow Vehicles"
            className={`flex-1 min-w-[160px] max-w-sm px-3 py-1.5 text-xs font-semibold border rounded-[4px] outline-none ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                : 'bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-500'
            }`}
          />

          {/* Sort Selector */}
          <label className="inline-flex items-center gap-1.5 text-xs font-mono">
            <ArrowUpDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as CarSortOption);
                gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
              }}
              data-testid="autoshow-sort-select"
              aria-label="Sort Autoshow Vehicles"
              className={`px-2 py-1.5 text-xs font-mono font-bold border rounded-[4px] outline-none cursor-pointer ${
                isLight
                  ? 'bg-white border-zinc-300 text-zinc-900'
                  : 'bg-zinc-950 border-zinc-700 text-white'
              }`}
            >
              {selectedDlcFilter === 'CAR_PASS' && (
                <option value="car-pass-release">Car Pass Release Order (Oldest → Newest)</option>
              )}
              <option value="make-year-desc">Make A–Z · Year (Newest)</option>
              <option value="year-desc">Year (Newest → Oldest)</option>
              <option value="year-asc">Year (Oldest → Newest)</option>
              <option value="pi-desc">Class / PI (High → Low)</option>
              <option value="pi-asc">Class / PI (Low → High)</option>
              <option value="power-desc">Power (High → Low)</option>
              <option value="torque-desc">Torque (High → Low)</option>
              <option value="weight-asc">Weight (Lightest First)</option>
              <option value="pwr-desc">Power-to-Weight (hp/kg)</option>
              <option value="top-speed-desc">Top Speed (Fastest)</option>
              <option value="latg-desc">Lateral G (Grip)</option>
              <option value="price-desc">Price (High → Low)</option>
              <option value="name-asc">Name (A–Z)</option>
            </select>
          </label>

          {/* Country Filter */}
          <select
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              gridRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
            }}
            data-testid="autoshow-country-select"
            aria-label="Filter by Country"
            className={`px-2 py-1.5 text-xs font-mono font-bold border rounded-[4px] outline-none cursor-pointer ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900'
                : 'bg-zinc-950 border-zinc-700 text-white'
            }`}
          >
            {countries.map((cty) => (
              <option key={cty} value={cty}>
                {cty === 'ALL'
                  ? 'Country: Any'
                  : `${cty} (${countryCounts.get(cty) || 0})`}
              </option>
            ))}
          </select>
        </div>

        {/* PROMINENT WIKI SYNC BUTTON */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncAllWiki}
            disabled={isSyncingAll}
            data-testid="sync-wiki-btn"
            className={`px-3.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-[4px] border flex items-center gap-2 transition-all shadow-sm cursor-pointer ${
              isSyncingAll
                ? 'bg-amber-600 text-white border-amber-500 cursor-wait animate-pulse'
                : unsyncedCount > 0
                ? 'bg-[#10B981] hover:bg-[#059669] text-white border-emerald-400 shadow-emerald-900/20'
                : 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
            }`}
          >
            <span>🔄</span>
            <span>
              {isSyncingAll
                ? `Syncing (${syncProgress?.current ?? 0}/${syncProgress?.total ?? cars.length})...`
                : unsyncedCount > 0
                ? `Sync Wiki (${unsyncedCount} left)`
                : `✓ Wiki Synced (${cars.length})`}
            </span>
          </button>
          {isSyncingAll && onStopBatchSync && (
            <button
              type="button"
              onClick={onStopBatchSync}
              data-testid="stop-wiki-sync-btn"
              className="px-2.5 py-1.5 text-xs font-black uppercase tracking-wider rounded-[4px] border bg-zinc-900 hover:bg-red-600 text-white border-zinc-700 hover:border-red-500 transition-colors cursor-pointer"
              title="Stop background Forza Wiki sync"
            >
              Stop
            </button>
          )}
        </div>
      </div>

      {/* CLASS / DRIVETRAIN / ENGINE POSITION FILTER BAR */}
      <div
        data-testid="autoshow-attribute-filters"
        className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-1.5 border-b text-[11px] font-mono ${
          isLight
            ? 'bg-[#ECEDF0] border-zinc-300 text-zinc-800'
            : 'bg-zinc-950/70 border-white/10 text-zinc-200'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {/* Class Filter */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-black uppercase opacity-65 mr-0.5">CLASS</span>
            <button
              type="button"
              onClick={() => setSelectedClasses([])}
              data-testid="filter-class-all"
              className={`px-1.5 py-0.5 text-[10px] font-black border cursor-pointer ${
                selectedClasses.length === 0
                  ? 'bg-[#18181B] text-[#D4FF00] border-black'
                  : isLight
                  ? 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                  : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
              }`}
            >
              ALL
            </button>
            {FILTER_CLASSES.map((cls) => {
              const active = selectedClasses.includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClassFilter(cls)}
                  data-testid={`filter-class-${cls}`}
                  className={`px-2 py-0.5 text-[10px] font-black border cursor-pointer transition-all ${
                    active
                      ? `${getPIBadgeColor(cls)} ring-2 ring-[#D4FF00]`
                      : isLight
                      ? 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                      : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>

          {/* Drive Filter */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-black uppercase opacity-65 mr-0.5">DRIVE</span>
            <button
              type="button"
              onClick={() => setSelectedDrives([])}
              data-testid="filter-drive-all"
              className={`px-1.5 py-0.5 text-[10px] font-black border cursor-pointer ${
                selectedDrives.length === 0
                  ? 'bg-[#18181B] text-[#D4FF00] border-black'
                  : isLight
                  ? 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                  : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
              }`}
            >
              ALL
            </button>
            {FILTER_DRIVES.map((drv) => {
              const active = selectedDrives.includes(drv);
              return (
                <button
                  key={drv}
                  type="button"
                  onClick={() => toggleDriveFilter(drv)}
                  data-testid={`filter-drive-${drv}`}
                  className={`px-2 py-0.5 text-[10px] font-black border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#D4FF00] text-black border-black'
                      : isLight
                      ? 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                      : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
                  }`}
                >
                  {drv}
                </button>
              );
            })}
          </div>

          {/* Engine Position Filter */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-black uppercase opacity-65 mr-0.5">ENGINE</span>
            <button
              type="button"
              onClick={() => setSelectedEnginePositions([])}
              data-testid="filter-enginepos-all"
              className={`px-1.5 py-0.5 text-[10px] font-black border cursor-pointer ${
                selectedEnginePositions.length === 0
                  ? 'bg-[#18181B] text-[#D4FF00] border-black'
                  : isLight
                  ? 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                  : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
              }`}
            >
              ALL
            </button>
            {FILTER_ENGINE_POSITIONS.map((pos) => {
              const active = selectedEnginePositions.includes(pos);
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => toggleEnginePosFilter(pos)}
                  data-testid={`filter-enginepos-${pos}`}
                  className={`px-2 py-0.5 text-[10px] font-black uppercase border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#FF006E] text-white border-[#FF006E]'
                      : isLight
                      ? 'bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100'
                      : 'bg-zinc-900 text-zinc-300 border-white/15 hover:bg-zinc-800'
                  }`}
                >
                  {pos}
                </button>
              );
            })}
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            data-testid="reset-all-filters-btn"
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black uppercase bg-zinc-900 text-[#D4FF00] border border-zinc-700 hover:bg-black cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* FESTIVAL PLAYLIST FILTER & THURSDAY RESET COUNTDOWN STRIP */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-1.5 border-b ${
          isLight ? 'bg-[#F4F5F7] border-zinc-300' : 'bg-zinc-900/90 border-white/10'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectDlcFilter('ALL')}
            data-testid="filter-all-packs"
            className={`px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              selectedDlcFilter === 'ALL'
                ? isLight
                  ? 'bg-[#18181B] text-[#D4FF00] border-black font-black'
                  : 'bg-[#D4FF00] text-black border-[#D4FF00] font-black'
                : isLight
                ? 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                : 'bg-zinc-800 text-zinc-300 border-white/10 hover:bg-zinc-700'
            }`}
          >
            All Packs ({sortedCars.length})
          </button>

          <button
            type="button"
            onClick={() => handleSelectDlcFilter('FESTIVAL_PLAYLIST')}
            data-testid="festival-playlist-filter"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              selectedDlcFilter === 'FESTIVAL_PLAYLIST'
                ? 'bg-[#FF006E] text-white border-[#FF006E] font-black shadow-xs'
                : isLight
                ? 'bg-white text-[#18181B] border-zinc-300 hover:border-[#FF006E]'
                : 'bg-zinc-800 text-zinc-200 border-white/10 hover:border-[#FF006E]'
            }`}
          >
            <Trophy className="w-3 h-3 shrink-0" />
            <span>Festival Playlist ({festivalCarsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectDlcFilter('CAR_PASS')}
            data-testid="car-pass-filter"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-none border transition-colors cursor-pointer ${
              selectedDlcFilter === 'CAR_PASS'
                ? isLight
                  ? 'bg-amber-500 text-black border-amber-600 font-black shadow-xs'
                  : 'bg-amber-400 text-black border-amber-300 font-black shadow-xs'
                : isLight
                ? 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100 hover:text-black'
                : 'bg-zinc-800 text-zinc-300 border-white/10 hover:bg-zinc-700 hover:text-white'
            }`}
          >
            <span>Car Pass ({carPassCarsCount})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {liveSeasonReward && (
            <button
              type="button"
              onClick={() =>
                handleSelectCarInAutoshow(liveSeasonReward.carName, liveSeasonReward.year)
              }
              data-testid="festival-live-reward"
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer hover:brightness-95 transition-all ${
                isLight
                  ? 'bg-emerald-500/15 border-emerald-600/40 text-emerald-900 hover:bg-emerald-500/25'
                  : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
              }`}
              title="Click to locate the active Festival Playlist headline reward in Autoshow"
            >
              <Trophy className="w-3 h-3 text-emerald-500 shrink-0" />
              <span>
                LIVE: {liveSeasonReward.year} {liveSeasonReward.carName} ({liveSeasonReward.series} · {liveSeasonReward.season})
              </span>
            </button>
          )}

          {nextUpcomingReward && nextDropCountdown && (
            <button
              type="button"
              onClick={() => setIsScheduleModalOpen(true)}
              data-testid="festival-next-drop"
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-mono font-bold border cursor-pointer hover:brightness-95 transition-all ${
                isLight
                  ? 'bg-[#D4FF00]/45 border-zinc-400 text-[#18181B] hover:bg-[#D4FF00]'
                  : 'bg-black/60 border-white/20 text-[#D4FF00] hover:border-[#FF006E]'
              }`}
              title="Click to view full Festival Playlist Schedule & Upcoming Drops"
            >
              <Calendar className="w-3 h-3 text-[#FF006E] shrink-0" />
              <span>
                NEXT DROP IN {nextDropCountdown.formatted}: {nextUpcomingReward.year}{' '}
                {nextUpcomingReward.carName} ({nextUpcomingReward.series} ·{' '}
                {nextUpcomingReward.season}) ↗
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsScheduleModalOpen(true)}
            data-testid="festival-schedule-btn"
            title="Open Festival Playlist Schedule & Drops Modal"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-bold border tabular-nums cursor-pointer hover:border-[#FF006E] transition-all ${
              isLight
                ? 'bg-white border-zinc-300 text-[#18181B]'
                : 'bg-black/60 border-white/15 text-[#D4FF00]'
            }`}
          >
            <Clock className="w-3 h-3 text-[#FF006E] shrink-0" />
            <span>Reset: {resetCountdown.formatted}</span>
            <span className="hidden md:inline opacity-65 text-[10px]">
              (Thu {nextResetHungaryClock})
            </span>
          </button>
        </div>
      </div>

      {/* MAIN AUTOSHOW SPLIT: LEFT INSPECTOR PANEL + RIGHT 3-ROW HORIZONTAL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 items-stretch">
        {/* LEFT INSPECTOR SIDEBAR */}
        {activeCar && (
          <aside
            data-testid="autoshow-inspector"
            onTouchStart={handleInspectorTouchStart}
            onTouchEnd={handleInspectorTouchEnd}
            className={`lg:col-span-4 flex flex-col justify-between border rounded-none overflow-hidden shadow-md ${
              isLight
                ? 'bg-white border-zinc-300 text-[#18181B]'
                : 'bg-zinc-950/90 border-white/15 text-white'
            }`}
          >
            <div>
              <button
                type="button"
                onClick={() =>
                  setInspectorMode((prev) => (prev === 'ratings' ? 'specs' : 'ratings'))
                }
                data-testid="autoshow-inspector-toggle"
                className="w-full bg-[#D4FF00] text-black px-3.5 py-2.5 flex items-center justify-between cursor-pointer hover:brightness-95 active:brightness-90 transition-all text-left select-none"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ManufacturerLogo make={activeMakeLabel} sizeClass="w-9 h-9" surface="light" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-black uppercase tracking-widest block opacity-80 truncate">
                      {activeMakeLabel} · {activeCar.year}
                    </span>
                    <span className="text-sm font-display font-black italic uppercase tracking-wider">
                      {inspectorMode === 'ratings'
                        ? 'HORIZON RATINGS (0–10)'
                        : 'PERFORMANCE SPECS'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span
                      className={`w-2 h-2 rounded-full border border-black ${
                        inspectorMode === 'ratings' ? 'bg-black' : 'bg-transparent'
                      }`}
                    />
                    <span
                      className={`w-2 h-2 rounded-full border border-black ${
                        inspectorMode === 'specs' ? 'bg-black' : 'bg-transparent'
                      }`}
                    />
                  </div>
                  <span
                    className={`font-mono font-black bg-black text-[#D4FF00] rounded-[3px] ${
                      isTouch ? 'px-2.5 py-1.5 text-[11px]' : 'px-1.5 py-0.5 text-[10px]'
                    }`}
                  >
                    {isTouch
                      ? inspectorMode === 'ratings'
                        ? '⇄ SPECS'
                        : '⇄ RATINGS'
                      : `[T] ${inspectorMode === 'ratings' ? 'SPECS' : 'RATINGS'}`}
                  </span>
                </div>
              </button>

              {/* Vehicle Hero Thumbnail */}
              <div
                className={`relative aspect-[16/9] overflow-hidden border-b ${
                  isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-900 border-white/10'
                }`}
              >
                <WikiCarImage
                  src={upgradeWikiImageResolution(
                    activeCar.imageUrl || getDirectWikiImageUrl(activeCar.name),
                    1000
                  )}
                  alt={`${activeCar.year} ${activeCar.name}`}
                  className="w-full h-full object-cover"
                  theme={theme}
                />
                <div className="absolute top-2 right-2">
                  <DlcBadge car={activeCar} />
                </div>
              </div>

              {/* Full-Width Rarity & Country Banner */}
              <div
                className={`px-3.5 py-1.5 flex items-center justify-between text-[11px] font-display font-black italic uppercase tracking-wider ${resolveRarityBannerClass(
                  activeCar.rarity
                )}`}
              >
                <span>{activeCar.rarity || 'COMMON'}</span>
                <span className="font-mono not-italic text-[10px] opacity-90">
                  {activeCar.country}
                </span>
              </div>

              {/* Vehicle Name & Value */}
              <div
                className={`px-3.5 py-2.5 border-b ${
                  isLight ? 'border-zinc-200' : 'border-white/10'
                }`}
              >
                <h2 className="text-lg font-display font-black italic uppercase tracking-wide [word-spacing:0.14em] leading-tight">
                  {activeCar.name}
                </h2>
                <div
                  className={`flex items-center justify-between text-[11px] font-mono mt-1 ${
                    isLight ? 'text-zinc-600' : 'text-zinc-400'
                  }`}
                >
                  <span className="truncate">{activeCar.obtain || 'Autoshow'}</span>
                  <span
                    className={`font-black tabular-nums shrink-0 ml-2 ${
                      isLight ? 'text-[#18181B]' : 'text-[#FACC15]'
                    }`}
                  >
                    {activeCar.value}
                  </span>
                </div>
                {activeCar.festivalPlaylistSeries && (
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span
                      data-testid="active-festival-playlist-badge"
                      title={
                        activeFestivalBadgeStatus === 'LIVE'
                          ? 'Festival Playlist reward is live now'
                          : activeFestivalBadgeStatus === 'UPCOMING'
                          ? 'Festival Playlist reward is upcoming'
                          : activeFestivalBadgeStatus === 'PAST'
                          ? 'Festival Playlist reward has ended'
                          : 'Festival Playlist schedule status unavailable'
                      }
                      className={`px-1.5 py-0.5 text-[9px] font-mono font-black uppercase border ${
                        activeFestivalBadgeStatus === 'PAST'
                          ? isLight
                            ? 'bg-zinc-300 text-zinc-500 border-zinc-400'
                            : 'bg-zinc-800 text-zinc-500 border-zinc-600'
                          : 'bg-[#D4FF00] text-black border-black/20'
                      } ${
                        activeFestivalBadgeStatus === 'LIVE'
                          ? 'animate-pulse motion-reduce:animate-none'
                          : ''
                      }`}
                    >
                      FESTIVAL PLAYLIST · SERIES {activeCar.festivalPlaylistSeries}
                      {activeFestivalBadgeStatus === 'LIVE' ? ' · LIVE' : ''}
                    </span>
                    {activeCar.festivalPlaylistSeason && (
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          activeFestivalBadgeStatus === 'PAST'
                            ? 'text-zinc-500'
                            : 'text-[#FF006E]'
                        }`}
                      >
                        {activeCar.festivalPlaylistSeason}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Toggleable Inspector Body: Ratings vs Performance Specs */}
              <div className="p-3.5">
                {inspectorMode === 'ratings' ? (
                  <div className="space-y-2" data-testid="inspector-ratings-panel">
                    {(
                      [
                        { label: 'SPEED', val: activeCar.sp },
                        { label: 'HANDLING', val: activeCar.ha },
                        { label: 'ACCELERATION', val: activeCar.ac },
                        { label: 'LAUNCH', val: activeCar.la },
                        { label: 'BRAKING', val: activeCar.br },
                        { label: 'OFFROAD', val: activeCar.of },
                      ] as const
                    ).map((stat) => (
                      <div key={stat.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span
                            className={`font-bold tracking-wider ${
                              isLight ? 'text-zinc-600' : 'text-zinc-400'
                            }`}
                          >
                            {stat.label}
                          </span>
                          <span className="font-black tabular-nums">{stat.val.toFixed(1)}</span>
                        </div>
                        <div
                          className={`h-2 overflow-hidden ${
                            isLight ? 'bg-zinc-200' : 'bg-zinc-800'
                          }`}
                        >
                          <div
                            className="h-full bg-[#FF006E] transition-all duration-200"
                            style={{ width: `${Math.min(100, stat.val * 10)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="grid grid-cols-2 gap-2 text-xs font-mono"
                    data-testid="inspector-specs-panel"
                  >
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">POWER</span>
                      <span className="font-black text-[#FF006E] tabular-nums">
                        {activeCar.powerHp} hp
                      </span>
                    </div>
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">TORQUE</span>
                      <span className="font-black tabular-nums">{activeCar.torqueNm} Nm</span>
                    </div>
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">WEIGHT</span>
                      <span className="font-black tabular-nums">{activeCar.weightKg} kg</span>
                    </div>
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">FRONT %</span>
                      <span className="font-black tabular-nums">
                        {activeCar.frontWeightPct}% F
                      </span>
                    </div>
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">TOP SPEED</span>
                      <span className="font-black tabular-nums">
                        {(activeCar.topSpeedKmh ?? 250).toFixed(0)} km/h
                      </span>
                    </div>
                    <div
                      className={`p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">LAYOUT</span>
                      <span className="font-black">
                        {activeCar.enginePosition}-{activeCar.drivetrain}
                      </span>
                    </div>
                    <div
                      className={`col-span-2 p-2 border ${
                        isLight
                          ? 'bg-[#F4F5F7] border-zinc-200'
                          : 'bg-black/50 border-white/10'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500 block">
                        ENGINE &amp; GEARBOX
                      </span>
                      <span className="font-bold text-[11px] block truncate">
                        {activeCar.engine} · {activeCar.transmission}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Inspector Footer */}
            <div
              className={`px-3.5 py-3 border-t space-y-2.5 ${
                isLight
                  ? 'bg-[#F4F5F7] border-zinc-300'
                  : 'bg-black/60 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ForzaPiBadge
                    pi={activeCar.pi}
                    piClass={activePiClass}
                    piNumber={activePiNum}
                    size="lg"
                  />
                  <span
                    className={`px-2 py-1 text-xs font-mono font-black border ${
                      isLight
                        ? 'bg-white border-zinc-300 text-[#18181B]'
                        : 'bg-zinc-900 border-white/15 text-[#D4FF00]'
                    }`}
                  >
                    {activeCar.drivetrain}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-mono uppercase ${
                    isLight ? 'text-zinc-500' : 'text-zinc-400'
                  }`}
                >
                  {activeCar.enginePosition} Engine
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpgradeAction(activeCar)}
                  data-testid="autoshow-upgrade-btn"
                  className="py-2 px-3 bg-[#D4FF00] hover:bg-[#c2eb00] text-black font-display font-black italic uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 border border-black/20 cursor-pointer transition-all"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>UPGRADE SHOP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTuneAction(activeCar)}
                  data-testid="autoshow-tune-btn"
                  className="py-2 px-3 bg-[#FF006E] hover:bg-[#e60062] text-white font-display font-black italic uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>TUNE CAR</span>
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* RIGHT 3-ROW HORIZONTAL SCROLLING AUTOSHOW GRID */}
        <section className="lg:col-span-8 flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span
                className={`font-black uppercase tracking-wider ${
                  isLight ? 'text-[#18181B]' : 'text-[#D4FF00]'
                }`}
              >
                {selectedDlcFilter === 'FESTIVAL_PLAYLIST'
                  ? 'FESTIVAL PLAYLIST REWARDS'
                  : selectedDlcFilter === 'CAR_PASS'
                  ? 'OFFICIAL CAR PASS VEHICLES'
                  : selectedMake === 'ALL'
                  ? 'ALL MANUFACTURERS (A–Z)'
                  : selectedMake.toUpperCase()}
              </span>
              <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                · {filteredCars.length} Vehicle{filteredCars.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollGridBy(-480)}
                aria-label="Scroll Autoshow Grid Left"
                className={`p-1 border rounded-none cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-white hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white border-white/15'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollGridBy(480)}
                aria-label="Scroll Autoshow Grid Right"
                className={`p-1 border rounded-none cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-white hover:bg-[#D4FF00] text-[#18181B] border-zinc-300'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white border-white/15'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {filteredCars.length === 0 ? (
            <div
              className={`flex-1 min-h-[420px] flex flex-col items-center justify-center border p-8 text-center ${
                isLight
                  ? 'bg-white border-zinc-300 text-zinc-600'
                  : 'bg-zinc-950/60 border-white/15 text-zinc-400'
              }`}
            >
              <p className="text-sm font-display font-black italic uppercase">
                No matching vehicles found
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-3 px-4 py-1.5 bg-[#D4FF00] text-black text-xs font-mono font-bold uppercase cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div
              ref={gridRef}
              data-testid="autoshow-3row-grid"
              className="grid grid-rows-3 grid-flow-col auto-cols-[205px] sm:auto-cols-[225px] gap-2.5 overflow-x-auto overflow-y-hidden overscroll-x-contain fh-hscroll pb-3"
            >
              {filteredCars.map((car) => {
                const isSelected = activeCar?.id === car.id;
                const makeName = car.make || extractManufacturer(car.name);
                const carClass = car.piClass || extractPIClass(car.pi);
                const carPiNum = extractPINumber(car.pi);
                const playlistBadgeStatus = car.festivalPlaylistSeries
                  ? getFestivalPlaylistBadgeStatus(car)
                  : undefined;

                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => onSelectCar(car)}
                    onDoubleClick={() => handleTuneAction(car)}
                    data-testid={`car-card-${car.id}`}
                    className={`group text-left flex flex-col justify-between overflow-hidden rounded-none transition-all cursor-pointer h-[168px] ${
                      isLight ? 'bg-white text-[#18181B]' : 'bg-zinc-900 text-white'
                    } ${
                      isSelected
                        ? 'border-[3px] border-[#D4FF00] shadow-[0_0_16px_rgba(212,255,0,0.45)]'
                        : isLight
                        ? 'border border-zinc-300 hover:border-[#FF006E]'
                        : 'border border-white/15 hover:border-[#D4FF00]'
                    }`}
                  >
                    {/* Card Top Label */}
                    <div
                      className={`px-2 py-1 flex items-center justify-between text-[10px] font-mono border-b ${
                        isSelected
                          ? 'bg-[#D4FF00] text-black border-black/15 font-black'
                          : isLight
                          ? 'bg-[#F4F5F7] text-zinc-700 border-zinc-200 font-bold'
                          : 'bg-black/60 text-zinc-300 border-white/10 font-bold'
                      }`}
                    >
                      <span className="truncate uppercase">{makeName}</span>
                      <span className="tabular-nums shrink-0 ml-1">{car.year}</span>
                    </div>

                    {/* Card Image */}
                    <div
                      className={`relative flex-1 overflow-hidden ${
                        isLight ? 'bg-zinc-100' : 'bg-zinc-950'
                      }`}
                    >
                      <WikiCarImage
                        src={upgradeWikiImageResolution(
                          car.imageUrl || getDirectWikiImageUrl(car.name),
                          500
                        )}
                        alt={car.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        theme={theme}
                      />
                      {car.festivalPlaylistSeries ? (
                        <span
                          data-testid={`festival-playlist-badge-${car.id}`}
                          title={
                            playlistBadgeStatus === 'LIVE'
                              ? 'Festival Playlist reward is live now'
                              : playlistBadgeStatus === 'UPCOMING'
                              ? 'Festival Playlist reward is upcoming'
                              : playlistBadgeStatus === 'PAST'
                              ? 'Festival Playlist reward has ended'
                              : 'Festival Playlist schedule status unavailable'
                          }
                          className={`absolute top-1 right-1 px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider shadow-sm z-10 pointer-events-none border ${
                            playlistBadgeStatus === 'PAST'
                              ? 'bg-zinc-800/95 text-zinc-400 border-zinc-500'
                              : 'bg-black/90 text-[#D4FF00] border-[#FF006E]'
                          } ${
                            playlistBadgeStatus === 'LIVE'
                              ? 'animate-pulse motion-reduce:animate-none'
                              : ''
                          }`}
                        >
                          S{car.festivalPlaylistSeries} PLAYLIST
                          {playlistBadgeStatus === 'LIVE' ? ' · LIVE' : ''}
                        </span>
                      ) : car.dlcPack === 'Car Pass' ? (
                        <span className="absolute top-1 right-1 px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider bg-black/90 text-[#38BDF8] border border-[#0284C7] shadow-sm z-10 pointer-events-none">
                          CAR PASS{car.carPassBadgeNumber ? ` #${car.carPassBadgeNumber}` : ''}
                        </span>
                      ) : null}
                    </div>

                    {/* Card Footer: Model Name + Rarity & PI Badge */}
                    <div className="px-2 py-1.5 space-y-1">
                      <div className="text-[11px] font-display font-black italic uppercase tracking-[0.03em] [word-spacing:0.12em] leading-tight line-clamp-1">
                        {car.name}
                      </div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-mono font-black uppercase truncate ${resolveRarityBannerClass(
                            car.rarity
                          )}`}
                        >
                          {car.rarity || 'COMMON'}
                        </span>
                        <ForzaPiBadge
                          pi={car.pi}
                          piClass={carClass}
                          piNumber={carPiNum}
                          size="sm"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM FORZA CONTROL LEGEND BAR */}
      <div
        data-testid="autoshow-footer-bar"
        className={`px-4 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${
          isLight
            ? 'bg-white border-zinc-300 text-zinc-600'
            : 'bg-zinc-950/90 border-white/10 text-zinc-400'
        }`}
      >
        {isTouch ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setInspectorMode((prev) => (prev === 'ratings' ? 'specs' : 'ratings'))
              }
              data-testid="footer-touch-toggle-btn"
              className="px-2.5 py-1.5 rounded-[3px] bg-zinc-900 text-[#D4FF00] font-black cursor-pointer active:scale-95 transition-transform"
            >
              ⇄ Switch to {inspectorMode === 'ratings' ? 'Tech Specs' : 'Horizon Ratings'}
            </button>
            <span className="opacity-75">Swipe card or tap to switch</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <kbd
                className={`px-1.5 py-0.5 font-bold ${
                  isLight ? 'bg-[#E6E8EC] text-black' : 'bg-zinc-800 text-[#D4FF00]'
                }`}
              >
                Q
              </kbd>{' '}
              /{' '}
              <kbd
                className={`px-1.5 py-0.5 font-bold ${
                  isLight ? 'bg-[#E6E8EC] text-black' : 'bg-zinc-800 text-[#D4FF00]'
                }`}
              >
                E
              </kbd>{' '}
              Switch Manufacturer
            </span>
            <span>
              <kbd
                className={`px-1.5 py-0.5 font-bold ${
                  isLight ? 'bg-[#E6E8EC] text-black' : 'bg-zinc-800 text-[#D4FF00]'
                }`}
              >
                T
              </kbd>{' '}
              Toggle Ratings / Specs
            </span>
            <span className="hidden sm:inline">Double-Click Car Card → Tuning Garage</span>
          </div>
        )}

        <span className="font-bold tabular-nums">
          {filteredCars.length} / {cars.length} Vehicles
        </span>
      </div>

      {/* FESTIVAL PLAYLIST SCHEDULE & UPCOMING DROPS MODAL */}
      <FestivalScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSelectCarInAutoshow={handleSelectCarInAutoshow}
        theme={theme}
      />
    </div>
  );
};
