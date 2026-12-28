import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CARS } from '../data/cars';
import {
  FESTIVAL_PLAYLIST_SCHEDULE,
  getCurrentSeasonHeadlineReward,
  getNextUpcomingReward,
  getTimeUntilNextReset,
  isFestivalCarUnlocked,
  isFestivalPlaylistCar,
  syncFestivalPlaylistCars,
  getCarUnlockCountdown,
  formatHungaryTimeLabel,
  getFestivalPlaylistScheduleWithStatus,
  getFestivalPlaylistBadgeStatus,
} from './festivalPlaylistService';

test('Festival Playlist unlock boundary respects Thursday 14:30 UTC for Series 8 & Series 9', () => {
  const datsun = FESTIVAL_PLAYLIST_SCHEDULE.find(
    (entry) => entry.carName === 'Datsun #46 V-Sport 1600 WTAC'
  );
  const raptor = FESTIVAL_PLAYLIST_SCHEDULE.find(
    (entry) => entry.carName === 'Ford F-150 SVT Raptor'
  );
  const forester = FESTIVAL_PLAYLIST_SCHEDULE.find(
    (entry) => entry.carName === 'Subaru Forester STi Version'
  );
  assert.ok(datsun, 'Datsun #46 should exist in schedule');
  assert.ok(raptor, '2011 Ford F-150 SVT Raptor should exist in schedule');
  assert.ok(forester, '2005 Subaru Forester STi Version should exist in schedule');

  // 15:29:59 CET (14:29:59 UTC) on Dec 10 -> Datsun unlocked, Raptor still locked
  const oneSecBeforeRaptor = new Date('2026-12-10T14:29:59Z');
  assert.equal(isFestivalCarUnlocked(datsun, oneSecBeforeRaptor), true);
  assert.equal(isFestivalCarUnlocked(raptor, oneSecBeforeRaptor), false);

  // 15:30:00 CET (14:30:00 UTC) on Dec 10 -> Raptor unlocks automatically
  const exactRaptorReset = new Date('2026-12-10T14:30:00Z');
  assert.equal(isFestivalCarUnlocked(raptor, exactRaptorReset), true);
  assert.equal(isFestivalCarUnlocked(forester, exactRaptorReset), false);

  // Dec 31 14:30:00 UTC -> Series 9 Forester unlocks
  const s9Start = new Date('2026-12-31T14:30:00Z');
  assert.equal(isFestivalCarUnlocked(forester, s9Start), true);
});

test('getTimeUntilNextReset computes exact countdown to next Thursday 14:30 UTC', () => {
  const dec10Before = new Date('2026-12-10T13:23:00Z');
  const resBefore = getTimeUntilNextReset(dec10Before);
  assert.equal(resBefore.days, 0);
  assert.equal(resBefore.hours, 1);
  assert.equal(resBefore.minutes, 7);
  assert.equal(resBefore.formatted, '0d 1h 7m');
  assert.equal(resBefore.nextResetUtcIso, '2026-12-10T14:30:00.000Z');

  // Exact Thursday 14:30 UTC wraps to next Thursday (+7 days)
  const thuExact = new Date('2026-12-10T14:30:00Z');
  const resExact = getTimeUntilNextReset(thuExact);
  assert.equal(resExact.days, 7);
  assert.equal(resExact.hours, 0);
  assert.equal(resExact.minutes, 0);
  assert.equal(resExact.nextResetUtcIso, '2026-12-17T14:30:00.000Z');
});

test('getCurrentSeasonHeadlineReward and getNextUpcomingReward track Series 8 Summer -> Autumn handoff', () => {
  const dec10Morning = new Date('2026-12-10T13:23:00Z');
  const live = getCurrentSeasonHeadlineReward(dec10Morning);
  assert.ok(live);
  assert.equal(live.year, 1971);
  assert.equal(live.carName, 'Datsun #46 V-Sport 1600 WTAC');
  assert.equal(live.series, 'Series 8');
  assert.equal(live.season, 'Summer');

  const nextDrop = getNextUpcomingReward(dec10Morning);
  assert.ok(nextDrop);
  assert.equal(nextDrop.year, 2011);
  assert.equal(nextDrop.carName, 'Ford F-150 SVT Raptor');
  assert.equal(nextDrop.series, 'Series 8');
  assert.equal(nextDrop.season, 'Autumn');
});

