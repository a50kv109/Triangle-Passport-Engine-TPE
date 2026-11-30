# Validation and Error Diagnostics

- **Validation Invariants (`TPE-VAL-01..10`)**: Positivity, Pythagorean theorem, triangle inequality, hypotenuse dominance, inradius identity, area consistency, tangent segment summation, active-frame tangency, shape ratio finiteness, and non-degeneracy.
- **Contradiction Diagnostics**: Non-mutating analysis returning `NO_SOLUTION` alongside `originalInput` and structured `suggestedCorrections`.
- **Error Classes**: `TpeError`, `TpeValidationError`, `TpeGeometricError`.
