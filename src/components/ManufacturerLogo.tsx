import React, { useState, useEffect } from 'react';

const LOGO_CACHE_KEY = 'fh6_make_logos_cdn_v4';

export type LogoTone = 'light' | 'dark' | 'color';

interface LogoCandidate {
  file: string;
  tone: LogoTone;
}

const WIKI_MAKE_LOGO_CANDIDATES: Record<string, LogoCandidate[]> = {
  Abarth: [
    { file: 'FH6 Abarth Logo.png', tone: 'color' },
    { file: 'Icon Make Abarth FH5.png', tone: 'color' },
    { file: 'Icon Make Abarth.png', tone: 'color' },
  ],
  Acura: [
    { file: 'Icon Make Acura FH5.png', tone: 'light' },
    { file: 'Icon Make Acura.png', tone: 'dark' },
  ],
  'Alfa Romeo': [
    { file: 'Icon Make Alfa Romeo FM23.png', tone: 'color' },
    { file: 'Icon Make Alfa Romeo.png', tone: 'color' },
    { file: 'Alfa Romeo Logo.png', tone: 'color' },
  ],
  Alumicraft: [
    { file: 'FH6 Alumicraft Logo.png', tone: 'light' },
    { file: 'Icon Make Alumi Craft FH5.png', tone: 'light' },
    { file: 'Icon Make Alumicraft.png', tone: 'dark' },
  ],
  'AMG Transport Dynamics': [
    { file: 'Icon Make AMG Transport Dynamics FH5.png', tone: 'light' },
    { file: 'Icon Make AMG Transport Dynamics.png', tone: 'dark' },
    { file: 'AMGTD Logo.png', tone: 'dark' },
  ],
  AMG: [
    { file: 'Icon Make AMG Transport Dynamics FH5.png', tone: 'light' },
    { file: 'AMGTD Logo.png', tone: 'dark' },
  ],
  Apollo: [
    { file: 'Icon Make Apollo FM23.png', tone: 'light' },
    { file: 'Apollo Logo.png', tone: 'dark' },
  ],
  Ariel: [{ file: 'Icon Make Ariel.png', tone: 'color' }],
  'Aston Martin': [
    { file: 'Icon Make Aston Martin FH5.png', tone: 'light' },
    { file: 'Icon Make AstonMartin.png', tone: 'dark' },
    { file: 'Aston Martin Logo new.png', tone: 'color' },
  ],
  Audi: [
    { file: 'Icon Make Audi FH5.png', tone: 'light' },
    { file: 'Icon Make Audi.png', tone: 'dark' },
    { file: 'Audi Logo.png', tone: 'color' },
  ],
  'Austin-Healey': [
    { file: 'Icon Make Austin Healey FH5.png', tone: 'light' },
    { file: 'Icon Make AustinHealy.jpg', tone: 'color' },
  ],
  Autozam: [
    { file: 'Icon Make Autozam.png', tone: 'dark' },
    { file: 'Autozam Logo.png', tone: 'dark' },
  ],
  BAC: [
    { file: 'Icon Make BAC.png', tone: 'dark' },
    { file: 'Icon Make BAC FH5.png', tone: 'light' },
    { file: 'BAC Logo.png', tone: 'dark' },
  ],
  Bentley: [
    { file: 'Icon Make Bentley FH5.png', tone: 'light' },
    { file: 'Icon Make Bentley.png', tone: 'dark' },
  ],
  BMW: [
    { file: 'Icon Make BMW FH5.png', tone: 'color' },
    { file: 'Icon Make BMW.png', tone: 'color' },
    { file: 'BMW Logo new.png', tone: 'color' },
  ],
  Buick: [
    { file: 'Icon Make Buick FH5.png', tone: 'light' },
    { file: 'Buick Logo.png', tone: 'color' },
  ],
  Cadillac: [
    { file: 'Icon Make Cadillac FH5.png', tone: 'light' },
    { file: 'Icon Make Cadillac.png', tone: 'color' },
    { file: 'Cadillac Logo.png', tone: 'color' },
  ],
  'Can-Am': [
    { file: 'Icon Make Can-Am.png', tone: 'dark' },
    { file: 'Icon make Can-Am FH5.png', tone: 'light' },
    { file: 'Can-Am Logo.png', tone: 'dark' },
  ],
  'Casey Currie Motorsports': [
    { file: 'Icon Make CaseyCurrieMotorsports.png', tone: 'light' },
    { file: 'Icon Make Casey Currie Motorsports.png', tone: 'light' },
  ],
  Chevrolet: [
    { file: 'Icon Make Chevrolet.png', tone: 'color' },
    { file: 'Chevrolet Logo new.png', tone: 'color' },
  ],
  Citroën: [
    { file: 'Icon Make Citroen.png', tone: 'color' },
    { file: 'Citroen Logo.png', tone: 'color' },
  ],
  Datsun: [
    { file: 'Icon Make Datsun.png', tone: 'color' },
    { file: 'Datsun logo.png', tone: 'dark' },
  ],
  DeBerti: [
    { file: 'Icon Make DeBerti.png', tone: 'dark' },
    { file: 'Icon Make DeBerti FH5.png', tone: 'light' },
  ],
  DeLorean: [
    { file: 'Icon Make DeLorean.png', tone: 'dark' },
    { file: 'Icon Make DMC.png', tone: 'dark' },
    { file: 'DeLorean Logo.png', tone: 'dark' },
    { file: 'DeLorean logo.png', tone: 'dark' },
    { file: 'DMC Logo.png', tone: 'dark' },
  ],
  'De Tomaso': [
    { file: 'FH6 Logo De Tomaso.png', tone: 'color' },
    { file: 'Icon Make De Tomaso.png', tone: 'color' },
  ],
  Dodge: [
    { file: 'Icon Make Dodge.png', tone: 'color' },
    { file: 'Dodge Logo.png', tone: 'color' },
  ],
  Eunos: [
    { file: 'Icon Make Eunos.png', tone: 'dark' },
    { file: 'Eunos Logo.png', tone: 'dark' },
  ],
  Exomotive: [
    { file: 'Icon Make Exomotive FH5.png', tone: 'light' },
    { file: 'Icon Make Exomotive.png', tone: 'dark' },
  ],
  Ferrari: [
    { file: 'Icon Make Ferrari FH5.png', tone: 'color' },
    { file: 'Icon Make Ferrari.png', tone: 'color' },
  ],
  Fiat: [
    { file: 'Icon Make FIAT New.png', tone: 'color' },
    { file: 'Fiat Logo.png', tone: 'color' },
  ],
  Ford: [
    { file: 'Icon Make Ford FH5.png', tone: 'color' },
    { file: 'Icon Make Ford.png', tone: 'color' },
    { file: 'Ford Logo new.png', tone: 'color' },
  ],
  'Formula Drift': [
    { file: 'Icon Make Formula Drift FH5.png', tone: 'light' },
    { file: 'Formula Drift logo.png', tone: 'color' },
  ],
  'Funco Motorsports': [
    { file: 'Icon Make Funco Motorsports New.png', tone: 'color' },
    { file: 'Icon Make Funco.png', tone: 'color' },
  ],
  Ginetta: [
    { file: 'Icon Make Ginetta FM23.png', tone: 'dark' },
    { file: 'Icon Make Ginetta.png', tone: 'dark' },
    { file: 'Ginetta Logo.png', tone: 'dark' },
  ],
  GMC: [
    { file: 'Icon Make GMC New.png', tone: 'color' },
    { file: 'Icon Make GMC.png', tone: 'color' },
  ],
  'Gordon Murray Automotive': [
    { file: 'Icon Make Gordon Murray Automotive.png', tone: 'dark' },
  ],
  GR: [
    { file: 'Icon Make GR.png', tone: 'color' },
    { file: 'Icon Make Toyota.png', tone: 'dark' },
  ],
  Hennessey: [
    { file: 'Hennessey Logo.png', tone: 'dark' },
    { file: 'Icon Make Hennessey.png', tone: 'dark' },
  ],
  Hillman: [
    { file: 'Icon Make Hillman.png', tone: 'dark' },
    { file: 'Icon Make Hillman FH5.png', tone: 'light' },
    { file: 'Hillman Logo.png', tone: 'dark' },
  ],
  Holden: [
    { file: 'Icon Make Holden FM23.png', tone: 'dark' },
    { file: 'Holden Logo.png', tone: 'dark' },
  ],
  Honda: [
    { file: 'Icon Make Honda FM23.png', tone: 'dark' },
    { file: 'Icon Make Honda.png', tone: 'dark' },
    { file: 'Honda Logo.png', tone: 'dark' },
  ],
  HSV: [{ file: 'Icon Make HSV.png', tone: 'color' }],
  Hyundai: [
    { file: 'Icon Make Hyundai FH5.png', tone: 'dark' },
    { file: 'Icon Make Hyundai.png', tone: 'dark' },
    { file: 'Hyundai icon.png', tone: 'dark' },
  ],
  Jaguar: [
    { file: 'Icon Make Jaguar FH5.png', tone: 'light' },
    { file: 'Icon Make Jaguar.png', tone: 'dark' },
  ],
  Jeep: [
    { file: 'Icon Make Jeep FH5.png', tone: 'light' },
    { file: 'Icon Make Jeep.png', tone: 'dark' },
  ],
  Jimco: [{ file: 'Icon Make Jimco.png', tone: 'dark' }],
  Koenigsegg: [
    { file: 'Icon Make Koenigsegg FH5.png', tone: 'color' },
    { file: 'Icon Make Koenigsegg.png', tone: 'color' },
  ],
  KTM: [
    { file: 'Icon Make KTM FH5.png', tone: 'color' },
    { file: 'Icon Make KTM.png', tone: 'color' },
  ],
  Lamborghini: [{ file: 'Icon Make Lamborghini.png', tone: 'color' }],
  Lancia: [
    { file: 'Icon Make Lancia FH5.png', tone: 'color' },
    { file: 'Icon Make Lancia.png', tone: 'color' },
  ],
  'Land Rover': [
    { file: 'Icon Make LandRover.png', tone: 'color' },
    { file: 'Icon Make Land Rover.png', tone: 'color' },
  ],
  Lexus: [
    { file: 'Icon Make Lexus FM23.png', tone: 'light' },
    { file: 'Icon Make Lexus.png', tone: 'dark' },
  ],
  Lincoln: [
    { file: 'Icon Make Lincoln FH5.png', tone: 'light' },
    { file: 'Icon Make Lincoln.png', tone: 'dark' },
  ],
  Lotus: [{ file: 'Icon Make Lotus.png', tone: 'color' }],
  Lucid: [
    { file: 'Icon Make Lucid.png', tone: 'dark' },
    { file: 'Lucid Logo.png', tone: 'dark' },
  ],
  Maserati: [
    { file: 'Icon Make Maserati FH5.png', tone: 'color' },
    { file: 'Icon Make Maserati.png', tone: 'color' },
  ],
  Mazda: [
    { file: 'Icon Make Mazda FH5.png', tone: 'color' },
    { file: 'Icon Make Mazda.png', tone: 'color' },
  ],
  McLaren: [
    { file: 'Icon Make McLaren (2).png', tone: 'light' },
    { file: 'Icon Make McLaren.png', tone: 'dark' },
  ],
  'Mercedes-AMG': [{ file: 'Icon Make Mercedes-AMG.png', tone: 'light' }],
  'Mercedes-Benz': [
    { file: 'Icon Make Mercedes-Benz New.png', tone: 'color' },
    { file: 'Icon Make Mercedes-Benz.png', tone: 'color' },
  ],
  'Meyers Manx': [
    { file: 'Icon Make Meyers FH5.png', tone: 'light' },
    { file: 'Icon Make Meyers.png', tone: 'dark' },
  ],
  MG: [
    { file: 'Icon Make MG FH5.png', tone: 'light' },
    { file: 'Icon Make MG.png', tone: 'dark' },
  ],
  MINI: [
    { file: 'Icon Make MINI FH5.png', tone: 'light' },
    { file: 'Icon Make Mini.png', tone: 'dark' },
  ],
  Mitsubishi: [
    { file: 'Icon Make Mitsubishi FH5.png', tone: 'color' },
    { file: 'Icon Make Mitsubishi.png', tone: 'color' },
  ],
  Nissan: [
    { file: 'Icon Make Nissan.png', tone: 'dark' },
    { file: 'Icon Make Nissan FH5.png', tone: 'light' },
    { file: 'Nissan Logo.png', tone: 'dark' },
  ],
  Noble: [{ file: 'Icon Make Noble.png', tone: 'dark' }],
  Opel: [
    { file: 'Icon Make Opel.png', tone: 'dark' },
    { file: 'Opel Logo.png', tone: 'dark' },
  ],
  Pagani: [
    { file: 'Icon Make Pagani.png', tone: 'dark' },
    { file: 'Pagani Logo.png', tone: 'dark' },
  ],
  Peel: [{ file: 'Icon Make Peel.png', tone: 'color' }],
  Penhall: [
    { file: 'Icon Make Penhall.png', tone: 'dark' },
    { file: 'Penhall Logo.png', tone: 'dark' },
  ],
  Peugeot: [{ file: 'Icon Make Peugeot.png', tone: 'color' }],
  Plymouth: [
    { file: 'Icon Make Plymouth.png', tone: 'dark' },
    { file: 'Plymouth Logo.png', tone: 'dark' },
  ],
  Polaris: [{ file: 'Icon Make Polaris.png', tone: 'dark' }],
  Pontiac: [{ file: 'Icon Make Pontiac.png', tone: 'color' }],
  Porsche: [
    { file: 'Icon Make Porsche FH5.png', tone: 'color' },
    { file: 'Icon Make Porsche.png', tone: 'color' },
  ],
  Radical: [{ file: 'Icon Make Radical.png', tone: 'dark' }],
  Ram: [
    { file: 'Icon Make RAM FH5.png', tone: 'light' },
    { file: 'Icon Make RAM.png', tone: 'dark' },
  ],
  Reliant: [{ file: 'Icon Make Reliant.png', tone: 'dark' }],
  Renault: [
    { file: 'Icon Make Renault.png', tone: 'dark' },
    { file: 'Renault Logo.png', tone: 'dark' },
  ],
  Rimac: [
    { file: 'Icon Make Rimac.png', tone: 'dark' },
    { file: 'Rimac Logo.png', tone: 'dark' },
  ],
  RIVIAN: [{ file: 'Icon Make Rivian.png', tone: 'color' }],
  'RJ Anderson': [
    { file: 'Icon Make RJ Anderson FH5.png', tone: 'light' },
    { file: 'Icon Make RJ.png', tone: 'dark' },
    { file: 'Icon Make RJ Anderson.png', tone: 'dark' },
  ],
  Saleen: [{ file: 'Icon Make Saleen.png', tone: 'dark' }],
  Schuppan: [{ file: 'Icon Make Schuppan.png', tone: 'dark' }],
  Shelby: [{ file: 'Icon Make Shelby.png', tone: 'dark' }],
  'SIERRA Cars': [
    { file: 'Sierra Cars Logo.png', tone: 'dark' },
    { file: 'Icon Make SIERRA Cars.png', tone: 'dark' },
  ],
  SRT: [
    { file: 'Icon Make SRT.png', tone: 'dark' },
    { file: 'Icon Make Dodge.png', tone: 'color' },
  ],
  Subaru: [{ file: 'Icon Make Subaru.png', tone: 'color' }],
  Toyota: [
    { file: 'Icon Make Toyota.png', tone: 'color' },
    { file: 'Toyota Logo.png', tone: 'color' },
  ],
  TVR: [{ file: 'Icon Make TVR.png', tone: 'dark' }],
  Ultima: [
    { file: 'Icon Make Ultima.png', tone: 'dark' },
    { file: 'Ultima Logo.png', tone: 'dark' },
  ],
  Vauxhall: [{ file: 'Icon Make Vauxhall.png', tone: 'dark' }],
  Volkswagen: [
    { file: 'Icon Make Volkswagen FH5.png', tone: 'light' },
    { file: 'Icon Make Volkswagen.png', tone: 'dark' },
  ],
  Volvo: [{ file: 'Icon Make Volvo.png', tone: 'dark' }],
  Wuling: [{ file: 'Icon Make Wuling.png', tone: 'color' }],
  Zenvo: [{ file: 'Icon Make Zenvo.png', tone: 'color' }],
};

