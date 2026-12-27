import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTune,
  getUpgradeRules,
  PURIST_TIRE_PRESSURES,
  FORZAFIRE_ENGINE_PRIORITY_11_STEPS,
} from './tuningCalculations';
import {
  Car,
  INITIAL_CARS,
  FH6_CLASS_PI_CAPS,
  TIME_ATTACK_CAR_PACK_CARS,
  ITALIAN_PASSION_CAR_PACK_CARS,
  WELCOME_PACK_CARS,
  VIP_MEMBERSHIP_CARS,
  resolveCarDLCPack,
  CAR_PASS_SCHEDULE,
  getCarPassInfo,
  computeFallbackTelemetry,
  extractPIClass,
  extractPINumber,
} from '../data/cars';
import {
  cleanCarNameForWiki,
  parseForzaWikiContent,
  parseLayoutAttributes,
  parseCarPassWikiHtml,
  normalizeCarPassDate,
  getMostRecentThursdayUTC,
} from '../services/forzaWikiApi';
import { getPIBadgeColor } from '../components/CarRoster';

test('INITIAL_CARS contains full 662-car Forza Horizon 6 roster with In-Game Ratings, fallback telemetry, and technical specs', () => {
  assert.equal(INITIAL_CARS.length, 662);
  for (const car of INITIAL_CARS) {
    assert.ok(car.name.length > 0, `Missing name`);
    assert.ok(car.sp >= 0 && car.sp <= 10, `Invalid sp for ${car.name}`);
    assert.ok(car.ha >= 0 && car.ha <= 10, `Invalid ha for ${car.name}`);
    assert.ok(car.ac >= 0 && car.ac <= 10, `Invalid ac for ${car.name}`);
    assert.ok(car.la >= 0 && car.la <= 10, `Invalid la for ${car.name}`);
    assert.ok(car.br >= 0 && car.br <= 10, `Invalid br for ${car.name}`);
    assert.ok(car.of >= 0 && car.of <= 10, `Invalid of for ${car.name}`);
    assert.ok(car.engine && car.engine.length > 0, `Missing engine for ${car.name}`);
    assert.ok(
      ['Front', 'Mid', 'Rear'].includes(car.enginePosition),
      `Invalid enginePosition for ${car.name}`
    );
    assert.ok(['FWD', 'RWD', 'AWD'].includes(car.drivetrain), `Invalid drivetrain for ${car.name}`);
    assert.ok(car.transmission && car.transmission.length > 0, `Missing transmission for ${car.name}`);
    assert.ok(car.weightKg > 0, `Invalid weightKg for ${car.name}`);
    // Guaranteed fallback telemetry on every single car (including Lotus Scura Motorsports Exige WTAC)
    assert.ok(typeof car.topSpeedKmh === 'number' && car.topSpeedKmh > 140);
    assert.ok(typeof car.latG60 === 'number' && car.latG60 >= 0.65);
    assert.ok(typeof car.latG120 === 'number' && car.latG120 >= 0.70);
  }
});

test('FH6_CLASS_PI_CAPS matches official Forza Horizon 6 rebalanced PI class boundaries', () => {
  assert.deepEqual(FH6_CLASS_PI_CAPS, {
    D: 400,
    C: 500,
    B: 600,
    A: 700,
    S1: 800,
    S2: 900,
    R: 998,
    X: 999,
  });
});

test('computeFallbackTelemetry calculates exact fallback topSpeedKmh, latG60, and latG120 from sp and ha', () => {
  const lotus = INITIAL_CARS.find((c) => c.name.includes('Scura Motorsports Exige WTAC'));
  assert.ok(lotus, 'Lotus Scura Motorsports Exige WTAC must exist');
  const fb = computeFallbackTelemetry(lotus.sp, lotus.ha);
  assert.equal(fb.topSpeedKmh, Math.round((140 + lotus.sp * 26) * 10) / 10);
  assert.equal(fb.latG60, Number((0.65 + lotus.ha * 0.13).toFixed(2)));
  assert.equal(fb.latG120, Number((0.70 + lotus.ha * 0.18).toFixed(2)));
});

test('2018 Ferrari FXX-K Evo Welcome Pack has exact hardcoded Forza Wiki stats in initial state', () => {
  const fxxkWp = INITIAL_CARS.find((c) => c.name === "Ferrari FXX-K Evo 'Welcome Pack'");
  assert.ok(fxxkWp, 'Ferrari FXX-K Evo Welcome Pack must exist in INITIAL_CARS');
  assert.equal(fxxkWp.year, 2018);
  assert.equal(fxxkWp.engine, '6.3L Naturally-Aspirated Hybrid V12 (F140 FE) + HY-KERS');
  assert.equal(fxxkWp.layout, 'Mid-Engined, Rear-Wheel Drive');
  assert.equal(fxxkWp.transmission, '7-Speed Transmission');
  assert.equal(fxxkWp.weightKg, 1045);
  assert.equal(fxxkWp.frontWeightPct, 41);
  assert.equal(fxxkWp.powerHp, 1036);
  assert.equal(fxxkWp.torqueNm, 899);
  assert.equal(fxxkWp.drivetrain, 'RWD');
  assert.equal(fxxkWp.enginePosition, 'Mid');
  assert.equal(fxxkWp.wikiVerified, true);
  assert.equal(fxxkWp.topSpeedKmh, 352.9);
  assert.equal(fxxkWp.latG60, 1.94);
  assert.equal(fxxkWp.latG120, 2.8);
});

test('parseForzaWikiContent extracts exact metric specs, layout, thumbnail, and Extended Statistics without lbs conversion', () => {
  const sampleHtml = `
    <aside class="portable-infobox">
      <figure class="pi-item pi-image">
        <img src="https://static.wikia.nocookie.net/forzamotorsport/images/b/b1/FH6_Ferrari_FXX-K_Evo_Welcome_Pack.png/revision/latest/scale-to-width-down/268" class="pi-image-thumbnail" />
      </figure>
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Engine</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">6.3L&#160;Naturally-Aspirated Hybrid&#160;V12&#160;<small>(F140 FE)</small><br />HY-KERS Unit</div></div>
        <div class="pi-item pi-data"><div class="pi-data-value">1036&#160;bhp&#160;(773&#160;kW),&#160;663&#160;lb⋅ft&#160;(899&#160;N·m)</div></div>
      </section>
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Layout</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">Mid-Engined, Rear-Wheel Drive</div></div>
        <div class="pi-item pi-data"><div class="pi-data-value">7-speed&#160;Transmission</div></div>
      </section>
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Weight</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">2304&#160;lbs&#160;(1045&#160;kg)</div></div>
        <div class="pi-item pi-data"><div class="pi-data-value">41%F/59%R</div></div>
      </section>
    </aside>
    <div>
      Top Speed: 219.3 mph (352.9 km/h)
      Lateral Gs: 60 mph (97 km/h): 1.94 g 120 mph (193 km/h): 2.80 g
    </div>
  `;

  const parsed = parseForzaWikiContent(sampleHtml, '', "Ferrari FXX-K Evo 'Welcome Pack'");
  assert.ok(parsed);
  assert.equal(parsed.weightKg, 1045);
  assert.equal(parsed.frontWeightPct, 41);
  assert.equal(parsed.powerHp, 1036);
  assert.equal(parsed.torqueNm, 899);
  assert.equal(parsed.engine, '6.3L Naturally-Aspirated Hybrid V12 (F140 FE) HY-KERS Unit');
  assert.equal(parsed.layout, 'Mid-Engined, Rear-Wheel Drive');
  assert.equal(parsed.transmission, '7-Speed Transmission');
  assert.equal(parsed.drivetrain, 'RWD');
  assert.equal(parsed.enginePosition, 'Mid');
  assert.equal(parsed.topSpeedKmh, 352.9);
  assert.equal(parsed.latG60, 1.94);
  assert.equal(parsed.latG120, 2.8);
  assert.ok(parsed.imageUrl?.includes('FH6_Ferrari_FXX-K_Evo_Welcome_Pack.png'));
});

test('extractImageFromParsePayload handles Step B (data-src/src), Step C (|image= and <gallery>), and Step D (parse.images array)', async () => {
  const { extractImageFromParsePayload } = await import('../services/forzaWikiApi');

  // Step B: data-src on infobox image
  const stepB = extractImageFromParsePayload(
    `<aside class="portable-infobox"><img class="pi-image-thumbnail" data-src="https://static.wikia.nocookie.net/forzamotorsport/images/a/a9/FH6_Lotus_Evija.png" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" /></aside>`,
    '',
    []
  );
  assert.equal(
    stepB,
    'https://static.wikia.nocookie.net/forzamotorsport/images/a/a9/FH6_Lotus_Evija.png'
  );

  // Step C (1): single |image= in wikitext
  const stepCSingle = extractImageFromParsePayload(
    '<div>No img tag</div>',
    '|image = FH6 Ferrari FXX-K Evo Welcome Pack.png\n|year = 2018',
    []
  );
  assert.equal(
    stepCSingle,
    'https://forza.fandom.com/wiki/Special:FilePath/FH6%20Ferrari%20FXX-K%20Evo%20Welcome%20Pack.png?width=600'
  );

  // Step C (2): <gallery> in wikitext
  const stepCGallery = extractImageFromParsePayload(
    '<div>No img tag</div>',
    '|image = \n<gallery>\nFH6_Aston_Martin_Valkyrie.png|Horizon\nFM23_Aston_Martin_Valkyrie.png|Motorsport\n</gallery>',
    []
  );
  assert.equal(
    stepCGallery,
    'https://forza.fandom.com/wiki/Special:FilePath/FH6_Aston_Martin_Valkyrie.png?width=600'
  );

  // Step D: parse.images array fallback (skips Icon_, Flag_, Logo_, Ach-)
  const stepD = extractImageFromParsePayload('<div>No img tag</div>', '', [
    'Icon_FH6.png',
    'Flag_Italy.png',
    'Logo_Ferrari.png',
    'Ach-Speed.jpg',
    'FH6_Ferrari_F40_Competizione.png',
  ]);
  assert.equal(
    stepD,
    'https://forza.fandom.com/wiki/Special:FilePath/FH6_Ferrari_F40_Competizione.png?width=600'
  );
});

test('cleanCarNameForWiki and parseLayoutAttributes handle race car hashes and layouts accurately', () => {
  assert.equal(
    cleanCarNameForWiki('Porsche #3 917 LH Forza Edition 1970'),
    'Porsche 3 917 LH Forza Edition'
  );
  assert.deepEqual(parseLayoutAttributes('Front-Engined, All-Wheel Drive'), {
    enginePosition: 'Front',
    drivetrain: 'AWD',
  });
});

test('calculateTune in Purist Mode follows exact video meta formulas (compound pressures, alignment, ARBs, damping, brakes, diff)', () => {
  const rwdCar = INITIAL_CARS.find((c) => c.drivetrain === 'RWD' && c.piClass === 'A')!;
  const puristTune = calculateTune(rwdCar, 'circuit', 0, 'purist', 'rally');

  assert.equal(puristTune.philosophy, 'purist');
  // Rally compound = 2.20 bar cold, 2.50 bar warm target
  assert.equal(puristTune.tires.frontBar, 2.2);
  assert.equal(puristTune.tires.rearBar, 2.2);
  assert.equal(puristTune.tires.warmTargetBar, 2.5);

  // Alignment: -0.9° F / -0.5° R, +0.1° F / -0.1° R Toe, 7.0° Caster
  assert.equal(puristTune.alignment.camberFrontDeg, -0.9);
  assert.equal(puristTune.alignment.camberRearDeg, -0.5);
  assert.equal(puristTune.alignment.toeFrontDeg, 0.1);
  assert.equal(puristTune.alignment.toeRearDeg, -0.1);
  assert.equal(puristTune.alignment.casterDeg, 7.0);

  // ARBs for RWD Purist: 8.0 F / 65.0 R
  assert.equal(puristTune.antiRollBars.frontArb, 8.0);
  assert.equal(puristTune.antiRollBars.rearArb, 65.0);

  // Ride Height: MAX
  assert.ok(puristTune.springs.rideHeightLabel.includes('MAX'));

  // Brakes: 49% Front Balance, 160% ABS On, 95% ABS Off
  assert.equal(puristTune.braking.balanceFrontPct, 49);
  assert.equal(puristTune.braking.pressurePct, 160);
  assert.equal(puristTune.braking.absOffPressurePct, 95);

  // Diff for RWD Purist: 100% Accel / 5% Decel
  assert.equal(puristTune.differential.rearAccelPct, 100);
  assert.equal(puristTune.differential.rearDecelPct, 5);
});

test('calculateTune in ForzaFire Mode follows discipline-specific tables across Road, Dirt, Cross Country, Drift, and Drag', () => {
  const awdCar = INITIAL_CARS.find((c) => c.drivetrain === 'AWD')!;
  const roadTune = calculateTune(awdCar, 'circuit', 0, 'forzafire');
  const rallyTune = calculateTune(awdCar, 'rally', 0, 'forzafire');
  const driftTune = calculateTune(awdCar, 'drift', 0, 'forzafire');
  const dragTune = calculateTune(awdCar, 'drag', 0, 'forzafire');

  assert.equal(roadTune.philosophy, 'forzafire');
  assert.ok(rallyTune.tires.frontBar < roadTune.tires.frontBar);
  assert.equal(driftTune.alignment.camberFrontDeg, -5.0);
  assert.equal(dragTune.alignment.camberFrontDeg, 0.0);
  assert.equal(dragTune.differential.rearAccelPct, 100);
});

test('getUpgradeRules returns 6-category rules in ForzaFire mode and 5 Purist rules in Purist mode, plus 11-step Engine Priority list', () => {
  const car = INITIAL_CARS[0];
  const puristRules = getUpgradeRules(car, 'A', 'circuit', 'purist');
  const forzafireRules = getUpgradeRules(car, 'A', 'circuit', 'forzafire');

  assert.equal(puristRules.length, 5);
  assert.equal(forzafireRules.length, 6);
  assert.equal(FORZAFIRE_ENGINE_PRIORITY_11_STEPS.length, 11);
  assert.equal(PURIST_TIRE_PRESSURES.length, 7);
});

