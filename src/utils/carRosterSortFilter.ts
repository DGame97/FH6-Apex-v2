import {
  Car,
  Drivetrain,
  EnginePosition,
  PIClass,
  computeFallbackTelemetry,
  extractManufacturer,
  extractPIClass,
  extractPINumber,
} from '../data/cars';
import { isFestivalPlaylistCar } from '../services/festivalPlaylistService';

export type CarSortOption =
  | 'make-year-desc'
  | 'car-pass-release'
  | 'year-desc'
  | 'year-asc'
  | 'pi-desc'
  | 'pi-asc'
  | 'power-desc'
  | 'torque-desc'
  | 'weight-asc'
  | 'pwr-desc'
  | 'top-speed-desc'
  | 'latg-desc'
  | 'price-desc'
  | 'name-asc';

export function upgradeWikiImageResolution(url: string, targetWidth = 1000): string {
  if (!url || !url.includes('static.wikia.nocookie.net')) return url;
  return url.replace(
    /\/revision\/latest(?:\/[^?]+)?/i,
    `/revision/latest/scale-to-width-down/${targetWidth}`
  );
}

export interface RosterFilterCriteria {
  searchQuery: string;
  selectedMake: string;
  selectedDlcFilter: 'ALL' | 'FESTIVAL_PLAYLIST' | 'CAR_PASS';
  selectedClasses: PIClass[];
  selectedDrives: Drivetrain[];
  selectedEnginePositions: EnginePosition[];
  selectedCountry: string;
}

export function parsePriceNumber(val: string): number {
  return parseInt((val || '0').replace(/[^0-9]/g, ''), 10) || 0;
}

export function sortRosterCars(cars: Car[], sortBy: CarSortOption): Car[] {
  return [...cars].sort((a, b) => {
    const makeA = (a.make || extractManufacturer(a.name)).toUpperCase();
    const makeB = (b.make || extractManufacturer(b.name)).toUpperCase();
    const piA = extractPINumber(a.pi);
    const piB = extractPINumber(b.pi);
    const spdA = a.topSpeedKmh ?? computeFallbackTelemetry(a.sp, a.ha).topSpeedKmh;
    const spdB = b.topSpeedKmh ?? computeFallbackTelemetry(b.sp, b.ha).topSpeedKmh;
    const latA = a.latG120 ?? computeFallbackTelemetry(a.sp, a.ha).latG120;
    const latB = b.latG120 ?? computeFallbackTelemetry(b.sp, b.ha).latG120;

    switch (sortBy) {
      case 'car-pass-release': {
        const dateA = a.carPassDate || '9999-12-31';
        const dateB = b.carPassDate || '9999-12-31';
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        const wkA = a.carPassWeek ?? a.carPassBadgeNumber ?? 999;
        const wkB = b.carPassWeek ?? b.carPassBadgeNumber ?? 999;
        if (wkA !== wkB) return wkA - wkB;
        return a.name.localeCompare(b.name);
      }
      case 'year-desc':
        if (b.year !== a.year) return b.year - a.year;
        if (makeA !== makeB) return makeA.localeCompare(makeB);
        return a.name.localeCompare(b.name);
      case 'year-asc':
        if (a.year !== b.year) return a.year - b.year;
        if (makeA !== makeB) return makeA.localeCompare(makeB);
        return a.name.localeCompare(b.name);
      case 'pi-desc':
        if (piB !== piA) return piB - piA;
        if (b.year !== a.year) return b.year - a.year;
        return a.name.localeCompare(b.name);
      case 'pi-asc':
        if (piA !== piB) return piA - piB;
        if (b.year !== a.year) return b.year - a.year;
        return a.name.localeCompare(b.name);
      case 'power-desc':
        if (b.powerHp !== a.powerHp) return b.powerHp - a.powerHp;
        return b.year - a.year;
      case 'torque-desc':
        if (b.torqueNm !== a.torqueNm) return b.torqueNm - a.torqueNm;
        return b.year - a.year;
      case 'weight-asc':
        if (a.weightKg !== b.weightKg) return a.weightKg - b.weightKg;
        return b.year - a.year;
      case 'pwr-desc': {
        const pwrA = a.powerHp / Math.max(1, a.weightKg);
        const pwrB = b.powerHp / Math.max(1, b.weightKg);
        if (Math.abs(pwrB - pwrA) > 0.0001) return pwrB - pwrA;
        return b.year - a.year;
      }
      case 'top-speed-desc':
        if (spdB !== spdA) return spdB - spdA;
        return b.year - a.year;
      case 'latg-desc':
        if (latB !== latA) return latB - latA;
        return b.year - a.year;
      case 'price-desc': {
        const prA = parsePriceNumber(a.value);
        const prB = parsePriceNumber(b.value);
        if (prB !== prA) return prB - prA;
        return b.year - a.year;
      }
      case 'name-asc':
        return a.name.localeCompare(b.name) || b.year - a.year;
      case 'make-year-desc':
      default:
        if (makeA !== makeB) return makeA.localeCompare(makeB);
        if (b.year !== a.year) return b.year - a.year;
        return a.name.localeCompare(b.name);
    }
  });
}

export function filterRosterCars(cars: Car[], criteria: RosterFilterCriteria): Car[] {
  const q = criteria.searchQuery.trim().toLowerCase();
  return cars.filter((car) => {
    if (criteria.selectedDlcFilter === 'FESTIVAL_PLAYLIST' && !isFestivalPlaylistCar(car)) {
      return false;
    }
    if (
      criteria.selectedDlcFilter === 'CAR_PASS' &&
      car.dlcPack !== 'Car Pass' &&
      !/car pass/i.test(car.obtain || '')
    ) {
      return false;
    }
    const mk = car.make || extractManufacturer(car.name);
    if (criteria.selectedMake !== 'ALL' && mk !== criteria.selectedMake) return false;

    if (criteria.selectedClasses.length > 0) {
      const carClass = car.piClass || extractPIClass(car.pi);
      if (!criteria.selectedClasses.includes(carClass)) return false;
    }
    if (criteria.selectedDrives.length > 0 && !criteria.selectedDrives.includes(car.drivetrain)) {
      return false;
    }
    if (
      criteria.selectedEnginePositions.length > 0 &&
      !criteria.selectedEnginePositions.includes(car.enginePosition)
    ) {
      return false;
    }
    if (criteria.selectedCountry !== 'ALL' && car.country !== criteria.selectedCountry) {
      return false;
    }

    if (!q) return true;
    return (
      car.name.toLowerCase().includes(q) ||
      mk.toLowerCase().includes(q) ||
      String(car.year).includes(q) ||
      car.pi.toLowerCase().includes(q) ||
      car.engine.toLowerCase().includes(q) ||
      (car.dlcPack || '').toLowerCase().includes(q) ||
      car.country.toLowerCase().includes(q)
    );
  });
}

export function computeRosterFacets(cars: Car[]) {
  const mCounts = new Map<string, number>();
  const cCounts = new Map<string, number>();
  cars.forEach((c) => {
    const mk = c.make || extractManufacturer(c.name);
    mCounts.set(mk, (mCounts.get(mk) || 0) + 1);
    if (c.country) {
      cCounts.set(c.country, (cCounts.get(c.country) || 0) + 1);
    }
  });
  const mList = Array.from(mCounts.keys()).sort((a, b) => a.localeCompare(b));
  const cList = Array.from(cCounts.keys()).sort((a, b) => a.localeCompare(b));
  return {
    manufacturers: ['ALL', ...mList],
    makeCounts: mCounts,
    countries: ['ALL', ...cList],
    countryCounts: cCounts,
  };
}
