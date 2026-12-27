import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDirectWikiImageUrl,
  batchFetchCarImages,
  mergeWikiSpecsIntoCar,
  resolveWikiFileToCdnUrl,
  parseForzaWikiContent,
  normalizeWikiImageUrl,
  extractImageFromParsePayload,
  parseWikiConversionsSection,
} from './forzaWikiApi';
import { INITIAL_CARS } from '../data/cars';

test('getDirectWikiImageUrl preserves race numbers while stripping # and apostrophes', () => {
  assert.equal(
    getDirectWikiImageUrl('Mitsubishi #1 Sierra Sierra Enterprises Lancer Evolution Time Attack'),
    'https://forza.fandom.com/wiki/Special:FilePath/FH6_Mitsubishi_1_Sierra_Sierra_Enterprises_Lancer_Evolution_Time_Attack.png?width=450'
  );
  assert.equal(
    getDirectWikiImageUrl("Ferrari FXX-K Evo 'Welcome Pack'"),
    'https://forza.fandom.com/wiki/Special:FilePath/FH6_Ferrari_FXX-K_Evo_Welcome_Pack.png?width=450'
  );
  assert.equal(
    getDirectWikiImageUrl('Ford Supervan 3 1994'),
    'https://forza.fandom.com/wiki/Special:FilePath/FH6_Ford_Supervan_3.png?width=450'
  );
});

