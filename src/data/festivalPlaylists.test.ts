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
  assert.equal(s9.seriesRewards[1].carName, 'Hennessey Ford F-150 VelociRaptor 6x6');
});

test('Festival Playlist data matches official Series 6/8 car rewards and corrected Series 9 rewards', () => {
  // Source: https://forza.net/fh6playlists
  const officialCarRewards: Array<[number, string, string, number, string]> = [
    [6, 'Series', 'Lamborghini Espada 400 GT', 1973, 'Series History'],
    [6, 'summer', 'Chevrolet Corvette ZR-1', 1970, 'Championship'],
    [6, 'summer', 'BMW 2002 Turbo', 1973, 'Championship'],
    [6, 'summer', 'Dodge Coronet Super Bee', 1970, 'Championship'],
    [6, 'summer', 'Volkswagen #34 Volkswagen Andretti Rally Cross Beetle', 2017, 'The Trial'],
    [6, 'autumn', 'Plymouth Cuda 426 HEMI', 1971, 'Championship'],
    [6, 'autumn', 'BMW Z4 M Coupé', 2008, 'Championship'],
    [6, 'autumn', 'Ford Focus RS', 2017, 'Championship'],
    [6, 'autumn', "Mercedes-AMG GT Black Series 'Welcome Pack'", 2020, 'The Trial'],
    [6, 'winter', 'Polaris RZR Pro XP Factory Racing Limited Edition', 2021, 'Championship'],
    [6, 'winter', 'Honda Beat', 1991, 'Championship'],
    [6, 'winter', 'Nissan Skyline GTS-R', 1987, 'Championship'],
    [6, 'winter', 'Toyota Camry TRD', 2023, 'The Trial'],
    [6, 'spring', 'Lancia Delta HF Integrale Evo', 1992, 'Championship'],
    [6, 'spring', 'Porsche Cayman GT3 WTAC', 2005, 'Championship'],
    [6, 'spring', 'Audi R8 Coupé V10 plus 5.2 FSI quattro', 2013, 'The Trial'],
    [8, 'Series', 'Porsche 911 Turbo S Leichtbau', 1993, 'Series 80%'],
    [8, 'Series', 'Renault 4L Export', 1968, 'Series History'],
    [8, 'Series', 'Renault 4L Export', 1968, 'Series History'],
    [8, 'summer', 'Acura Integra Type R', 2001, 'Championship'],
    [8, 'summer', 'BMW M3 GTS', 2010, 'Championship'],
    [8, 'summer', 'Opel Manta 400', 1984, 'The Trial'],
    [8, 'autumn', 'Mercedes-AMG GT R', 2017, '80% Season'],
    [8, 'autumn', 'Holden Torana A9X', 1977, 'Championship'],
    [8, 'autumn', 'Nissan Z NISMO', 2024, 'Championship'],
    // Forza.net says 1985; the app catalogue identifies this same car as a 1986 model.
    [8, 'autumn', 'Porsche #185 959 Prodrive Rally Raid', 1986, 'Championship'],
    [8, 'autumn', 'Maserati MC20', 2022, 'The Trial'],
    [8, 'winter', 'Lancia 037 Stradale', 1982, '80% Season'],
    [8, 'winter', 'Honda NSX-R', 1992, 'Collectibles'],
    [8, 'winter', 'Ford GT', 2017, 'Championship'],
    [8, 'winter', 'Alfa Romeo 33 Stradale', 1968, 'Championship'],
    [8, 'winter', 'Zenvo TSR-S', 2019, 'The Trial'],
    [8, 'spring', 'Lamborghini Countach LP5000 QV', 1988, '80% Season'],
    [8, 'spring', 'Lamborghini Veneno', 2013, 'Championship'],
    [8, 'spring', 'Porsche 911 Carrera S', 2019, 'Championship'],
    [8, 'spring', 'Jaguar Lightweight E-Type', 1964, 'The Trial'],
    [9, 'Series', 'Hennessey Ford F-150 VelociRaptor 6x6', 2019, 'Series 80%'],
    [8, 'spring', 'Jaguar Lightweight E-Type', 1964, 'The Trial'],
    [9, 'Series', 'Hennessey Ford F-150 VelociRaptor 6x6', 2019, 'Series 80%'],
  ];

  for (const [seriesNumber, seasonKey, carName, year, category] of officialCarRewards) {
    const series = FH6_FESTIVAL_PLAYLISTS.find((item) => item.seriesNumber === seriesNumber);
    assert.ok(series, `Series ${seriesNumber} should exist`);
    const rewards =
      seasonKey === 'Series'
        ? series.seriesRewards
        : series.seasons[seasonKey as 'summer' | 'autumn' | 'winter' | 'spring'].rewards;
    assert.ok(
      rewards.some((reward) =>
        reward.carName === carName && reward.year === year && reward.category === category
      ),
      `Missing official Series ${seriesNumber} ${seasonKey} car reward: ${carName} (${year})`
    );
  }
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

  const renault4l = getCarFestivalPlaylistBadge('Renault 4L Export', 1968);
  assert.ok(renault4l);
  assert.equal(renault4l.seriesNumber, 8);
  assert.equal(renault4l.seasonTitle, 'Series 8 Overall Reward');
  assert.equal(renault4l.category, 'Series History');

  const hennessey = getCarFestivalPlaylistBadge('Hennessey Ford F-150 VelociRaptor 6x6', 2019);
  assert.ok(hennessey);
  assert.equal(hennessey.seriesNumber, 9);
  assert.equal(hennessey.seasonTitle, 'Series 9 Overall Reward');

  // Warthog and Forza Edition variants must NOT falsely match Festival Playlist rewards
  assert.equal(getCarFestivalPlaylistBadge('AMG Transport Dynamics M12S Warthog CST', 2554), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Mazda RX-3 Forza Edition', 1973), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Subaru BRZ Forza Edition', 2022), undefined);
  assert.equal(getCarFestivalPlaylistBadge('Ferrari LaFerrari', 2013), undefined);
});