interface ResolvedLogoEntry {
  url: string;
  tone: LogoTone;
}

let resolvedLogoMap: Record<string, ResolvedLogoEntry[]> = {};
let fetchInitiated = false;
const listeners = new Set<() => void>();

try {
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.removeItem('fh6_make_logos_cdn_v1');
    localStorage.removeItem('fh6_make_logos_cdn_v2');
    localStorage.removeItem('fh6_make_logos_cdn_v3');
    const raw = localStorage.getItem(LOGO_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        resolvedLogoMap = parsed;
      }
    }
  }
} catch {
  // Ignore cache parse error
}

function normalizeFileTitle(t: string): string {
  return t.replace(/^File:/i, '').replace(/_/g, ' ').trim().toLowerCase();
}

async function fetchLogosFromWikiApi(): Promise<void> {
  if (fetchInitiated || typeof fetch === 'undefined') return;
  fetchInitiated = true;

  try {
    const allFiles = Array.from(
      new Set(
        Object.values(WIKI_MAKE_LOGO_CANDIDATES)
          .flat()
          .map((c) => `File:${c.file}`)
      )
    );

    const fileToCdnUrl = new Map<string, string>();
    const chunkSize = 48;
    const chunks: string[][] = [];
    for (let i = 0; i < allFiles.length; i += chunkSize) {
      chunks.push(allFiles.slice(i, i + chunkSize));
    }

    await Promise.all(
      chunks.map(async (chunk) => {
        try {
          const url = `https://forza.fandom.com/api.php?action=query&titles=${encodeURIComponent(
            chunk.join('|')
          )}&prop=imageinfo&iiprop=url&format=json&origin=*`;
          const res = await fetch(url);
          if (!res.ok) return;
          const data = await res.json();
          const pages = data?.query?.pages || {};
          for (const page of Object.values<any>(pages)) {
            if (page.missing !== undefined) continue;
            const cdnUrl: string | undefined = page.imageinfo?.[0]?.url;
            if (cdnUrl && page.title) {
              fileToCdnUrl.set(normalizeFileTitle(page.title), cdnUrl);
            }
          }
        } catch {
          // Ignore single chunk failure
        }
      })
    );

    const fetchCategoryImages = async (categoryTitle: string) => {
      try {
        let gcmcontinue: string | undefined;
        for (let pageLoop = 0; pageLoop < 3; pageLoop++) {
          const contParam = gcmcontinue
            ? `&gcmcontinue=${encodeURIComponent(gcmcontinue)}`
            : '';
          const url = `https://forza.fandom.com/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(
            categoryTitle
          )}&gcmtype=file&gcmlimit=500${contParam}&prop=imageinfo&iiprop=url&format=json&origin=*`;
          const res = await fetch(url);
          if (!res.ok) break;
          const data = await res.json();
          const pages = data?.query?.pages || {};
          for (const page of Object.values<any>(pages)) {
            const cdnUrl: string | undefined = page.imageinfo?.[0]?.url;
            if (cdnUrl && page.title) {
              fileToCdnUrl.set(normalizeFileTitle(page.title), cdnUrl);
            }
          }
          gcmcontinue = data?.continue?.gcmcontinue;
          if (!gcmcontinue) break;
        }
      } catch {
        // Ignore category error
      }
    };

    await Promise.all([
      fetchCategoryImages('Category:Manufacturer_Logos'),
      fetchCategoryImages('Category:Manufacturer_icons'),
    ]);

    const nextMap: Record<string, ResolvedLogoEntry[]> = { ...resolvedLogoMap };
    for (const [make, candidates] of Object.entries(WIKI_MAKE_LOGO_CANDIDATES)) {
      const entries: ResolvedLogoEntry[] = [];
      for (const cand of candidates) {
        const hit = fileToCdnUrl.get(normalizeFileTitle(cand.file));
        if (hit && !entries.some((e) => e.url === hit)) {
          entries.push({ url: hit, tone: cand.tone });
        }
      }

      if (entries.length === 0) {
        const cleanMake = make.toLowerCase().replace(/[^a-z0-9]/g, '');
        const aliases = cleanMake === 'delorean' ? ['delorean', 'dmc'] : [cleanMake];
        for (const [normFile, cdnUrl] of fileToCdnUrl.entries()) {
          const cleanFile = normFile.replace(/[^a-z0-9]/g, '');
          if (
            aliases.some(
              (a) =>
                cleanFile.includes(`iconmake${a}`) ||
                cleanFile.includes(`${a}logo`) ||
                cleanFile.includes(`${a}icon`)
            )
          ) {
            if (!entries.some((e) => e.url === cdnUrl)) {
              entries.push({
                url: cdnUrl,
                tone: /fh5|fm23/i.test(normFile) ? 'light' : 'dark',
              });
            }
          }
        }
      }

      if (entries.length > 0) {
        nextMap[make] = entries;
      }
    }

    resolvedLogoMap = nextMap;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(LOGO_CACHE_KEY, JSON.stringify(resolvedLogoMap));
      }
    } catch {
      // Ignore quota error
    }
    listeners.forEach((fn) => fn());
  } catch {
    // Keep monogram fallback cleanly
  }
}

