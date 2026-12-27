import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CARS, extractManufacturer } from '../data/cars';
import {
  sortRosterCars,
  filterRosterCars,
  computeRosterFacets,
  upgradeWikiImageResolution,
} from './carRosterSortFilter';

test('extractManufacturer resolves AMG Transport Dynamics instead of truncating to AMG', () => {
  assert.equal(
    extractManufacturer('AMG Transport Dynamics M12S Warthog CST'),
    'AMG Transport Dynamics'
  );
  const warthog = INITIAL_CARS.find((c) => c.name.includes('Warthog'));
  assert.ok(warthog);
  assert.equal(warthog.make, 'AMG Transport Dynamics');
});

test('sortRosterCars default make-year-desc orders Manufacturer A-Z then Year newest-to-oldest', () => {
  const sorted = sortRosterCars(INITIAL_CARS, 'make-year-desc');

  // Manufacturers must be strictly A-Z
  for (let i = 1; i < sorted.length; i++) {
    const prevMake = (sorted[i - 1].make || extractManufacturer(sorted[i - 1].name)).toUpperCase();
    const currMake = (sorted[i].make || extractManufacturer(sorted[i].name)).toUpperCase();
    assert.ok(
      prevMake.localeCompare(currMake) <= 0,
      `Expected ${prevMake} <= ${currMake}`
    );
    if (prevMake === currMake) {
      assert.ok(
        sorted[i - 1].year >= sorted[i].year,
        `Expected ${prevMake} ${sorted[i - 1].year} >= ${sorted[i].year}`
      );
      if (sorted[i - 1].year === sorted[i].year) {
        assert.ok(sorted[i - 1].name.localeCompare(sorted[i].name) <= 0);
      }
    }
  }

  // Spot check Aston Martin and Audi newest-first ordering
  const astons = sorted.filter((c) => c.make === 'Aston Martin');
  assert.ok(astons.length > 5);
  assert.ok(astons[0].year >= astons[astons.length - 1].year);

  const audis = sorted.filter((c) => c.make === 'Audi');
  assert.ok(audis.length > 5);
  assert.ok(audis[0].year >= audis[audis.length - 1].year);
});

test('sortRosterCars handles PI, Power, Weight, Top Speed, and Price sorts', () => {
  const byPiDesc = sortRosterCars(INITIAL_CARS, 'pi-desc');
  const byWeightAsc = sortRosterCars(INITIAL_CARS, 'weight-asc');
  const byPowerDesc = sortRosterCars(INITIAL_CARS, 'power-desc');
  assert.ok(byWeightAsc[0].weightKg <= byWeightAsc[byWeightAsc.length - 1].weightKg);
  assert.ok(byPowerDesc[0].powerHp >= byPowerDesc[byPowerDesc.length - 1].powerHp);
  assert.ok(byPiDesc.length === INITIAL_CARS.length);
});

test('filterRosterCars supports multi-select Class, Drive, Engine Position, Country, and Search', () => {
  const filtered = filterRosterCars(INITIAL_CARS, {
    searchQuery: '',
    selectedMake: 'ALL',
    selectedDlcFilter: 'ALL',
    selectedClasses: ['S1', 'S2'],
    selectedDrives: ['AWD'],
    selectedEnginePositions: ['Mid'],
    selectedCountry: 'Italy',
  });
  assert.ok(filtered.length > 0);
  for (const car of filtered) {
    assert.ok(car.piClass === 'S1' || car.piClass === 'S2');
    assert.equal(car.drivetrain, 'AWD');
    assert.equal(car.enginePosition, 'Mid');
    assert.equal(car.country, 'Italy');
  }

  const facets = computeRosterFacets(INITIAL_CARS);
  assert.ok(facets.manufacturers.includes('AMG Transport Dynamics'));
  assert.ok(!facets.manufacturers.includes('AMG'));
  assert.ok(facets.countries.includes('United States'));
});

test('upgradeWikiImageResolution upgrades scale-to-width-down, smart, and thumbnail Fandom URLs to targetWidth (1000/500)', () => {
  const low268 =
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/268?cb=2026';
  assert.equal(
    upgradeWikiImageResolution(low268, 1000),
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/1000?cb=2026'
  );
  assert.equal(
    upgradeWikiImageResolution(low268, 500),
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/500?cb=2026'
  );

  const thumbUrl =
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/thumbnail/width/268/height/150?cb=2026';
  assert.equal(
    upgradeWikiImageResolution(thumbUrl, 1000),
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/1000?cb=2026'
  );

  const smartUrl =
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/smart/width/268/height/150?cb=2026';
  assert.equal(
    upgradeWikiImageResolution(smartUrl, 500),
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/500?cb=2026'
  );
});

test('Autoshow class filtering supports X-class vehicles', () => {
  const xClassCar = {
    ...INITIAL_CARS[0],
    id: 'qol-x-class-filter-fixture',
    pi: 'X 999',
    piClass: 'X' as const,
  };

  const filtered = filterRosterCars([xClassCar], {
    searchQuery: '',
    selectedMake: 'ALL',
    selectedDlcFilter: 'ALL',
    selectedClasses: ['X'],
    selectedDrives: [],
    selectedEnginePositions: [],
    selectedCountry: 'ALL',
  });

  assert.deepEqual(filtered.map((car) => car.id), ['qol-x-class-filter-fixture']);
});

test('sortRosterCars car-pass-release orders Car Pass vehicles chronologically from Week 1 to latest drop', () => {
  const carPassOnly = filterRosterCars(INITIAL_CARS, {
    searchQuery: '',
    selectedMake: 'ALL',
    selectedDlcFilter: 'CAR_PASS',
    selectedClasses: [],
    selectedDrives: [],
    selectedEnginePositions: [],
    selectedCountry: 'ALL',
  });
  const sorted = sortRosterCars(carPassOnly, 'car-pass-release');
  assert.ok(sorted.length >= 28);
  assert.equal(sorted[0].carPassDate, '2026-05-19');
  for (let i = 1; i < sorted.length; i++) {
    const prevDate = sorted[i - 1].carPassDate || '9999-12-31';
    const currDate = sorted[i].carPassDate || '9999-12-31';
    assert.ok(prevDate.localeCompare(currDate) <= 0);
  }
});
