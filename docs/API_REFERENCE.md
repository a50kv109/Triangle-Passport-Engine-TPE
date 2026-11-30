# TPE Public API Reference

The public API is exported from `src/tpe/index.ts`:

- `solveTriangle(input)`, `reconstructTriangle(input)`
- `validateTriangleConstraints(input)`
- `findTriangleFamily(constraints)`
- `buildCanonicalGeometry(solution)`
- `buildIncircle(geometryOrSolution)`
- `buildTriangleGeometry(input)`
- `validateTriangleGeometry(model)`
- `classifyTriangle(target)`
- `createTrianglePassport(inputOrSolution)`
- `verifyTrianglePassport(passport)`
- `compareTrianglePassports(passportA, passportB)`
- `serializePassport(passport, options?)`
- `deserializePassport(rawJson)`