export function getMonogram(make: string): string {
  const clean = make.replace(/[^a-zA-Z0-9\s-]/g, '').trim();
  const words = clean.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || '?';
}

interface ManufacturerLogoProps {
  make: string;
  sizeClass?: string;
  /** Surface color behind the logo: 'light' (white / #F4F5F7 / #D4FF00 lime) or 'dark' (black / dark mode) */
  surface?: 'light' | 'dark';
}

export const ManufacturerLogo: React.FC<ManufacturerLogoProps> = ({
  make,
  sizeClass = 'w-6 h-6',
  surface = 'light',
}) => {
  const [, forceUpdate] = useState(0);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    const listener = () => forceUpdate((n) => n + 1);
    listeners.add(listener);
    fetchLogosFromWikiApi();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    setAttemptIdx(0);
  }, [make]);

  if (!make || make === 'ALL') return null;

  const entries = resolvedLogoMap[make] || [];
  const activeEntry = attemptIdx < entries.length ? entries[attemptIdx] : null;

  // Inline CSS filter guarantees crisp visibility regardless of Tailwind utility purging
  let imgFilter = 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.45))';
  if (activeEntry) {
    if (activeEntry.tone === 'light') {
      imgFilter =
        surface === 'light'
          ? 'invert(1) contrast(1.25)'
          : 'drop-shadow(0 0 1px rgba(255,255,255,0.25))';
    } else if (activeEntry.tone === 'dark') {
      imgFilter =
        surface === 'dark'
          ? 'invert(1) contrast(1.25)'
          : 'contrast(1.15)';
    }
  }

  return (
    <span
      className={`inline-flex items-center justify-center bg-transparent shrink-0 overflow-hidden ${sizeClass}`}
      aria-hidden="true"
    >
      {activeEntry ? (
        <img
          src={activeEntry.url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          style={{ filter: imgFilter }}
          onError={() => setAttemptIdx((prev) => prev + 1)}
          className="w-full h-full object-contain"
        />
      ) : (
        <span
          className={`text-[9px] font-mono font-black leading-none tracking-tighter px-1 py-0.5 rounded-[2px] border ${
            surface === 'dark'
              ? 'bg-zinc-900 text-[#D4FF00] border-white/20'
              : 'bg-zinc-900/90 text-[#D4FF00] border-black/25'
          }`}
        >
          {getMonogram(make)}
        </span>
      )}
    </span>
  );
};
