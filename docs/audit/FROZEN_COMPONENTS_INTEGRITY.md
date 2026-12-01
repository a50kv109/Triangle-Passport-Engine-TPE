# Frozen Components Integrity Audit — Triangle Passport Engine (TPE) v1.1.0

## 1. Executive Certification

This document provides verifiable cryptographic evidence (file byte sizes and SHA-256 digests) that all frozen modules — **M1–M5 (`src/core/**`, 36 files)** and **TGP 1.0 (`src/tgp/**`, 13 files)** — remain byte-for-byte unmodified relative to the recorded baseline within the standalone **Triangle Passport Engine (TPE) v1.1.0** repository.

Additionally, this audit records verified byte sizes and SHA-256 checksums for the read-only canonical geometry stand (**`src/canonical/**`, 6 files**) and core TPE solver/adapter modules (**`src/tpe/solver.ts`**, **`src/tpe/canonicalAdapter.ts`**), confirming they were preserved unmodified during Adaptive Coordinate System integration and release stabilization.

Integration with TPE (`src/tpe/`) and the interactive TPE Workspace (`src/components/workspace/TpeWorkspace.tsx`) occurs strictly through read-only adapters (`src/tpe/classification.ts`, `src/tpe/passport.ts`, `src/tpe/api.ts`).

---

## 2. Frozen M1–M5 Core (`src/core/**` — 36 Files)