test('Handling Balance Trim (-5 Stable to +5 Loose) dynamically updates Tires, Alignment, ARBs, Springs, Damping, Aero, Braking, and Differential in Purist & ForzaFire modes', () => {
  const rwdCar = INITIAL_CARS.find((c) => c.drivetrain === 'RWD' && c.piClass === 'S1')!;
  const awdCar = INITIAL_CARS.find((c) => c.drivetrain === 'AWD' && c.piClass === 'S1')!;

  // 1. Purist Mode RWD (-5 vs 0 vs +5)
  const pStable = calculateTune(rwdCar, 'circuit', -5, 'purist', 'rally');
  const pNeutral = calculateTune(rwdCar, 'circuit', 0, 'purist', 'rally');
  const pLoose = calculateTune(rwdCar, 'circuit', 5, 'purist', 'rally');

  // ARBs: 13.0 (-5) -> 8.0 (0) -> 1.5 (+5) with Rear at 65.0
  assert.equal(pStable.antiRollBars.frontArb, 13.0);
  assert.equal(pNeutral.antiRollBars.frontArb, 8.0);
  assert.equal(pLoose.antiRollBars.frontArb, 1.5);
  assert.equal(pLoose.antiRollBars.rearArb, 65.0);

  // Tires: Rear pressure scales (-0.05 bar at -5, +0.10 bar at +5)
  assert.equal(pStable.tires.rearBar, 2.15);
  assert.equal(pNeutral.tires.rearBar, 2.2);
  assert.equal(pLoose.tires.rearBar, 2.3);

  // Alignment: Rear camber -0.5° -> -0.9° at +5; Front Toe 0.0° -> +0.1° -> +0.2°; Rear Toe -0.2° -> -0.1° -> 0.0°
  assert.equal(pStable.alignment.camberRearDeg, -0.5);
  assert.equal(pLoose.alignment.camberRearDeg, -0.9);
  assert.equal(pStable.alignment.toeFrontDeg, 0.0);
  assert.equal(pNeutral.alignment.toeFrontDeg, 0.1);
  assert.equal(pLoose.alignment.toeFrontDeg, 0.2);
  assert.equal(pStable.alignment.toeRearDeg, -0.2);
  assert.equal(pNeutral.alignment.toeRearDeg, -0.1);
  assert.equal(pLoose.alignment.toeRearDeg, 0.0);

  // Springs & Damping: +5 Loose softens front and stiffens rear relative to -5 Stable
  assert.ok(pLoose.springs.frontSpringKgf < pStable.springs.frontSpringKgf);
  assert.ok(pLoose.springs.rearSpringKgf > pStable.springs.rearSpringKgf);
  assert.ok(pLoose.damping.reboundFront < pStable.damping.reboundFront);
  assert.ok(pLoose.damping.reboundRear > pStable.damping.reboundRear);

  // Aero: 0.50 Target at -5 Stable -> 0.45 Target at +5 Loose
  assert.ok(pStable.aero.aeroBalanceTarget.includes('0.50'));
  assert.ok(pLoose.aero.aeroBalanceTarget.includes('0.45'));
  assert.ok(pLoose.aero.rearAeroKg < pStable.aero.rearAeroKg);

  // Braking: 51% (-5) -> 49% (0) -> 48% (+5)
  assert.equal(pStable.braking.balanceFrontPct, 51);
  assert.equal(pNeutral.braking.balanceFrontPct, 49);
  assert.equal(pLoose.braking.balanceFrontPct, 48);

  // Differential: RWD Decel 8% (-5) -> 5% (0) -> 2% (+5); AWD Center 65% (-5) -> 70% (0) -> 75% (+5)
  assert.equal(pStable.differential.rearDecelPct, 8);
  assert.equal(pNeutral.differential.rearDecelPct, 5);
  assert.equal(pLoose.differential.rearDecelPct, 2);

  const pAwdStable = calculateTune(awdCar, 'circuit', -5, 'purist', 'rally');
  const pAwdLoose = calculateTune(awdCar, 'circuit', 5, 'purist', 'rally');
  assert.equal(pAwdStable.differential.centerBalancePct, 65);
  assert.equal(pAwdLoose.differential.centerBalancePct, 75);

  // 2. ForzaFire Mode AWD (-5 vs +5)
  const ffStable = calculateTune(awdCar, 'circuit', -5, 'forzafire');
  const ffLoose = calculateTune(awdCar, 'circuit', 5, 'forzafire');
  assert.ok(ffLoose.antiRollBars.frontArb < ffStable.antiRollBars.frontArb);
  assert.ok(ffLoose.antiRollBars.rearArb > ffStable.antiRollBars.rearArb);
  assert.ok(ffLoose.alignment.toeFrontDeg > ffStable.alignment.toeFrontDeg);
  assert.ok(ffLoose.springs.frontSpringKgf < ffStable.springs.frontSpringKgf);
  assert.ok(ffLoose.springs.rearSpringKgf > ffStable.springs.rearSpringKgf);
  assert.ok(ffLoose.damping.reboundFront < ffStable.damping.reboundFront);
  assert.ok(ffLoose.damping.reboundRear > ffStable.damping.reboundRear);
  assert.ok(ffLoose.aero.rearAeroKg < ffStable.aero.rearAeroKg);
  assert.equal(ffStable.braking.balanceFrontPct, 52);
  assert.equal(ffLoose.braking.balanceFrontPct, 48);
  assert.ok(ffLoose.differential.rearDecelPct < ffStable.differential.rearDecelPct);
  assert.equal(ffStable.differential.centerBalancePct, 65);
  assert.equal(ffLoose.differential.centerBalancePct, 80);
});

test('All 4 Official DLC Packs (Time Attack Car Pack, Italian Passion Car Pack, Welcome Pack, Car Pass) are present, tagged, and Car Pass HTML parser works', () => {
  const timeAttackCars = INITIAL_CARS.filter((c) => c.dlcPack === 'Time Attack Car Pack');
  const italianPassionCars = INITIAL_CARS.filter((c) => c.dlcPack === 'Italian Passion Car Pack');
  const welcomePackCars = INITIAL_CARS.filter((c) => c.dlcPack === 'Welcome Pack');
  const carPassCars = INITIAL_CARS.filter((c) => c.dlcPack === 'Car Pass');

  // 1. Time Attack Car Pack (8 cars including 2001 Honda #33 Integra WTAC)
  assert.equal(timeAttackCars.length, 8);
  for (const expectedName of TIME_ATTACK_CAR_PACK_CARS) {
    assert.ok(
      timeAttackCars.some((c) => c.name === expectedName),
      `Missing Time Attack Car Pack car: ${expectedName}`
    );
  }
  const integra33 = timeAttackCars.find((c) => c.name === 'Honda #33 Integra WTAC');
  assert.ok(integra33);
  assert.equal(integra33.year, 2001);
  assert.equal(integra33.weightKg, 940);
  assert.equal(integra33.powerHp, 551);

  // 2. Italian Passion Car Pack (4 cars)
  assert.equal(italianPassionCars.length, 4);
  for (const expectedName of ITALIAN_PASSION_CAR_PACK_CARS) {
    assert.ok(
      italianPassionCars.some((c) => c.name === expectedName),
      `Missing Italian Passion Car Pack car: ${expectedName}`
    );
  }

  // 3. Welcome Pack (5 cars)
  assert.equal(welcomePackCars.length, 5);
  for (const expectedName of WELCOME_PACK_CARS) {
    assert.ok(
      welcomePackCars.some((c) => c.name === expectedName),
      `Missing Welcome Pack car: ${expectedName}`
    );
  }

  // 4. Car Pass (24+ cars + dynamic HTML table parser)
  assert.ok(carPassCars.length >= 24);
  const sampleCarPassHtml = `
    <table>
      <tr><th>Image</th><th>Year</th><th>Car</th><th>Release Date</th></tr>
      <tr>
        <td><a href="https://static.wikia.nocookie.net/forzamotorsport/images/2/2e/FH6_Alfa_Romeo_Autodelta_Tipo_332_Daytona.png/revision/latest"></a></td>
        <td>1968</td>
        <td><a href="/wiki/Alfa_Romeo_Autodelta_Tipo_33/2_Daytona" title="Alfa Romeo Autodelta Tipo 33/2 Daytona">Alfa Romeo Autodelta Tipo 33/2 Daytona</a></td>
        <td>August 27, 2026</td>
      </tr>
    </table>
  `;
  const parsedCarPass = parseCarPassWikiHtml(sampleCarPassHtml);
  assert.equal(parsedCarPass.length, 1);
  assert.equal(parsedCarPass[0].year, 1968);
  assert.equal(parsedCarPass[0].name, 'Alfa Romeo Autodelta Tipo 33/2 Daytona');
  assert.equal(parsedCarPass[0].releaseDate, 'August 27, 2026');
  assert.equal(parsedCarPass[0].carPassDate, '2026-08-27');
  assert.equal(parsedCarPass[0].carPassWeek, 15); // Stamped with Week 15 per official schedule
});

test('R Class PI badge color uses official Forza Magenta / Hot Pink (#D81B60) across applet and avoids emerald', () => {
  const rBadgeStyle = getPIBadgeColor('R');
  assert.ok(
    rBadgeStyle.includes('#D81B60') || rBadgeStyle.includes('pink'),
    `R Class badge must use Magenta / Hot Pink styling, got: ${rBadgeStyle}`
  );
  assert.ok(
    !rBadgeStyle.includes('emerald'),
    `R Class badge must NOT use emerald (which is for X Class), got: ${rBadgeStyle}`
  );

  // Check all other official classes remain accurate
  assert.ok(getPIBadgeColor('D').includes('38BDF8') || getPIBadgeColor('D').includes('cyan') || getPIBadgeColor('D').includes('sky'));
  assert.ok(getPIBadgeColor('C').includes('FACC15') || getPIBadgeColor('C').includes('amber'));
  assert.ok(getPIBadgeColor('B').includes('F97316') || getPIBadgeColor('B').includes('orange'));
  assert.ok(getPIBadgeColor('A').includes('EF4444') || getPIBadgeColor('A').includes('red'));
  assert.ok(getPIBadgeColor('S1').includes('8B5CF6') || getPIBadgeColor('S1').includes('purple'));
  assert.ok(getPIBadgeColor('S2').includes('2563EB') || getPIBadgeColor('S2').includes('blue'));
});

test('All 28 revealed Car Pass vehicles have exact release dates (YYYY-MM-DD), labels, and week numbers (1 to 28)', () => {
  const carPassCars = INITIAL_CARS.filter(
    (c) => c.dlcPack === 'Car Pass' || /Car Pass/i.test(c.obtain)
  );
  assert.equal(carPassCars.length, 28, `Expected 28 Car Pass cars, got ${carPassCars.length}`);

  for (let week = 1; week <= 28; week++) {
    const carForWeek = carPassCars.find((c) => c.carPassWeek === week);
    assert.ok(carForWeek, `Missing Car Pass vehicle for Week #${week}`);
    assert.ok(carForWeek.carPassDate, `Missing carPassDate for Week #${week} (${carForWeek.name})`);
    assert.ok(
      /^\d{4}-\d{2}-\d{2}$/.test(carForWeek.carPassDate),
      `Invalid ISO date for Week #${week}: ${carForWeek.carPassDate}`
    );
    assert.ok(carForWeek.carPassDateLabel, `Missing carPassDateLabel for Week #${week}`);
  }

  // Verify first and last drops specifically
  const week1 = carPassCars.find((c) => c.carPassWeek === 1);
  assert.ok(week1);
  assert.equal(week1.name, 'Nissan #12 Skyline GT-R (BNR32 Gr.A) JTC');
  assert.equal(week1.year, 1990);
  assert.equal(week1.carPassDate, '2026-05-19');
  assert.equal(week1.carPassDateLabel, 'May 19, 2026');

  const week2 = carPassCars.find((c) => c.carPassWeek === 2);
  assert.ok(week2);
  assert.equal(week2.name, 'Koenigsegg Gemera');
  assert.equal(week2.year, 2024);
  assert.equal(week2.carPassDate, '2026-05-28');

  const week24 = carPassCars.find((c) => c.carPassWeek === 24);
  assert.ok(week24);
  assert.equal(week24.name, 'Mercedes-AMG GT 63 4MATIC+');
  assert.equal(week24.year, 2024);
  assert.equal(week24.carPassDate, '2026-10-29');

  // Verify the 4 newly added November 2026 Car Pass drops have exact verified PI, stats, Car Pass badge numbers, and CDN-safe image config
  const mustangGtd = carPassCars.find((c) => c.name === 'Ford Mustang GTD');
  assert.ok(mustangGtd, '2025 Ford Mustang GTD must exist in Car Pass');
  assert.equal(mustangGtd.year, 2025);
  assert.equal(mustangGtd.pi, 'S1 781');
  assert.equal(mustangGtd.piClass, 'S1');
  assert.equal(mustangGtd.drivetrain, 'RWD');
  assert.equal(mustangGtd.engine, '5.2L Supercharged V8');
  assert.equal(mustangGtd.powerHp, 815);
  assert.equal(mustangGtd.torqueNm, 900);
  assert.equal(mustangGtd.weightKg, 1850);
  assert.equal(mustangGtd.frontWeightPct, 50);
  assert.equal(mustangGtd.topSpeedKmh, 325.0);
  assert.equal(mustangGtd.carPassBadgeNumber, 9);
  assert.equal(mustangGtd.carPassDate, '2026-11-04');
  assert.equal(mustangGtd.carPassDateLabel, 'November 4, 2026');
  assert.equal(
    mustangGtd.imageUrl,
    'https://static.wikia.nocookie.net/forzamotorsport/images/8/89/FH6_Ford_Mustang_GTD.png/revision/latest/scale-to-width-down/600?cb=20261102184634'
  );

  const vwBuzz = carPassCars.find((c) => c.name === 'Volkswagen Electric Buzz');
  assert.ok(vwBuzz, '2025 Volkswagen Electric Buzz must exist in Car Pass');
  assert.equal(vwBuzz.year, 2025);
  assert.equal(vwBuzz.pi, 'C 420');
  assert.equal(vwBuzz.piClass, 'C');
  assert.equal(vwBuzz.drivetrain, 'RWD');
  assert.equal(vwBuzz.engine, 'Electric Motor');
  assert.equal(vwBuzz.powerHp, 282);
  assert.equal(vwBuzz.torqueNm, 560);
  assert.equal(vwBuzz.weightKg, 2450);
  assert.equal(vwBuzz.frontWeightPct, 48);
  assert.equal(vwBuzz.topSpeedKmh, 160.0);
  assert.equal(vwBuzz.carPassBadgeNumber, 28);
  assert.equal(vwBuzz.carPassDate, '2026-11-11');
  assert.equal(vwBuzz.carPassDateLabel, 'November 11, 2026');
  assert.equal(vwBuzz.imageUrl, undefined);
  assert.equal(vwBuzz.wikiVerified, false);

  const nissan240rs = carPassCars.find((c) => c.name === 'Nissan 240RS');
  assert.ok(nissan240rs, '1983 Nissan 240RS must exist in Car Pass');
  assert.equal(nissan240rs.year, 1983);
  assert.equal(nissan240rs.pi, 'B 454');
  assert.equal(nissan240rs.piClass, 'B');
  assert.equal(nissan240rs.drivetrain, 'RWD');
  assert.equal(nissan240rs.engine, '2.4L Naturally-Aspirated I4 (FJ24)');
  assert.equal(nissan240rs.powerHp, 240);
  assert.equal(nissan240rs.torqueNm, 235);
  assert.equal(nissan240rs.weightKg, 970);
  assert.equal(nissan240rs.frontWeightPct, 53);
  assert.equal(nissan240rs.topSpeedKmh, 225.0);
  assert.equal(nissan240rs.carPassBadgeNumber, 18);
  assert.equal(nissan240rs.carPassDate, '2026-11-18');
  assert.equal(nissan240rs.carPassDateLabel, 'November 18, 2026');
  assert.equal(nissan240rs.imageUrl, undefined);
  assert.equal(nissan240rs.wikiVerified, false);

  const macanGts = carPassCars.find((c) => c.name === 'Porsche Macan GTS');
  assert.ok(macanGts, '2025 Porsche Macan GTS must exist in Car Pass');
  assert.equal(macanGts.year, 2025);
  assert.equal(macanGts.pi, 'A 647');
  assert.equal(macanGts.piClass, 'A');
  assert.equal(macanGts.drivetrain, 'AWD');
  assert.equal(macanGts.engine, '2.9L Twin-Turbo V6');
  assert.equal(macanGts.powerHp, 434);
  assert.equal(macanGts.torqueNm, 550);
  assert.equal(macanGts.weightKg, 1995);
  assert.equal(macanGts.frontWeightPct, 54);
  assert.equal(macanGts.topSpeedKmh, 272.0);
  assert.equal(macanGts.carPassBadgeNumber, 24);
  assert.equal(macanGts.carPassDate, '2026-11-25');
  assert.equal(macanGts.carPassDateLabel, 'November 25, 2026');
  assert.equal(macanGts.imageUrl, undefined);
  assert.equal(macanGts.wikiVerified, false);
});