test('Festival Playlist badge status distinguishes archived, live, and upcoming rewards', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const template = INITIAL_CARS[0];

  const archived = {
    ...template,
    name: 'Bentley Continental GT Speed',
    year: 2025,
    festivalPlaylistSeries: 5,
    festivalPlaylistSeason: 'Series 5 Overall Reward',
  };
  const live = {
    ...template,
    name: "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
    year: 1989,
    festivalPlaylistSeries: 8,
    festivalPlaylistSeason: 'SPRING — Series 8',
  };
  const upcoming = {
    ...template,
    name: 'Subaru Forester STi Version',
    year: 2005,
    festivalPlaylistSeries: 9,
    festivalPlaylistSeason: 'Series 9 Overall Reward',
  };

  assert.equal(getFestivalPlaylistBadgeStatus(archived, now), 'PAST');
  assert.equal(getFestivalPlaylistBadgeStatus(live, now), 'LIVE');
  assert.equal(getFestivalPlaylistBadgeStatus(upcoming, now), 'UPCOMING');
});


test('Festival Playlist status includes Series 6/8 activity cars and latest returning rewards', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const template = INITIAL_CARS[0];

  const cases = [
    {
      name: 'Porsche 911 Turbo S Leichtbau',
      year: 1993,
      series: 8,
      season: 'Series 8 Overall Reward',
      expected: 'LIVE',
    },
    {
      name: 'Lamborghini Countach LP5000 QV',
      year: 1988,
      series: 8,
      season: 'SPRING — Series 8',
      expected: 'LIVE',
    },
    {
      name: 'Chevrolet Corvette ZR-1',
      year: 1970,
      series: 6,
      season: 'SUMMER — Series 6',
      expected: 'PAST',
    },
    {
      name: 'Volkswagen #34 Volkswagen Andretti Rally Cross Beetle',
      year: 2017,
      series: 6,
      season: 'SUMMER — Series 6',
      expected: 'PAST',
    },
    {
      name: 'Audi R8 Coupé V10 plus 5.2 FSI quattro',
      year: 2013,
      series: 6,
      season: 'SPRING — Series 6',
      expected: 'PAST',
    },
  ] as const;

  for (const item of cases) {
    const car = {
      ...template,
      name: item.name,
      year: item.year,
      festivalPlaylistSeries: item.series,
      festivalPlaylistSeason: item.season,
    };
    assert.equal(
      getFestivalPlaylistBadgeStatus(car, now),
      item.expected,
      `Expected ${item.name} to resolve from its official Series ${item.series} appearance`
    );
  }
});

test('Festival Playlist badge parser safely normalizes all four season labels', () => {
  const cases = [
    {
      carName: 'Datsun #46 V-Sport 1600 WTAC',
      year: 1971,
      series: 8,
      label: 'SUMMER — Series 8',
      now: '2026-12-08T12:00:00Z',
    },
    {
      carName: 'Ford F-150 SVT Raptor',
      year: 2011,
      series: 8,
      label: 'AUTUMN — Series 8',
      now: '2026-12-15T12:00:00Z',
    },
    {
      carName: 'Toyota 4Runner TRD Pro',
      year: 2025,
      series: 8,
      label: 'WINTER — Series 8',
      now: '2026-12-20T12:00:00Z',
    },
    {
      carName: "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
      year: 1989,
      series: 8,
      label: 'SPRING — Series 8',
      now: '2026-12-28T12:00:00Z',
    },
  ] as const;

  for (const item of cases) {
    const car = {
      ...INITIAL_CARS[0],
      name: item.carName,
      year: item.year,
      festivalPlaylistSeries: item.series,
      festivalPlaylistSeason: item.label,
    };
    assert.equal(
      getFestivalPlaylistBadgeStatus(car, new Date(item.now)),
      'LIVE',
      `Expected ${item.label} to resolve without a missing regex capture`
    );
  }
});

test('Festival Playlist badge status changes exactly at its UTC unlock and season reset', () => {
  const springReward = {
    ...INITIAL_CARS[0],
    name: "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
    year: 1989,
    festivalPlaylistSeries: 8,
    festivalPlaylistSeason: 'SPRING — Series 8',
  };
  assert.equal(
    getFestivalPlaylistBadgeStatus(springReward, new Date('2026-12-24T14:29:59Z')),
    'UPCOMING'
  );
  assert.equal(
    getFestivalPlaylistBadgeStatus(springReward, new Date('2026-12-24T14:30:00Z')),
    'LIVE'
  );
  assert.equal(
    getFestivalPlaylistBadgeStatus(springReward, new Date('2026-12-31T14:30:00Z')),
    'PAST'
  );
});

