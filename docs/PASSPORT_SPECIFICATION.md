# Passport Specification (TGP 1.0 & TPE 1.1)

- **TGP 1.0 (`TgpPassport`)**: Standalone, interoperable JSON format for right triangle geometry in either `DISCRETE` (`EXACT_INTEGER_STRING`) or `CONTINUOUS` (`APPROXIMATE_FLOAT64`) domains.
- **TPE 1.1 (`TpeTrianglePassport`)**: Extended passport wrapping `TgpPassport`, preserving raw input provenance, user leg orientation (`A_LT_B | A_EQ_B | A_GT_B`), canonical geometry, verification report, and deterministic SHA-256 digest (`tgpId`).
