import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Car,
  INITIAL_CARS,
  extractPINumber,
  extractManufacturer,
  resolveCarDLCPack,
  getCarPassInfo,
  getOfficialCarConversions,
} from './data/cars';
import { formatClassCapsLabel } from './utils/piClassOptions';
import { ActiveTab, SavedTune } from './types';
import {
  Discipline,
  BuildPhilosophy,
  InstalledBuildConfig,
  DEFAULT_INSTALLED_BUILD_CONFIG,
  TuningResult,
  calculateTune,
  computeConfiguredCar,
} from './utils/tuningCalculations';
import {
  batchFetchCarImages,
  fetchCarSpecsFromForzaWiki,
  flushWikiCacheToStorage,
  getAllCachedWikiSpecs,
  getCachedWikiSpecs,
  setCachedWikiSpecs,
  mergeWikiSpecsIntoCar,
  syncCarPassRosterWithWiki,
  shouldCheckCarPassThisThursday,
  recordCarPassCheckCompleted,
  cleanOldStorageKeys,
  sanitizeEngineSwapsList,
  isSpecialFilePathUrl,
  WIKI_CACHE_STORAGE_KEY,
} from './services/forzaWikiApi';
import { syncFestivalPlaylistCars } from './services/festivalPlaylistService';
import { Header } from './components/Header';
import { CarRoster } from './components/CarRoster';
import { TuningCalculator } from './components/TuningCalculator';
import { UpgradeAdvisor } from './components/UpgradeAdvisor';
import { HandlingDoctor } from './components/HandlingDoctor';
import { SavedTunes } from './components/SavedTunes';
import { ImportModal } from './components/ImportModal';
import { CheckCircle2 } from 'lucide-react';

export const STORAGE_KEY_CARS = 'fh6_apex_cars_v14_cdn_logos';
export const STORAGE_KEY_TUNES = 'fh6_apex_tunes_v2';
export const STORAGE_KEY_THEME = 'fh6_apex_theme';

export interface CompactCarDelta {
  id: string;
  pi?: string;
  piClass?: string;
  weightKg?: number;
  frontWeightPct?: number;
  powerHp?: number;
  torqueNm?: number;
  topSpeedKmh?: number;
  imageUrl?: string;
  availableEngines?: string[];
  availableDrivetrains?: string[];
  availableAspirations?: string[];
  isCustom?: boolean;
}

/**
 * Saves car roster to localStorage with automatic old-version cleanup and QuotaExceededError protection:
 * 1. Automatically loops through localStorage and removes obsolete 'fh6_apex_cars_' and 'forza_wiki_' keys.
 * 2. If setItem throws QuotaExceededError, catches it and stores only the compact delta of Wiki-synced fields.
 */
export function saveCarsToStorage(cars: Car[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  // 1. Always purge obsolete version keys first to ensure ample space for user's garage
  cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);

  try {
    localStorage.setItem(STORAGE_KEY_CARS, JSON.stringify(cars));
  } catch (err: any) {
    const isQuotaError =
      err?.name === 'QuotaExceededError' ||
      err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err?.code === 22 ||
      err?.code === 1014;

    console.warn(
      `localStorage setItem failed (isQuotaError=${isQuotaError}). Storing compact Wiki-synced deltas:`,
      err
    );

    // 2. Emergency cleanup of old cache keys
    cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);

    // Store only compact delta of Wiki-synced / custom fields instead of duplicating all full cars
    const compactDeltas: CompactCarDelta[] = cars
      .filter((c) => c.wikiVerified || c.imageUrl || c.isCustom)
      .map((c) => ({
        id: c.id,
        pi: c.pi,
        piClass: c.piClass,
        weightKg: c.weightKg,
        frontWeightPct: c.frontWeightPct,
        powerHp: c.powerHp,
        torqueNm: c.torqueNm,
        topSpeedKmh: c.topSpeedKmh,
        imageUrl: c.imageUrl,
        availableEngines: c.availableEngines,
        availableDrivetrains: c.availableDrivetrains,
        availableAspirations: c.availableAspirations,
        isCustom: c.isCustom,
      }));

    try {
      localStorage.setItem(STORAGE_KEY_CARS, JSON.stringify(compactDeltas));
    } catch (secondErr) {
      console.error('Critical: Failed to store even compact delta in localStorage:', secondErr);
      try {
        localStorage.removeItem(WIKI_CACHE_STORAGE_KEY);
        localStorage.setItem(STORAGE_KEY_CARS, JSON.stringify(compactDeltas.slice(0, 50)));
      } catch {
        // In-memory application state continues safely
      }
    }
  }
}