test('syncFestivalPlaylistCars unlocks Series 1-8 Summer rewards, enriches metadata, and stays idempotent', async () => {
  const dec10Morning = new Date('2026-12-10T13:23:00Z');
  const firstRun = await syncFestivalPlaylistCars(INITIAL_CARS, {
    now: dec10Morning,
    skipWikiFetch: true,
  });

  // Missing unlocked Festival Playlist cars from Series 6-8 are added.
  assert.ok(firstRun.unlockedCount >= 85);
  for (const expectedName of [
    'Honda S660 Alpha',
    'Citroën Ami',
    'Alfa Romeo Giulietta Quadrifoglio Verde',
    'Fiat Panda',
    'Hillman Imp',
    'Mazda TRMNL Racing RX-7',
    'Datsun #46 V-Sport 1600 WTAC',
    'Toyota Corolla SR5',
    'Renault 4L Export',
    'Mercedes-Benz AMG Black Series',
  ]) {
    assert.ok(
      firstRun.newlyAddedNames.includes(expectedName),
      `Expected newly unlocked playlist car ${expectedName} to be added`
    );
  }
  assert.equal(firstRun.newlyAddedCount, firstRun.newlyAddedNames.length);

  // Roster aliases and accented names keep their canonical latest Series 6 status.
  const andrettiBeetle = firstRun.updatedCars.find((c) =>
    c.name.includes('Volkswagen Andretti Rally Cross Beetle')
  );
  assert.ok(andrettiBeetle);
  assert.equal(andrettiBeetle.festivalPlaylistSeries, 6);
  assert.equal(andrettiBeetle.festivalPlaylistSeason, 'SUMMER — Series 6');

  const audiR8 = firstRun.updatedCars.find((c) => c.name === 'Audi R8 Coupé V10 plus 5.2 FSI quattro');
  assert.ok(audiR8);
  assert.equal(audiR8.festivalPlaylistSeries, 6);
  assert.equal(audiR8.festivalPlaylistSeason, 'SPRING — Series 6');

  // Upcoming drops (Series 8 Autumn/Winter/Spring & Series 9) must NOT be added yet
  assert.equal(
    firstRun.updatedCars.some((c) => c.name === 'Ford F-150 SVT Raptor'),
    false
  );
  assert.equal(
    firstRun.updatedCars.some((c) => c.name === 'Subaru Forester STi Version'),
    false
  );

  // Existing roster cars gain canonical obtain & series metadata
  const pantera = firstRun.updatedCars.find(
    (c) => c.name.toLowerCase() === 'de tomaso pantera gt5'
  );
  assert.ok(pantera);
  assert.equal(pantera.obtain, 'Festival Playlist (Series 8 • Summer)');
  assert.equal(pantera.festivalPlaylistSeries, 8);
  assert.equal(isFestivalPlaylistCar(pantera, dec10Morning), true);

  // Second run at same timestamp is strictly idempotent
  const secondRun = await syncFestivalPlaylistCars(firstRun.updatedCars, {
    now: dec10Morning,
    skipWikiFetch: true,
  });
  assert.equal(secondRun.newlyAddedCount, 0);
  assert.equal(secondRun.updatedObtainCount, 0);
  assert.equal(secondRun.updatedCars.length, firstRun.updatedCars.length);

  // Crossing Dec 10 14:30 UTC unlocks 2011 Ford F-150 SVT Raptor
  const dec10AfterReset = new Date('2026-12-10T14:30:00Z');
  const thirdRun = await syncFestivalPlaylistCars(secondRun.updatedCars, {
    now: dec10AfterReset,
    skipWikiFetch: true,
  });
  assert.ok(thirdRun.newlyAddedNames.includes('Ford F-150 SVT Raptor'));
  assert.ok(thirdRun.newlyAddedCount >= 1);
  const raptor = thirdRun.updatedCars.find((c) => c.name === 'Ford F-150 SVT Raptor');
  assert.ok(raptor);
  assert.equal(raptor.festivalPlaylistSeries, 8);
  assert.equal(raptor.festivalPlaylistSeason, 'AUTUMN — Series 8');
});

