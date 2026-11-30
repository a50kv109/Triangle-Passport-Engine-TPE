# Triangle Passport Engine (TPE) Public API

**Entry point:** `src/tpe/index.ts` (re-exporting `src/tpe/api.ts`)

## 1. Solver & Reconstruction Functions

### `solveTriangle(input: TriangleInput): SolveTriangleResult`
Reconstructs a right triangle from any full or partial parameter combination (`A, B, C, alpha, beta, gamma, r, S, P, p`, `angleUnit: 'deg' | 'rad'`, or 2D `vertices`).
Returns `status`: `'UNIQUE' | 'MULTIPLE' | 'INSUFFICIENT_DATA' | 'NO_SOLUTION' | 'INVALID_INPUT'`, `solution` / `solutions`, `familyDescription`, `contradictions`, and untouched `originalInput`.

### `reconstructTriangle(input: TriangleInput): SolveTriangleResult`
Alias of `solveTriangle` for semantic clarity in reconstruction workflows.

### `validateTriangleConstraints(input: TriangleInput): ConstraintValidationResult`
Parses and validates raw parameter domains (positivity, finiteness, acute angle ranges, tolerances) without throwing.

### `findTriangleFamily(constraints: FamilySearchConstraints): FamilySearchResult`
Performs Incircle-First search for triangles sharing inradius `r`, with optional bounds (`minA, maxA, minB, maxB, minC, maxC, minAlphaDeg, maxAlphaDeg`) and discrete filters (`integerOnly`, `primitiveOnly`, `classId`).

## 2. Canonical Geometry & Validation Functions

### `buildCanonicalGeometry(solution: TriangleSolution): CanonicalGeometryModel`
Bridges a solver solution to `CANONICAL_OPPOSITE_SIDE_V1` (`calculateCanonicalFourCircles`) and computes world-frame barycentric incenter `I`, touch points `Ta, Tb, Tc`, tangency residuals, incenter partition subtriangles, and `legacyOabMapping`.

### `buildIncircle(geometryOrSolution: CanonicalGeometryModel | TriangleSolution): CanonicalIncircleModel`
Extracts or builds the canonical inscribed circle model `Ki`.

### `buildTriangleGeometry(input: TriangleInput): TriangleGeometryModel`
Backward-compatible builder returning lossless string fields + attached `canonical` model; throws `TpeValidationError` or `TpeGeometricError` on invalid/unsolvable inputs.

### `validateTriangleGeometry(model: TriangleGeometryModel): TpeValidationReport`
Runs 10 checks (`TPE-VAL-01..10`) using pure `BigInt` arithmetic in `EXACT` mode and active-frame distance/interior checks for incircle tangency.

## 3. Classification & Passport Functions

### `classifyTriangle(target: TriangleSolution | TriangleGeometryModel): TpeClassificationResult`
Returns `{ status: 'APPLICABLE' | 'NOT_APPLICABLE', reason, classification }`. Attaches M1–M5 `TgpDiscreteClassification` strictly when `isExact` integer Pythagorean invariants hold; explicitly returns `NOT_APPLICABLE` for continuous/approximate triangles.

### `createTrianglePassport(inputOrSolution: TriangleInput | TriangleSolution): TpeEngineResult`
Executes the full pipeline (solve → canonical geometry → validate → classify → build `TgpPassport` + `TpeTrianglePassport`).

### `verifyTrianglePassport(passport: TgpPassport | TpeTrianglePassport): TpePassportVerificationResult`
Verifies both `TGP 1.0` passports (via `verifyTgpPassport`) and `TPE 1.1` passports (digest integrity, canonical tangency residuals, and M1–M5 domain rules).

### `compareTrianglePassports(passportA, passportB): PassportComparisonResult`
Compares domains, perimeters, inradii, and M1–M5 `classId` values across either `TgpPassport` or `TpeTrianglePassport`.

### `serializePassport(passport, options?)` / `deserializePassport(rawJson)`
Lossless JSON serialization and strict verifying deserialization supporting both `TGP 1.0` and `TPE 1.1` passports (alongside direct `serializeTgpPassport` / `deserializeTgpPassport`).
