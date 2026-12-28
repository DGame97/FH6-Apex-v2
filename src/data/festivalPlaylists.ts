export type SeasonType = 'summer' | 'autumn' | 'winter' | 'spring';

export interface SeasonalCarReward {
  carName: string;
  year: number;
  points: number;
  isNewToHorizon: boolean;
  category:
    | '50% Season'
    | '80% Season'
    | 'The Trial'
    | 'Championship'
    | 'Collectibles'
    | 'Series 50%'
    | 'Series 80%'
    | 'Series History';
}

export interface SeasonInfo {
  season: SeasonType;
  title: string;
  startUtc: string; // ISO UTC timestamp anchored to Thursday 14:30:00Z
  endUtc: string;   // ISO UTC timestamp anchored to next Thursday 14:30:00Z
  startDate: string; // YYYY-MM-DD (convenience)
  endDate: string;
  rewards: SeasonalCarReward[];
}

export interface SeriesPlaylist {
  seriesNumber: number;
  seriesTitle: string;
  startUtc: string;
  endUtc: string;
  startDate: string;
  endDate: string;
  seriesRewards: SeasonalCarReward[];
  seasons: Record<SeasonType, SeasonInfo>;
}

/**
 * Single Source of Truth for Forza Horizon 6 Festival Playlist History & Upcoming Schedule
 * Cross-referenced with https://forza.net/fh6playlists (Series 1 through Series 9).
 * Global reset occurs every Thursday at 14:30:00 UTC (15:30 Hungary CET / 16:30 Hungary CEST).
 */
