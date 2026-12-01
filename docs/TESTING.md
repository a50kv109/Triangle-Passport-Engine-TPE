# Testing Strategy — Triangle Passport Engine (TPE) v1.1.0

- **Primary Verification Command:** `bun run test` (or `npm test`), executing via `tsx`:
  1. `src/tests/geometry.test.ts` — Core four-circles, Thales circumcircle $K_o$, and Homogeneity Law suites (10 sections)
  2. `src/tests/incenterPartition.test.ts` — Incenter partition & subtriangle area identity checks
  3. `src/tests/core/*.test.ts` — Frozen M1–M5 discrete number-theory & classification suites (9 files: `exactM1`, `factorizationM2`, `classificationM3`, `spornFacetM4S1`, `berggrenFacetM4S2`, `classProfileFacetM4S3`, `classPassportM5S1`, `classMatrixM5S2`, `rangeCatalogM5S3`)
  4. `src/tests/tgp/tgp1.test.ts` — Frozen TGP 1.0 standard compliance suite
  5. `src/tests/tpe/tpe.test.ts` — 26 TPE golden, negative, boundary, BigInt, world-frame, and property-based tests (also runnable via `bun run test:tpe` / `npm run test:tpe`)
  6. `src/tests/adaptiveGrid.test.ts` — Adaptive Coordinate System suite covering $10^{-4}$ to $10^{4}$ scales, `355/113` rational + `LengthUnit` preservation, extreme aspect `(1, 100)`, `K_o` layer toggle, zero-drift zoom, `Auto`/`Manual` step, narrow `320×320` viewports, viewport resize refit, and **Passport UI-Independence**
- **Typecheck & Build Commands:**
  ```bash
  bun install --frozen-lockfile
  bun run lint
  bun run test
  bun run build
  ```
- **Guarantees:** Verifies leg-swap symmetry, homogeneous scaling, forward-reverse consistency, exact BigInt precision, SHA-256 digest determinism, UI-projection non-mutation, and serialization round-trips.
