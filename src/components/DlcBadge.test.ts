import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INITIAL_CARS } from '../data/cars';
import { DlcBadge } from './DlcBadge';

const renderPlaylistBadge = (car: (typeof INITIAL_CARS)[number], now: Date) =>
  renderToStaticMarkup(createElement(DlcBadge, { car, now }));

test('DlcBadge greys out archived Festival Playlist rewards', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: 'Nissan 370Z',
    year: 2010,
    obtain: 'Festival Playlist (Series 6 - Autumn)',
    festivalPlaylistSeries: 6,
    festivalPlaylistSeason: 'AUTUMN — Series 6',
  };
  const markup = renderPlaylistBadge(car, new Date('2026-12-28T12:00:00Z'));
  assert.ok(markup.includes('bg-zinc-900/95 text-zinc-400 border-zinc-700 shadow-none'));
  assert.ok(markup.includes('text-zinc-500'));
  assert.ok(!markup.includes('animate-pulse'));
  assert.ok(!markup.includes('· LIVE'));
  assert.ok(markup.includes('PLAYLIST · SERIES 6 - AUTUMN'));
});

test('DlcBadge highlights and pulses the currently live Festival Playlist reward', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: "Porsche #65 Rothsport Racing 911 'Desert Flyer'",
    year: 1989,
    obtain: 'Festival Playlist (Series 8 - Spring)',
    festivalPlaylistSeries: 8,
    festivalPlaylistSeason: 'SPRING — Series 8',
  };
  const markup = renderPlaylistBadge(car, new Date('2026-12-28T12:00:00Z'));
  assert.ok(markup.includes('playlist-live-border'));
  assert.ok(markup.includes('PLAYLIST · SERIES 8 - SPRING · LIVE'));
  assert.ok(markup.includes('bg-black/95 text-[#D4FF00] border-[#FF006E]'));
  assert.ok(markup.includes('text-[#FF006E] animate-pulse motion-reduce:animate-none'));
  assert.equal(markup.match(/animate-pulse/g)?.length ?? 0, 1,
    'only the star should use the pulse utility; the badge outline has its own border-only animation');
});

test('DlcBadge keeps upcoming Festival Playlist rewards in the normal non-pulsing style', () => {
  const car = {
    ...INITIAL_CARS[0],
    name: 'Subaru Forester STi Version',
    year: 2005,
    obtain: 'Festival Playlist (Series 9 Overall Reward)',
    festivalPlaylistSeries: 9,
    festivalPlaylistSeason: 'Series 9 Overall Reward',
  };
  const markup = renderPlaylistBadge(car, new Date('2026-12-28T12:00:00Z'));
  assert.ok(markup.includes('PLAYLIST · SERIES 9 OVERALL REWARD'));
  assert.ok(markup.includes('bg-black/95 text-[#D4FF00] border-[#FF006E]'));
  assert.ok(!markup.includes('animate-pulse'));
  assert.ok(!markup.includes('· LIVE'));
});
