import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FH6_FESTIVAL_PLAYLISTS,
  getCurrentActivePlaylist,
  getCarFestivalPlaylistBadge,
} from './festivalPlaylists';

test('FH6_FESTIVAL_PLAYLISTS contains full Series 1 through Series 9 with exact Thursday 14:30 UTC windows', () => {
  assert.equal(FH6_FESTIVAL_PLAYLISTS.length, 9);
  for (let s = 1; s <= 9; s++) {
    const series = FH6_FESTIVAL_PLAYLISTS.find((p) => p.seriesNumber === s);
    assert.ok(series, `Series ${s} must exist in FH6_FESTIVAL_PLAYLISTS`);
    assert.ok(series.startUtc.endsWith('T14:30:00Z'));
    assert.ok(series.endUtc.endsWith('T14:30:00Z'));
    assert.ok(series.seasons.summer, `Series ${s} must have Summer`);
    assert.ok(series.seasons.autumn, `Series ${s} must have Autumn`);
    assert.ok(series.seasons.winter, `Series ${s} must have Winter`);
    assert.ok(series.seasons.spring, `Series ${s} must have Spring`);
  }

  const s8 = FH6_FESTIVAL_PLAYLISTS.find((p) => p.seriesNumber === 8)!;
  assert.equal(s8.seriesTitle, 'Horizon Holidays');
  assert.equal(s8.seasons.summer.rewards[0].carName, 'Datsun #46 V-Sport 1600 WTAC');
  assert.equal(s8.seasons.autumn.rewards[0].carName, 'Ford F-150 SVT Raptor');

  const s9 = FH6_FESTIVAL_PLAYLISTS.find((p) => p.seriesNumber === 9)!;
  assert.equal(s9.seriesTitle, 'Legendary Explorers');
  assert.equal(s9.seriesRewards[0].carName, 'Subaru Forester STi Version');
  assert.equal(s9.seriesRewards[1].carName, 'Renault 4L Export');
});

test('getCurrentActivePlaylist switches strictly at Thursday 14:30:00 UTC (15:30 CET / 16:30 CEST)', () => {
  // 1 second before Dec 10 14:30 UTC reset -> still Series 8 Summer
  const beforeReset = new Date('2026-12-10T14:29:59Z');
  const activeBefore = getCurrentActivePlaylist(beforeReset);
  assert.equal(activeBefore.isCurrent, true);
  assert.equal(activeBefore.activeSeries.seriesNumber, 8);
  assert.equal(activeBefore.activeSeries.seriesTitle, 'Horizon Holidays');
  assert.equal(activeBefore.activeSeason.season, 'summer');
  assert.equal(activeBefore.activeSeason.rewards[0].carName, 'Datsun #46 V-Sport 1600 WTAC');

  // Exact Thursday 14:30:00 UTC reset -> switches to Series 8 Autumn
  const atReset = new Date('2026-12-10T14:30:00Z');
  const activeAfter = getCurrentActivePlaylist(atReset);
  assert.equal(activeAfter.isCurrent, true);
  assert.equal(activeAfter.activeSeries.seriesNumber, 8);
  assert.equal(activeAfter.activeSeason.season, 'autumn');
  assert.equal(activeAfter.activeSeason.rewards[0].carName, 'Ford F-150 SVT Raptor');

  // Series 9 rollover on Dec 31, 2026 14:30 UTC
  const s9Start = new Date('2026-12-31T14:30:00Z');
  const activeS9 = getCurrentActivePlaylist(s9Start);
  assert.equal(activeS9.isCurrent, true);
  assert.equal(activeS9.activeSeries.seriesNumber, 9);
  assert.equal(activeS9.activeSeries.seriesTitle, 'Legendary Explorers');
  assert.equal(activeS9.activeSeason.season, 'summer');
  assert.equal(activeS9.activeSeason.rewards[0].carName, 'Subaru Outback Wilderness');
});