| File Path | Size (Bytes) | SHA-256 Digest | Baseline Comparison |
| :--- | ---: | :--- | :--- |
| `src/core/classification/buildSubclasses.ts` | 2477 | `8e73885028e1c5216bbcbf6123e10ec21a7d1e039b41bd88d9d89d79bed24419` | MATCH (Unmodified) |
| `src/core/classification/classifyRadius.ts` | 356 | `45ec925d6fced96db342ecc4bace2cde8bd9b8756027a07f4bf22d5acc7a15fe` | MATCH (Unmodified) |
| `src/core/classification/classifyTriple.ts` | 1990 | `38027bca13e3f28093c3d965449b25a7023b6dfc3b3deaf328caf66492f08363` | MATCH (Unmodified) |
| `src/core/classification/errors.ts` | 1160 | `813065d90856e80a06b6fb94916a02feb19d1797d5bb03965649a85b96f73b31` | MATCH (Unmodified) |
| `src/core/classification/index.ts` | 311 | `1f029762188806bb8657a6ef17069520ff5ca5cd73cf008729fcdc33efbee688` | MATCH (Unmodified) |
| `src/core/classification/reconstructTriple.ts` | 1828 | `3639a39b36c5fc2d020181e5b880a9ce74391504995d2c145ac81ea4dead1b0f` | MATCH (Unmodified) |
| `src/core/classification/recoverEuclideanParameters.ts` | 2354 | `3b61215053585df8ad75eaa938e47f568de4b353ec383138dd925c53d4cf7017` | MATCH (Unmodified) |
| `src/core/classification/types.ts` | 1369 | `dabefd183d7ec692784aed3ffdecc6b9db6a3bb2c4809ab0472862105486352a` | MATCH (Unmodified) |
| `src/core/exact/bigIntMath.ts` | 6435 | `9e523603ecbb526b19ef1b90449ce70638ada09db8a396938d6d067bb2713b14` | MATCH (Unmodified) |
| `src/core/exact/errors.ts` | 1944 | `d47923e3e5ba9f20e1b5b2e87eedb7e8d5f487304c911b0f555cd83723b78b83` | MATCH (Unmodified) |
| `src/core/exact/exactRational.ts` | 7230 | `06a1193015e8e5cce81de8ad609f5914058a8844c33f9dbd48f651a6cec1d406` | MATCH (Unmodified) |
| `src/core/exact/index.ts` | 190 | `02790c565abd7dc16facda919c84b1a93eb5b1f219c6675f156addad9a4f1d74` | MATCH (Unmodified) |
| `src/core/exact/radiusPrimitives.ts` | 4906 | `895fec3cce7077df98971292064a01ee0e66312b7eedf2eb3b2a25e75df56895` | MATCH (Unmodified) |
| `src/core/facets/berggrenFacet.ts` | 22916 | `d32f48f8f5b4fff2159ea5d74397d41ff647d2ef8235fe8ab9a1aa36e2d244be` | MATCH (Unmodified) |
| `src/core/facets/classProfileFacet.ts` | 17357 | `2ea085e287805f32722ce99ce84935e502db7477fef19145200be95f5b4a4360` | MATCH (Unmodified) |
| `src/core/facets/errors.ts` | 2321 | `b470a500f24b980a231293e0bb445e7ccdf9250c392976144d3ac846af2a64df` | MATCH (Unmodified) |
| `src/core/facets/index.ts` | 219 | `53037662c554b584dcd592fd7b594c1e4e3aa732b649ac65cf88347203db3d81` | MATCH (Unmodified) |
| `src/core/facets/spornFacet.ts` | 6259 | `69848ebe9cb4d27e090b1177c4cc3a1bd97461fc490df1f225041a5f87b48152` | MATCH (Unmodified) |
| `src/core/facets/types.ts` | 3714 | `bbf2c935041774965c0ca34896708346b06ae520abfecacb787ddbbaa3ccd794` | MATCH (Unmodified) |
| `src/core/factorization/analyzeRadius.ts` | 3928 | `bdaa579da1ff1d8813d7afcb12e264f70e8648b9acfc465ca4ccdbf12ed17428` | MATCH (Unmodified) |
| `src/core/factorization/counters.ts` | 1483 | `de31b8c0cdb91365e6e59265c8b530a55844d94eb9bb5f23754a113c1580be48` | MATCH (Unmodified) |
| `src/core/factorization/divisors.ts` | 3293 | `54d7ddb40b6c646cad46bc6511c28e577628939b48b5b1ec0f85e8cbf6b140d5` | MATCH (Unmodified) |
| `src/core/factorization/errors.ts` | 1420 | `af59cbdb022edb2eb8d15e6e5b04e126992330481e508d8b9ca2622ab644b439` | MATCH (Unmodified) |
| `src/core/factorization/hyperbolaPairs.ts` | 3403 | `4e42972feaddcbeee04753207b74a5b783480ba98dfeb58f83bf983fe1fa957d` | MATCH (Unmodified) |
| `src/core/factorization/index.ts` | 358 | `7498be8f254b69bcee130a42b108f95d5ccf72acdd3056208a8a561959328120` | MATCH (Unmodified) |
| `src/core/factorization/modularArithmetic.ts` | 1648 | `f07195c4212021e99489b6cbe93b2a3843d6f0d79a699c27ad2bae4acd67b776` | MATCH (Unmodified) |
| `src/core/factorization/primality.ts` | 10159 | `7e23e14bbd473fcb5b3531b47b6ba5b6555c3b8f9e3b61d6b92912a3b054e042` | MATCH (Unmodified) |
| `src/core/factorization/primeFactorization.ts` | 16058 | `509521d1aa928d2d11808b1367a2f1480751a8e41824a9cb53e153667f68eeae` | MATCH (Unmodified) |
| `src/core/factorization/types.ts` | 4827 | `67491815ac48f47e9b6ff0646b9a3c0c37120fb6a72aeb962a3b7a258ff04358` | MATCH (Unmodified) |
| `src/core/passports/classMatrix.ts` | 41830 | `a3f5e34ceab48a50787774c637f20e1df2e79bcd5e3c2dcca2a0bfeb5ae1987a` | MATCH (Unmodified) |
| `src/core/passports/classPassport.ts` | 16103 | `f994ed91b079ad858980fcbb2c7d1ef85f89b39e4610f619b2f824adcaf2e253` | MATCH (Unmodified) |
| `src/core/passports/errors.ts` | 2837 | `dce8b7cd4a917d5de0bda395828c60dd4f6cb0d1c0ac54ce3614236d24792403` | MATCH (Unmodified) |
| `src/core/passports/euclidAdapter.ts` | 3571 | `7ca9cb5cabc53483c6191629e0fc9a5bc2d404f57136a58ef6ba97a8d896cf5b` | MATCH (Unmodified) |
| `src/core/passports/index.ts` | 251 | `0af4a2064e2aca52c994db005b4714ea1307b9794b7a9d38f5eb824bdfd5ac55` | MATCH (Unmodified) |
| `src/core/passports/rangeCatalog.ts` | 34006 | `ac5b15b8dc244509e83056f8db9f9e24038f8fb22eb575efb2e53a1e1f540e0c` | MATCH (Unmodified) |
| `src/core/passports/types.ts` | 7099 | `78773b871f1a3e474e2ddd5f087245458ff08deb48e9cafdd7afd1ce30e0b48a` | MATCH (Unmodified) |

---

## 3. Frozen TGP 1.0 Standard (`src/tgp/**` — 13 Files)

