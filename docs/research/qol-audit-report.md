# FH6 Apex QoL Audit Report

**Audit date:** 2026-12-28  
**Repository baseline:** `main` at `a62c0107255a1fc9c83af3ed8e6d0ed6dc5b1267`  
**Scope:** usability, workflow continuity, data safety, feedback, and maintainability. PI formula accuracy was deliberately kept out of scope.

## Executive summary

FH6 Apex already has a substantial feature set: a 662+ vehicle roster, multi-criteria filtering and sorting, Wiki-backed metadata synchronization, per-car conversion/upgrade configuration, a tuning calculator, an upgrade advisor, saved tune sheets, and a bounded Auto-Build optimizer.

The largest remaining QoL opportunities are not additional dashboard panels. They are **preserving work, making outcomes explicit, and protecting user data**:

1. Persist installed build configurations and include them in saved setups.
2. Surface Auto-Build's real result status instead of discarding it.
3. Add a complete, versioned garage backup/restore flow.
4. Make imports duplicate-aware and safer.
5. Add undo or confirmation for destructive actions.
6. Make source freshness and Wiki-sync failures visible.

A few smaller inconsistencies were fixed in this PR: the non-functional “5-Slot Sync” badge was removed, the Autoshow now exposes X-class filtering, and the footer derives class caps from the canonical PI map.

## Verified observations

The audit reviewed `App.tsx`, `BuildConfiguratorBar.tsx`, `CarRoster.tsx`, `ImportModal.tsx`, `SavedTunes.tsx`, `TuningCalculator.tsx`, `UpgradeAdvisor.tsx`, `types/index.ts`, and the related calculation/filter utilities.

### 1. The “5-Slot Sync · Upgrade Shop ↔ Tuner” badge was only a label

In `BuildConfiguratorBar.tsx`, the badge was a static JSX `span` with no click handler, live status, or independent synchronization action. The actual build state is shared by the app, but the badge itself did not prove or trigger anything.

**Action:** removed the badge. The descriptive section title and its explanatory text remain.

### 2. Installed build configurations are held only in React state

In `App.tsx`, `buildConfigsByCarId` is initialized with `useState({})` and updated when the build changes. Cars and saved tunes have localStorage persistence effects, but `buildConfigsByCarId` does not. A browser refresh therefore resets installed build configurations to stock.

**Recommendation: P1 — persist per-car builds.**

Suggested design:
- Store a versioned map keyed by stable car ID.
- Validate and migrate stored configs on load.
- Keep saved builds isolated per vehicle.
- Add a “Reset this car's build” action that affects only the selected vehicle.
- Handle storage quota and corrupt JSON without blocking the app.

Suggested tests:
- Build config survives save/load and a simulated app restart.
- Saving one car does not mutate another car's configuration.
- Missing fields migrate to `DEFAULT_INSTALLED_BUILD_CONFIG`.
- Malformed JSON or an unknown config version falls back safely.
- Resetting one car leaves every other saved build untouched.

### 3. Saved tunes do not currently capture the installed upgrade configuration

`SavedTune` in `types/index.ts` records tune sliders and calculated car stats, but has no `InstalledBuildConfig` field. `handleSaveTune` stores the current configured vehicle's telemetry; `handleLoadSavedTune` selects the matching car and restores the tuning philosophy, but does not restore the upgrades that produced those stats.

This means a saved tune sheet may describe a car's upgraded weight, power, drivetrain, or PI without containing enough information to reconstruct the corresponding installed parts.

**Recommendation: P1 — make a saved setup reproducible.**

Suggested design:
- Add an optional, schema-versioned `buildConfig` to saved tune records.
- Store the PI/class and key calculated stats as a snapshot for comparison, not as overrides.
- On load, restore the car's build config first, then its tuning sliders and philosophy.
- Preserve backwards compatibility with existing tune JSON files that have no build config.

Suggested tests:
- Saving then loading a tune restores the exact installed part selections.
- Legacy tune records without a build config still load.
- A tune for one car cannot overwrite another car's active build.
- The loaded build is recalculated through `computeConfiguredCar()`; stored PI is never forced onto the UI.

### 4. Auto-Build status is calculated but discarded by both UI entry points

`optimizeAutoBuildToTargetClass()` returns `withinTarget`, `inTargetClass`, `calculatedPi`, `calculatedClass`, `remainingPi`, and search diagnostics. The handlers in `UpgradeAdvisor.tsx` and `TuningCalculator.tsx` currently consume only `optimized.config`.

The optimizer can therefore return a car that cannot reach the requested lower class, while the UI gives no clear explanation.

**Recommendation: P1 — display an honest Auto-Build result.**

Suggested display states:
- **Target reached:** “A 698 / 700 · 2 PI headroom”.
- **Under cap, lower class:** “Build is legal, but it did not reach the requested class”.
- **Impossible target:** “This car cannot be downgraded to D 400 using the available parts”.
- **Search limit:** explain that the result is the best candidate found within the bounded search, not a proven global optimum.

Suggested tests:
- Each result state maps to the correct message and status style.
- An over-cap/impossible target is never labelled successful.
- Both Auto-Build entry points show the same result for the same input.
- The reported PI equals a fresh `computeConfiguredCar(car, config)` evaluation.

