# M1–M5 Classification Integration

`classifyTriangle` (`src/tpe/classification.ts`) binds exact integer Pythagorean triangles to the M1–M5 discrete classification system (`src/core/*`).
- **Prerequisite**: `isExact === true` and exact integer Pythagorean invariants hold (`A^2 + B^2 = C^2`, `2r = A + B - C`).
- **Status**: Returns `APPLICABLE` with full class context (Euclid parameters $m,n,u,v$, Sporn facets, Berggren tree metadata) when $r \le 100,000$ (and M3 triple identity for larger $r$), or `NOT_APPLICABLE` for continuous/approximate triangles.