test('normalizeCarPassDate converts various date strings to ISO YYYY-MM-DD and labels', () => {
  const r1 = normalizeCarPassDate('May 19, 2026');
  assert.equal(r1.date, '2026-05-19');
  assert.equal(r1.label, 'May 19, 2026');

  const r2 = normalizeCarPassDate('2026-10-29');
  assert.equal(r2.date, '2026-10-29');

  const r3 = normalizeCarPassDate('');
  assert.deepEqual(r3, {});

  // Human-readable Wiki dates must stay on the same calendar day regardless
  // of the computer's timezone (not shift to the previous UTC date).
  const r4 = normalizeCarPassDate('August 27, 2026');
  assert.equal(r4.date, '2026-08-27');
  assert.equal(r4.label, 'August 27, 2026');

  const r5 = normalizeCarPassDate('27 August 2026');
  assert.equal(r5.date, '2026-08-27');
  assert.equal(r5.label, 'August 27, 2026');
});

import { FH6_CLASS_COLORS } from '../components/ForzaPiBadge';

test('FH6_CLASS_COLORS contains exact hex codes for split PI badge', () => {
  assert.equal(FH6_CLASS_COLORS.D.bg, 'bg-[#2B9FD9]');
  assert.equal(FH6_CLASS_COLORS.C.bg, 'bg-[#E5A910]');
  assert.equal(FH6_CLASS_COLORS.B.bg, 'bg-[#E86510]');
  assert.equal(FH6_CLASS_COLORS.A.bg, 'bg-[#D92027]');
  assert.equal(FH6_CLASS_COLORS.S1.bg, 'bg-[#7C3AED]');
  assert.equal(FH6_CLASS_COLORS.S2.bg, 'bg-[#1D4ED8]');
  assert.equal(FH6_CLASS_COLORS.R.bg, 'bg-[#D81B60]');
  assert.equal(FH6_CLASS_COLORS.X.bg, 'bg-[#10B981]');
});

test('resolveCarDLCPack correctly tags VIP Membership exclusive Forza Edition cars', () => {
  for (const carName of VIP_MEMBERSHIP_CARS) {
    const pack = resolveCarDLCPack({ name: carName });
    assert.equal(pack, 'VIP Membership', `Expected ${carName} to resolve to VIP Membership`);
  }
});

test('parseWikiConversionsSection extracts ONLY exact availableEngines, availableDrivetrains, and availableAspirations from Forza Wiki without appending generic fallback engines', async () => {
  const { parseWikiConversionsSection } = await import('../services/forzaWikiApi');

  const sampleWikitext = `
==Conversions==
{{CarConversions|eng
|fh5 = 5.2L V10, 6.2L V8, Racing 7.2L V8
|fh6 = 6.0L V12 Racing<br>1.6L V6-T
}}
{{CarConversions|drive
|fh6 = AWD
}}
{{CarConversions|asp
|fh6 = Twin Turbo, Centrifugal Supercharger, Positive-Displacement Supercharger
}}
`;
  const parsedFromWikitext = parseWikiConversionsSection('', sampleWikitext);
  assert.deepEqual(parsedFromWikitext.availableEngines, [
    'Stock Engine',
    '6.0L V12 Racing',
    '1.6L V6-T',
  ]);
  // Must NEVER append generic fallback engines like '2.0L F4 Turbo Rally' or '3.2L I6'
  assert.ok(!parsedFromWikitext.availableEngines.includes('2.0L F4 Turbo Rally'));
  assert.ok(!parsedFromWikitext.availableEngines.includes('3.2L I6'));

  assert.deepEqual(parsedFromWikitext.availableDrivetrains, ['Stock', 'AWD']);
  assert.deepEqual(parsedFromWikitext.availableAspirations, [
    'Stock Aspiration',
    'Twin Turbo',
    'Centrifugal Supercharger',
    'Positive-Displacement Supercharger',
  ]);
  // Must NOT include 'Race Turbo' or 'Anti-Lag' inside Aspiration Conversions!
  assert.ok(!parsedFromWikitext.availableAspirations.some((a) => /Race|Anti-Lag/i.test(a)));
});

test('Strict Per-Car Engine Swaps & Per-Engine Aspiration Rules match official FH6 architecture (AMG GT Black Series vs C 63 AMG Black Series)', async () => {
  const {
    resolveEngineAspirationOptions,
    resolveActiveAspirationCategory,
    computeConfiguredCar,
    DEFAULT_INSTALLED_BUILD_CONFIG,
  } = await import('./tuningCalculations');

  // 1. 2021 Mercedes-AMG GT Black Series ONLY has 6.0L V12 Racing and 1.6L V6-T
  const gtBs = INITIAL_CARS.find((c) => c.name === 'Mercedes-AMG GT Black Series');
  assert.ok(gtBs, 'Mercedes-AMG GT Black Series must exist');
  assert.deepEqual(gtBs.availableEngines, ['Stock Engine', '6.0L V12 Racing', '1.6L V6-T']);
  assert.ok(!gtBs.availableEngines?.includes('2.0L F4 Turbo Rally'));
  assert.ok(!gtBs.availableEngines?.includes('3.2L I6'));

  // Stock 4.0L Twin-Turbo V8 (M178) on AMG GT Black Series has no aspiration conversion -> locks 3. ASPIRATION SWAP
  const gtBsStockAsp = resolveEngineAspirationOptions(gtBs, 'Stock Engine');
  assert.equal(gtBsStockAsp.isLocked, true);
  assert.equal(gtBsStockAsp.lockedLabel, 'Factory Twin-Turbo / Turbo (No Conversion)');
  assert.equal(resolveActiveAspirationCategory(gtBs, 'Stock Engine', 'stock'), 'turbo');

  // Swapping to 1.6L V6-T also locks 3. ASPIRATION SWAP to Factory Twin-Turbo / Turbo (No Conversion)
  const gtBsV6TAsp = resolveEngineAspirationOptions(gtBs, '1.6L V6-T');
  assert.equal(gtBsV6TAsp.isLocked, true);
  assert.equal(gtBsV6TAsp.lockedLabel, 'Factory Twin-Turbo / Turbo (No Conversion)');
  assert.equal(resolveActiveAspirationCategory(gtBs, '1.6L V6-T', 'stock'), 'turbo');

  // Swapping to Naturally Aspirated 6.0L V12 Racing unlocks valid Aspiration Conversions (Stock NA, Twin Turbo per forza.net/fh6engines)
  const gtBsV12Asp = resolveEngineAspirationOptions(gtBs, '6.0L V12 Racing');
  assert.equal(gtBsV12Asp.isLocked, false);
  const v12Ids = gtBsV12Asp.options.map((o) => o.id);
  assert.deepEqual(v12Ids, ['stock', 'twin-turbo']);
  assert.equal(resolveActiveAspirationCategory(gtBs, '6.0L V12 Racing', 'stock'), 'na');
  assert.equal(resolveActiveAspirationCategory(gtBs, '6.0L V12 Racing', 'twin-turbo'), 'turbo');

  // 2. 2012 Mercedes-Benz C 63 AMG Coupé Black Series ONLY has 6.2L V8, 5.2L V10, 6.0L V12 Racing
  const c63Bs = INITIAL_CARS.find(
    (c) => c.name === 'Mercedes-Benz C 63 AMG Coupé Black Series' && c.year === 2012
  )!;
  assert.deepEqual(c63Bs.availableEngines, [
    'Stock Engine',
    '6.2L V8',
    '5.2L V10',
    '6.0L V12 Racing',
  ]);
  const c63StockAsp = resolveEngineAspirationOptions(c63Bs, 'Stock Engine');
  assert.equal(c63StockAsp.isLocked, false);
  assert.equal(resolveActiveAspirationCategory(c63Bs, 'Stock Engine', 'stock'), 'na');

  // Slot 4 Induction / Manifold upgrades dynamically adjust HP and weight
  // Case A (NA): Race Intake Manifold & Throttle Body (+11% HP, -6 kg)
  const c63RaceManifold = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    inductionUpgrade: 'race-manifold',
  });
  assert.equal(c63RaceManifold.breakdown.activeAspirationCategory, 'na');
  assert.equal(c63RaceManifold.breakdown.inductionDeltaKg, -6);
  assert.equal(c63RaceManifold.configuredCar.powerHp, Math.round(510 * 1.11));

  // Case B (Turbo): Race Turbo on high-output exotic (>=400 hp) uses diminishing returns (+10% HP, -3 kg)
  const gtBsRaceTurbo = computeConfiguredCar(gtBs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    inductionUpgrade: 'race-turbo',
  });
  assert.equal(gtBsRaceTurbo.breakdown.activeAspirationCategory, 'turbo');
  assert.equal(gtBsRaceTurbo.breakdown.inductionDeltaKg, -3);
  assert.equal(gtBsRaceTurbo.configuredCar.powerHp, Math.round(gtBs.powerHp * 1.10));

  // Case C (Supercharged): Centrifugal SC (+28.5% on >=400 hp) + Race Supercharger (+8% on >=400 hp, -3 kg)
  const c63CentriRaceSc = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
    inductionUpgrade: 'race-supercharger',
  });
  assert.equal(c63CentriRaceSc.breakdown.activeAspirationCategory, 'supercharged');
  assert.equal(c63CentriRaceSc.breakdown.inductionDeltaKg, -3);
  assert.equal(c63CentriRaceSc.configuredCar.powerHp, Math.round(510 * (1.285 + 0.08)));

  // Verify getUpgradeRules dynamically reflects NA vs Turbo vs Centrifugal SC
  const naRules = getUpgradeRules(c63Bs, 'S1', 'circuit', 'forzafire', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'stock',
  });
  assert.ok(
    naRules[4].recommendation.includes('Race Intake Manifold / Throttle Body'),
    'NA build must highlight Step 3: Race Intake Manifold / Throttle Body'
  );

  const turboRules = getUpgradeRules(gtBs, 'S1', 'circuit', 'forzafire', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'stock',
  });
  assert.ok(
    turboRules[4].recommendation.includes('Race Turbo') &&
      turboRules[4].recommendation.includes('SKIP Anti-Lag'),
    'Turbo build must highlight Race Turbo (skip Anti-Lag to save 8–12 PI)'
  );

  const centriRules = getUpgradeRules(c63Bs, 'S1', 'circuit', 'forzafire', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
  });
  assert.ok(
    centriRules[4].recommendation.includes('Race Supercharger + Race Camshafts'),
    'Centrifugal SC build must highlight Race Supercharger + Camshafts'
  );
});

test('computeConfiguredCar calculates exact AWD Swap weight delta (+74 kg on 2012 C 63 AMG Black Series, +68 kg on 2017 AMG GT R), Centrifugal SC (+18 kg, +1% F), and Weight Reduction tiers', async () => {
  const { computeConfiguredCar, DEFAULT_INSTALLED_BUILD_CONFIG } = await import(
    './tuningCalculations'
  );

  const c63Bs = INITIAL_CARS.find(
    (c) => c.name === 'Mercedes-Benz C 63 AMG Coupé Black Series' && c.year === 2012
  );
  assert.ok(c63Bs, '1991 Toyota Sera must exist');
  assert.equal(c63Bs.weightKg, 1710);
  assert.equal(c63Bs.frontWeightPct, 54);
  assert.equal(c63Bs.drivetrain, 'RWD');

  // 1. RWD -> AWD Swap on 2012 C 63 AMG Black Series: Math.round(1710 * 0.0433) = +74 kg, +2% F
  const c63Awd = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    drivetrainSwap: 'AWD',
  });
  assert.equal(c63Awd.breakdown.drivetrainDeltaKg, 74);
  assert.equal(c63Awd.configuredCar.weightKg, 1784);
  assert.equal(c63Awd.configuredCar.frontWeightPct, 56);
  assert.equal(c63Awd.configuredCar.drivetrain, 'AWD');

  // 2. RWD -> AWD Swap on 2017 Mercedes-AMG GT R (1570 kg): Math.round(1570 * 0.0433) = +68 kg, +2% F
  const amgGtr = INITIAL_CARS.find((c) => c.name === 'Mercedes-AMG GT R' && c.year === 2017);
  assert.ok(amgGtr, '2017 Mercedes-AMG GT R must exist');
  assert.equal(amgGtr.weightKg, 1570);
  const gtrAwd = computeConfiguredCar(amgGtr, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    drivetrainSwap: 'AWD',
  });
  assert.equal(gtrAwd.breakdown.drivetrainDeltaKg, 68);
  assert.equal(gtrAwd.configuredCar.weightKg, 1638);
  assert.equal(gtrAwd.configuredCar.frontWeightPct, 49);

  // 3. 5.2L V10 Engine Swap (+20 kg per forza.net/fh6engines) + Centrifugal Supercharger (+18 kg, +1% F) + Race Weight Reduction (-17%)
  const c63V10CentriRace = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '5.2L V10',
    aspirationSwap: 'centrifugal',
    weightReduction: 'race',
  });
  assert.equal(c63V10CentriRace.breakdown.engineDeltaKg, 20);
  assert.equal(c63V10CentriRace.breakdown.aspirationDeltaKg, 18);
  assert.ok(c63V10CentriRace.breakdown.weightReductionDeltaKg < -280);
  // Front weight balance with 5.2L V10 (+1% F), Centri SC (+1% F), and Race weight reduction (-2% shift)
  assert.equal(c63V10CentriRace.configuredCar.frontWeightPct, 54);
});

