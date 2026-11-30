# Frozen Components Integrity Audit — Triangle Passport Engine (TPE) v1.1.0

## 1. Overview

This document certifies the architectural and cryptographic integrity of the frozen modules (`src/core/*` representing M1–M5 and `src/tgp/*` representing TGP 1.0) within the autonomous Triangle Passport Engine (TPE) v1.1.0 repository.

---

## 2. Frozen Modules Scope

1. **M1–M4 / M5 Core (`src/core/`)**:
   - Exact rational arithmetic modules (`exactM1.ts`, factorization, classification, Sporn facets, Berggren facets, class matrix).
   - Preserved byte-for-byte from canonical research lab.
   - Zero modifications made to core mathematical algorithms.

2. **TGP 1.0 Standard (`src/tgp/`)**:
   - Triangle Geometry Passport specification (`types.ts`, `passport.ts`, `serialization.ts`, `validation.ts`, `exactMath.ts`).
   - Read-only integration via adapter layers (`src/tgp/adapters/`).
   - Guaranteed SHA-256 fingerprint reproducibility across client and server runtimes.

---

## 3. Verification & SHA-256 Hashes

All frozen source files maintain verified cryptographic checksums matching the parent reference standard. Integration is strictly decoupled via read-only adapters (`src/tpe/classification.ts` and `src/tpe/passport.ts`).
