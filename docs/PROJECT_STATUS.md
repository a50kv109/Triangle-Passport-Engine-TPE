# Project Status — Triangle Passport Engine (TPE) v1.1.0

This document summarizes the verified current state of the repository based on direct inspection of the source code, automated test suites, SHA-256 digests, and build configuration.

---

## 1. Implemented

- **TPE Engine (`src/tpe/`):**
  - `TriangleSolver` (`solver.ts`): Partial-parameter and 2D vertex reconstruction across `A, B, C, alpha, beta, gamma, r, S, P, p` (`deg`/`rad`), supporting `UNIQUE`, `MULTIPLE`, `INSUFFICIENT_DATA`, `NO_SOLUTION`, and `INVALID_INPUT` states with non-mutating diagnostics and Incircle-First family search (`findTriangleFamily`).
  - `exactHelpers.ts`: Pure `BigInt` integer roots/quadratics plus rational string parsing (`tryParseExactRationalString`, e.g., `"355/113"`).
  - `CanonicalGeometryAdapter` (`canonicalAdapter.ts`): Bridges solutions to `CANONICAL_OPPOSITE_SIDE_V1` (`src/canonical/canonicalFourCircles.ts`), world-frame barycentric incenter $I$, touch points $T_a, T_b, T_c$, tangency residuals, and legacy `OAB` mapping.
  - Validation & Classification (`validation.ts`, `classification.ts`): 10 invariant checks (`TPE-VAL-01..10`) and strict read-only `APPLICABLE` / `NOT_APPLICABLE` guards around frozen M1–M5 (`src/core/**`).
  - Passports & API (`passport.ts`, `api.ts`, `types.ts`): Issues `TgpPassport` (`1.0`) and `TpeTrianglePassport` (`1.1.0`) with optional `lengthUnit` provenance and deterministic SHA-256 digests (`tgpId`, `deterministicDigest`), serialization/deserialization, and passport comparison.
- **Adaptive Coordinate System (`src/geometry/adaptiveGrid.ts`, `CoordinateGrid.tsx`, `TpeCanonicalBoard.tsx`):**
  - Strict separation of mathematical coordinates, isotropic `ViewScale`, `AdaptiveGridScale` (`{1,2,5} × 10^k`, `Auto`/`Manual` step, anti-overlap `lineStride`/`labelStride`), and `DisplayPrecision` formatting.
  - Synchronous `AutoFit` initialization, viewport-resize & `K_o`-layer-aware refit, zero-drift cursor zoom, pan, and scale-proportional vertex dragging across $10^{-4}$ to $10^{4}$+ scales.
- **Standalone 7-Section Workspace (`src/App.tsx`, `src/components/workspace/TpeWorkspace.tsx`):**
  - Direct mounting of `TpeWorkspace` (`01. Constructor` through `07. Documentation`) with `RU / UK / EN` localization and live 3-zone synchronization.
- **Frozen Core Modules Preserved:**
  - M1–M5 (`src/core/**`, 36 files) and TGP 1.0 (`src/tgp/**`, 13 files) remain byte-for-byte unmodified (verified against baseline SHA-256 checksums in `docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`).

---

## 2. Tested (Local Execution)

- `bun run lint` (`tsc --noEmit`): passes with 0 errors.
- `bun run test` / `npm test`: passes across all test suites (`geometry.test.ts`, `incenterPartition.test.ts`, M1–M5 `src/tests/core/*.test.ts`, `tgp1.test.ts`, `tpe.test.ts` [26 tests], and `adaptiveGrid.test.ts` [12 tests covering 13+ scale/viewport/rational/Ko scenarios + Passport UI-Independence verification]).
- `bun run build` (`vite build`): builds cleanly into `dist/` with offline-bundled KaTeX CSS and fonts.
- `bun install --frozen-lockfile`: verified cleanly against aligned `bun.lock` (`"name": "triangle-passport-engine"`).

---

## 3. Not Yet Verified / External

1. **Automated Headless Browser / Visual E2E Testing (`NOT RUN`):** Chromium / Playwright binaries are not installed in this container; live mouse dragging, wheel zooming in a real browser DOM, and viewport pixel screenshots remain `NOT RUN`.
2. **Remote GitHub Actions CI (`NOT RUN` / `PENDING`):** `.github/workflows/ci.yml` has been updated to use `oven-sh/setup-bun@v2` + `actions/setup-node@v4` with `bun install --frozen-lockfile`, `bun run lint`, `bun run test`, and `bun run build`, but has not yet executed on GitHub until pushed to `https://github.com/a50kv109/Triangle-Passport-Engine-TPE`.
3. **Local Git Repository & Push (`BLOCKED` in Sandbox):** No `.git` repository or GitHub credentials exist in the container; initial commit and push must be executed locally by the repository owner.