test('calculateTune immediately switches to 5-slider AWD Diff, AWD ARBs (12.0–15.0 / 65.0), and AWD Aero (0.40–0.45) when AWD Swap is selected, and applies Touge / Tame Tail-Happy RWD settings (62% Accel / 15% Decel, 18.0/38.0 ARBs, -0.2° Rear Toe)', async () => {
  const { DEFAULT_INSTALLED_BUILD_CONFIG } = await import('./tuningCalculations');

  const c63Bs = INITIAL_CARS.find(
    (c) => c.name === 'Mercedes-Benz C 63 AMG Coupé Black Series' && c.year === 2012
  )!;

  // 1. AWD Swap on originally RWD car
  const awdSwappedTune = calculateTune(c63Bs, 'circuit', 0, 'purist', 'rally', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    drivetrainSwap: 'AWD',
  });
  assert.ok(typeof awdSwappedTune.differential.frontAccelPct === 'number');
  assert.ok(typeof awdSwappedTune.differential.frontDecelPct === 'number');
  assert.ok(typeof awdSwappedTune.differential.centerBalancePct === 'number');
  assert.ok(
    awdSwappedTune.differential.centerBalancePct >= 70 &&
      awdSwappedTune.differential.centerBalancePct <= 75
  );
  assert.ok(
    awdSwappedTune.antiRollBars.frontArb >= 12.0 && awdSwappedTune.antiRollBars.frontArb <= 15.0
  );
  assert.equal(awdSwappedTune.antiRollBars.rearArb, 65.0);
  assert.ok(awdSwappedTune.aero.aeroBalanceTarget.includes('0.4'));

  // 2. Centrifugal Supercharger tightens Gears 2-6 compared to stock aspiration
  const stockGearingTune = calculateTune(c63Bs, 'circuit', 0, 'purist', 'rally', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'stock',
  });
  const centriGearingTune = calculateTune(c63Bs, 'circuit', 0, 'purist', 'rally', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
  });
  // Gear 2-6 spread is tighter on Centrifugal Supercharger to keep RPM > 5,500
  const stockSpread = stockGearingTune.gearing.gears[1] - stockGearingTune.gearing.gears[5];
  const centriSpread = centriGearingTune.gearing.gears[1] - centriGearingTune.gearing.gears[5];
  assert.ok(centriSpread < stockSpread, 'Centrifugal Supercharger must tighten Gears 2-6 spacing');

  // 3. Touge / Technical Street RWD or "Tame Tail-Happy RWD" toggle sets Diff 62% Accel / 15% Decel, ARBs 18.0 F / 38.0 R, Rear Toe -0.2°
  const tougeRwdTune = calculateTune(c63Bs, 'touge', 0, 'purist', 'rally', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
  });
  assert.equal(tougeRwdTune.differential.rearAccelPct, 62);
  assert.equal(tougeRwdTune.differential.rearDecelPct, 15);
  assert.equal(tougeRwdTune.antiRollBars.frontArb, 18.0);
  assert.equal(tougeRwdTune.antiRollBars.rearArb, 38.0);
  assert.equal(tougeRwdTune.alignment.toeRearDeg, -0.2);

  // Also verify 1-click "Tame Tail-Happy RWD" toggle on Circuit discipline
  const tamedCircuitTune = calculateTune(c63Bs, 'circuit', 0, 'purist', 'rally', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
    tameTailHappyRwd: true,
  });
  assert.equal(tamedCircuitTune.differential.rearAccelPct, 62);
  assert.equal(tamedCircuitTune.differential.rearDecelPct, 15);
  assert.equal(tamedCircuitTune.antiRollBars.frontArb, 18.0);
  assert.equal(tamedCircuitTune.antiRollBars.rearArb, 38.0);
  assert.equal(tamedCircuitTune.alignment.toeRearDeg, -0.2);
});

test('extractManufacturer extracts exact single-word and multi-word manufacturer names and brand counts across all 658 cars', async () => {
  const { extractManufacturer } = await import('../data/cars');

  assert.equal(extractManufacturer('Alfa Romeo Giulia Quadrifoglio'), 'Alfa Romeo');
  assert.equal(extractManufacturer('Aston Martin Valkyrie'), 'Aston Martin');
  assert.equal(extractManufacturer('Austin-Healey 3000 MkIII'), 'Austin-Healey');
  assert.equal(extractManufacturer('Can-Am Maverick X RS Turbo R'), 'Can-Am');
  assert.equal(extractManufacturer('Casey Currie Motorsports #4402 Ultra 4 Trophy Jeep'), 'Casey Currie Motorsports');
  assert.equal(extractManufacturer('De Tomaso Pantera GT5'), 'De Tomaso');
  assert.equal(extractManufacturer('DeBerti Ford Super Duty F-250 Lariat Transformer'), 'DeBerti');
  assert.equal(extractManufacturer('Formula Drift #64 Forsberg Racing Nissan Z'), 'Formula Drift');
  assert.equal(extractManufacturer('Gordon Murray Automotive T.50'), 'Gordon Murray Automotive');
  assert.equal(extractManufacturer('Land Rover Defender 110 X'), 'Land Rover');
  assert.equal(extractManufacturer('Mercedes-AMG GT 63 4MATIC+'), 'Mercedes-AMG');
  assert.equal(extractManufacturer('Mercedes-Benz C 63 AMG Coupé Black Series'), 'Mercedes-Benz');
  assert.equal(extractManufacturer('RJ Anderson #37 Polaris RZR-Rockstar Energy Pro 2 Truck'), 'RJ Anderson');
  assert.equal(extractManufacturer('SIERRA Cars RX3'), 'SIERRA Cars');

  const counts = new Map<string, number>();
  for (const car of INITIAL_CARS) {
    assert.ok(car.make && car.make.length > 0, `Missing make for ${car.name}`);
    assert.equal(car.make, extractManufacturer(car.name));
    counts.set(car.make, (counts.get(car.make) || 0) + 1);
  }

  assert.equal(counts.get('Ferrari'), 38);
  assert.equal(counts.get('Porsche'), 34);
  assert.equal(counts.get('Mercedes-AMG'), 11);
  assert.equal(counts.get('Mercedes-Benz'), 13);
  assert.equal(counts.get('Nissan'), 42);
});

