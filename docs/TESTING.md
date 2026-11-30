# Testing Strategy

- **Test Suite**: `src/tests/tpe/tpe.test.ts` (26 comprehensive golden, negative, boundary, and property-based test cases).
- **Execution**:
  ```bash
  npm test
  ```
- **Guarantees**: Verifies leg-swap symmetry, homogeneous scaling, forward-reverse consistency, exact BigInt precision, SHA-256 digest determinism, and serialization round-trips.
