# Release Notes — Triangle Passport Engine (TPE) v1.1.0

**Release Date:** 2026-11-30  
**Version:** 1.1.0  
**Status:** Open-Source Release Candidate

## Highlights

- **`TriangleSolver`**: Autonomous reconstruction of right-angled triangles from partial parameters or 2D vertices, with contradiction diagnostics and 1-parameter incircle family search (`findTriangleFamily`).
- **`CanonicalGeometryAdapter`**: Unified integration with `CANONICAL_OPPOSITE_SIDE_V1` and world-frame barycentric incenter $I$ and touch points $T_a, T_b, T_c$.
- **Exact & Approximate Dual Arithmetics**: Strict separation between pure `BigInt` (`EXACT`) and IEEE-754 float64 (`APPROXIMATE`).
- **M1–M5 & TGP 1.0 Integration**: Read-only attachment of discrete Pythagorean classes when exact conditions hold, alongside `TpeTrianglePassport` and deterministic SHA-256 digests.
- **Comprehensive Test Suite**: 26 rigorous golden and property-based verification tests.
