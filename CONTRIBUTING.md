# Contributing to Triangle Passport Engine (TPE)

Thank you for your interest in contributing to **Triangle Passport Engine (TPE)**! We welcome contributions that improve mathematical rigor, solver capabilities, visualization precision, documentation, or testing.

## Development Workflow

1. **Fork the Repository** and clone your fork locally.
2. **Install Dependencies** (Node.js 20+ and Bun; `bun.lock` is the reproducible lockfile):
   ```bash
   bun install --frozen-lockfile
   ```
3. **Run Tests** (executes geometry, incenter partition, M1–M5, TGP 1.0, TPE, and Adaptive Grid suites):
   ```bash
   bun run test   # or: npm test
   ```
4. **Type Checking**:
   ```bash
   bun run lint   # or: npm run lint
   ```
5. **Build Check**:
   ```bash
   bun run build  # or: npm run build
   ```

## Architectural Guidelines

- **Preserve Frozen & Protected Modules**: Do not modify files in `src/core/*` (M1–M5), `src/tgp/*` (TGP 1.0), `src/canonical/*`, `src/tpe/solver.ts`, or `src/tpe/canonicalAdapter.ts` unless explicitly approved with full integrity re-verification.
- **Strict Arithmetic Separation**: Keep exact integer operations in `BigInt` (`EXACT` mode) and continuous Euclidean computations in IEEE-754 `float64` (`APPROXIMATE` mode with explicit tolerances).
- **UI Projection Separation**: Keep viewport scaling, grid step (`AdaptiveGridScale`), and formatting strictly inside `src/geometry/adaptiveGrid.ts` and UI components so issued `TGP 1.0` / `TPE 1.1` passports never depend on UI transforms.
- **No Silent Mutation**: Never automatically rewrite contradictory user inputs. Report `NO_SOLUTION` with explicit `suggestedCorrections`.
- **Test Coverage**: Any new solver capability, adapter feature, or visualization invariant must include corresponding automated tests in `src/tests/tpe/tpe.test.ts` or `src/tests/adaptiveGrid.test.ts`.
