# Triangle Passport Engine (TPE) & TGP 1.0

A deterministic geometric research laboratory and computation engine exploring right-angled triangles, inscribed circles (incircles), Pythagorean triples classification, partial-parameter reconstruction, and standardized **Triangle Geometry Passports (TGP 1.0 / TPE 1.1)**.

## Features
- **Partial-Parameter Triangle Solver**: Reconstruct unique or parametric families of right triangles from any subset of `A, B, C, alpha, beta, gamma, r, S, P, p` (in `deg` or `rad`) or arbitrary 2D `vertices`, with non-mutating contradiction diagnostics.
- **Incircle-First Reconstruction**: Explore continuous ($B = \frac{2r(A - r)}{A - 2r}, A > 2r$) and discrete M1–M5 ($xy = 2r^2$) families given inradius `r` and bounds.
- **Canonical Opposite-Side Geometry (`CANONICAL_OPPOSITE_SIDE_V1`)**: Unified vertex/side convention (`C=(0,0), A=(0,B), B=(A,0)`) plus full world-frame barycentric incenter $I$ and touch points $T_a, T_b, T_c$ under arbitrary 2D translations, rotations, and reflections.
- **Exact & Approximate Modes**: Strict separation between pure `BigInt` arithmetic and `float64` tolerance-controlled continuous geometry.
- **M1–M5 Classification Integration**: Explicit `APPLICABLE` vs `NOT_APPLICABLE` status with Euclidean parameters $(m,n,u,v)$, Sporn facets, and Berggren metadata strictly for verified integer Pythagorean triples.
- **Interactive 2-Mode UI**: Build/Reconstruct mode and Search-by-Radius mode with SVG tangency visualizations, repair suggestions, and `.json` passport export/comparison.

## Documentation
- Architecture & Specs: `docs/architecture/TPE_ARCHITECTURE.md`, `docs/architecture/TRIANGLE_SOLVER_SPEC.md`, `docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md`
- Mathematics: `docs/mathematics/TRIANGLE_RECONSTRUCTION_MODEL.md`
- API & Format: `docs/api/TPE_API.md`, `docs/api/TGP_FORMAT.md`
- Testing & Migration: `docs/development/TPE_TESTING_STRATEGY.md`, `docs/development/TPE_MIGRATION_REPORT.md`

## Running Tests & Build
```bash
npm test
npm run lint
npm run build
```