### 5. Export and import cover different parts of the user's data

`SavedTunes.tsx` exports the saved tune array as JSON. `ImportModal.tsx` imports car records, while `App.tsx` stores cars, tunes, Wiki cache data, and build configurations separately. There is no single full-garage backup/restore operation.

**Recommendation: P1 — provide a versioned full backup.**

Suggested backup payload:
- schema version and export timestamp;
- custom/imported cars and user-edited metadata;
- saved tune sheets;
- per-car installed build configurations;
- optional user preferences (theme and relevant UI settings).

Do not bundle transient caches or downloaded images unnecessarily. Prefer compact car deltas and stable car IDs. A restore preview should show counts and conflicts before replacing anything.

Suggested tests:
- Backup round-trip preserves custom cars, saved tunes, and build configurations.
- Unknown future schema versions are rejected with a helpful message.
- Missing optional sections are treated as empty, not fatal.
- Restore preview identifies duplicate name/year records and ID collisions.
- Cancelled restore leaves current data byte-for-byte unchanged.

### 6. Appending imported cars has no duplicate-resolution step

The append path in `App.tsx` prepends the imported records to the current roster. The JSON parser in `ImportModal.tsx` generates fresh IDs, so importing the same source twice can create duplicate vehicle entries even when make/model/year are identical.

**Recommendation: P2 — add import deduplication and conflict preview.**

Suggested design:
- Match on normalized make/name + year, with an explicit override for legitimately distinct editions.
- Offer “skip duplicate”, “update existing”, or “import as separate entry”.
- Show duplicate counts before committing.
- Never silently replace user-edited or Wiki-verified fields.

Suggested tests:
- Re-importing the same file does not grow the roster.
- A same-name, different-year vehicle is not treated as a duplicate.
- Two distinct editions with an explicit discriminator remain separate.
- “Cancel” makes no roster changes.

### 7. Destructive actions have no undo window

Saved tune deletion calls the delete handler immediately. Replacing the roster is also a consequential operation. There is no short undo action for accidental deletions.

**Recommendation: P2 — add undo for saved-tune deletion and explicit confirmation for destructive restore/replace.**

Suggested tests:
- Delete shows an undo action for a short window.
- Undo restores the exact tune in its original order.
- Expired undo tokens cannot restore deleted items unexpectedly.
- Replace/restore confirmation is required; cancel preserves current data.

### 8. Clipboard export has no visible failure path

The saved tune copy action calls `navigator.clipboard.writeText()` directly. Clipboard access can fail in insecure contexts or when permission is denied.

**Recommendation: P2 — wrap clipboard operations and provide fallback feedback.**

Suggested tests:
- Successful copy shows a copied state.
- Rejected clipboard permission shows a recoverable error.
- Fallback copy path preserves line breaks, units, and the full tune sheet.

### 9. Wiki metadata has a useful verification flag, but freshness could be clearer

The app distinguishes Wiki-verified records from unverified records and supports per-car and batch synchronization. However, the vehicle UI does not clearly communicate when technical data was last refreshed or whether a failed sync left a record stale.

**Recommendation: P2 — add source and freshness metadata to the car detail view.**

Suggested design:
- Show “Wiki verified” and last-checked date where known.
- Distinguish “not found”, “request failed”, and “not yet checked”.
- Do not silently downgrade verified data after a temporary network failure.
- Keep the data source and date with future measured PI benchmarks.

Suggested tests:
- Failed refresh preserves existing verified data.
- A successful refresh updates the timestamp.
- An unavailable Wiki page is not marked verified.
- Stale data is labelled stale without being silently deleted.

## Changes included in this PR

| Change | Result | Regression coverage |
|---|---|---|
| Remove static five-slot sync badge | Done | Source diff review |
| Derive footer class-cap text from `FH6_CLASS_PI_CAPS` | Done | New formatting tests |
| Derive Autoshow PI filter options from the same class map | Done | New class-option test |
| Add X class to Autoshow filters | Done | New X-filter test |
| Keep the test command aware of the new test file | Done | `package.json` updated |

The source of truth for class boundaries is now shared. Future class additions or cap changes will flow into the footer and Autoshow filter without maintaining two extra hard-coded lists.

## Recommended implementation order

1. **Persist build configurations and include them in saved tunes.** This prevents loss of work and makes saved builds reproducible.
2. **Surface Auto-Build result feedback.** This improves trust and clarifies impossible targets.
3. **Full backup/restore.** This protects the user's garage before more data features are added.
4. **Import deduplication and conflict preview.** This prevents roster clutter and accidental updates.
5. **Undo/confirmation for destructive actions.** This reduces recovery pain.
6. **Wiki freshness and error states.** This makes external-data quality transparent.
7. **Clipboard fallback and smaller interaction refinements.**

## Validation status

The new tests were added to the project test command, but this branch has not been run on the user's laptop. Please run `npm test`, `npm run lint`, and `npm run build` after pulling the PR. This report does not claim that the existing PI estimator is game-accurate; that still requires matched in-game benchmark builds.