test('Top Speed Telemetry: exact Wiki stockTopSpeedKmh (310.4 km/h, 352.9 km/h) and distinct Purist Est. vs Full Meta Est. top speeds & Final Drive', async () => {
  const { parseForzaWikiContent } = await import('../services/forzaWikiApi');
  const { calculateTopSpeedTelemetry, DEFAULT_INSTALLED_BUILD_CONFIG } = await import('./tuningCalculations');

  // 1. Exact decimal extraction from Forza Wiki Statistics HTML
  const sampleGtrWikiHtml = `
    <aside class="portable-infobox">
      <section class="pi-group"><h2 class="pi-header">Engine</h2>
        <div class="pi-item"><div class="pi-data-value">4.0L Twin-Turbocharged V8<br>577 bhp (430 kW)<br>516 lb⋅ft (700 N⋅m)</div></div>
      </section>
      <section class="pi-group"><h2 class="pi-header">Weight</h2>
        <div class="pi-item"><div class="pi-data-value">3,461 lbs (1,570 kg)<br>47% F / 53% R</div></div>
      </section>
    </aside>
    <h2>Statistics</h2>
    <ul>
      <li>Speed: Top Speed: 192.9 mph (310.4 km/h)</li>
    </ul>
  `;
  const parsedGtr = parseForzaWikiContent(sampleGtrWikiHtml, '', 'Mercedes-AMG GT R', 7.7, 6.4);
  assert.ok(parsedGtr);
  assert.equal(parsedGtr.topSpeedKmh, 310.4);
  assert.equal(parsedGtr.stockTopSpeedKmh, 310.4);

  // 2. Verify 2017 Mercedes-AMG GT R & 2018 Ferrari FXX-K Evo 'Welcome Pack' in INITIAL_CARS preserve exact decimals
  const gtr = INITIAL_CARS.find((c) => c.name === 'Mercedes-AMG GT R' && c.year === 2017)!;
  const fxxk = INITIAL_CARS.find((c) => c.name === "Ferrari FXX-K Evo 'Welcome Pack'")!;
  assert.equal(gtr.stockTopSpeedKmh, 310.4);
  assert.equal(fxxk.stockTopSpeedKmh, 352.9);

  // 3. Verify distinct Stock (310.4), Purist Est. (340.0), and Full Meta Est. (354.0) on 2017 Mercedes-AMG GT R (Road Circuit)
  const gtrPuristCircuit = calculateTune(gtr, 'circuit', 0, 'purist', 'slick', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrMetaCircuit = calculateTune(gtr, 'circuit', 0, 'forzafire', undefined, DEFAULT_INSTALLED_BUILD_CONFIG);

  assert.equal(gtrPuristCircuit.gearing.stockTopSpeedKmh, 310.4);
  assert.equal(gtrPuristCircuit.gearing.puristTopSpeedKmh, 340.0);
  assert.equal(gtrPuristCircuit.gearing.metaTopSpeedKmh, 354.0);
  assert.equal(gtrPuristCircuit.gearing.estimatedTopSpeedKmh, 340.0);
  assert.equal(gtrMetaCircuit.gearing.estimatedTopSpeedKmh, 354.0);
  assert.notEqual(
    gtrPuristCircuit.gearing.finalDrive,
    gtrMetaCircuit.gearing.finalDrive,
    'Purist and Full Meta modes must dynamically scale Final Drive for their respective top speeds'
  );

  // 4. Purist Est. Top Speed boosts +6 km/h with Centrifugal Supercharger or Race Turbo, and adjusts by discipline
  const gtrPuristRaceTurbo = calculateTopSpeedTelemetry(gtr, 'circuit', {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    inductionUpgrade: 'race-turbo',
  });
  assert.equal(gtrPuristRaceTurbo.puristTopSpeedKmh, 346.0);

  const gtrPuristStreet = calculateTopSpeedTelemetry(gtr, 'street', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrPuristTouge = calculateTopSpeedTelemetry(gtr, 'touge', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrPuristRally = calculateTopSpeedTelemetry(gtr, 'rally', DEFAULT_INSTALLED_BUILD_CONFIG);
  assert.equal(gtrPuristStreet.puristTopSpeedKmh, 344.0); // +4 km/h
  assert.equal(gtrPuristTouge.puristTopSpeedKmh, 334.0); // -6 km/h
  assert.equal(gtrPuristRally.puristTopSpeedKmh, 318.0); // -22 km/h

  // 5. Full Meta Est. Top Speed increases when Engine Swap + Forced Induction are added, and scales across disciplines
  const gtrV12Meta = calculateTune(gtr, 'circuit', 0, 'forzafire', undefined, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '6.0L V12 Racing',
    aspirationSwap: 'twin-turbo',
    inductionUpgrade: 'race-turbo',
  });
  assert.ok(
    gtrV12Meta.gearing.metaTopSpeedKmh >= 370,
    `Swapping 6.0L V12 Racing + Twin Turbo + Race Turbo must boost Full Meta top speed by +15..+25 km/h (got ${gtrV12Meta.gearing.metaTopSpeedKmh})`
  );
  assert.ok(
    gtrV12Meta.gearing.finalDrive < gtrMetaCircuit.gearing.finalDrive,
    'Higher Full Meta top speed must use a taller (lower numerical) Final Drive ratio'
  );

  const gtrMetaStreet = calculateTopSpeedTelemetry(gtr, 'street', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrMetaTouge = calculateTopSpeedTelemetry(gtr, 'touge', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrMetaRally = calculateTopSpeedTelemetry(gtr, 'rally', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrMetaOffroad = calculateTopSpeedTelemetry(gtr, 'offroad', DEFAULT_INSTALLED_BUILD_CONFIG);
  const gtrMetaDrag = calculateTopSpeedTelemetry(gtr, 'drag', DEFAULT_INSTALLED_BUILD_CONFIG);

  assert.equal(gtrMetaStreet.metaTopSpeedKmh, 374.0); // +20 vs Road Circuit (-8 -> +12)
  assert.equal(gtrMetaTouge.metaTopSpeedKmh, 348.0); // -14 discipline delta
  assert.equal(gtrMetaRally.metaTopSpeedKmh, 334.0); // -28 discipline delta
  assert.equal(gtrMetaOffroad.metaTopSpeedKmh, 344.0); // -18 discipline delta
  assert.equal(gtrMetaDrag.metaTopSpeedKmh, 387.0); // +25 discipline delta
});

test('cleanOldStorageKeys purges obsolete versions (fh6_apex_cars_v1..v9, forza_wiki_) and protects user saved setups, with compact delta fallback on QuotaExceededError', async () => {
  const { cleanOldStorageKeys } = await import('../services/forzaWikiApi');
  const { saveCarsToStorage, STORAGE_KEY_CARS, STORAGE_KEY_TUNES } = await import('../App');

  // Create a mock localStorage implementation
  const store: Record<string, string> = {
    fh6_apex_cars_v1: JSON.stringify([{ id: 'old1' }]),
    fh6_apex_cars_v8: JSON.stringify([{ id: 'old8' }]),
    fh6_apex_cars_v9_strict_conversions: JSON.stringify([{ id: 'old9' }]),
    forza_wiki_specs_cache_v1: JSON.stringify({ old: true }),
    fh6_forza_wiki_specs_cache_v5: JSON.stringify({ old: true }),
    fh6_last_carpass_check: '1700000000',
    [STORAGE_KEY_CARS]: JSON.stringify([{ id: 'current_car' }]),
    [STORAGE_KEY_TUNES]: JSON.stringify([{ id: 'user_tune_1', tuneName: 'My S1 800 Grip Setup' }]),
  };

  const mockLocalStorage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, val: string) => {
      store[key] = val;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      for (const k of Object.keys(store)) delete store[k];
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
  };

  const originalWindow = (globalThis as any).window;
  (globalThis as any).window = { localStorage: mockLocalStorage };
  (globalThis as any).localStorage = mockLocalStorage;

  try {
    // 1. Verify cleanOldStorageKeys cleans old keys but preserves current cars, current tunes, and carpass timestamp
    cleanOldStorageKeys(STORAGE_KEY_CARS, STORAGE_KEY_TUNES);

    assert.equal(store['fh6_apex_cars_v1'], undefined);
    assert.equal(store['fh6_apex_cars_v8'], undefined);
    assert.equal(store['fh6_apex_cars_v9_strict_conversions'], undefined);
    assert.equal(store['forza_wiki_specs_cache_v1'], undefined);
    assert.equal(store['fh6_forza_wiki_specs_cache_v5'], undefined);

    // Current keys and user tunes MUST be intact!
    assert.ok(store[STORAGE_KEY_CARS], 'Current cars key must be preserved');
    assert.ok(store[STORAGE_KEY_TUNES], 'User saved tunes key must NEVER be deleted');
    assert.equal(store['fh6_last_carpass_check'], '1700000000');

    // 2. Test QuotaExceededError fallback in saveCarsToStorage
    let attempt = 0;
    mockLocalStorage.setItem = (key: string, val: string) => {
      attempt++;
      if (attempt === 1) {
        const quotaErr = new Error('QuotaExceededError');
        quotaErr.name = 'QuotaExceededError';
        (quotaErr as any).code = 22;
        throw quotaErr;
      }
      store[key] = val;
    };

    const sampleCars = INITIAL_CARS.slice(0, 3).map((c) => ({
      ...c,
      wikiVerified: true,
      imageUrl: 'https://example.com/test.png',
    }));

    saveCarsToStorage(sampleCars as any);

    // Verify fallback setItem stored the compact delta
    assert.ok(store[STORAGE_KEY_CARS]);
    const storedDeltas = JSON.parse(store[STORAGE_KEY_CARS]);
    assert.ok(Array.isArray(storedDeltas));
    assert.equal(storedDeltas.length, 3);
    assert.equal(storedDeltas[0].id, sampleCars[0].id);
    assert.equal(storedDeltas[0].weightKg, sampleCars[0].weightKg);
    assert.equal(storedDeltas[0].topSpeedKmh, sampleCars[0].topSpeedKmh);
    // Does NOT duplicate full car fields like sp, ha, ac, la, br, of, etc.
    assert.equal(storedDeltas[0].sp, undefined);
    assert.equal(storedDeltas[0].ha, undefined);
  } finally {
    if (originalWindow) {
      (globalThis as any).window = originalWindow;
      (globalThis as any).localStorage = originalWindow.localStorage;
    } else {
      delete (globalThis as any).window;
      delete (globalThis as any).localStorage;
    }
  }
});

test('parseForzaWikiContent and mergeWikiSpecsIntoCar extract real PI, Class, Ratings, Value, Rarity, and Country from dedicated car Wiki pages and replace A 700 / 309 km/h placeholders', async () => {
  const { mergeWikiSpecsIntoCar } = await import('../services/forzaWikiApi');
  const sampleWikitext = `
    {{CarInfobox
    | image = FH6_Ford_Mustang_GTD.png
    | country = [[United States]]
    | front = 51
    }}
    {{CarStats|fh6|7.8|7.2|7.4|6.8|8.5|4.6|781|unlock = auto|dlc = pass|price = 325,000|tier = r}}
  `;
  const sampleHtml = `
    <aside class="portable-infobox">
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Engine</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">5.2L Supercharged V8</div></div>
        <div class="pi-item pi-data"><div class="pi-data-value">815 bhp (608 kW), 664 lb⋅ft (900 N·m)</div></div>
      </section>
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Layout</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">Front-Engined, Rear-Wheel Drive</div></div>
        <div class="pi-item pi-data"><div class="pi-data-value">8-speed Transmission</div></div>
      </section>
      <section class="pi-item pi-group">
        <h2 class="pi-item pi-header">Weight</h2>
        <div class="pi-item pi-data"><div class="pi-data-value">4405 lbs (1998 kg)</div></div>
      </section>
    </aside>
    <table class="fh6">
      <tr><td><b>S1&#160;781</b></td><td>Top Speed: 201.9 mph (325.0 km/h)</td></tr>
    </table>
  `;

  const parsed = parseForzaWikiContent(sampleHtml, sampleWikitext, 'Ford Mustang GTD');
  assert.ok(parsed);
  assert.equal(parsed.pi, 'S1 781');
  assert.equal(parsed.piClass, 'S1');
  assert.equal(parsed.sp, 7.8);
  assert.equal(parsed.ha, 7.2);
  assert.equal(parsed.ac, 7.4);
  assert.equal(parsed.la, 6.8);
  assert.equal(parsed.br, 8.5);
  assert.equal(parsed.of, 4.6);
  assert.equal(parsed.value, '325,000 CR');
  assert.equal(parsed.rarity, 'RARE');
  assert.equal(parsed.country, 'United States');
  assert.equal(parsed.topSpeedKmh, 325.0);

  // Merge into a placeholder A 700 / 309 km/h Car Pass entry and verify placeholder values are replaced
  const placeholderCar = {
    ...INITIAL_CARS[0],
    pi: 'A 700',
    piClass: 'A' as const,
    value: '250,000 CR',
    country: 'International',
    topSpeedKmh: 309.0,
    stockTopSpeedKmh: 309.0,
  };
  const merged = mergeWikiSpecsIntoCar(placeholderCar, parsed);
  assert.equal(merged.pi, 'S1 781');
  assert.equal(merged.piClass, 'S1');
  assert.equal(merged.value, '325,000 CR');
  assert.equal(merged.country, 'United States');
  assert.equal(merged.topSpeedKmh, 325.0);
  assert.equal(merged.stockTopSpeedKmh, 325.0);

  // Also verify {{PI|C|420}} and #Statistics .pi-badge extraction
  const templatePiParsed = parseForzaWikiContent(
    '<h2 id="Statistics">Statistics</h2><div class="pi-badge">C 420</div>',
    '{{PI|C|420}}',
    'Volkswagen Electric Buzz'
  );
  assert.ok(templatePiParsed);
  assert.equal(templatePiParsed.pi, 'C 420');
  assert.equal(templatePiParsed.piClass, 'C');
});

test('Unified activeBuild state carries over upgraded PI, Class, Drivetrain, Weight, Balance, Power, Torque, Redline, Gear Count, and 5-slider AWD Differential into Tuning Garage', async () => {
  const {
    computeConfiguredCar,
    calculateTune,
    DEFAULT_INSTALLED_BUILD_CONFIG,
    autoBuildToTargetClass,
  } = await import('./tuningCalculations');
  const {
    FH6_MASTER_CATEGORIES,
    FH6_UPGRADE_SUBCATEGORIES,
    generateDynoCurves,
    generateGearingGraphData,
  } = await import('./upgradeCatalog');

  // Verify 6 Master Categories and 40 Sub-Categories exist
  assert.equal(FH6_MASTER_CATEGORIES.length, 6);
  assert.ok(FH6_UPGRADE_SUBCATEGORIES.length >= 36);

  const renault5 =
    INITIAL_CARS.find((c) => /Renault 5 Turbo/i.test(c.name)) ||
    INITIAL_CARS.find((c) => c.drivetrain === 'RWD' && c.piClass === 'C') ||
    INITIAL_CARS[0];

  // Stock check: RWD has 2-slider differential (no front/center)
  const stockResult = computeConfiguredCar(renault5, DEFAULT_INSTALLED_BUILD_CONFIG);
  const stockTune = calculateTune(
    stockResult.configuredCar,
    'circuit',
    0,
    'purist',
    undefined,
    DEFAULT_INSTALLED_BUILD_CONFIG
  );
  assert.equal(stockResult.configuredCar.drivetrain, 'RWD');
  assert.equal(stockTune.differential.frontAccelPct, undefined);
  assert.equal(stockTune.differential.centerBalancePct, undefined);
  assert.equal(stockResult.breakdown.unlocks.fullGears, false);

  // Configure car in UPGRADE SHOP: AWD Swap + 3.0L V8 + Twin Turbo + Race Weight Reduction + Race 7-Speed + Race Suspension/ARBs/Diff
  const upgradedBuild = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '3.0L V8',
    drivetrainSwap: 'AWD' as const,
    aspirationSwap: 'twin-turbo' as const,
    weightReduction: 'race' as const,
    transmission: 'race-7' as const,
    springs: 'race' as const,
    frontArb: 'race' as const,
    rearArb: 'race' as const,
    differential: 'race' as const,
    camshaft: 'race' as const,
  };

  const upgradedResult = computeConfiguredCar(renault5, upgradedBuild);
  const upgradedCar = upgradedResult.configuredCar;

  // Verify live specs updated and carried over
  assert.equal(upgradedCar.drivetrain, 'AWD');
  assert.ok(
    upgradedResult.breakdown.upgradedPiNumber > stockResult.breakdown.stockPiNumber,
    `Expected upgraded PI (${upgradedResult.breakdown.upgradedPiNumber}) > stock PI (${stockResult.breakdown.stockPiNumber})`
  );
  assert.notEqual(upgradedCar.pi, renault5.pi);
  assert.ok(upgradedCar.powerHp > renault5.powerHp);
  assert.ok(upgradedCar.torqueNm > renault5.torqueNm);
  assert.equal(upgradedResult.breakdown.gearCount, 7);
  assert.equal(
    upgradedResult.breakdown.redlineRpm,
    upgradedResult.breakdown.stockRedlineRpm + 1300
  );

  // Verify tuning unlocks
  assert.equal(upgradedResult.breakdown.unlocks.fullGears, true);
  assert.equal(upgradedResult.breakdown.unlocks.springsDampingAlignment, true);
  assert.equal(upgradedResult.breakdown.unlocks.frontArb, true);
  assert.equal(upgradedResult.breakdown.unlocks.rearArb, true);
  assert.equal(upgradedResult.breakdown.unlocks.diffFull, true);

  // Verify TUNING GARAGE calculateTune uses upgraded AWD build and outputs 5-slider Differential & 7 gears
  const upgradedTune = calculateTune(upgradedCar, 'circuit', 0, 'purist', undefined, upgradedBuild);
  assert.ok(upgradedTune.differential.frontAccelPct !== undefined, 'AWD swap must enable Front Accel slider');
  assert.ok(upgradedTune.differential.centerBalancePct !== undefined, 'AWD swap must enable Center Balance slider');
  assert.equal(upgradedTune.gearing.gears.length, 7, 'Race 7-Speed must generate 7 gear ratios');

  // Verify Dyno curves and Gearing graph data
  const dyno = generateDynoCurves(renault5, upgradedCar, upgradedBuild);
  assert.ok(dyno.points.length >= 10);
  assert.equal(
    Math.round(dyno.upgradedRedlineK * 1000),
    upgradedResult.breakdown.redlineRpm
  );

  const gearingGraph = generateGearingGraphData(
    upgradedTune.gearing.gears,
    upgradedTune.gearing.finalDrive,
    upgradedTune.gearing.estimatedTopSpeedKmh,
    upgradedResult.breakdown.redlineRpm
  );
  assert.equal(gearingGraph.gearLines.length, 7);
  assert.ok(gearingGraph.maxGraphSpeedKmh >= 240);

  // Auto-Build proposes parts for the selected target, but PI and class must
  // always reflect the actual installed-part calculation (never a forced target).
  const autoBuiltA700 = autoBuildToTargetClass(renault5, 'A', 'forzafire', 'circuit');
  const a700Result = computeConfiguredCar(renault5, autoBuiltA700);
  assert.equal(
    extractPINumber(a700Result.configuredCar.pi),
    a700Result.breakdown.upgradedPiNumber,
    'Displayed PI number must match the calculated upgrade PI'
  );
  assert.equal(
    extractPIClass(a700Result.configuredCar.pi),
    a700Result.configuredCar.piClass,
    'Displayed PI class must match the calculated PI string'
  );
  assert.equal(a700Result.breakdown.unlocks.frontArb, true);
  assert.equal(a700Result.breakdown.unlocks.rearArb, true);
  assert.equal(a700Result.breakdown.unlocks.diffFull, true);
});

test('parseWikiConversionsSection parses piped wiki-links without truncation on 1989 Volkswagen Rallye Golf and FH6_OFFICIAL_ENGINE_SWAPS provides exact specs for all 94 official engines', async () => {
  const { parseWikiConversionsSection, sanitizeEngineSwapsList } = await import(
    '../services/forzaWikiApi'
  );
  const { FH6_OFFICIAL_ENGINE_SWAPS, lookupEngineSwapSpec } = await import('../data/cars');

  // 1. Verify Wikitext {{CarConversions|eng|...}} with piped wiki-links does NOT truncate at the first "|"
  const rallyeGolfWikitext = `
==Conversions==
{{CarConversions|eng
| fh5 = [[2.0L I4 - VVT]], [[1.6L I4 - Turbo Rally (300 hp)|1.6L I4 - Turbo Rally]], [[2.0L I4-T (315 hp)|2.0L I4-T]], [[3.2L I6]], [[2.5L I5-T (TT RS)|2.5L I5-T]], [[4.2L V8 (420 hp)|4.2L V8]]
| fh6 = [[2.0L I4 - VVT]], [[1.6L I4 - Turbo Rally (300 hp)|1.6L I4 - Turbo Rally]], [[2.0L I4-T (315 hp)|2.0L I4-T]], [[3.2L I6]], [[2.5L I5-T (TT RS)|2.5L I5-T]], [[4.2L V8 (420 hp)|4.2L V8]]
}}
{{CarConversions|drive
| fh6 = RWD
}}
{{CarConversions|asp
| fh6 = Single Turbo, Centrifugal Supercharger
}}
  `;
  const parsedFromWt = parseWikiConversionsSection('', rallyeGolfWikitext);
  assert.deepEqual(parsedFromWt.availableEngines, [
    'Stock Engine',
    '2.0L I4 - VVT',
    '1.6L I4 - Turbo Rally',
    '2.0L I4-T',
    '3.2L I6',
    '2.5L I5-T',
    '4.2L V8',
  ]);
  assert.deepEqual(parsedFromWt.availableDrivetrains, ['Stock', 'RWD']);
  assert.deepEqual(parsedFromWt.availableAspirations, [
    'Stock Aspiration',
    'Single Turbo',
    'Centrifugal Supercharger',
  ]);

  // 2. Verify bullet list Wikitext format also parses all 6 swaps cleanly
  const bulletWikitext = `
==Conversions==
* Conversion - Engine
** {{ForzaHorizon6}} - [[2.0L I4 - VVT]], [[1.6L I4 - Turbo Rally (300 hp)|1.6L I4 - Turbo Rally]], [[2.0L I4-T (315 hp)|2.0L I4-T]], [[3.2L I6]], [[2.5L I5-T (TT RS)|2.5L I5-T]], [[4.2L V8 (420 hp)|4.2L V8]]
  `;
  const parsedFromBullets = parseWikiConversionsSection('', bulletWikitext);
  assert.equal(parsedFromBullets.availableEngines.length, 7);
  assert.ok(parsedFromBullets.availableEngines.every((e) => !e.includes('[') && !e.includes(']')));

  // 3. Verify sanitizeEngineSwapsList auto-repairs truncated cached Rallye Golf engines
  const repaired = sanitizeEngineSwapsList(
    ['Stock Engine', '2.0L I4 - VVT', '[[1.6L I4 - Turbo Rally'],
    'Volkswagen Rallye Golf'
  );
  assert.deepEqual(repaired, [
    'Stock Engine',
    '2.0L I4 - VVT',
    '1.6L I4 - Turbo Rally',
    '2.0L I4-T',
    '3.2L I6',
    '2.5L I5-T',
    '4.2L V8',
  ]);

  // 4. Verify 1989 Volkswagen Rallye Golf in INITIAL_CARS has all 6 official swaps and exact specs from FH6_OFFICIAL_ENGINE_SWAPS
  const rallyeGolf = INITIAL_CARS.find((c) => c.name === 'Volkswagen Rallye Golf')!;
  assert.ok(rallyeGolf);
  assert.deepEqual(rallyeGolf.availableEngines, [
    'Stock Engine',
    '2.0L I4 - VVT',
    '1.6L I4 - Turbo Rally',
    '2.0L I4-T',
    '3.2L I6',
    '2.5L I5-T',
    '4.2L V8',
  ]);

  assert.ok(Object.keys(FH6_OFFICIAL_ENGINE_SWAPS).length >= 94);
  const specVvt = lookupEngineSwapSpec('2.0L I4 - VVT', rallyeGolf)!;
  assert.equal(specVvt.powerHp, 212);
  assert.equal(specVvt.torqueNm, 202);
  assert.equal(specVvt.weightDeltaKg, -15);

  const specTurboRally = lookupEngineSwapSpec('1.6L I4 - Turbo Rally', rallyeGolf)!;
  assert.equal(specTurboRally.powerHp, 300);
  assert.equal(specTurboRally.torqueNm, 450);
  assert.equal(specTurboRally.weightDeltaKg, -18);

  const specI4T = lookupEngineSwapSpec('2.0L I4-T', rallyeGolf)!;
  assert.equal(specI4T.powerHp, 315);
  assert.equal(specI4T.torqueNm, 420);

  const specI6 = lookupEngineSwapSpec('3.2L I6', rallyeGolf)!;
  assert.equal(specI6.powerHp, 321);
  assert.equal(specI6.torqueNm, 350);

  const specI5T = lookupEngineSwapSpec('2.5L I5-T', rallyeGolf)!;
  assert.equal(specI5T.powerHp, 394);
  assert.equal(specI5T.torqueNm, 480);

  const specV8 = lookupEngineSwapSpec('4.2L V8', rallyeGolf)!;
  assert.equal(specV8.powerHp, 442);
  assert.equal(specV8.torqueNm, 430);
});

test('1991 Toyota Sera build matches official Forza Horizon telemetry and PI (B class, 2100 cc, scaled light-car weight)', async () => {
  const { computeConfiguredCar, parseDisplacementCc, DEFAULT_INSTALLED_BUILD_CONFIG } = await import(
    './tuningCalculations'
  );
  const sera = INITIAL_CARS.find((c) => c.name === 'Toyota Sera' && c.year === 1991);
  assert.ok(sera, '1991 Toyota Sera must exist');
  assert.equal(sera.pi, 'D 344');
  assert.equal(sera.weightKg, 930);
  assert.equal(sera.frontWeightPct, 60);

  // Scaled displacement: 1,496 cc bores and strokes up +40.4% on Race Block -> 2,100 cc
  const raceCc = parseDisplacementCc(sera.engine, 'race');
  assert.equal(raceCc, 2100);

  const seraBuild = computeConfiguredCar(sera, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    aspirationSwap: 'centrifugal',
    inductionUpgrade: 'race-supercharger',
    tireCompound: 'rally',
    frontBumper: 'race',
    rearWing: 'race',
    weightReduction: 'race',
    rollCage: 'race',
    frontArb: 'race',
    rearArb: 'race',
    brakes: 'race',
    transmission: 'race-6',
    differential: 'rally',
    exhaust: 'race',
    displacement: 'race',
    pistons: 'race',
    oilCooling: 'race',
    flywheel: 'race',
  });

  assert.equal(seraBuild.breakdown.displacementCc, 2100);
  assert.equal(seraBuild.configuredCar.piClass, 'B');
  assert.ok(seraBuild.breakdown.upgradedPiNumber >= 530 && seraBuild.breakdown.upgradedPiNumber <= 585);
  assert.ok(seraBuild.configuredCar.weightKg <= 832);
});

test('getEngineSlotAvailability and FH6_UPGRADE_SUBCATEGORIES enforce exact per-engine slot visibility and ghost-part gating', async () => {
  const {
    getEngineSlotAvailability,
    resolveEngineBaseDisplacementCc,
    computeConfiguredCar,
    DEFAULT_INSTALLED_BUILD_CONFIG,
    FH6_SWAP_EXACT_DISPLACEMENTS,
  } = await import('./tuningCalculations');
  const { getVisibleSubCategories } = await import('./upgradeCatalog');

  const sera = INITIAL_CARS.find((c) => c.name === 'Toyota Sera' && c.year === 1991)!;
  const c63Bs = INITIAL_CARS.find(
    (c) => c.name.includes('C 63 AMG') && c.name.includes('Black Series')
  )!;

  // 1. 6.2L V8 displacement variants (GM 6,162 cc vs AMG M156 6,208 cc)
  assert.equal(resolveEngineBaseDisplacementCc('6.2L V8', ''), 6162);
  assert.equal(resolveEngineBaseDisplacementCc('6.2L AMG V8', ''), 6208);
  assert.equal(resolveEngineBaseDisplacementCc('Stock Engine', '6.2L Naturally Aspirated V8 (M156)'), 6208);
  assert.equal(FH6_SWAP_EXACT_DISPLACEMENTS['4.5L V8'], 4498);

  // 2. 6.2L V8 + Twin Turbo -> 12 engine slots (all except intakeManifold)
  const v8TtConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '6.2L V8',
    aspirationSwap: 'twin-turbo' as const,
  };
  const v8TtSlots = getEngineSlotAvailability(c63Bs, v8TtConfig);
  assert.equal(v8TtSlots.intakeManifold, false);
  assert.equal(v8TtSlots.displacement, true);
  assert.equal(v8TtSlots.pistons, true);
  assert.equal(v8TtSlots.oilCooling, true);
  assert.equal(v8TtSlots.inductionUpgrade, true);
  assert.equal(v8TtSlots.intercooler, true);
  assert.equal(getVisibleSubCategories('engine', c63Bs, v8TtConfig).length, 12);

  // 3. 4.5L V8 + Centrifugal SC -> 9 engine slots (no intakeManifold, displacement, pistons, oilCooling)
  const v845CentriConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '4.5L V8',
    aspirationSwap: 'centrifugal' as const,
  };
  const v845VisibleIds = getVisibleSubCategories('engine', sera, v845CentriConfig).map((s) => s.id);
  assert.deepEqual(v845VisibleIds, [
    'intake',
    'fuelSystem',
    'ignition',
    'exhaust',
    'camshaft',
    'valves',
    'inductionUpgrade',
    'intercooler',
    'flywheel',
  ]);
  assert.equal(v845VisibleIds.length, 9);

  // 4.5L V8 NA keeps intakeManifold but still hides displacement, pistons, oilCooling
  const v845NaVisibleIds = getVisibleSubCategories('engine', sera, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '4.5L V8',
    aspirationSwap: 'stock',
  }).map((s) => s.id);
  assert.ok(v845NaVisibleIds.includes('intakeManifold'));
  assert.ok(!v845NaVisibleIds.includes('displacement'));
  assert.ok(!v845NaVisibleIds.includes('pistons'));
  assert.ok(!v845NaVisibleIds.includes('oilCooling'));

  // 4. Racing 7.2L V8 + Twin Turbo -> 6 engine slots (Fuel, Ignition, Displacement, Forced Induction, Intercooler, Flywheel)
  const v872TtConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: 'Racing 7.2L V8',
    aspirationSwap: 'twin-turbo' as const,
  };
  const v872VisibleIds = getVisibleSubCategories('engine', c63Bs, v872TtConfig).map((s) => s.id);
  assert.deepEqual(v872VisibleIds, [
    'fuelSystem',
    'ignition',
    'displacement',
    'inductionUpgrade',
    'intercooler',
    'flywheel',
  ]);

  // 5. Racing V12, 6.0L V12, Sealed extreme swaps (7.4L V8TT / 8.9L V8 DSC), and Electric Vehicles
  const racingV12Slots = getEngineSlotAvailability(c63Bs, { engineSwap: 'Racing V12' });
  assert.equal(racingV12Slots.exhaust, false);
  assert.equal(racingV12Slots.camshaft, false);
  assert.equal(racingV12Slots.flywheel, false);
  assert.equal(racingV12Slots.displacement, true);

  const enzoV12Slots = getEngineSlotAvailability(c63Bs, { engineSwap: '6.0L V12 Racing' });
  assert.equal(enzoV12Slots.oilCooling, false);
  assert.equal(enzoV12Slots.exhaust, true);

  assert.equal(getVisibleSubCategories('engine', c63Bs, { ...DEFAULT_INSTALLED_BUILD_CONFIG, engineSwap: '7.4L V8TT' }).length, 0);
  assert.equal(getVisibleSubCategories('engine', c63Bs, { ...DEFAULT_INSTALLED_BUILD_CONFIG, engineSwap: '8.9L V8 DSC' }).length, 0);
  assert.equal(
    getVisibleSubCategories('engine', { ...sera, engine: 'Dual Electric Motor' }, DEFAULT_INSTALLED_BUILD_CONFIG).length,
    0
  );

  // 6. Ghost-part gating in computeConfiguredCar: unavailable slots add zero power, weight, displacement, or redline
  const crate45Build = computeConfiguredCar(sera, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '4.5L V8',
    displacement: 'race',
    pistons: 'race',
    oilCooling: 'race',
  });
  assert.equal(crate45Build.breakdown.displacementCc, 4498);
  assert.equal(crate45Build.configuredCar.powerHp, 562);

  const v872Base = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: 'Racing 7.2L V8',
  });
  const v872GhostParts = computeConfiguredCar(c63Bs, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: 'Racing 7.2L V8',
    intake: 'race',
    exhaust: 'race',
    camshaft: 'race',
    valves: 'race',
    pistons: 'race',
    oilCooling: 'race',
  });
  assert.equal(v872GhostParts.configuredCar.powerHp, v872Base.configuredCar.powerHp);
  assert.equal(v872GhostParts.configuredCar.weightKg, v872Base.configuredCar.weightKg);
  assert.equal(v872GhostParts.breakdown.redlineRpm, v872Base.breakdown.redlineRpm);
});

