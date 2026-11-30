# TriangleSolver Specification

`TriangleSolver` (`src/tpe/solver.ts`) resolves right triangles from any subset of partial parameters (`A, B, C, alpha, beta, r, S, P, p`, angle units `deg`/`rad`, or 2D `vertices`).

## Resolution Statuses

- `UNIQUE`: Exactly one valid right triangle determined.
- `MULTIPLE`: Symmetric leg pairs or 1-parameter incircle family ($r$-only).
- `INSUFFICIENT_DATA`: Missing scale or degrees of freedom (e.g. angles-only).
- `NO_SOLUTION`: Contradictory overdetermined parameters or bound violations.
- `INVALID_INPUT`: Malformed numbers, non-positive lengths, or invalid angles.
