# TPE v1.1.0 Runtime Verification Evidence

These JSON artifacts accompany `../TPE_INDEPENDENT_AUDIT_REPORT.md` and were generated/read back during the runtime verification phase dated 2026-12-01.

- `TPE_3-4-5_api_passport.json`: serialized through the existing TPE API from `{A:"3", B:"4"}` and accepted by `deserializePassport` / `verifyTrianglePassport`.
- `TPE_3-4-5_browser_download.json`: exact copy of the JSON downloaded from the TPE browser UI. SHA-256: `92f143be310c940583174be26e89ee99071c76c92715a23677d9b964394ace2c`.
- `TPE_3-4-5_tampered_C6.json`: negative fixture with `reconstruction.C` and `exactValues.C` changed to 6; the API verifier rejected the digest and independent arithmetic rejects `3²+4²=6²`.

The two valid passports have different deterministic digests because their input provenance differs (direct API input versus normalized UI form). Both verify. Full CLI outputs and the runtime scenario records are included in the audit report.