test('getCurrentActivePlaylist resolves Series 1 Summer and Series 7 Autumn accurately', () => {
  const may22 = new Date('2026-05-22T10:00:00Z');
  const activeS1 = getCurrentActivePlaylist(may22);
  assert.equal(activeS1.isCurrent, true);
  assert.equal(activeS1.activeSeries.seriesNumber, 1);
  assert.equal(activeS1.activeSeries.seriesTitle, 'Welcome to Japan');
  assert.equal(activeS1.activeSeason.season, 'summer');

  const nov17 = new Date('2026-11-17T15:00:00Z');
  const activeS7 = getCurrentActivePlaylist(nov17);
  assert.equal(activeS7.isCurrent, true);
  assert.equal(activeS7.activeSeries.seriesNumber, 7);
  assert.equal(activeS7.activeSeries.seriesTitle, 'City Life');
  assert.equal(activeS7.activeSeason.season, 'autumn');
});

test('getCarFestivalPlaylistBadge detects Series 1-9 rewards accurately and excludes Forza Editions and Autoshow cars', () => {
  const furai = getCarFestivalPlaylistBadge('Mazda Furai', 2008);
  assert.ok(furai);
  assert.equal(furai.seriesNumber, 1);
  assert.equal(furai.seasonTitle, 'Series 1 Overall Reward');

  const bentayga = getCarFestivalPlaylistBadge('Bentley Bentayga', 2016);
  assert.ok(bentayga);
  assert.equal(bentayga.seriesNumber, 5);
  assert.equal(bentayga.seriesTitle, 'British Automotive');

  const datsun = getCarFestivalPlaylistBadge('Datsun #46 V-Sport 1600 WTAC', 1971);
  assert.ok(datsun);
  assert.equal(datsun.seriesNumber, 8);
  assert.equal(datsun.seriesTitle, 'Horizon Holidays');

  const forester = getCarFestivalPlaylistBadge('Subaru Forester STi Version', 2005);
  assert.ok(forester);
  assert.equal(forester.seriesNumber, 9);
  assert.equal(forester.seriesTitle, 'Legendary Explorers');

  // Warthog and Forza Edition variants must NOT falsely match Festival Playlist rewards
  assert.equal(getCarFestivalPlaylistBadge('AMG Transport Dynamics M12S Warthog CST', 2554), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Mazda RX-3 Forza Edition', 1973), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Subaru BRZ Forza Edition', 2022), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Ferrari LaFerrari', 2013), undefined);
});