export const FH6_FESTIVAL_PLAYLISTS: SeriesPlaylist[] = [
  {
    seriesNumber: 1,
    seriesTitle: 'Welcome to Japan',
    startUtc: '2026-05-21T14:30:00Z',
    endUtc: '2026-06-18T14:30:00Z',
    startDate: '2026-05-21',
    endDate: '2026-06-18',
    seriesRewards: [
      { carName: 'Mazda Furai', year: 2008, points: 60, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Nissan 370Z', year: 2010, points: 120, isNewToHorizon: false, category: 'Series 80%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Welcome to Japan - Summer',
        startUtc: '2026-05-21T14:30:00Z',
        endUtc: '2026-05-28T14:30:00Z',
        startDate: '2026-05-21',
        endDate: '2026-05-28',
        rewards: [
          { carName: 'Toyota Altezza RS200 Z Edition', year: 1999, points: 15, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Mitsubishi Lancer Evolution IX MR', year: 2006, points: 30, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Welcome to Japan - Autumn',
        startUtc: '2026-05-28T14:30:00Z',
        endUtc: '2026-06-04T14:30:00Z',
        startDate: '2026-05-28',
        endDate: '2026-06-04',
        rewards: [
          { carName: 'Nissan Skyline GT-R V-Spec', year: 1997, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Honda CR-X SiR', year: 1991, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Welcome to Japan - Winter',
        startUtc: '2026-06-04T14:30:00Z',
        endUtc: '2026-06-11T14:30:00Z',
        startDate: '2026-06-04',
        endDate: '2026-06-11',
        rewards: [
          { carName: 'Subaru STI S209', year: 2019, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Toyota Land Cruiser Arctic Trucks AT37', year: 2016, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Welcome to Japan - Spring',
        startUtc: '2026-06-11T14:30:00Z',
        endUtc: '2026-06-18T14:30:00Z',
        startDate: '2026-06-11',
        endDate: '2026-06-18',
        rewards: [
          { carName: 'Toyota Starlet Glanza V', year: 1996, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Toyota Corolla SR5', year: 1974, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 2,
    seriesTitle: 'Horizon Decades',
    startUtc: '2026-06-18T14:30:00Z',
    endUtc: '2026-07-16T14:30:00Z',
    startDate: '2026-06-18',
    endDate: '2026-07-16',
    seriesRewards: [
      { carName: 'Porsche 911 Turbo S Leichtbau', year: 1993, points: 80, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Lotus Exige Cup 430', year: 2018, points: 160, isNewToHorizon: false, category: 'Series 80%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Horizon Decades - Summer',
        startUtc: '2026-06-18T14:30:00Z',
        endUtc: '2026-06-25T14:30:00Z',
        startDate: '2026-06-18',
        endDate: '2026-06-25',
        rewards: [
          { carName: 'Volkswagen Rallye Golf', year: 1989, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Lamborghini Countach LP5000 QV', year: 1988, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Horizon Decades - Autumn',
        startUtc: '2026-06-25T14:30:00Z',
        endUtc: '2026-07-02T14:30:00Z',
        startDate: '2026-06-25',
        endDate: '2026-07-02',
        rewards: [
          { carName: 'TVR Cerbera Speed 12', year: 1998, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Schuppan 962CR', year: 1993, points: 40, isNewToHorizon: true, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Horizon Decades - Winter',
        startUtc: '2026-07-02T14:30:00Z',
        endUtc: '2026-07-09T14:30:00Z',
        startDate: '2026-07-02',
        endDate: '2026-07-09',
        rewards: [
          { carName: 'Dodge Ram SRT-10', year: 2006, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Ford F-150 SVT Lightning', year: 2003, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Horizon Decades - Spring',
        startUtc: '2026-07-09T14:30:00Z',
        endUtc: '2026-07-16T14:30:00Z',
        startDate: '2026-07-09',
        endDate: '2026-07-16',
        rewards: [
          { carName: 'Mercedes-AMG GT R', year: 2017, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Saleen S7 LM', year: 2017, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 3,
    seriesTitle: 'Italian Exotics',
    startUtc: '2026-07-16T14:30:00Z',
    endUtc: '2026-08-13T14:30:00Z',
    startDate: '2026-07-16',
    endDate: '2026-08-13',
    seriesRewards: [
      { carName: 'Lamborghini Temerario', year: 2024, points: 80, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Ferrari 296 GTB', year: 2022, points: 160, isNewToHorizon: false, category: 'Series 80%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Italian Exotics - Summer',
        startUtc: '2026-07-16T14:30:00Z',
        endUtc: '2026-07-23T14:30:00Z',
        startDate: '2026-07-16',
        endDate: '2026-07-23',
        rewards: [
          { carName: 'De Tomaso Pantera GT5', year: 1984, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Ferrari 288 GTO', year: 1984, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Italian Exotics - Autumn',
        startUtc: '2026-07-23T14:30:00Z',
        endUtc: '2026-07-30T14:30:00Z',
        startDate: '2026-07-23',
        endDate: '2026-07-30',
        rewards: [
          { carName: 'Lamborghini Huracán EVO', year: 2020, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Ferrari 599XX Evolution', year: 2012, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Italian Exotics - Winter',
        startUtc: '2026-07-30T14:30:00Z',
        endUtc: '2026-08-06T14:30:00Z',
        startDate: '2026-07-30',
        endDate: '2026-08-06',
        rewards: [
          { carName: 'Lamborghini Huracán EVO Spyder', year: 2022, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Ferrari F8 Tributo', year: 2019, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Italian Exotics - Spring',
        startUtc: '2026-08-06T14:30:00Z',
        endUtc: '2026-08-13T14:30:00Z',
        startDate: '2026-08-06',
        endDate: '2026-08-13',
        rewards: [
          { carName: 'Alfa Romeo Giulia GTAm', year: 2021, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Lamborghini Diablo GTR', year: 1999, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 4,
    seriesTitle: 'Horizon Mascot Party',
    startUtc: '2026-08-13T14:30:00Z',
    endUtc: '2026-09-10T14:30:00Z',
    startDate: '2026-08-13',
    endDate: '2026-09-10',
    seriesRewards: [
      { carName: 'Exomotive Exocet Sport V8 XP-5', year: 2018, points: 80, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Honda N600', year: 1970, points: 160, isNewToHorizon: true, category: 'Series 80%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Horizon Mascot Party - Summer',
        startUtc: '2026-08-13T14:30:00Z',
        endUtc: '2026-08-20T14:30:00Z',
        startDate: '2026-08-13',
        endDate: '2026-08-20',
        rewards: [
          { carName: 'Hyundai i20 N', year: 2021, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Renault 5 Turbo', year: 1980, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Horizon Mascot Party - Autumn',
        startUtc: '2026-08-20T14:30:00Z',
        endUtc: '2026-08-27T14:30:00Z',
        startDate: '2026-08-20',
        endDate: '2026-08-27',
        rewards: [
          { carName: 'Chevrolet Camaro ZL1', year: 2024, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Abarth 695 Biposto', year: 2016, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Horizon Mascot Party - Winter',
        startUtc: '2026-08-27T14:30:00Z',
        endUtc: '2026-09-03T14:30:00Z',
        startDate: '2026-08-27',
        endDate: '2026-09-03',
        rewards: [
          { carName: 'Mazda RX-3', year: 1973, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Subaru BRZ', year: 2022, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Horizon Mascot Party - Spring',
        startUtc: '2026-09-03T14:30:00Z',
        endUtc: '2026-09-10T14:30:00Z',
        startDate: '2026-09-03',
        endDate: '2026-09-10',
        rewards: [
          { carName: 'Mitsubishi Starion ESI-R', year: 1988, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Dodge Dart HEMI Super Stock', year: 1968, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 5,
    seriesTitle: 'British Automotive',
    startUtc: '2026-09-10T14:30:00Z',
    endUtc: '2026-10-08T14:30:00Z',
    startDate: '2026-09-10',
    endDate: '2026-10-08',
    seriesRewards: [
      { carName: 'Bentley Continental GT Speed', year: 2025, points: 80, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Aston Martin Valhalla Concept Car', year: 2019, points: 160, isNewToHorizon: false, category: 'Series 80%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'British Automotive - Summer',
        startUtc: '2026-09-10T14:30:00Z',
        endUtc: '2026-09-17T14:30:00Z',
        startDate: '2026-09-10',
        endDate: '2026-09-17',
        rewards: [
          { carName: 'Ginetta G40 Junior', year: 2019, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'McLaren 620R', year: 2021, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'British Automotive - Autumn',
        startUtc: '2026-09-17T14:30:00Z',
        endUtc: '2026-09-24T14:30:00Z',
        startDate: '2026-09-17',
        endDate: '2026-09-24',
        rewards: [
          { carName: 'Vauxhall Astra VXR', year: 2006, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Jaguar XKR-S GT', year: 2015, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'British Automotive - Winter',
        startUtc: '2026-09-24T14:30:00Z',
        endUtc: '2026-10-01T14:30:00Z',
        startDate: '2026-09-24',
        endDate: '2026-10-01',
        rewards: [
          { carName: 'MINI John Cooper Works GP', year: 2021, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Bentley Bentayga', year: 2016, points: 40, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Jaguar C-X75', year: 2010, points: 40, isNewToHorizon: false, category: 'Championship' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'British Automotive - Spring',
        startUtc: '2026-10-01T14:30:00Z',
        endUtc: '2026-10-08T14:30:00Z',
        startDate: '2026-10-01',
        endDate: '2026-10-08',
        rewards: [
          { carName: 'Lotus Esprit V8', year: 2002, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Lotus Emira', year: 2023, points: 40, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 6,
    seriesTitle: 'Horizon Meets',
    startUtc: '2026-10-08T14:30:00Z',
    endUtc: '2026-11-05T14:30:00Z',
    startDate: '2026-10-08',
    endDate: '2026-11-05',
    seriesRewards: [
      { carName: 'BMW M4 CS', year: 2025, points: 80, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Koenigsegg One:1', year: 2015, points: 160, isNewToHorizon: false, category: 'Series 80%' },
      { carName: 'Lamborghini Espada 400 GT', year: 1973, points: 1100, isNewToHorizon: false, category: 'Series History' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Horizon Meets - Summer',
        startUtc: '2026-10-08T14:30:00Z',
        endUtc: '2026-10-15T14:30:00Z',
        startDate: '2026-10-08',
        endDate: '2026-10-15',
        rewards: [
          { carName: 'Honda Prelude Type SH', year: 2000, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Toyota Corolla SR5', year: 1973, points: 40, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Chevrolet Corvette ZR-1', year: 1970, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'BMW 2002 Turbo', year: 1973, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Dodge Coronet Super Bee', year: 1970, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Volkswagen #34 Andretti Rally Cross Beetle', year: 2017, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Horizon Meets - Autumn',
        startUtc: '2026-10-15T14:30:00Z',
        endUtc: '2026-10-22T14:30:00Z',
        startDate: '2026-10-15',
        endDate: '2026-10-22',
        rewards: [
          { carName: 'DeBerti Ford Mustang GT', year: 2018, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Nissan 370Z', year: 2010, points: 40, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Plymouth Cuda 426 HEMI', year: 1971, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'BMW Z4 M Coupé', year: 2008, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Ford Focus RS', year: 2017, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Mercedes-Benz AMG Black Series', year: 2020, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Horizon Meets - Winter',
        startUtc: '2026-10-22T14:30:00Z',
        endUtc: '2026-10-29T14:30:00Z',
        startDate: '2026-10-22',
        endDate: '2026-10-29',
        rewards: [
          { carName: 'Saleen S7', year: 2004, points: 20, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Audi #2 Audi Sport quattro S1', year: 1986, points: 40, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Polaris RZR Pro XP Factory Racing Limited Edition', year: 2021, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Honda Beat', year: 1991, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Nissan Skyline GTS-R', year: 1987, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Toyota Camry TRD', year: 2023, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Horizon Meets - Spring',
        startUtc: '2026-10-29T14:30:00Z',
        endUtc: '2026-11-05T14:30:00Z',
        startDate: '2026-10-29',
        endDate: '2026-11-05',
        rewards: [
          { carName: 'Holden Monaro GTS 327', year: 1968, points: 20, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Honda CR-X SiR', year: 1991, points: 40, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Lancia Delta HF Integrale EVO', year: 1992, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Porsche Cayman GT3 WTAC', year: 2005, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Audi R8 Coupe V10 plus 5.2 FSI quattro', year: 2013, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
    },
  },
  {
    seriesNumber: 7,
    seriesTitle: 'City Life',
    startUtc: '2026-11-05T14:30:00Z',
    endUtc: '2026-12-03T14:30:00Z',
    startDate: '2026-11-05',
    endDate: '2026-12-03',
    seriesRewards: [
      { carName: 'Honda S660 Alpha', year: 2016, points: 60, isNewToHorizon: true, category: 'Series 50%' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'City Life - Summer',
        startUtc: '2026-11-05T14:30:00Z',
        endUtc: '2026-11-12T14:30:00Z',
        startDate: '2026-11-05',
        endDate: '2026-11-12',
        rewards: [
          { carName: 'Citroën Ami', year: 2025, points: 15, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Toyota Starlet Glanza V', year: 1996, points: 30, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'City Life - Autumn',
        startUtc: '2026-11-12T14:30:00Z',
        endUtc: '2026-11-19T14:30:00Z',
        startDate: '2026-11-12',
        endDate: '2026-11-19',
        rewards: [
          { carName: 'Alfa Romeo Giulietta Quadrifoglio Verde', year: 2011, points: 15, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Abarth 695 Biposto', year: 2016, points: 30, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'City Life - Winter',
        startUtc: '2026-11-19T14:30:00Z',
        endUtc: '2026-11-26T14:30:00Z',
        startDate: '2026-11-19',
        endDate: '2026-11-26',
        rewards: [
          { carName: 'Fiat Panda', year: 1987, points: 15, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Volkswagen Rallye Golf', year: 1989, points: 30, isNewToHorizon: false, category: '80% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'City Life - Spring',
        startUtc: '2026-11-26T14:30:00Z',
        endUtc: '2026-12-03T14:30:00Z',
        startDate: '2026-11-26',
        endDate: '2026-12-03',
        rewards: [
          { carName: 'Hillman Imp', year: 1966, points: 15, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Toyota Corolla SR5', year: 1974, points: 30, isNewToHorizon: false, category: '80% Season' },
        ],
      },
    },
  },
  {
    seriesNumber: 8,
    seriesTitle: 'Horizon Holidays',
    startUtc: '2026-12-03T14:30:00Z',
    endUtc: '2026-12-31T14:30:00Z',
    startDate: '2026-12-03',
    endDate: '2026-12-31',
    seriesRewards: [
      { carName: 'Mazda TRMNL Racing RX-7', year: 1993, points: 60, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Porsche 911 Turbo S Leichtbau', year: 1993, points: 120, isNewToHorizon: false, category: 'Series 80%' },
      { carName: 'Renault 4L Export', year: 1968, points: 1600, isNewToHorizon: false, category: 'Series History' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Horizon Holidays - Summer',
        startUtc: '2026-12-03T14:30:00Z',
        endUtc: '2026-12-10T14:30:00Z',
        startDate: '2026-12-03',
        endDate: '2026-12-10',
        rewards: [
          { carName: 'Datsun #46 V-Sport 1600 WTAC', year: 1971, points: 15, isNewToHorizon: true, category: '50% Season' },
          { carName: 'De Tomaso Pantera GT5', year: 1984, points: 30, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Acura Integra Type R', year: 2001, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'BMW M3 GTS', year: 2010, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Opel Manta 400', year: 1984, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Horizon Holidays - Autumn',
        startUtc: '2026-12-10T14:30:00Z',
        endUtc: '2026-12-17T14:30:00Z',
        startDate: '2026-12-10',
        endDate: '2026-12-17',
        rewards: [
          { carName: 'Ford F-150 SVT Raptor', year: 2011, points: 15, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Mercedes-AMG GT R', year: 2017, points: 30, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Holden Torana A9X', year: 1977, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Nissan Z NISMO', year: 2024, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Porsche #185 959 Prodrive Rally Raid', year: 1985, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Maserati MC20', year: 2022, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Horizon Holidays - Winter',
        startUtc: '2026-12-17T14:30:00Z',
        endUtc: '2026-12-24T14:30:00Z',
        startDate: '2026-12-17',
        endDate: '2026-12-24',
        rewards: [
          { carName: 'Toyota 4Runner TRD Pro', year: 2025, points: 15, isNewToHorizon: true, category: '50% Season' },
          { carName: 'Lancia 037 Stradale', year: 1982, points: 30, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Honda NSX-R', year: 1992, points: 0, isNewToHorizon: false, category: 'Collectibles' },
          { carName: 'Ford GT', year: 2017, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Alfa Romeo 33 Stradale', year: 1968, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Zenvo TSR-S', year: 2019, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Horizon Holidays - Spring',
        startUtc: '2026-12-24T14:30:00Z',
        endUtc: '2026-12-31T14:30:00Z',
        startDate: '2026-12-24',
        endDate: '2026-12-31',
        rewards: [
          { carName: "Porsche #65 Rothsport Racing 911 'Desert Flyer'", year: 1989, points: 15, isNewToHorizon: false, category: '50% Season' },
          { carName: 'Lamborghini Countach LP5000 QV', year: 1988, points: 30, isNewToHorizon: false, category: '80% Season' },
          { carName: 'Lamborghini Veneno', year: 2013, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Porsche 911 Carrera S', year: 2019, points: 0, isNewToHorizon: false, category: 'Championship' },
          { carName: 'Jaguar Lightweight E-Type', year: 1964, points: 0, isNewToHorizon: false, category: 'The Trial' },
        ],
      },
    },
  },
  {
    seriesNumber: 9,
    seriesTitle: 'Legendary Explorers',
    startUtc: '2026-12-31T14:30:00Z',
    endUtc: '2027-01-28T14:30:00Z',
    startDate: '2026-12-31',
    endDate: '2027-01-28',
    seriesRewards: [
      { carName: 'Subaru Forester STi Version', year: 2005, points: 60, isNewToHorizon: true, category: 'Series 50%' },
      { carName: 'Renault 4L Export', year: 1968, points: 0, isNewToHorizon: true, category: 'Series History' },
    ],
    seasons: {
      summer: {
        season: 'summer',
        title: 'Legendary Explorers - Summer',
        startUtc: '2026-12-31T14:30:00Z',
        endUtc: '2027-01-07T14:30:00Z',
        startDate: '2026-12-31',
        endDate: '2027-01-07',
        rewards: [
          { carName: 'Subaru Outback Wilderness', year: 2024, points: 15, isNewToHorizon: true, category: '50% Season' },
        ],
      },
      autumn: {
        season: 'autumn',
        title: 'Legendary Explorers - Autumn',
        startUtc: '2027-01-07T14:30:00Z',
        endUtc: '2027-01-14T14:30:00Z',
        startDate: '2027-01-07',
        endDate: '2027-01-14',
        rewards: [
          { carName: 'Lexus GX 550 Overtrail', year: 2024, points: 15, isNewToHorizon: true, category: '50% Season' },
        ],
      },
      winter: {
        season: 'winter',
        title: 'Legendary Explorers - Winter',
        startUtc: '2027-01-14T14:30:00Z',
        endUtc: '2027-01-21T14:30:00Z',
        startDate: '2027-01-14',
        endDate: '2027-01-21',
        rewards: [
          { carName: 'Land Rover Range Rover', year: 1973, points: 15, isNewToHorizon: false, category: '50% Season' },
        ],
      },
      spring: {
        season: 'spring',
        title: 'Legendary Explorers - Spring',
        startUtc: '2027-01-21T14:30:00Z',
        endUtc: '2027-01-28T14:30:00Z',
        startDate: '2027-01-21',
        endDate: '2027-01-28',
        rewards: [
          { carName: 'Toyota Hilux Arctic Trucks AT38', year: 2007, points: 15, isNewToHorizon: false, category: '50% Season' },
        ],
      },
    },
  },
];

/**
 * Resolves the active Series & Season anchored strictly to Playground Games'
 * Thursday 14:30:00 UTC reset (15:30 Hungary CET / 16:30 Hungary CEST).
 */
export function getCurrentActivePlaylist(now: Date = new Date()): {
  activeSeries: SeriesPlaylist;
  activeSeason: SeasonInfo;
  isCurrent: boolean;
} {
  const nowMs = now.getTime();

  for (const series of FH6_FESTIVAL_PLAYLISTS) {
    const seriesStart = Date.parse(series.startUtc);
    const seriesEnd = Date.parse(series.endUtc);
    if (nowMs >= seriesStart && nowMs < seriesEnd) {
      for (const season of Object.values(series.seasons)) {
        const seasonStart = Date.parse(season.startUtc);
        const seasonEnd = Date.parse(season.endUtc);
        if (nowMs >= seasonStart && nowMs < seasonEnd) {
          return { activeSeries: series, activeSeason: season, isCurrent: true };
        }
      }
    }
  }

  const firstSeries = FH6_FESTIVAL_PLAYLISTS[0];
  if (nowMs < Date.parse(firstSeries.startUtc)) {
    return {
      activeSeries: firstSeries,
      activeSeason: firstSeries.seasons.summer,
      isCurrent: false,
    };
  }

  const latestSeries = FH6_FESTIVAL_PLAYLISTS[FH6_FESTIVAL_PLAYLISTS.length - 1];
  return {
    activeSeries: latestSeries,
    activeSeason: latestSeries.seasons.spring,
    isCurrent: false,
  };
}

function normalizeCarNameForPlaylistMatch(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/#/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function isOrderedTokenMatch(longerName: string, shorterName: string): boolean {
  const longerTokens = longerName.split(' ');
  const shorterTokens = shorterName.split(' ');
  let matchIndex = 0;

  for (const token of longerTokens) {
    if (token === shorterTokens[matchIndex]) matchIndex += 1;
    if (matchIndex === shorterTokens.length) return true;
  }

  return false;
}

export function isFestivalPlaylistCarNameMatch(carName: string, rewardName: string, rewardYear: number, carYear?: number): boolean {
  if (carYear && rewardYear !== carYear) return false;
  const clean = normalizeCarNameForPlaylistMatch(carName);
  const rewClean = normalizeCarNameForPlaylistMatch(rewardName);

  // Prevent Forza Edition or Welcome Pack trims from matching base playlist reward entries.
  const isSpecialTrimMismatch =
    clean.includes('forza edition') !== rewClean.includes('forza edition') ||
    clean.includes('welcome pack') !== rewClean.includes('welcome pack');
  if (isSpecialTrimMismatch) return false;

  return (
    clean === rewClean ||
    rewClean.includes(clean) ||
    clean.includes(rewClean) ||
    isOrderedTokenMatch(clean, rewClean) ||
    isOrderedTokenMatch(rewClean, clean)
  );
}

/**
 * Checks if a car was released as a Festival Playlist reward car
 * and returns its latest Series/Season info for UI badges.
 */
export function getCarFestivalPlaylistBadge(
  carName: string,
  year?: number
):
  | {
      seriesNumber: number;
      seriesTitle: string;
      seasonTitle: string;
      category: string;
    }
  | undefined {
  // Traverse from latest series to earliest so current/most recent series takes priority
  for (const series of [...FH6_FESTIVAL_PLAYLISTS].reverse()) {
    for (const sr of series.seriesRewards) {
      if (isFestivalPlaylistCarNameMatch(carName, sr.carName, sr.year, year)) {
        return {
          seriesNumber: series.seriesNumber,
          seriesTitle: series.seriesTitle,
          seasonTitle: sr.category === 'Series History'
            ? `Series ${series.seriesNumber} Playlist History Reward`
            : `Series ${series.seriesNumber} Overall Reward`,
          category: sr.category,
        };
      }
    }

    for (const [seasonKey, seasonObj] of Object.entries(series.seasons)) {
      for (const rew of seasonObj.rewards) {
        if (isFestivalPlaylistCarNameMatch(carName, rew.carName, rew.year, year)) {
          return {
            seriesNumber: series.seriesNumber,
            seriesTitle: series.seriesTitle,
            seasonTitle: `${seasonKey.toUpperCase()} — Series ${series.seriesNumber}`,
            category: rew.category,
          };
        }
      }
    }
  }
  return undefined;
}