test('resolveEngineBaseDisplacementCc, 7.2L Racing V8 (7,210 cc / 850 hp), and heavy off-road chassis PI attenuation match all benchmark rules', async () => {
  const {
    resolveEngineBaseDisplacementCc,
    computeConfiguredCar,
    DEFAULT_INSTALLED_BUILD_CONFIG,
  } = await import('./tuningCalculations');

  // 1. Exact crate and stock displacement overrides
  assert.equal(resolveEngineBaseDisplacementCc('7.2L Racing V8', ''), 7210);
  assert.equal(resolveEngineBaseDisplacementCc('8.0L Twin-Turbo V8', ''), 8000);
  assert.equal(resolveEngineBaseDisplacementCc('4.5L V8', ''), 4498);
  assert.equal(resolveEngineBaseDisplacementCc('1.6L I4 - VVT', ''), 1595);
  assert.equal(
    resolveEngineBaseDisplacementCc('Stock Engine', '1.5L (1,496 cc) Naturally Aspirated I4 (5E-FHE)'),
    1496
  );

  // 2. Heavy off-road chassis (>1900 kg on stock/offroad tires) with 7.2L Racing V8 + Twin Turbo + Stock 4-Speed
  const heavyTruck = {
    ...INITIAL_CARS[0],
    name: 'Benchmark Heavy Truck',
    pi: 'B 540',
    piClass: 'B' as const,
    engine: '6.2L V8',
    enginePosition: 'Front' as const,
    drivetrain: 'AWD' as const,
    transmission: '4-Speed Automatic',
    weightKg: 2600,
    frontWeightPct: 55,
    powerHp: 450,
    torqueNm: 620,
  };

  const truckBuild = computeConfiguredCar(heavyTruck, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '7.2L Racing V8',
    aspirationSwap: 'twin-turbo',
    inductionUpgrade: 'race-turbo',
    intercooler: 'race',
    flywheel: 'race',
    differential: 'offroad',
  });

  assert.equal(truckBuild.breakdown.displacementCc, 7210);
  assert.equal(truckBuild.breakdown.gearCount, 4);
  assert.equal(truckBuild.breakdown.redlineRpm, 7100);
  assert.equal(
    truckBuild.configuredCar.powerHp,
    Math.round(850 * (1.26 + 0.11 + 0.048))
  );
  // Heavy chassis PI attenuation keeps 1200+ hp stock-transmission truck well below X class
  assert.ok(truckBuild.breakdown.upgradedPiNumber < 800);
});

test('dedupeEngineSwapsList removes duplicate swaps with identical specs across all cars (e.g. 4.2L V8 / 4.0L V8-TT)', async () => {
  const { dedupeEngineSwapsList } = await import('../data/fh6Engines');

  const rawWithDupes = [
    'Stock Engine',
    '4.2L V8',
    '4.2L V8 (442 hp)',
    '4.0 L V8-TT',
    '4.0L V8-TT',
    '6.2L V8',
  ];
  const deduped = dedupeEngineSwapsList(rawWithDupes);
  assert.deepEqual(deduped, ['Stock Engine', '4.2L V8', '4.0L V8-TT', '6.2L V8']);

  // Ensure zero cars in INITIAL_CARS have duplicate engine swaps
  for (const car of INITIAL_CARS) {
    const engines = car.availableEngines || [];
    const unique = new Set(engines);
    assert.equal(engines.length, unique.size, `Duplicate engine swaps found on ${car.name}`);
  }
});

