# Contributing to Triangle Passport Engine (TPE)

Thank you for your interest in contributing to **Triangle Passport Engine (TPE)**! We welcome contributions that improve mathematical rigor, solver capabilities, documentation, or testing.

## Development Workflow

1. **Fork the Repository** and clone your fork locally.
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Run Tests**:
   Ensure all tests pass before making any modifications:
   ```bash
   npm test
   ```
4. **Type Checking & Linting**:
   ```bash
   npm run lint
   ```
5. **Build Check**:
   ```bash
   npm run build
   ```

## Architectural Guidelines

- **Preserve Frozen Modules**: Do not modify files in `src/core/*` (M1–M5) or `src/tgp/*` (TGP 1.0) unless explicitly instructed. They are treated as read-only components.
- **Strict Arithmetic Separation**: Keep exact integer operations in `BigInt` (`EXACT` mode) and continuous Euclidean computations in IEEE-754 `float64` (`APPROXIMATE` mode with explicit tolerances).
- **No Silent Mutation**: Never automatically rewrite contradictory user inputs. Report `NO_SOLUTION` with explicit `suggestedCorrections`.
- **Test Coverage**: Any new solver capability or geometric adapter feature must be accompanied by corresponding golden and property tests in `src/tests/tpe/tpe.test.ts`.