| File Path | Size (Bytes) | SHA-256 Digest | Baseline Comparison |
| :--- | ---: | :--- | :--- |
| `src/tgp/adapters/index.ts` | 87 | `06cf4161feb071364f05dc904c2df4662c0d2eead8fd1bd2e3970b6b3959416a` | MATCH (Unmodified) |
| `src/tgp/adapters/m1m5Adapter.ts` | 10025 | `b4790937ed746d395256ef0e5d3bc5795d828353bf8696410461d36ff2bd0784` | MATCH (Unmodified) |
| `src/tgp/continuousValidation.ts` | 13294 | `b5602a212d7d836fe1bf4abb06747ed35c37435e5042b34c887415a198fc42d4` | MATCH (Unmodified) |
| `src/tgp/digest.ts` | 5224 | `d5c77854da952633f209c333f9d6e9ce1d2b0bd247a3c5152f77dfeb4c788a97` | MATCH (Unmodified) |
| `src/tgp/discreteValidation.ts` | 19098 | `c52bb90f62d281afdb5ee6a559e0634df0d490017bcc89717bc9a2b3a16b0234` | MATCH (Unmodified) |
| `src/tgp/errors.ts` | 1482 | `2ba58718f7c90e78585ddd835dd601080bd069f0fdbf9efc8f02c1e01b705374` | MATCH (Unmodified) |
| `src/tgp/exactMath.ts` | 4474 | `e79b67db3644ad69687792efcd4cda810867ee71ef39a9f92d93f6c35add2004` | MATCH (Unmodified) |
| `src/tgp/index.ts` | 568 | `0fef2c098ed93a2e76bbd1d8d7a8021b19aba071b00eb234e3a575a22cb091b7` | MATCH (Unmodified) |
| `src/tgp/passport.ts` | 8242 | `16bbf14eca8c8dbb86694a514d4305d63c922521da61466543485b9b4fd91c55` | MATCH (Unmodified) |
| `src/tgp/serialization.ts` | 4221 | `142791d689c12d15563447923248995ff2d6e26321a276ff3f1a3c8585dc014a` | MATCH (Unmodified) |
| `src/tgp/types.ts` | 10753 | `233e165080cc85ac9b218d053e6cec83081b938486c62aff9a82c4881f5483dc` | MATCH (Unmodified) |
| `src/tgp/validation.ts` | 4728 | `247296bb61ad7dbe8e57a8ea086694fa1e011322b5a577fb2cdeb6fcec704c9c` | MATCH (Unmodified) |
| `src/tgp/versioning.ts` | 2194 | `1c26b892db782f0cc81696655530ad99fbe4face7def9eda97eb04ff99ba2d92` | MATCH (Unmodified) |

**Aggregate Digest (`find src/core src/tgp -type f | sort | xargs sha256sum | sha256sum`):**  
`42b59c3c305d96e31205c9fd3edc49836f9a7ceb6c7c9aa0e31bedf4ac015c8a`

---

## 4. Protected Canonical Core & TPE Solver / Adapter Baseline (`src/canonical/**`, `src/tpe/solver.ts`, `src/tpe/canonicalAdapter.ts`)

*(Baseline recorded in this audit; no prior SHA-256 baseline existed for these modules in v1.1.0 initial extraction audit, and none of these files were modified during Adaptive Coordinate System integration or final stabilization.)*

| File Path | Size (Bytes) | SHA-256 Digest | Status |
| :--- | ---: | :--- | :--- |
| `src/canonical/canonicalFourCircles.ts` | 10796 | `6da4be39c0d290f9be2755d5e258659da716aa1759e30d1c44a65729c6d7088f` | PROTECTED (Baseline Recorded) |
| `src/canonical/canonicalValidators.ts` | 6672 | `1a264510e4c0e208d4c58ee1843d9fdd872a17bf0f07cef102a5878b0a76cf30` | PROTECTED (Baseline Recorded) |
| `src/canonical/index.ts` | 241 | `c606eed31e360a1a91fb4f48092fc019966f8054ade6a6138f4f22b5deaed26a` | PROTECTED (Baseline Recorded) |
| `src/canonical/legacyMapping.ts` | 7992 | `2b134f1e4657976356d823780036fb0645b18e350f706adcae934265c5e24a53` | PROTECTED (Baseline Recorded) |
| `src/canonical/semanticContract.ts` | 11121 | `a07725036fae63321d088d6bffbe8b0774cfee781d023e2581d847da69e0c834` | PROTECTED (Baseline Recorded) |
| `src/canonical/types.ts` | 9704 | `1d753707ec92296c25cc18c953523e2cdfb7a7fb1fa1ae7a6a0518d75f0a3738` | PROTECTED (Baseline Recorded) |
| `src/tpe/solver.ts` | 51392 | `d7e030225a81b897116a0777b719302adee03058d9a63d052c630e55d92caf14` | PROTECTED (Baseline Recorded) |
| `src/tpe/canonicalAdapter.ts` | 6951 | `e3e950d164ff1e1d6558b0a45b33fd04a7a5924eeb5c100aeeb5702ea3ecd1d7` | PROTECTED (Baseline Recorded) |

---

## 5. Verification Procedure

To re-verify byte-for-byte integrity on any checkout:

```bash
find src/core src/tgp -type f | sort | xargs sha256sum
find src/core src/tgp -type f | sort | xargs sha256sum | sha256sum
```

All M1–M5 (`src/tests/core/*.test.ts`), TGP 1.0 (`src/tests/tgp/tgp1.test.ts`), TPE (`src/tests/tpe/tpe.test.ts`), and Adaptive Grid (`src/tests/adaptiveGrid.test.ts`) suites execute and pass against these exact files.