test('computeConfiguredCar updates transmission label and gearing telemetry scales with Final Drive and individual gears', async () => {
  const {
    computeConfiguredCar,
    computeGearingAdjustedSpeed,
    computeGearingAdjustedAccel,
    calculateTune,
    DEFAULT_INSTALLED_BUILD_CONFIG,
  } = await import('./tuningCalculations');
  const { generateGearingGraphData } = await import('./upgradeCatalog');

  const sampleCar = INITIAL_CARS.find((c) => c.piClass === 'A') || INITIAL_CARS[0];

  // Stock keeps stockCar.transmission
  const stockOut = computeConfiguredCar(sampleCar, DEFAULT_INSTALLED_BUILD_CONFIG);
  assert.equal(stockOut.configuredCar.transmission, sampleCar.transmission);

  // Street & Sport labels reflect inferred gearCount
  const streetOut = computeConfiguredCar(sampleCar, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    transmission: 'street',
  });
  assert.match(streetOut.configuredCar.transmission, /^Street \d+-Speed Transmission$/);

  const sportOut = computeConfiguredCar(sampleCar, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    transmission: 'sport',
  });
  assert.match(sportOut.configuredCar.transmission, /^Sport \d+-Speed Transmission$/);

  // Race 6..10 update configuredCar.transmission immediately
  for (const gears of [6, 7, 8, 9, 10] as const) {
    const raceOut = computeConfiguredCar(sampleCar, {
      ...DEFAULT_INSTALLED_BUILD_CONFIG,
      transmission: `race-${gears}`,
    });
    assert.equal(raceOut.configuredCar.transmission, `Race ${gears}-Speed Transmission`);
    assert.equal(raceOut.breakdown.gearCount, gears);
    assert.equal(raceOut.breakdown.unlocks.fullGears, true);
  }

  // Baseline top speed & accel match unedited baseTune.gearing
  const race6Out = computeConfiguredCar(sampleCar, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    transmission: 'race-6',
  });
  const baseTune = calculateTune(
    race6Out.configuredCar,
    'circuit',
    0,
    'purist',
    undefined,
    { ...DEFAULT_INSTALLED_BUILD_CONFIG, transmission: 'race-6' }
  );
  const baseFd = baseTune.gearing.finalDrive;
  const baseGears = baseTune.gearing.gears;
  const baseTopGear = baseGears[baseGears.length - 1];
  const baseSpeed = baseTune.gearing.puristTopSpeedKmh;

  assert.equal(
    computeGearingAdjustedSpeed(baseSpeed, baseFd, baseFd, baseTopGear, baseTopGear),
    Number(baseSpeed.toFixed(1))
  );

  // Taller top gear increases speed up to the aero drag ceiling (<= min(485, base * 1.12))
  const tallerSpeed = computeGearingAdjustedSpeed(baseSpeed, baseFd, baseFd, baseTopGear, 0.48);
  assert.ok(tallerSpeed > baseSpeed, `Expected taller top gear speed (${tallerSpeed}) > base (${baseSpeed})`);
  assert.ok(
    tallerSpeed <= Number(Math.min(485, baseSpeed * 1.12).toFixed(1)),
    `Expected speed (${tallerSpeed}) <= aero ceiling`
  );

  // Shorter final drive lowers top speed & improves 0-97 / 0-161 acceleration
  const shorterSpeed = computeGearingAdjustedSpeed(baseSpeed, baseFd, 5.8, baseTopGear, baseTopGear);
  assert.ok(shorterSpeed < baseSpeed, `Expected shorter FD speed (${shorterSpeed}) < base (${baseSpeed})`);
  assert.ok(shorterSpeed >= 120);

  const baselineAccel = computeGearingAdjustedAccel(
    race6Out.configuredCar.powerHp,
    race6Out.configuredCar.weightKg,
    race6Out.configuredCar.drivetrain,
    baseFd,
    baseFd,
    baseGears,
    baseGears
  );
  const shorterGears = [...baseGears];
  shorterGears[0] = Math.min(6.0, baseGears[0] * 1.25);
  shorterGears[1] = Math.min(6.0, baseGears[1] * 1.2);
  const quickerAccel = computeGearingAdjustedAccel(
    race6Out.configuredCar.powerHp,
    race6Out.configuredCar.weightKg,
    race6Out.configuredCar.drivetrain,
    baseFd,
    Math.min(6.1, baseFd + 1.0),
    baseGears,
    shorterGears
  );
  assert.ok(quickerAccel.accel0_100 < baselineAccel.accel0_100);
  assert.ok(quickerAccel.accel0_160 < baselineAccel.accel0_160);

  // Changing an individual gear ratio updates its sawtooth graph speed line
  const baseGraph = generateGearingGraphData(
    baseGears,
    baseFd,
    baseSpeed,
    race6Out.breakdown.redlineRpm
  );
  const modifiedGears = [...baseGears];
  modifiedGears[2] = Number((baseGears[2] * 0.78).toFixed(2)); // Taller 3rd gear
  const modifiedGraph = generateGearingGraphData(
    modifiedGears,
    baseFd,
    baseSpeed,
    race6Out.breakdown.redlineRpm
  );
  assert.ok(
    modifiedGraph.gearLines[2].maxSpeedKmh > baseGraph.gearLines[2].maxSpeedKmh,
    'Making 3rd gear taller must increase Gear 3 redline speed on the sawtooth graph'
  );
});

test('Audited FH6 engine swaps & stock specs (Wuling Sunshine S 6 tiers, TVR Sagaris/Griffith swaps, architecture/manufacturer/torque fixes, and missing conversions)', async () => {
  const { lookupEngineSwapSpec } = await import('../data/cars');
  const { resolveEngineAspirationOptions } = await import('./tuningCalculations');

  // 1. 2013 Wuling Sunshine S: stock 1.2L I4 (84 hp / 108 Nm) + all 5 official swaps (6 total engines)
  const wuling = INITIAL_CARS.find((c) => c.name === 'Wuling Sunshine S' && c.year === 2013)!;
  assert.ok(wuling, '2013 Wuling Sunshine S must exist');
  assert.match(wuling.engine, /1\.2L/i);
  assert.equal(wuling.powerHp, 84);
  assert.equal(wuling.torqueNm, 108);
  assert.deepEqual(wuling.availableEngines, [
    'Stock Engine',
    '1.8L I4-DSC',
    '1.6L I4 - Turbo Rally',
    '6.2L V8',
    'Racing 3.0L I6T',
    'Racing 7.2L V8',
  ]);
  const dscSpec = lookupEngineSwapSpec('1.8L I4-DSC', wuling);
  assert.equal(dscSpec.powerHp, 158);
  assert.equal(dscSpec.torqueNm, 225);
  const wulingDscAsp = resolveEngineAspirationOptions(wuling, '1.8L I4-DSC');
  assert.equal(wulingDscAsp.isLocked, false);
  assert.deepEqual(
    wulingDscAsp.options.map((o) => o.id),
    ['stock', 'single-turbo', 'centrifugal']
  );

  // 2. 1998 TVR Cerbera Speed 12: 4.0L I6 (TVR Speed Six) vs 5.0L V8 (Ford Coyote Cosworth)
  const tvr = INITIAL_CARS.find((c) => c.name === 'TVR Cerbera Speed 12' && c.year === 1998)!;
  assert.equal(tvr.powerHp, 800);
  assert.equal(tvr.torqueNm, 880);
  assert.deepEqual(tvr.availableEngines, [
    'Stock Engine',
    '4.0L I6',
    '5.0L V8',
    '8.4L V10',
    'Racing V12',
    'Racing 7.2L V8',
  ]);
  const tvrI6 = lookupEngineSwapSpec('4.0L I6', tvr);
  assert.equal(tvrI6.powerHp, 406);
  assert.equal(tvrI6.torqueNm, 473);
  assert.match(tvrI6.description, /TVR Speed Six/);
  const tvrV8 = lookupEngineSwapSpec('5.0L V8', tvr);
  assert.equal(tvrV8.powerHp, 480);
  assert.equal(tvrV8.torqueNm, 583);
  assert.match(tvrV8.description, /Ford Coyote/i);

  // 3. Architecture & manufacturer corrections
  const hondaZ = INITIAL_CARS.find((c) => c.name === 'Honda Z GT' && c.year === 1972)!;
  assert.match(hondaZ.engine, /356 cc.*I2/i);
  assert.equal(hondaZ.powerHp, 35);
  assert.equal(hondaZ.torqueNm, 31);

  const jpnTaxi = INITIAL_CARS.find((c) => c.name === 'Toyota JPN Taxi' && c.year === 2017)!;
  assert.match(jpnTaxi.engine, /Toyota 1NZ-FXP/);
  assert.equal(jpnTaxi.powerHp, 98);
  assert.equal(jpnTaxi.torqueNm, 538);

  const datsun269 = INITIAL_CARS.find(
    (c) =>
      c.name === "Datsun #269 Attacking the Clock Racing 240Z 'All Carbon Hill Climb Beast'" &&
      c.year === 1972
  )!;
  assert.match(datsun269.engine, /Vortec 5300 L33/);
  assert.equal(datsun269.powerHp, 850);
  assert.equal(datsun269.torqueNm, 1100);

  const gto = INITIAL_CARS.find((c) => c.name === 'Mitsubishi GTO' && c.year === 1997)!;
  assert.match(gto.engine, /V6/);
  assert.equal(gto.powerHp, 320);
  assert.equal(gto.torqueNm, 427);
  assert.ok(gto.availableEngines?.includes('2.0L I4 - Turbo'));

  const soarer = INITIAL_CARS.find((c) => c.name === 'Toyota Soarer 2.5 GT-T' && c.year === 1997)!;
  assert.match(soarer.engine, /I6/);
  assert.equal(soarer.powerHp, 276);
  assert.equal(soarer.torqueNm, 378);

  const rs4_2018 = INITIAL_CARS.find((c) => c.name === 'Audi RS 4 Avant' && c.year === 2018)!;
  assert.match(rs4_2018.engine, /V6/);
  assert.equal(rs4_2018.powerHp, 444);
  assert.equal(rs4_2018.torqueNm, 599);
  assert.deepEqual(rs4_2018.availableEngines, [
    'Stock Engine',
    '6.2L AMG V8',
    '5.2L V10',
    'Racing 3.0L I6T',
  ]);
  // Ensure 2013 RS 4 Avant wasn't overwritten by 2018 RS 4 Avant entry
  const rs4_2013 = INITIAL_CARS.find((c) => c.name === 'Audi RS 4 Avant' && c.year === 2013)!;
  assert.ok(!rs4_2013.availableEngines?.includes('Racing 3.0L I6T'));

  // 4. Value discrepancies (7.7L V12 649 lb-ft = 880 Nm; 2.0L R3-T 566 lb-ft = 767 Nm)
  const cuda = INITIAL_CARS.find((c) => c.name === 'Plymouth Cuda 426 HEMI' && c.year === 1971)!;
  const demon = INITIAL_CARS.find((c) => c.name === 'Dodge Challenger SRT Demon' && c.year === 2018)!;
  assert.ok(cuda.availableEngines?.includes('7.7L V12'));
  assert.ok(demon.availableEngines?.includes('7.7L V12'));
  assert.equal(lookupEngineSwapSpec('7.7L V12', cuda).torqueNm, 880);
  assert.equal(lookupEngineSwapSpec('7.7L V12', demon).torqueNm, 880);

  const miata = INITIAL_CARS.find((c) => c.name === 'Mazda MX-5 Miata' && c.year === 1994)!;
  assert.ok(miata.availableEngines?.includes('2.0L R3-T'));
  assert.equal(lookupEngineSwapSpec('2.0L R3-T', miata).torqueNm, 767);

  // 5. Missing swaps restored on all Section 3 vehicles
  const chevy150 = INITIAL_CARS.find((c) => c.name === 'Chevrolet 150 Utility Sedan' && c.year === 1955)!;
  assert.equal(chevy150.powerHp, 162);
  assert.ok(chevy150.availableEngines?.includes('Racing 7.2L V8'));
  assert.ok(chevy150.availableEngines?.includes('8.9L V8 DSC'));
  assert.ok(chevy150.availableEngines?.includes('7.4L V8TT'));

  const corollaSr5 = INITIAL_CARS.find((c) => c.name === 'Toyota Corolla SR5' && c.year === 1974)!;
  assert.equal(corollaSr5.powerHp, 88);
  assert.ok(corollaSr5.availableEngines?.includes('1.6L I4 - Turbo Rally'));
  assert.equal(resolveEngineAspirationOptions(corollaSr5, '1.6L I4').isLocked, false);

  const trueno = INITIAL_CARS.find((c) => c.name === 'Toyota Sprinter Trueno GT Apex' && c.year === 1985)!;
  assert.ok(trueno.availableEngines?.includes('Racing 3.0L I6T'));

  const delorean = INITIAL_CARS.find((c) => c.name === 'DeLorean DMC-12' && c.year === 1982)!;
  assert.equal(delorean.powerHp, 130);
  assert.ok(delorean.availableEngines?.includes('7.4L V8TT'));

  const silviaAero = INITIAL_CARS.find((c) => c.name === "Nissan Silvia K's Aero" && c.year === 1998)!;
  assert.equal(silviaAero.powerHp, 217);
  assert.ok(silviaAero.availableEngines?.includes('1.6L I4 - Turbo Rally'));

  const db7 = INITIAL_CARS.find((c) => c.name === 'Aston Martin DB7 GT' && c.year === 2003)!;
  assert.ok(db7.availableEngines?.includes('5.0L V8'));
  assert.ok(db7.availableEngines?.includes('6.2L V8'));
  assert.equal(lookupEngineSwapSpec('6.5L V12 Hybrid', db7).powerHp, 1140);

  const golfR2021 = INITIAL_CARS.find((c) => c.name === 'Volkswagen Golf R' && c.year === 2021)!;
  assert.equal(golfR2021.powerHp, 288);
  assert.ok(golfR2021.availableEngines?.includes('1.8L I4-DSC'));
  assert.ok(golfR2021.availableEngines?.includes('4.2L V8'));
  // Ensure 2022 Golf R wasn't overwritten by 2021 Golf R entry
  const golfR2022 = INITIAL_CARS.find((c) => c.name === 'Volkswagen Golf R' && c.year === 2022)!;
  assert.equal(golfR2022.powerHp, 315);
  assert.ok(!golfR2022.availableEngines?.includes('1.8L I4-DSC'));
});