test('Series 6 and Series 8 car reward data matches the official Forza playlist page', () => {
  const rewardRows = (seriesNumber: number) => {
    const series = FH6_FESTIVAL_PLAYLISTS.find((item) => item.seriesNumber === seriesNumber);
    assert.ok(series, `Series ${seriesNumber} must exist`);
    return [
      ...series.seriesRewards.map((reward) => ({
        season: 'Series',
        name: reward.carName,
        year: reward.year,
        category: reward.category,
      })),
      ...Object.values(series.seasons).flatMap((season) =>
        season.rewards.map((reward) => ({
          season: season.season[0].toUpperCase() + season.season.slice(1),
          name: reward.carName,
          year: reward.year,
          category: reward.category,
        }))
      ),
    ];
  };

  const expectedSeries6 = [
    ['Series', 'BMW M4 CS', 2025, 'Series 50%'],
    ['Series', 'Koenigsegg One:1', 2015, 'Series 80%'],
    ['Series', 'Lamborghini Espada 400 GT', 1973, 'Series History'],
    ['Summer', 'Honda Prelude Type SH', 2000, '50% Season'],
    ['Summer', 'Toyota Corolla SR5', 1973, '80% Season'],
    ['Summer', 'Chevrolet Corvette ZR-1', 1970, 'Championship'],
    ['Summer', 'BMW 2002 Turbo', 1973, 'Championship'],
    ['Summer', 'Dodge Coronet Super Bee', 1970, 'Championship'],
    ['Summer', 'Volkswagen #34 Andretti Rally Cross Beetle', 2017, 'The Trial'],
    ['Autumn', 'DeBerti Ford Mustang GT', 2018, '50% Season'],
    ['Autumn', 'Nissan 370Z', 2010, '80% Season'],
    ['Autumn', 'Plymouth Cuda 426 HEMI', 1971, 'Championship'],
    ['Autumn', 'BMW Z4 M Coupé', 2008, 'Championship'],
    ['Autumn', 'Ford Focus RS', 2017, 'Championship'],
    ['Autumn', 'Mercedes-Benz AMG Black Series', 2020, 'The Trial'],
    ['Winter', 'Saleen S7', 2004, '50% Season'],
    ['Winter', 'Audi #2 Audi Sport quattro S1', 1986, '80% Season'],
    ['Winter', 'Polaris RZR Pro XP Factory Racing Limited Edition', 2021, 'Championship'],
    ['Winter', 'Honda Beat', 1991, 'Championship'],
    ['Winter', 'Nissan Skyline GTS-R', 1987, 'Championship'],
    ['Winter', 'Toyota Camry TRD', 2023, 'The Trial'],
    ['Spring', 'Holden Monaro GTS 327', 1968, '50% Season'],
    ['Spring', 'Honda CR-X SiR', 1991, '80% Season'],
    ['Spring', 'Lancia Delta HF Integrale EVO', 1992, 'Championship'],
    ['Spring', 'Porsche Cayman GT3 WTAC', 2005, 'Championship'],
    ['Spring', 'Audi R8 Coupe V10 plus 5.2 FSI quattro', 2013, 'The Trial'],
  ];

  const expectedSeries8 = [
    ['Series', 'Mazda TRMNL Racing RX-7', 1993, 'Series 50%'],
    ['Series', 'Porsche 911 Turbo S Leichtbau', 1993, 'Series 80%'],
    ['Series', 'Renault 4L Export', 1968, 'Series History'],
    ['Summer', 'Datsun #46 V-Sport 1600 WTAC', 1971, '50% Season'],
    ['Summer', 'De Tomaso Pantera GT5', 1984, '80% Season'],
    ['Summer', 'Acura Integra Type R', 2001, 'Championship'],
    ['Summer', 'BMW M3 GTS', 2010, 'Championship'],
    ['Summer', 'Opel Manta 400', 1984, 'The Trial'],
    ['Autumn', 'Ford F-150 SVT Raptor', 2011, '50% Season'],
    ['Autumn', 'Mercedes-AMG GT R', 2017, '80% Season'],
    ['Autumn', 'Holden Torana A9X', 1977, 'Championship'],
    ['Autumn', 'Nissan Z NISMO', 2024, 'Championship'],
    ['Autumn', 'Porsche #185 959 Prodrive Rally Raid', 1985, 'Championship'],
    ['Autumn', 'Maserati MC20', 2022, 'The Trial'],
    ['Winter', 'Toyota 4Runner TRD Pro', 2025, '50% Season'],
    ['Winter', 'Lancia 037 Stradale', 1982, '80% Season'],
    ['Winter', 'Honda NSX-R', 1992, 'Collectibles'],
    ['Winter', 'Ford GT', 2017, 'Championship'],
    ['Winter', 'Alfa Romeo 33 Stradale', 1968, 'Championship'],
    ['Winter', 'Zenvo TSR-S', 2019, 'The Trial'],
    ['Spring', "Porsche #65 Rothsport Racing 911 'Desert Flyer'", 1989, '50% Season'],
    ['Spring', 'Lamborghini Countach LP5000 QV', 1988, '80% Season'],
    ['Spring', 'Lamborghini Veneno', 2013, 'Championship'],
    ['Spring', 'Porsche 911 Carrera S', 2019, 'Championship'],
    ['Spring', 'Jaguar Lightweight E-Type', 1964, 'The Trial'],
  ];

  const toTuples = (rows: ReturnType<typeof rewardRows>) =>
    rows.map((row) => [row.season, row.name, row.year, row.category]);

  assert.deepEqual(toTuples(rewardRows(6)), expectedSeries6);
  assert.deepEqual(toTuples(rewardRows(8)), expectedSeries8);
  assert.equal(expectedSeries6.length, 26);
  assert.equal(expectedSeries8.length, 25);
});
