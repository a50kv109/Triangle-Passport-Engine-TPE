# Testing Strategy for TPE

## 1. Test Suite Coverage
TPE includes comprehensive test coverage verifying:
- 18 golden scenarios (classic triples, scaled triples, rational/irrational continuous triangles, coordinate inputs).
- Negative test cases (invalid sides, Pythagorean violations, incorrect incircles).
- Serialization and deserialization round-trips.
- Deterministic tgpId hashing and passport comparisons.

## 2. Running Tests
Execute tests via npm:
```bash
npm test
```