// Immediate module-level cleanup to recover any trapped localStorage quota
if (typeof window !== 'undefined' && window.localStorage) {
  cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);
}

export function App() {
  // Cars database state (merged with any cached Forza Wiki specs, official DLC Pack tags & Car Pass dates)
  const [cars, setCars] = useState<Car[]>(() => {
    cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);
    const cachedWikiMap = getAllCachedWikiSpecs();
    let storedList: any[] | null = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_CARS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          storedList = parsed;
        }
      }
    } catch {
      // Fallback
    }

    const deltaMap = new Map<string, any>();
    const initialIds = new Set(INITIAL_CARS.map((c) => c.id));
    const initialNameYears = new Set(
      INITIAL_CARS.map((c) => `${c.name.toLowerCase()}::${c.year}`)
    );
    const customCars: Car[] = [];

    if (storedList) {
      for (const item of storedList) {
        if (!item || !item.id) continue;
        if (!initialIds.has(item.id) && item.name && item.piClass) {
          const nyKey = `${String(item.name).toLowerCase()}::${item.year}`;
          if (!initialNameYears.has(nyKey)) {
            customCars.push(item as Car);
          }
        } else {
          deltaMap.set(item.id, item);
        }
      }
    }

    const baseCars = INITIAL_CARS.map((c) => {
      const cpInfo = getCarPassInfo(c.name, c.year);
      const dlcPack = resolveCarDLCPack(c) || (cpInfo ? 'Car Pass' : undefined);
      const withDlc: Car = {
        ...c,
        make: c.make || extractManufacturer(c.name),
        dlcPack,
        carPassDate: dlcPack === 'Car Pass' ? (cpInfo?.date || c.carPassDate) : undefined,
        carPassDateLabel: dlcPack === 'Car Pass' ? (cpInfo?.label || c.carPassDateLabel) : undefined,
        carPassWeek: dlcPack === 'Car Pass' ? (cpInfo?.week || c.carPassWeek) : undefined,
        carPassBadgeNumber:
          dlcPack === 'Car Pass' ? (cpInfo?.badgeNumber ?? c.carPassBadgeNumber) : undefined,
      };

      const delta = deltaMap.get(withDlc.id);
      let merged = withDlc;
      if (delta) {
        merged = {
          ...withDlc,
          ...(delta.pi && delta.pi !== 'A 700' ? { pi: delta.pi } : {}),
          ...(delta.piClass && delta.pi !== 'A 700' ? { piClass: delta.piClass } : {}),
          ...(delta.sp !== undefined ? { sp: delta.sp } : {}),
          ...(delta.ha !== undefined ? { ha: delta.ha } : {}),
          ...(delta.ac !== undefined ? { ac: delta.ac } : {}),
          ...(delta.la !== undefined ? { la: delta.la } : {}),
          ...(delta.br !== undefined ? { br: delta.br } : {}),
          ...(delta.of !== undefined ? { of: delta.of } : {}),
          ...(delta.weightKg !== undefined ? { weightKg: delta.weightKg } : {}),
          ...(delta.frontWeightPct !== undefined ? { frontWeightPct: delta.frontWeightPct } : {}),
          ...(delta.powerHp !== undefined
            ? { powerHp: delta.powerHp, stockPowerHp: delta.powerHp }
            : {}),
          ...(delta.torqueNm !== undefined ? { torqueNm: delta.torqueNm } : {}),
          ...(delta.topSpeedKmh !== undefined && delta.topSpeedKmh !== 309
            ? {
                topSpeedKmh: delta.topSpeedKmh,
                stockTopSpeedKmh: delta.stockTopSpeedKmh ?? delta.topSpeedKmh,
              }
            : {}),
          ...(delta.imageUrl && !isSpecialFilePathUrl(delta.imageUrl)
            ? { imageUrl: delta.imageUrl }
            : {}),
          ...(delta.availableEngines ? { availableEngines: delta.availableEngines } : {}),
          ...(delta.availableDrivetrains ? { availableDrivetrains: delta.availableDrivetrains } : {}),
          ...(delta.availableAspirations ? { availableAspirations: delta.availableAspirations } : {}),
          ...(delta.isCustom !== undefined ? { isCustom: delta.isCustom } : {}),
          ...(delta.wikiVerified !== undefined ? { wikiVerified: delta.wikiVerified } : {}),
          ...(delta.wikiPageTitle ? { wikiPageTitle: delta.wikiPageTitle } : {}),
        };
      }

      const wikiMerged = cachedWikiMap[merged.id]
        ? mergeWikiSpecsIntoCar(merged, cachedWikiMap[merged.id])
        : merged;

      const specificConv = getOfficialCarConversions(wikiMerged.name, wikiMerged.year);
      const sanitizedEngines =
        specificConv?.availableEngines ||
        sanitizeEngineSwapsList(wikiMerged.availableEngines, wikiMerged.name, wikiMerged.year) ||
        wikiMerged.availableEngines;

      return {
        ...wikiMerged,
        availableEngines: sanitizedEngines,
        availableDrivetrains:
          specificConv?.availableDrivetrains || wikiMerged.availableDrivetrains,
        availableAspirations:
          specificConv?.availableAspirations || wikiMerged.availableAspirations,
      };
    });

    return [...baseCars, ...customCars];
  });

  // Default to Ferrari FXX-K Evo 'Welcome Pack' or Acura NSX Type S
  const [selectedCarId, setSelectedCarId] = useState<string>(() => {
    const fxxk = INITIAL_CARS.find((c) => c.name === "Ferrari FXX-K Evo 'Welcome Pack'");
    return fxxk?.id || INITIAL_CARS[5]?.id || INITIAL_CARS[0]?.id;
  });

  // Shared Build Philosophy, Discipline, and per-car Installed Conversions & Upgrades between "5 Upgrade Rules" & "Tuner Telemetry"
  const [buildPhilosophy, setBuildPhilosophy] = useState<BuildPhilosophy>('purist');
  const [activeDiscipline, setActiveDiscipline] = useState<Discipline>('circuit');
  const [buildConfigsByCarId, setBuildConfigsByCarId] = useState<
    Record<string, InstalledBuildConfig>
  >({});

  // Wiki sync loading states
  const [syncingCarIds, setSyncingCarIds] = useState<Record<string, boolean>>({});
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);
  const [batchSyncProgress, setBatchSyncProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const stopBatchSyncRef = useRef(false);
  const initialAutoSyncTriggered = useRef(false);
  const thursdayCheckTriggered = useRef(false);
  const carsRef = useRef<Car[]>(cars);
  carsRef.current = cars;
  const festivalSyncInFlightRef = useRef(false);

  // Saved tunes state
  const [savedTunes, setSavedTunes] = useState<SavedTune[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_TUNES);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    const defaultCar =
      INITIAL_CARS.find((c) => c.name === "Ferrari FXX-K Evo 'Welcome Pack'") || INITIAL_CARS[5];
    const tune = calculateTune(defaultCar, 'circuit', 0, 'purist');
    return [
      {
        id: 'sample-fxxk-wp-r998',
        tuneName: "Ferrari FXX-K Evo 'Welcome Pack' - R 998 Circuit Spec",
        carId: defaultCar.id,
        carName: defaultCar.name,
        carYear: defaultCar.year,
        piClass: defaultCar.piClass,
        piNumber: extractPINumber(defaultCar.pi),
        drivetrain: defaultCar.drivetrain,
        discipline: 'circuit',
        balanceTrim: 0,
        weightKg: defaultCar.weightKg,
        frontWeightPct: defaultCar.frontWeightPct,
        powerHp: defaultCar.powerHp,
        torqueNm: defaultCar.torqueNm,
        tune,
        createdAt: new Date().toLocaleDateString(),
      },
    ];
  });

  // Navigation tab & Light Studio / Dark Carbon theme
  const [activeTab, setActiveTab] = useState<ActiveTab>('roster');
  const [activeTuningTab, setActiveTuningTab] = useState<number>(0);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Global Keyboard Shortcuts (1-9: tuning tabs, Esc: Autoshow; T & Q/E handled cleanly inside CarRoster)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT');
      if (isInput) return;

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const tabNum = Number(e.key);
        setActiveTuningTab(tabNum);
        setActiveTab('calculator');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setActiveTab('roster');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Persist cars to localStorage ONLY when NOT in the middle of a multi-car batch sync
  // so 658-car JSON serialization never freezes the main thread on every step.
  useEffect(() => {
    if (isBatchSyncing) return;
    saveCarsToStorage(cars);
  }, [cars, isBatchSyncing]);

  // Sync saved tunes to local storage with old key cleanup
  useEffect(() => {
    try {
      cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);
      localStorage.setItem(STORAGE_KEY_TUNES, JSON.stringify(savedTunes));
    } catch (e) {
      console.warn('Failed to persist tunes, cleaning old keys and retrying:', e);
      try {
        cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);
        localStorage.setItem(STORAGE_KEY_TUNES, JSON.stringify(savedTunes));
      } catch (retryErr) {
        console.error('Critical: unable to persist tunes to localStorage:', retryErr);
      }
    }
  }, [savedTunes]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const selectedCar = cars.find((c) => c.id === selectedCarId) || cars[0];
  const activeBuildConfig =
    buildConfigsByCarId[selectedCar?.id] || DEFAULT_INSTALLED_BUILD_CONFIG;

  const activeConfiguredCar = useMemo(() => {
    if (!selectedCar) return selectedCar;
    return computeConfiguredCar(selectedCar, activeBuildConfig).configuredCar;
  }, [selectedCar, activeBuildConfig]);

  const handleChangeBuildConfig = useCallback(
    (nextConfig: InstalledBuildConfig) => {
      if (!selectedCar) return;
      setBuildConfigsByCarId((prev) => ({
        ...prev,
        [selectedCar.id]: nextConfig,
      }));
    },
    [selectedCar]
  );

  // Sync a single car from Forza Wiki MediaWiki API
  const handleSyncCarFromWiki = useCallback(
    async (car: Car, forceRefresh = false, silent = false) => {
      setSyncingCarIds((prev) => ({ ...prev, [car.id]: true }));
      try {
        const wikiSpecs = await fetchCarSpecsFromForzaWiki(car, forceRefresh, true);
        if (wikiSpecs) {
          setCars((prev) =>
            prev.map((c) => (c.id === car.id ? mergeWikiSpecsIntoCar(c, wikiSpecs) : c))
          );
          if (!silent) {
            showToast(`Verified ${car.name} (${car.year}) from Forza Wiki`);
          }
        } else if (!silent) {
          showToast(`No exact Forza Wiki infobox found for ${car.name}`);
        }
      } finally {
        setSyncingCarIds((prev) => {
          const next = { ...prev };
          delete next[car.id];
          return next;
        });
      }
    },
    [showToast]
  );

  // Stop an active batch sync cleanly
  const handleStopBatchSync = useCallback(() => {
    stopBatchSyncRef.current = true;
  }, []);

  // Two-Phase Non-Blocking Batch Sync Queue:
  // Phase 1: Batch-fetch verified thumbnails via MediaWiki `action=query&prop=pageimages` (25 cars/request),
  //          committing `imageUrl` to React state + localStorage immediately after every batch.
  // Phase 2: Continue syncing missing technical specs (`!c.wikiVerified`) & Car Pass additions in background.
  const handleBatchSyncFromWiki = useCallback(
    async (carsToSync: Car[], silent = false) => {
      if (isBatchSyncing || carsToSync.length === 0) return;
      stopBatchSyncRef.current = false;
      setIsBatchSyncing(true);

      // Phase 1: Fast Batch Image Sync (25 cars per MediaWiki request)
      const imageTargets = carsToSync.filter(
        (c) => !c.imageUrl || isSpecialFilePathUrl(c.imageUrl)
      );
      let resolvedImageCount = 0;

      if (imageTargets.length > 0) {
        setBatchSyncProgress({ done: 0, total: imageTargets.length });
        const resolvedMap = await batchFetchCarImages(
          imageTargets,
          (chunkMap, done, total) => {
            if (chunkMap.size > 0) {
              resolvedImageCount += chunkMap.size;
              chunkMap.forEach((imgUrl, carId) => {
                const existingCache = getCachedWikiSpecs(carId);
                setCachedWikiSpecs(
                  carId,
                  {
                    ...(existingCache || { fetchedAt: Date.now() }),
                    imageUrl: imgUrl,
                    wikiVerified: Boolean(existingCache?.wikiVerified),
                    fetchedAt: Date.now(),
                  },
                  true
                );
              });
              flushWikiCacheToStorage();

              const nextCars = carsRef.current.map((c) => {
                const imgUrl = chunkMap.get(c.id);
                return imgUrl ? { ...c, imageUrl: imgUrl } : c;
              });
              carsRef.current = nextCars;
              setCars(nextCars);
              saveCarsToStorage(nextCars);
            }
            setBatchSyncProgress({ done, total });
          },
          () => stopBatchSyncRef.current
        );
        resolvedImageCount = resolvedMap.size;
      }

      if (stopBatchSyncRef.current) {
        flushWikiCacheToStorage();
        saveCarsToStorage(carsRef.current);
        stopBatchSyncRef.current = false;
        setIsBatchSyncing(false);
        setBatchSyncProgress(null);
        if (!silent) {
          showToast(`Synced ${resolvedImageCount} thumbnails before stopping`);
        }
        return;
      }

      if (!silent && resolvedImageCount > 0) {
        showToast(`Loaded ${resolvedImageCount} Wiki car photos — syncing specs...`);
      }

      // Dynamically check Forza_Horizon_6/Car_Pass so any newly released weekly Car Pass cars are discovered
      let newlyDiscoveredCarPass = 0;
      try {
        const carPassCheck = await syncCarPassRosterWithWiki(carsRef.current);
        if (carPassCheck.totalCarPassOnWiki > 0) {
          newlyDiscoveredCarPass = carPassCheck.newlyDiscoveredCount;
          const updatedById = new Map(carPassCheck.updatedCars.map((u) => [u.id, u]));
          const prevIds = new Set(carsRef.current.map((c) => c.id));
          const prevNameYears = new Set(
            carsRef.current.map((c) => `${c.name.toLowerCase()}::${c.year}`)
          );
          const merged = carsRef.current.map((c) => {
            const incoming = updatedById.get(c.id);
            return incoming
              ? {
                  ...c,
                  ...incoming,
                  obtain: /festival playlist/i.test(c.obtain || '') ? c.obtain : incoming.obtain,
                }
              : c;
          });
          for (const candidate of carPassCheck.updatedCars) {
            const ny = `${candidate.name.toLowerCase()}::${candidate.year}`;
            if (!prevIds.has(candidate.id) && !prevNameYears.has(ny)) {
              merged.push(candidate);
              prevIds.add(candidate.id);
              prevNameYears.add(ny);
            }
          }
          carsRef.current = merged;
          setCars(merged);
          saveCarsToStorage(merged);
        }
      } catch {
        // Ignore Car Pass check error and proceed with batch sync
      }

      // Phase 2: Background Technical Spec Sync for unverified vehicles
      const currentById = new Map(carsRef.current.map((c) => [c.id, c]));
      const specTargets = carsToSync
        .map((c) => currentById.get(c.id) || c)
        .filter(
          (c) =>
            !c.wikiVerified ||
            !c.imageUrl ||
            isSpecialFilePathUrl(c.imageUrl) ||
            c.pi === 'A 700'
        );

      const batchList = silent ? specTargets.slice(0, 6) : specTargets;
      if (batchList.length > 0) {
        setBatchSyncProgress({ done: 0, total: batchList.length });
      }

      let completed = 0;
      const batchSize = 8;

      for (let i = 0; i < batchList.length; i += batchSize) {
        if (stopBatchSyncRef.current) break;

        const pair = batchList.slice(i, i + batchSize);
        const idsInPair = pair.map((c) => c.id);
        setSyncingCarIds((prev) => {
          const next = { ...prev };
          idsInPair.forEach((id) => {
            next[id] = true;
          });
          return next;
        });

        const pairResults = await Promise.all(
          pair.map(async (carItem) => {
            const specs = await fetchCarSpecsFromForzaWiki(carItem, false, true);
            return { carId: carItem.id, specs };
          })
        );

        const nextCars = carsRef.current.map((c) => {
          const match = pairResults.find((r) => r.carId === c.id);
          return match && match.specs ? mergeWikiSpecsIntoCar(c, match.specs) : c;
        });
        carsRef.current = nextCars;
        setCars(nextCars);

        if ((i / batchSize + 1) % 3 === 0 || i + batchSize >= batchList.length) {
          flushWikiCacheToStorage();
          saveCarsToStorage(nextCars);
        }

        setSyncingCarIds((prev) => {
          const next = { ...prev };
          idsInPair.forEach((id) => {
            delete next[id];
          });
          return next;
        });

        completed += pair.length;
        setBatchSyncProgress({ done: Math.min(completed, batchList.length), total: batchList.length });

        if (i + batchSize < batchList.length && !stopBatchSyncRef.current) {
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
      }

      flushWikiCacheToStorage();
      saveCarsToStorage(carsRef.current);
      const wasStopped = stopBatchSyncRef.current;
      stopBatchSyncRef.current = false;
      setIsBatchSyncing(false);
      setBatchSyncProgress(null);

      if (!silent) {
        if (wasStopped) {
          showToast(`Stopped Forza Wiki sync at ${completed} / ${batchList.length} vehicles`);
        } else if (newlyDiscoveredCarPass > 0) {
          showToast(
            `Synced ${batchList.length} vehicles & discovered ${newlyDiscoveredCarPass} new Car Pass car(s)`
          );
        } else {
          showToast(
            `Synced ${resolvedImageCount} car photos & ${batchList.length} vehicle specs with Forza Wiki`
          );
        }
      }
    },
    [isBatchSyncing, showToast]
  );

  // Automatically fetch Wiki specs when a car is selected if not yet verified or missing imageUrl
  useEffect(() => {
    if (
      selectedCar &&
      (!selectedCar.wikiVerified || !selectedCar.imageUrl) &&
      !syncingCarIds[selectedCar.id] &&
      !isBatchSyncing
    ) {
      handleSyncCarFromWiki(selectedCar, false, true);
    }
  }, [selectedCarId, selectedCar, syncingCarIds, isBatchSyncing, handleSyncCarFromWiki]);

  // On initial mount, auto-sync the top 6 PI cars on page 1 in the background so thumbnails appear immediately
  useEffect(() => {
    if (initialAutoSyncTriggered.current) return;
    initialAutoSyncTriggered.current = true;
    const topCars = [...cars]
      .sort((a, b) => extractPINumber(b.pi) - extractPINumber(a.pi))
      .slice(0, 6)
      .filter((c) => !c.wikiVerified || !c.imageUrl);

    if (topCars.length > 0) {
      handleBatchSyncFromWiki(topCars, true);
    }
  }, [cars, handleBatchSyncFromWiki]);

  // Weekly Thursday auto-sync against Forza_Horizon_6/Car_Pass
  useEffect(() => {
    if (thursdayCheckTriggered.current) return;
    thursdayCheckTriggered.current = true;
    if (shouldCheckCarPassThisThursday()) {
      syncCarPassRosterWithWiki(carsRef.current)
        .then((result) => {
          recordCarPassCheckCompleted();
          if (result.totalCarPassOnWiki > 0) {
            setCars((prev) => {
              const updatedById = new Map(result.updatedCars.map((u) => [u.id, u]));
              const prevIds = new Set(prev.map((c) => c.id));
              const prevNameYears = new Set(prev.map((c) => `${c.name.toLowerCase()}::${c.year}`));
              const merged = prev.map((c) => {
                const incoming = updatedById.get(c.id);
                return incoming ? { ...c, ...incoming, obtain: /festival playlist/i.test(c.obtain || '') ? c.obtain : incoming.obtain } : c;
              });
              for (const candidate of result.updatedCars) {
                const ny = `${candidate.name.toLowerCase()}::${candidate.year}`;
                if (!prevIds.has(candidate.id) && !prevNameYears.has(ny)) {
                  merged.push(candidate);
                  prevIds.add(candidate.id);
                  prevNameYears.add(ny);
                }
              }
              return merged;
            });
          }
          if (result.newlyDiscoveredCount > 0) {
            showToast(
              `Discovered ${result.newlyDiscoveredCount} new Car Pass drop(s) on Forza Wiki!`
            );
          }
        })
        .catch(() => {});
    }
  }, [showToast]);

  // Automatic Festival Playlist Thursday 14:30 UTC (15:30 Hungary CET) Unlock & Metadata Sync
  useEffect(() => {
    const runFestivalSync = async () => {
      if (festivalSyncInFlightRef.current) return;
      festivalSyncInFlightRef.current = true;
      try {
        const result = await syncFestivalPlaylistCars(carsRef.current, {
          skipWikiFetch: true,
        });
        if (result.newlyAddedCount > 0 || result.updatedObtainCount > 0) {
          setCars((prev) => {
            const byId = new Map(prev.map((c) => [c.id, c]));
            const byNameYear = new Set(
              prev.map((c) => `${c.name.toLowerCase()}::${c.year}`)
            );
            const updatedMap = new Map(result.updatedCars.map((u) => [u.id, u]));
            const merged = prev.map((c) => {
              const matched = updatedMap.get(c.id);
              return matched &&
                (matched.obtain !== c.obtain ||
                  matched.festivalPlaylistSeries !== c.festivalPlaylistSeries ||
                  matched.festivalPlaylistSeason !== c.festivalPlaylistSeason)
                ? {
                    ...c,
                    obtain: matched.obtain,
                    festivalPlaylistSeries: matched.festivalPlaylistSeries,
                    festivalPlaylistSeason: matched.festivalPlaylistSeason,
                  }
                : c;
            });
            for (const candidate of result.updatedCars) {
              const nyKey = `${candidate.name.toLowerCase()}::${candidate.year}`;
              if (!byId.has(candidate.id) && !byNameYear.has(nyKey)) {
                merged.push(candidate);
                byId.set(candidate.id, candidate);
                byNameYear.add(nyKey);
              }
            }
            return merged;
          });

          if (result.newlyAddedCount > 0) {
            showToast(
              `Festival Playlist Unlocked: ${result.newlyAddedNames.join(', ')}`
            );
          }
        }
      } catch {
        // Ignore transient sync errors
      } finally {
        festivalSyncInFlightRef.current = false;
      }
    };

    runFestivalSync();
    const timer = setInterval(runFestivalSync, 60 * 1000);
    return () => clearInterval(timer);
  }, [showToast]);

  const handleSelectCar = (car: Car, action?: 'tune' | 'upgrade') => {
    setSelectedCarId(car.id);
    if ((!car.wikiVerified || !car.imageUrl) && !isBatchSyncing) {
      handleSyncCarFromWiki(car, false, true);
    }
    if (action === 'tune') {
      setActiveTab('calculator');
    } else if (action === 'upgrade') {
      setActiveTab('upgrade-rules');
    }
  };

  const handleUpdateCarSpecs = (updatedCar: Car) => {
    setCars((prev) => prev.map((c) => (c.id === updatedCar.id ? updatedCar : c)));
    showToast(`Updated specs for ${updatedCar.name}`);
  };

  const handleResetCarSpecs = (carId: string) => {
    const original = INITIAL_CARS.find((c) => c.id === carId);
    if (original) {
      setCars((prev) => prev.map((c) => (c.id === carId ? { ...original } : c)));
      showToast(`Reset ${original.name} to stock catalog values`);
    }
  };

  const handleSaveTune = (
    tuneName: string,
    tune: TuningResult,
    discipline: Discipline,
    balanceTrim: number
  ) => {
    const carForSave = activeConfiguredCar || selectedCar;
    const piNum = extractPINumber(carForSave.pi);
    const newSavedTune: SavedTune = {
      id: `tune-${Date.now().toString(36)}`,
      tuneName,
      carId: selectedCar.id,
      carName: selectedCar.name,
      carYear: selectedCar.year,
      piClass: carForSave.piClass,
      piNumber: piNum,
      drivetrain: carForSave.drivetrain,
      discipline,
      balanceTrim,
      weightKg: carForSave.weightKg,
      frontWeightPct: carForSave.frontWeightPct,
      powerHp: carForSave.powerHp,
      torqueNm: carForSave.torqueNm,
      tune,
      createdAt: new Date().toLocaleDateString(),
    };

    setSavedTunes((prev) => [newSavedTune, ...prev]);
    showToast(`Saved "${tuneName}" to My Garage`);
  };

  const handleLoadSavedTune = (tune: SavedTune) => {
    const matchingCar = cars.find((c) => c.id === tune.carId);
    if (matchingCar) {
      setSelectedCarId(matchingCar.id);
    }
    if (tune.tune?.philosophy) {
      setBuildPhilosophy(tune.tune.philosophy);
    }
    setActiveTab('calculator');
    showToast(`Loaded "${tune.tuneName}" into Tuner Telemetry`);
  };

  const handleDeleteSavedTune = (tuneId: string) => {
    setSavedTunes((prev) => prev.filter((t) => t.id !== tuneId));
    showToast('Deleted tune setup');
  };

  const handleImportCars = (newCars: Car[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      setCars(newCars);
      if (newCars[0]) setSelectedCarId(newCars[0].id);
      showToast(`Replaced database with ${newCars.length} imported cars`);
    } else {
      setCars((prev) => [...newCars, ...prev]);
      if (newCars[0]) setSelectedCarId(newCars[0].id);
      showToast(`Appended ${newCars.length} vehicles to roster`);
    }
  };

  const handleResetToDefaultRoster = () => {
    const cachedWikiMap = getAllCachedWikiSpecs();
    const restored = INITIAL_CARS.map((c) =>
      cachedWikiMap[c.id] ? mergeWikiSpecsIntoCar(c, cachedWikiMap[c.id]) : c
    );
    setCars(restored);
    setSelectedCarId(restored[0].id);
    showToast(`Restored default ${INITIAL_CARS.length}-car Forza Horizon 6 roster`);
  };

  const handleApplyDoctorFix = (delta: number) => {
    showToast(`Applied ${delta >= 0 ? '+' + delta : delta} handling bias trim to active tune`);
    setActiveTab('calculator');
  };

  const isLight = theme === 'light';

  return (
    <div
      data-theme={theme}
      className={`min-h-[100dvh] overflow-x-hidden max-w-full flex flex-col font-sans transition-colors ${
        isLight ? 'bg-[#E6E8EC] text-[#18181B]' : 'bg-[#0C0E12] text-white'
      }`}
    >
      {/* Top Bar Navigation */}
      <Header
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onOpenImport={() => setIsImportModalOpen(true)}
        selectedCarName={activeConfiguredCar?.name}
        selectedCarYear={activeConfiguredCar?.year}
        selectedCarPi={activeConfiguredCar?.pi}
        selectedCarPiClass={activeConfiguredCar?.piClass}
        savedCount={savedTunes.length}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20 md:pb-8">
        {activeTab === 'roster' && (
          <CarRoster
            cars={cars}
            selectedCar={activeConfiguredCar || selectedCar}
            selectedCarId={selectedCarId}
            onSelectCar={handleSelectCar}
            onTuneCar={(c) => handleSelectCar(c, 'tune')}
            onUpgradeCar={(c) => handleSelectCar(c, 'upgrade')}
            onUpdateCar={handleUpdateCarSpecs}
            onResetCar={handleResetCarSpecs}
            onSyncCarFromWiki={(car, force) => handleSyncCarFromWiki(car, force, false)}
            onBatchSyncFromWiki={(list) => handleBatchSyncFromWiki(list, false)}
            onStopBatchSync={handleStopBatchSync}
            syncingCarIds={syncingCarIds}
            isBatchSyncing={isBatchSyncing}
            batchSyncProgress={batchSyncProgress}
            theme={theme}
          />
        )}

        {activeTab === 'calculator' && (
          <TuningCalculator
            car={selectedCar}
            allCars={cars}
            onSelectCar={(c) => handleSelectCar(c)}
            onUpdateCarSpecs={handleUpdateCarSpecs}
            onResetCarSpecs={handleResetCarSpecs}
            onSaveTune={handleSaveTune}
            onNavigateToTab={(tab) => setActiveTab(tab)}
            onSyncCarFromWiki={(car, force) => handleSyncCarFromWiki(car, force, false)}
            isSyncingWiki={!!syncingCarIds[selectedCar?.id]}
            buildPhilosophy={buildPhilosophy}
            onChangePhilosophy={setBuildPhilosophy}
            buildConfig={activeBuildConfig}
            onChangeBuildConfig={handleChangeBuildConfig}
            discipline={activeDiscipline}
            onChangeDiscipline={setActiveDiscipline}
            activeTuningTab={activeTuningTab}
            onSelectTuningTab={setActiveTuningTab}
            theme={theme}
          />
        )}

        {activeTab === 'upgrade-rules' && (
          <UpgradeAdvisor
            car={selectedCar}
            allCars={cars}
            onSelectCar={(c) => handleSelectCar(c)}
            onNavigateToTuner={() => setActiveTab('calculator')}
            buildPhilosophy={buildPhilosophy}
            onChangePhilosophy={setBuildPhilosophy}
            buildConfig={activeBuildConfig}
            onChangeBuildConfig={handleChangeBuildConfig}
            discipline={activeDiscipline}
            onChangeDiscipline={setActiveDiscipline}
            theme={theme}
          />
        )}

        {activeTab === 'doctor' && (
          <HandlingDoctor
            car={activeConfiguredCar || selectedCar}
            onApplyFixToTuner={handleApplyDoctorFix}
            onNavigateToTuner={() => setActiveTab('calculator')}
            theme={theme}
          />
        )}

        {activeTab === 'saved-tunes' && (
          <SavedTunes
            savedTunes={savedTunes}
            allCars={cars}
            onLoadTune={handleLoadSavedTune}
            onDeleteTune={handleDeleteSavedTune}
            theme={theme}
          />
        )}
      </main>

      {/* Footer */}
      <footer
        className={`border-t py-5 pb-24 md:pb-5 mt-8 md:mt-10 text-xs font-mono transition-colors ${
          isLight
            ? 'border-zinc-300 bg-white text-zinc-600'
            : 'border-white/10 bg-[#0b0c10] text-zinc-400'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
            <span
              className={`font-display font-black italic text-sm tracking-wide uppercase px-1.5 py-0.5 ${
                isLight ? 'bg-[#D4FF00] text-black' : 'text-[#D4FF00]'
              }`}
            >
              FH6 APEX
            </span>
            <span>·</span>
            <span>Forza Horizon 6 Tuning &amp; Upgrade Assistant</span>
          </div>

          <div
            className={`flex items-center gap-3 flex-wrap justify-center sm:justify-end ${
              isLight ? 'text-zinc-600' : 'text-zinc-400'
            }`}
          >
            <span>Class Caps: {formatClassCapsLabel()}</span>
            <span className="hidden sm:inline">·</span>
            <span
              className={`font-bold tabular-nums ${
                isLight ? 'text-[#18181B]' : 'text-white'
              }`}
            >
              {cars.length} Vehicles
            </span>
          </div>
        </div>
      </footer>

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportCars={handleImportCars}
        onResetToDefault={handleResetToDefaultRoster}
        currentCount={cars.length}
        theme={theme}
      />

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 border border-l-4 border-l-[#D4FF00] px-4 py-2.5 rounded-none shadow-2xl flex items-center gap-2.5 text-xs font-mono max-w-[90vw] ${
            isLight
              ? 'bg-white border-zinc-300 text-[#18181B]'
              : 'bg-zinc-950/95 border-white/15 text-white'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${
              isLight ? 'text-emerald-700' : 'text-[#D4FF00]'
            }`}
          />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
