# FH6 Auto-Build data sources and PI validation

Last reviewed: 2026-12-28

## Source hierarchy

### Official Forza data

- Car roster and stock PI: https://forza.net/fh6cars
- Car-specific engine swaps and base engine specifications: https://forza.net/fh6engines
- Release notes and newly added swap compatibility: https://support.forza.net/hc/en-us/sections/4406972821137-Forza-Horizon-6

These are the preferred references for stock PI, car identity, car availability, supported engine swaps, and published engine specifications. The published engine-swap table is updated as new series and cars are released.

### Independent community cross-checks

- ManteoMax's free Forza spreadsheets: https://manteomax.com/
  - Useful for checking car stats, engine swaps, rims, and roster changes.
- Forza6-db: https://forza6-db.milleni.me/
  - Community-maintained car/upgrade data, with a raw-data JSON export linked from the site.
  - Treat its provenance and game-build coverage as something to verify before importing.
- ForzaLabs: https://forza.labsgg.com/
  - Independent car, build, and upgrade database. Useful as a comparison source; check current access and field provenance.
- Forza Wiki: https://forza.fandom.com/wiki/Forza_Horizon_6
  - Existing MediaWiki integration in `src/services/forzaWikiApi.ts` already reads car pages, specs, and conversion sections. Use it as a cross-check, not as the only source.
- FH6 Compendium: https://github.com/mondrianaire/FH6-Compendium
  - Contains partial, player-captured shop-preview measurements for selected cars/builds. The data itself warns that part PI costs depend on the complete current build and that deltas do not transfer exactly between measurement bases.

## PI formula: what is and is not known

The public sources above provide useful stock PI, engine options, base engine specifications, and some measured part effects. They do not publish an authoritative formula that exactly reproduces the game's final PI after an arbitrary combination of upgrades.

Therefore:

1. `computeConfiguredCar()` remains the app's deterministic estimate/evaluator, not a claim to have reverse-engineered the game's proprietary PI calculation.
2. Auto-Build must compare every candidate using the same evaluator that the UI displays. It must never force the PI label to the requested class cap.
3. In-game upgrade-preview PI is the calibration reference. Capture the full build state and the resulting PI, not only an individual part's green HP badge.
4. Every benchmark should record the game build/series, car/year, stock PI, exact installed parts, drivetrain, aspiration, tire compound, resulting PI, and the source screenshot or recording.
5. Keep measured values separate from estimated values, with source, capture date, game version, and confidence attached.

## Recommended benchmark schema

Each measured build should contain at least:

- Stable car ID, make/model/year, and stock PI.
- Game version or Series and capture date.
- Exact installed part selection for every category (including stock selections).
- In-game PI before and after the upgrade set.
- In-game power, torque, weight, front balance, and tire compound where visible.
- Screenshot/recording reference and a confidence/provenance note.

A part-only delta should always be attached to its exact measurement base. PI is configuration-dependent, so a part's measured PI delta must not be treated as a universal constant.

## Licensing and reuse

Use external sites to verify facts and direct users to original material. Before copying, bundling, or redistributing any third-party database, spreadsheet, or code, confirm its licence and redistribution terms. A publicly reachable download is not automatically public-domain or permissively licensed.
