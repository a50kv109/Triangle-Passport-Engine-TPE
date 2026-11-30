# TPE Core Contracts

## 1. Immutability & Determinism
- All passport objects and geometric models are deeply frozen (`Object.freeze`).
- Given identical inputs and domain modes, TPE guarantees identical `tgpId` generation and passport structures.

## 2. Separation of Domains
- **DISCRETE**: Integer side lengths, exact arithmetic (`BigInt`), lossless string representation, mandatory M1-M5 classification attachment when applicable.
- **CONTINUOUS**: Real/rational/irrational side lengths, float64 arithmetic with explicit tolerances (`absTol`, `relTol`), strict prohibition of classification blocks.

## 3. Error Handling
- Invalid inputs or invariant violations throw structured error types (`TpeValidationError`, `TpeGeometricError`, `TgpInvariantError`), preventing silent corruption or fallback approximations.