test('getCarUnlockCountdown and Europe/Budapest formatHungaryTimeLabel format CET and CEST accurately', () => {
  const dec10Morning = new Date('2026-12-10T13:23:00Z');
  const pastEntry = '2026-12-03T14:30:00Z';
  const futureEntry = '2026-12-10T14:30:00Z';

  const pastCountdown = getCarUnlockCountdown(pastEntry, dec10Morning);
  assert.equal(pastCountdown.isUnlocked, true);
  assert.equal(pastCountdown.formatted, 'Available Now');

  const futureCountdown = getCarUnlockCountdown(futureEntry, dec10Morning);
  assert.equal(futureCountdown.isUnlocked, false);
  assert.equal(futureCountdown.days, 0);
  assert.equal(futureCountdown.hours, 1);
  assert.equal(futureCountdown.minutes, 7);
  assert.equal(futureCountdown.formatted, '0d 1h 7m');

  assert.equal(formatHungaryTimeLabel('2026-11-19T14:30:00Z'), 'Thu, Nov 19, 2026 · 15:30 CET');
  assert.equal(formatHungaryTimeLabel('2026-05-21T14:30:00Z'), 'Thu, May 21, 2026 · 16:30 CEST');
  // Early March before EU DST change must still be CET (15:30), not CEST
  assert.equal(formatHungaryTimeLabel('2026-03-12T14:30:00Z'), 'Thu, Mar 12, 2026 · 15:30 CET');

  // Dynamic reset clock label splits cleanly for both CET and CEST
  const summerReset = getTimeUntilNextReset(new Date('2026-07-14T12:00:00Z'));
  assert.equal(formatHungaryTimeLabel(summerReset.nextResetUtcIso).split('·')[1]?.trim(), '16:30 CEST');
  const winterReset = getTimeUntilNextReset(new Date('2026-12-08T12:00:00Z'));
  assert.equal(formatHungaryTimeLabel(winterReset.nextResetUtcIso).split('·')[1]?.trim(), '15:30 CET');
});

test('getFestivalPlaylistScheduleWithStatus includes all official Series 8 activity-car drops and Series 9 upcoming rewards', () => {
  const dec10Morning = new Date('2026-12-10T13:23:00Z');
  const schedule = getFestivalPlaylistScheduleWithStatus(dec10Morning);

  const available = schedule.filter((s) => s.status === 'AVAILABLE_NOW');
  const upcoming = schedule.filter((s) => s.status === 'UPCOMING');

  assert.ok(available.length >= 50, `Expected >= 50 available rewards, got ${available.length}`);
  assert.equal(upcoming.length, 23);
  const upcomingNames = new Set(upcoming.map((entry) => entry.carName));
  for (const expectedName of [
    'Ford F-150 SVT Raptor',
    'Mercedes-AMG GT R',
    'Holden Torana A9X',
    'Nissan Z NISMO',
    'Porsche #185 959 Prodrive Rally Raid',
    'Maserati MC20',
    'Toyota 4Runner TRD Pro',
    'Lancia 037 Stradale',
    'Honda NSX-R',
    'Ford GT',
    'Alfa Romeo 33 Stradale',
    'Zenvo TSR-S',
    "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
    'Lamborghini Countach LP5000 QV',
    'Lamborghini Veneno',
    'Porsche 911 Carrera S',
    'Jaguar Lightweight E-Type',
    'Subaru Forester STi Version',
    'Renault 4L Export',
  ]) {
    assert.ok(upcomingNames.has(expectedName), `Expected ${expectedName} among future playlist rewards`);
  }

  // Verify accented / numbered / quoted REWARD_SPEC_OVERRIDES entries resolve exact specs (never generic B 600 fallback)
  const ami = schedule.find((s) => s.carName === 'Citroën Ami' && s.year === 2025);
  assert.equal(ami?.pi, 'D 100');
  assert.equal(ami?.country, 'France');

  const datsun = schedule.find((s) => s.carName === 'Datsun #46 V-Sport 1600 WTAC');
  assert.equal(datsun?.pi, 'S1 832');
  assert.equal(datsun?.powerHp, 560);

  const desertFlyer = schedule.find((s) => s.carName === "Porsche #65 Rothsport Racing 911 'Desert Flyer'");
  assert.equal(desertFlyer?.pi, 'A 748');
  assert.equal(desertFlyer?.country, 'Germany');
  assert.equal(desertFlyer?.powerHp, 365);
});