test('PI Calculation Audit: smooth RWD power scaling (no 0.50 cliff), stock-tire equivalence, rim/aero physics, continuous headroom, and catalog 1:1 preview parity', async () => {
  const {
    computeConfiguredCar,
    estimateOptionUpgradeDelta,
    DEFAULT_INSTALLED_BUILD_CONFIG,
  } = await import('./tuningCalculations');
  const { FH6_UPGRADE_SUBCATEGORIES } = await import('./upgradeCatalog');

  // 1. No RWD 0.50 hp/kg cliff on 2013 Wuling Sunshine S
  const wuling = INITIAL_CARS.find((c) => c.name === 'Wuling Sunshine S' && c.year === 2013)!;
  assert.ok(wuling);

  const wuling62 = computeConfiguredCar(wuling, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '6.2L V8',
  });
  const wuling72 = computeConfiguredCar(wuling, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: 'Racing 7.2L V8',
  });
  const wuling72Maxed = computeConfiguredCar(wuling, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: 'Racing 7.2L V8',
    aspirationSwap: 'twin-turbo',
    inductionUpgrade: 'race-turbo',
    exhaust: 'race',
    camshaft: 'race',
  });

  // Strictly monotonic PI as power increases (previously 6.2L/455hp > 7.2L/850hp dropped back down to D 399)
  assert.ok(
    wuling62.breakdown.upgradedPiNumber > wuling62.breakdown.stockPiNumber,
    `6.2L V8 PI (${wuling62.breakdown.upgradedPiNumber}) should exceed stock (${wuling62.breakdown.stockPiNumber})`
  );
  assert.ok(
    wuling72.breakdown.upgradedPiNumber > wuling62.breakdown.upgradedPiNumber,
    `Racing 7.2L V8 PI (${wuling72.breakdown.upgradedPiNumber}) must exceed 6.2L V8 (${wuling62.breakdown.upgradedPiNumber}) with no 0.50 hp/kg cliff`
  );
  assert.ok(
    wuling72Maxed.breakdown.upgradedPiNumber > wuling72.breakdown.upgradedPiNumber,
    `Maxed 7.2L V8 TT PI (${wuling72Maxed.breakdown.upgradedPiNumber}) must exceed base 7.2L V8 (${wuling72.breakdown.upgradedPiNumber})`
  );

  // 2. Stock-Tire Equivalence & High-Class Compression
  const fxxk = INITIAL_CARS.find((c) => c.name.includes('FXX-K Evo'))!;
  assert.ok(fxxk, 'Ferrari FXX-K Evo should exist in catalog');
  const fxxkOffroad = computeConfiguredCar(fxxk, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    tireCompound: 'offroad-cc',
  });
  assert.ok(
    fxxkOffroad.configuredCar.latG120! < fxxk.latG120!,
    `Offroad tires on FXX-K Evo must reduce lateral grip (${fxxkOffroad.configuredCar.latG120} < ${fxxk.latG120})`
  );
  assert.ok(
    fxxkOffroad.breakdown.upgradedPiNumber < fxxkOffroad.breakdown.stockPiNumber,
    `Offroad tires on FXX-K Evo must reduce PI (${fxxkOffroad.breakdown.upgradedPiNumber} < ${fxxkOffroad.breakdown.stockPiNumber}) instead of adding +32 PI`
  );
  const fxxkSlick = computeConfiguredCar(fxxk, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    tireCompound: 'slick',
  });
  assert.ok(
    fxxkSlick.breakdown.upgradedPiNumber - fxxkSlick.breakdown.stockPiNumber <= 8,
    `Slick tires on factory-slick R-class FXX-K Evo should add minimal PI (got +${fxxkSlick.breakdown.upgradedPiNumber - fxxkSlick.breakdown.stockPiNumber})`
  );

  // 3. Rim Style, Aero Remove Wing, & Hood Weight Balance Physics
  const supra = INITIAL_CARS.find((c) => c.name.includes('Supra RZ') && c.year === 1998) || INITIAL_CARS[0];
  const forgedRimOut = computeConfiguredCar(supra, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    rimStyle: 'specialized-light',
  });
  assert.equal(forgedRimOut.breakdown.totalWeightDeltaKg, -16);
  const heavyRimOut = computeConfiguredCar(supra, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    rimStyle: 'specialized-heavy',
  });
  assert.equal(heavyRimOut.breakdown.totalWeightDeltaKg, 10);
  assert.ok(heavyRimOut.breakdown.upgradedPiNumber <= heavyRimOut.breakdown.stockPiNumber);

  const removeWingOut = computeConfiguredCar(supra, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    rearWing: 'remove',
  });
  assert.equal(removeWingOut.breakdown.totalWeightDeltaKg, -6);
  assert.ok(removeWingOut.configuredCar.latG120! < supra.latG120!);
  assert.ok(removeWingOut.configuredCar.topSpeedKmh! > (supra.stockTopSpeedKmh ?? supra.topSpeedKmh!));

  const raceHoodOut = computeConfiguredCar(supra, {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    hood: 'race',
  });
  assert.equal(raceHoodOut.breakdown.totalWeightDeltaKg, -12);
  if (supra.enginePosition === 'Front') {
    assert.equal(raceHoodOut.breakdown.totalFrontDeltaPct, -1);
  }

  // 4. Continuous Engine Headroom Scaling (no jagged jump at 400 hp)
  const car395: Car = {
    ...supra,
    name: 'Test 395hp',
    powerHp: 395,
    torqueNm: 450,
    engine: '3.0L I6',
  };
  const car405: Car = {
    ...supra,
    name: 'Test 405hp',
    powerHp: 405,
    torqueNm: 460,
    engine: '3.0L I6',
  };
  const raceExh395 = estimateOptionUpgradeDelta(car395, DEFAULT_INSTALLED_BUILD_CONFIG, 'exhaust', 'race');
  const raceExh405 = estimateOptionUpgradeDelta(car405, DEFAULT_INSTALLED_BUILD_CONFIG, 'exhaust', 'race');
  assert.ok(
    Math.abs(raceExh395.powerDeltaHp - raceExh405.powerDeltaHp) <= 3,
    `No jagged 400 hp cliff: 395hp gained +${raceExh395.powerDeltaHp} hp vs 405hp gained +${raceExh405.powerDeltaHp} hp`
  );

  // 5. 1:1 Catalog Part-Card Preview Parity with Active Engine Swap
  const swappedConfig = {
    ...DEFAULT_INSTALLED_BUILD_CONFIG,
    engineSwap: '6.2L V8',
  };
  const catalogKeysToVerify: Array<{
    subId: string;
    optId: string | number;
    configKey: keyof typeof DEFAULT_INSTALLED_BUILD_CONFIG;
  }> = [
    { subId: 'exhaust', optId: 'race', configKey: 'exhaust' },
    { subId: 'camshaft', optId: 'race', configKey: 'camshaft' },
    { subId: 'aspirationSwap', optId: 'twin-turbo', configKey: 'aspirationSwap' },
    { subId: 'tireCompound', optId: 'slick', configKey: 'tireCompound' },
    { subId: 'rimStyle', optId: 'specialized-light', configKey: 'rimStyle' },
    { subId: 'engineSwap', optId: 'Racing 7.2L V8', configKey: 'engineSwap' },
  ];

  for (const item of catalogKeysToVerify) {
    const sub = FH6_UPGRADE_SUBCATEGORIES.find((s) => s.id === item.subId)!;
    const opts = sub.getOptions(wuling, swappedConfig);
    const cardOpt = opts.find((o) => o.id === item.optId)!;
    assert.ok(cardOpt, `Expected option ${item.optId} in ${item.subId}`);

    const actualDelta = estimateOptionUpgradeDelta(wuling, swappedConfig, item.configKey, item.optId);
    assert.equal(
      cardOpt.weightDeltaKg,
      actualDelta.weightDeltaKg,
      `${item.subId}.${item.optId} card weightDeltaKg must equal computeConfiguredCar delta`
    );
    assert.equal(
      cardOpt.piDeltaEstimate,
      actualDelta.piDelta,
      `${item.subId}.${item.optId} card piDeltaEstimate must equal computeConfiguredCar delta`
    );
    if (actualDelta.powerDeltaHp !== 0) {
      assert.ok(
        cardOpt.statBadge?.includes(`${actualDelta.powerDeltaHp >= 0 ? '+' : ''}${actualDelta.powerDeltaHp} hp`),
        `${item.subId}.${item.optId} statBadge (${cardOpt.statBadge}) must include exact HP delta ${actualDelta.powerDeltaHp}`
      );
    }
  }
});


test('extractPIClass recognizes the X performance class', () => {
  assert.equal(extractPIClass('X 999'), 'X');
  assert.equal(extractPIClass('x 999'), 'X');
});

test('Cap-aware optimizer repairs the Renault 5 Turbo A-700 Auto-Build overshoot', async () => {
  const { optimizeAutoBuildToTargetClass } = await import('./autoBuildOptimizer');
  const { autoBuildToTargetClass, computeConfiguredCar } = await import('./tuningCalculations');
  const renault5 = INITIAL_CARS.find((c) => /Renault 5 Turbo/i.test(c.name));
  assert.ok(renault5, 'Renault 5 Turbo must exist');

  const originalCandidate = autoBuildToTargetClass(renault5, 'A', 'forzafire', 'circuit');
  const originalPi = computeConfiguredCar(renault5, originalCandidate).breakdown.upgradedPiNumber;
  assert.ok(
    originalPi > 700,
    `Regression fixture must reproduce the old overshoot; got ${originalPi}`
  );

  const optimized = optimizeAutoBuildToTargetClass(
    renault5,
    'A',
    'forzafire',
    'circuit'
  );

  assert.ok(
    optimized.calculatedPi <= 700,
    `Optimized Renault 5 Turbo build must stay at or below A 700; got ${optimized.calculatedPi}`
  );
  assert.equal(optimized.withinTarget, true);
  assert.equal(
    optimized.calculatedPi,
    computeConfiguredCar(renault5, optimized.config).breakdown.upgradedPiNumber
  );
});

test('Cap-aware Auto-Build stays within every FH6 PI class ceiling', async () => {
  const { optimizeAutoBuildToTargetClass } = await import('./autoBuildOptimizer');
  const { computeConfiguredCar } = await import('./tuningCalculations');
  const sera = INITIAL_CARS.find((c) => c.name === 'Toyota Sera' && c.year === 1991);
  assert.ok(sera, '1991 Toyota Sera must exist');

  const targets = [
    ['D', 400],
    ['C', 500],
    ['B', 600],
    ['A', 700],
    ['S1', 800],
    ['S2', 900],
    ['R', 998],
    ['X', 999],
  ] as const;

  for (const [targetClass, cap] of targets) {
    const optimized = optimizeAutoBuildToTargetClass(
      sera,
      targetClass,
      'forzafire',
      'circuit',
      { maxEvaluations: 420, maxPasses: 2 }
    );
    const independentlyCalculated = computeConfiguredCar(sera, optimized.config);

    assert.equal(optimized.targetClass, targetClass);
    assert.equal(optimized.targetCap, cap);
    assert.ok(
      optimized.calculatedPi <= cap,
      `Auto-Build for ${targetClass} must not exceed ${cap}; got ${optimized.calculatedPi} (${optimized.calculatedClass})`
    );
    assert.equal(optimized.withinTarget, true);
    assert.equal(optimized.inTargetClass, optimized.calculatedClass === targetClass);
    assert.equal(
      optimized.calculatedPi,
      independentlyCalculated.breakdown.upgradedPiNumber,
      'Optimizer result must report computeConfiguredCar PI'
    );
    assert.equal(
      optimized.calculatedClass,
      independentlyCalculated.configuredCar.piClass,
      'Optimizer class must match the configured car'
    );
    assert.ok(optimized.evaluatedCandidates > 0);
    assert.ok(optimized.remainingPi >= 0);
  }
});

test('Cap-aware Auto-Build reports when the stock car cannot reach a lower requested class', async () => {
  const { optimizeAutoBuildToTargetClass } = await import('./autoBuildOptimizer');
  const car = INITIAL_CARS.find(
    (c) => c.name === "Ferrari FXX-K Evo 'Welcome Pack'" && c.year === 2018
  );
  assert.ok(car, '2018 Ferrari FXX-K Evo Welcome Pack must exist');

  const optimized = optimizeAutoBuildToTargetClass(
    car,
    'D',
    'forzafire',
    'circuit',
    { maxEvaluations: 240, maxPasses: 2 }
  );

  assert.equal(optimized.targetCap, 400);
  assert.equal(optimized.withinTarget, false);
  assert.ok(
    optimized.calculatedPi > optimized.targetCap,
    `An impossible D-class build must remain honestly over-cap, got ${optimized.calculatedPi}`
  );
});

test('Auto-Build never overrides calculated PI, and legacy overrides cannot force PI after build edits', async () => {
  const {
    autoBuildToTargetClass,
    computeConfiguredCar,
  } = await import('./tuningCalculations');

  const car = INITIAL_CARS.find(
    (c) => c.name === 'Toyota Sera' && c.year === 1991
  );
  assert.ok(car, '1991 Toyota Sera must exist');

  const autoBuild = autoBuildToTargetClass(car, 'S1', 'forzafire', 'circuit');
  assert.equal(
    Object.prototype.hasOwnProperty.call(autoBuild, 'targetPiOverride'),
    false,
    'Auto-Build must return installed parts, never a forced target PI'
  );

  const editedConfigs = [
    {
      name: 'drivetrain edit',
      config: { ...autoBuild, drivetrainSwap: 'AWD' as const },
    },
    {
      name: 'engine swap edit',
      config: { ...autoBuild, engineSwap: '5.2L V10', aspirationSwap: 'stock' as const },
    },
    {
      name: 'aspiration edit',
      config: { ...autoBuild, aspirationSwap: 'centrifugal' as const },
    },
    {
      name: 'quick-install edit',
      config: { ...autoBuild, weightReduction: 'race' as const },
    },
  ];

  for (const { name, config } of editedConfigs) {
    const calculated = computeConfiguredCar(car, config);
    const legacyConfig = {
      ...config,
      targetPiOverride: 'X 999',
    };

    const withLegacyOverride = computeConfiguredCar(car, legacyConfig);

    assert.equal(
      withLegacyOverride.breakdown.upgradedPiNumber,
      calculated.breakdown.upgradedPiNumber,
      `${name} must use calculated PI, not a stale legacy override`
    );
    assert.equal(
      withLegacyOverride.configuredCar.pi,
      calculated.configuredCar.pi,
      `${name} must display the calculated PI string`
    );
  }
});

