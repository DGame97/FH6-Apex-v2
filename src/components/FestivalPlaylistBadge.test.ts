import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INITIAL_CARS } from '../data/cars';
import { FestivalPlaylistBadge } from './FestivalPlaylistBadge';

const renderThumbnailBadge = (car: (typeof INITIAL_CARS)[number], now: Date) =>
  renderToStaticMarkup(
    createElement(FestivalPlaylistBadge, { car, variant: 'thumbnail', now })
  );

test('thumbnail Festival Playlist badge uses border-only pulse and star pulse for live rewards', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
    year: 1989,
    obtain: 'Festival Playlist (Series 8 - Spring)',
    festivalPlaylistSeries: 8,
    festivalPlaylistSeason: 'SPRING — Series 8',
  };

  const markup = renderThumbnailBadge(car, new Date('2026-12-28T12:00:00Z'));

  assert.ok(markup.includes('playlist-live-border'));
  assert.ok(markup.includes('S8 PLAYLIST · LIVE'));
  assert.ok(markup.includes('bg-black/90 text-[#D4FF00] border-[#FF006E]'));
  assert.ok(markup.includes('text-[#FF006E] animate-pulse motion-reduce:animate-none'));
  assert.equal(markup.match(/animate-pulse/g)?.length ?? 0, 1,
    'only the star uses the pulse utility; the outline uses its dedicated border animation');
});

test('thumbnail Festival Playlist badge is grey and still for archived rewards', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: 'Nissan 370Z',
    year: 2010,
    obtain: 'Festival Playlist (Series 6 - Autumn)',
    festivalPlaylistSeries: 6,
    festivalPlaylistSeason: 'AUTUMN — Series 6',
  };

  const now = new Date('2026-12-28T12:00:00Z');
  const markup = renderThumbnailBadge(car, now);
  const heroMarkup = renderToStaticMarkup(
    createElement(FestivalPlaylistBadge, { car, variant: 'hero', now })
  );

  assert.ok(markup.includes('bg-zinc-800/95 text-zinc-400 border-zinc-500'));
  assert.ok(markup.includes('text-zinc-500'));
  assert.ok(!markup.includes('playlist-live-border'));
  assert.ok(!markup.includes('animate-pulse'));
  assert.ok(!markup.includes('· LIVE'));

  assert.ok(heroMarkup.includes('bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'));
  assert.ok(heroMarkup.includes('text-zinc-500'));
  assert.ok(!heroMarkup.includes('playlist-live-border'));
  assert.ok(!heroMarkup.includes('animate-pulse'));
  assert.ok(!heroMarkup.includes('· LIVE'));
});

test('thumbnail Festival Playlist badge keeps upcoming rewards bright and still', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: 'Subaru Forester STi Version',
    year: 2005,
    obtain: 'Festival Playlist (Series 9 Overall Reward)',
    festivalPlaylistSeries: 9,
    festivalPlaylistSeason: 'Series 9 Overall Reward',
  };

  const markup = renderThumbnailBadge(car, new Date('2026-12-28T12:00:00Z'));

  assert.ok(markup.includes('bg-black/90 text-[#D4FF00] border-[#FF006E]'));
  assert.ok(markup.includes('text-[#FF006E]'));
  assert.ok(!markup.includes('playlist-live-border'));
  assert.ok(!markup.includes('animate-pulse'));
  assert.ok(!markup.includes('· LIVE'));
});


test('thumbnail Festival Playlist badge does not present an unresolved reward as live', () => {
  const car = {
    ...INITIAL_CARS[0],
    id: 'unmapped-festival-reward',
    name: 'Unmapped Festival Reward Car',
    year: 2026,
    festivalPlaylistSeries: 6,
    festivalPlaylistSeason: 'WINTER — Series 6',
  };

  const now = new Date('2026-12-28T12:00:00Z');
  const markup = renderThumbnailBadge(car, now);
  const heroMarkup = renderToStaticMarkup(
    createElement(FestivalPlaylistBadge, { car, variant: 'hero', now })
  );

  assert.ok(markup.includes('bg-zinc-800/95 text-zinc-400 border-zinc-500'));
  assert.ok(markup.includes('text-zinc-500'));
  assert.ok(!markup.includes('playlist-live-border'));
  assert.ok(!markup.includes('animate-pulse'));
  assert.ok(!markup.includes('· LIVE'));

  assert.ok(heroMarkup.includes('bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'));
  assert.ok(heroMarkup.includes('text-zinc-500'));
  assert.ok(!heroMarkup.includes('playlist-live-border'));
  assert.ok(!heroMarkup.includes('animate-pulse'));
  assert.ok(!heroMarkup.includes('· LIVE'));
});


test('Audi Series 6 Winter badge is archived in both thumbnail and hero images during Series 8 Spring', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: 'Audi #2 Audi Sport quattro S1',
    year: 1986,
    festivalPlaylistSeries: 6,
    festivalPlaylistSeason: 'WINTER — Series 6',
  };
  const now = new Date('2026-12-28T12:00:00Z');
  const thumbnail = renderThumbnailBadge(car, now);
  const hero = renderToStaticMarkup(
    createElement(FestivalPlaylistBadge, { car, variant: 'hero', now })
  );

  assert.ok(thumbnail.includes('bg-zinc-800/95 text-zinc-400 border-zinc-500'));
  assert.ok(!thumbnail.includes('· LIVE'));
  assert.ok(!thumbnail.includes('animate-pulse'));

  assert.ok(hero.includes('bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'));
  assert.ok(!hero.includes('· LIVE'));
  assert.ok(!hero.includes('animate-pulse'));
});