test('batchFetchCarImages chunks into 25-car batches, follows normalized/redirects, and fires onBatchResolved', async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  (globalThis as any).fetch = async (url: string) => {
    requestedUrls.push(String(url));
    if (requestedUrls.length === 1) {
      return {
        ok: true,
        json: async () => ({
          query: {
            normalized: [
              { from: 'car_0_alias', to: 'Car 0 Alias' },
            ],
            redirects: [
              { from: 'Car 0 Alias', to: 'Abarth 124 Spider' },
              { from: 'Car 1 (1994)', to: 'Ford Supervan 3' },
            ],
            pages: {
              '101': {
                title: 'Abarth 124 Spider',
                thumbnail: {
                  source: '//static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Abarth_124_Spider.png/revision/latest/scale-to-width-down/500?cb=2026',
                },
              },
              '102': {
                title: 'Ford Supervan 3',
                thumbnail: {
                  source: 'https://static.wikia.nocookie.net/forzamotorsport/images/f/f1/FH6_Ford_Supervan_3.png/revision/latest/scale-to-width-down/500?cb=2026',
                },
              },
            },
          },
        }),
      };
    }

    return {
      ok: true,
      json: async () => ({
        query: {
          pages: {
            '201': {
              title: 'Car 26',
              thumbnail: {
                source: 'https://static.wikia.nocookie.net/forzamotorsport/images/c/c2/FH6_Car_26.png/revision/latest?cb=1',
              },
            },
          },
        },
      }),
    };
  };

  try {
    const sampleCars = Array.from({ length: 28 }, (_, idx) => ({
      id: `car-${idx}`,
      name: idx === 0 ? 'car_0_alias' : idx === 1 ? 'Car 1' : `Car ${idx}`,
      year: idx === 1 ? 1994 : 2020,
    }));

    const batchCallbacks: Array<{ size: number; done: number; total: number }> = [];
    const resultMap = await batchFetchCarImages(sampleCars, (batchMap, done, total) => {
      batchCallbacks.push({ size: batchMap.size, done, total });
    });

    // 28 cars -> 2 requests (25 cars + 3 cars)
    assert.equal(requestedUrls.length, 2);
    assert.ok(requestedUrls[0].includes('action=query'));
    assert.ok(requestedUrls[0].includes('prop=pageimages'));
    assert.ok(requestedUrls[0].includes('pithumbsize=1000'));
    assert.ok(requestedUrls[0].includes('redirects=1'));
    assert.ok(requestedUrls[0].includes('origin=*'));

    assert.equal(batchCallbacks.length, 2);
    assert.deepEqual(batchCallbacks[0], { size: 2, done: 25, total: 28 });
    assert.deepEqual(batchCallbacks[1], { size: 1, done: 28, total: 28 });

    assert.equal(
      resultMap.get('car-0'),
      'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Abarth_124_Spider.png/revision/latest/scale-to-width-down/500?cb=2026'
    );
    assert.equal(
      resultMap.get('car-1'),
      'https://static.wikia.nocookie.net/forzamotorsport/images/f/f1/FH6_Ford_Supervan_3.png/revision/latest/scale-to-width-down/500?cb=2026'
    );
    assert.equal(
      resultMap.get('car-26'),
      'https://static.wikia.nocookie.net/forzamotorsport/images/c/c2/FH6_Car_26.png/revision/latest?cb=1'
    );
    assert.equal(resultMap.get('car-2'), undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('mergeWikiSpecsIntoCar preserves wikiVerified=false for image-only cache entries and strips Special:FilePath', () => {
  const unverifiedCar = { ...INITIAL_CARS[0], wikiVerified: false, imageUrl: undefined };
  const mergedImageOnly = mergeWikiSpecsIntoCar(unverifiedCar, {
    imageUrl: 'https://static.wikia.nocookie.net/forzamotorsport/images/test.png',
    wikiVerified: false,
    fetchedAt: Date.now(),
  });
  assert.equal(
    mergedImageOnly.imageUrl,
    'https://static.wikia.nocookie.net/forzamotorsport/images/test.png'
  );
  assert.equal(mergedImageOnly.wikiVerified, false);

  const mergedVerified = mergeWikiSpecsIntoCar(mergedImageOnly, {
    wikiVerified: true,
    fetchedAt: Date.now(),
  });
  assert.equal(mergedVerified.wikiVerified, true);

  const strippedSpecial = mergeWikiSpecsIntoCar(unverifiedCar, {
    imageUrl: 'https://forza.fandom.com/wiki/Special:FilePath/FH6_Test.png?width=600',
    wikiVerified: false,
    fetchedAt: Date.now(),
  });
  assert.equal(strippedSpecial.imageUrl, undefined);
});

test('resolveWikiFileToCdnUrl batches concurrent Special:FilePath lookups into one imageinfo request', async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  (globalThis as any).fetch = async (url: string) => {
    requestedUrls.push(String(url));
    return {
      ok: true,
      json: async () => ({
        query: {
          pages: {
            '1': {
              title: 'File:FH6 Nissan 240RS.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/forzamotorsport/images/1/11/FH6_Nissan_240RS.png/revision/latest?cb=2026',
                },
              ],
            },
            '2': {
              title: 'File:FH6 Porsche Macan GTS.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/forzamotorsport/images/2/22/FH6_Porsche_Macan_GTS.png/revision/latest?cb=2026',
                },
              ],
            },
          },
        },
      }),
    };
  };

  try {
    const [url1, url2] = await Promise.all([
      resolveWikiFileToCdnUrl(
        'https://forza.fandom.com/wiki/Special:FilePath/FH6_Nissan_240RS.png?width=600'
      ),
      resolveWikiFileToCdnUrl('File:FH6 Porsche Macan GTS.png'),
    ]);

    assert.equal(requestedUrls.length, 1);
    assert.ok(requestedUrls[0].includes('prop=imageinfo'));
    assert.ok(requestedUrls[0].includes('iiprop=url'));
    assert.equal(
      url1,
      'https://static.wikia.nocookie.net/forzamotorsport/images/1/11/FH6_Nissan_240RS.png/revision/latest?cb=2026'
    );
    assert.equal(
      url2,
      'https://static.wikia.nocookie.net/forzamotorsport/images/2/22/FH6_Porsche_Macan_GTS.png/revision/latest?cb=2026'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('batchFetchCarImages prioritizes (YEAR) pages and upgrades legacy MOT_ thumbnails to FH6_ CDN URLs', async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  (globalThis as any).fetch = async (url: string) => {
    const u = String(url);
    requestedUrls.push(u);
    if (u.includes('prop=pageimages')) {
      return {
        ok: true,
        json: async () => ({
          query: {
            pages: {
              '10': {
                title: 'Peugeot 207 Super 2000',
                thumbnail: {
                  source: 'https://static.wikia.nocookie.net/forzamotorsport/images/9/99/MOT_Peugeot_207_S2000.png/revision/latest/scale-to-width-down/500?cb=2010',
                },
              },
            },
          },
        }),
      };
    }

    // Second request: imageinfo upgrade probe for File:FH6_Peugeot_207_Super_2000_2007.png / File:FH6_Peugeot_207_Super_2000.png
    return {
      ok: true,
      json: async () => ({
        query: {
          pages: {
            '20': {
              title: 'File:FH6 Peugeot 207 Super 2000.png',
              imageinfo: [
                {
                  url: 'https://static.wikia.nocookie.net/forzamotorsport/images/c/c5/FH6_Peugeot_207_Super_2000.png/revision/latest?cb=2026',
                },
              ],
            },
          },
        },
      }),
    };
  };

  try {
    const map = await batchFetchCarImages([
      { id: 'peugeot-test', name: 'Peugeot 207 Super 2000', year: 2007 },
    ]);
    assert.equal(requestedUrls.length, 2);
    assert.ok(requestedUrls[0].includes('Peugeot%20207%20Super%202000%20(2007)'));
    assert.ok(requestedUrls[1].includes('prop=imageinfo'));
    assert.equal(
      map.get('peugeot-test'),
      'https://static.wikia.nocookie.net/forzamotorsport/images/c/c5/FH6_Peugeot_207_Super_2000.png/revision/latest?cb=2026'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('parseForzaWikiContent prioritizes {{CarStats|fh6|...}} and FH6_ images over Motorsport stats', () => {
  const wikitext = `
{{Infobox Car
|image = MOT_Peugeot_207_S2000.png
|pi = A 736
}}
<gallery>
MOT_Peugeot_207_S2000.png|Forza Motorsport 4
FH6_Peugeot_207_Super_2000.png|Forza Horizon 6
</gallery>
{{CarStats|fm4|pi=A 736|speed=5.1|handling=6.2|acceleration=6.0|launch=5.8|braking=6.1}}
{{CarStats|fh6|pi=A 632|speed=5.3|handling=5.8|acceleration=5.9|launch=5.2|braking=5.7|offroad=8.3}}
`;
  const parsed = parseForzaWikiContent('', wikitext, 'Peugeot 207 Super 2000');
  assert.ok(parsed);
  assert.equal(parsed.pi, 'A 632');
  assert.equal(parsed.piClass, 'A');
  assert.equal(parsed.sp, 5.3);
  assert.equal(parsed.ha, 5.8);
  assert.equal(parsed.of, 8.3);
  assert.ok(parsed.imageUrl?.includes('FH6_Peugeot_207_Super_2000.png'));
});

test('Forza Wiki parser preserves the X performance class across CarStats, fallback wikitext, and HTML badges', () => {
  const carStats = parseForzaWikiContent('', '{{CarStats|fh6|pi=X 999|speed=10|handling=10}}', 'X-class test');
  assert.ok(carStats);
  assert.equal(carStats.pi, 'X 999');
  assert.equal(carStats.piClass, 'X');

  const fallback = parseForzaWikiContent('', '{{Infobox Car|pi = X 999}}', 'X fallback test');
  assert.ok(fallback);
  assert.equal(fallback.pi, 'X 999');
  assert.equal(fallback.piClass, 'X');

  const html = '<table class="fh6"><tr><td><b>X 999</b></td></tr></table>';
  const htmlParsed = parseForzaWikiContent(html, '', 'X HTML test');
  assert.ok(htmlParsed);
  assert.equal(htmlParsed.pi, 'X 999');
  assert.equal(htmlParsed.piClass, 'X');
});

test('Forza Wiki conversion parser retains car-specific engine, drivetrain, and aspiration options', () => {
  const wikitext = `
{{CarConversions|eng
| fh6 = [[2.0L I4|2.0L I4]], [[3.0L V6|3.0L V6]]
}}
{{CarConversions|drive
| fh6 = AWD, RWD
}}
{{CarConversions|asp
| fh6 = Single Turbo, Centrifugal Supercharger
}}
`;
  const conversions = parseWikiConversionsSection('', wikitext);
  assert.deepEqual(conversions.availableEngines, ['Stock Engine', '2.0L I4', '3.0L V6']);
  assert.deepEqual(conversions.availableDrivetrains, ['Stock', 'AWD', 'RWD']);
  assert.deepEqual(conversions.availableAspirations, ['Stock Aspiration', 'Single Turbo', 'Centrifugal Supercharger']);
});

test('INITIAL_CARS contains corrected metadata and CDN URLs for Mazda MX-5 Cup, Peugeot 207 Super 2000, and Ford Mustang GTD', () => {
  const mx5Cup = INITIAL_CARS.find((c) => c.name === 'Mazda MX-5 Cup' && c.year === 2017);
  assert.ok(mx5Cup);
  assert.equal(mx5Cup.pi, 'B 586');
  assert.equal(mx5Cup.wikiPageTitle, 'Mazda MX-5 Cup (2017)');

  const p207 = INITIAL_CARS.find((c) => c.name === 'Peugeot 207 Super 2000' && c.year === 2007);
  assert.ok(p207);
  assert.equal(p207.pi, 'A 632');
  assert.equal(p207.wikiVerified, true);
  assert.ok(p207.imageUrl?.startsWith('https://static.wikia.nocookie.net/'));

  const gtd = INITIAL_CARS.find((c) => c.name === 'Ford Mustang GTD' && c.year === 2025);
  assert.ok(gtd);
  assert.ok(gtd.imageUrl?.startsWith('https://static.wikia.nocookie.net/'));
});

test('normalizeWikiImageUrl and extractImageFromParsePayload strip /scale-to-width-down/268 from .pi-image-thumbnail URLs', () => {
  const html = `<aside class="portable-infobox"><img class="pi-image-thumbnail" src="https://static.wikia.nocookie.net/forzamotorsport/images/8/89/FH6_Ford_Mustang_GTD.png/revision/latest/scale-to-width-down/268?cb=20261102184634" /></aside>`;
  const extracted = extractImageFromParsePayload(html, '', []);
  assert.equal(
    extracted,
    'https://static.wikia.nocookie.net/forzamotorsport/images/8/89/FH6_Ford_Mustang_GTD.png/revision/latest?cb=20261102184634'
  );
  assert.equal(
    normalizeWikiImageUrl(
      'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest/scale-to-width-down/268'
    ),
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/ab/FH6_Car.png/revision/latest'
  );
});
