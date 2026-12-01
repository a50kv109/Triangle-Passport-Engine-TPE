# TPE v1.1.0 — Independent Repository Audit

Date: 2026-12-01

## Verdict

**NOT READY** for GitHub synchronization. The local source is a ZIP extraction without `.git`, so history and full-tree divergence cannot be assessed. Required automated and browser checks could not run because Bun and `node_modules` are absent. No source changes were made.

> The status table in the initial-audit section below preserves the findings as they stood before runtime verification. Where it conflicts with the later Runtime Verification section, the later evidence supersedes that initial status. The repository/Git-history limitations remain current.

## Scope and baseline

- User-requested source folder: `/home/andrii/Общедоступные/Triangle-Passport-Engine-TPE-main`.
- It contains the TPE 1.1.0 source tree, `bun.lock`, and `.github/workflows/ci.yml`, but no `.git` directory.
- `/home/andrii/Общедоступные/Triangle-Passport-Engine-TPE-main (2)` is empty.
- Current Codex workspace is a separate empty projectless directory; it is not the repository.
- GitHub MCP returned the default-branch blobs for `README.md`, `package.json`, and `src/tpe/api.ts`. Their Git blob IDs match the local `git hash-object` results: `ccaea4f2…`, `eb39973f…`, and `6dc01dea…` respectively. This confirms those three files match the fetched GitHub versions, not the entire tree.
- No user modifications can be distinguished from ZIP contents because no Git history or baseline is present.

## Findings by area

| Area | Status | Evidence |
|---|---|---|
| Project/package inventory | PASS | `package.json` identifies version 1.1.0; `bun.lock` is present; CI uses Bun and Node 20. |
| API discoverability | PARTIAL | `docs/api/TPE_API.md` documents `src/tpe/index.ts`, solver, passport, and serialization APIs. No root `AGENTS.md`, `docs/AGENT_INTEGRATION.md`, or agent examples found. GitHub fetch for `docs/AGENT_INTEGRATION.md` returned 404. |
| Reconstruction and passport functions | PARTIAL | Source exports `solveTriangle`, `createTrianglePassport`, `serializePassport`, `deserializePassport`, and `verifyTrianglePassport`. `src/tests/tpe/tpe.test.ts` includes 3-4-5, contradictory 3-4-6, `r=2` ambiguity, and serialization round-trip cases. Tests were not executed. |
| JSON export | PARTIAL | `TpeWorkspace` serializes the selected passport and creates a browser Blob download (`handleDownloadJson`, around lines 626–652). Actual downloaded bytes were not checked in a browser. |
| JSON import/verification | PARTIAL | API `deserializePassport` parses and verifies TGP/TPE passports. UI code exposes paste-and-compare, but the visible comparison path calls `compareTrianglePassports` and does not deserialize/verify before comparing. No file-upload verification flow found. |
| Digest and mathematical validation | PARTIAL | `verifyTrianglePassport` checks TGP verification, deterministic digest, and canonical tangency residuals. The digest is an integrity check, not a cryptographic signature or proof of author identity. Runtime negative tamper scenarios were not executed. |
| Agent-ready distribution | PARTIAL | API is source-exported from `src/tpe/index.ts`; package is marked `private` and has no `exports` field or API-specific package entry point. A consumer needs the repository/toolchain or browser UI. |
| JSON Schema | NOT TESTED / GAP | No standalone JSON Schema file was found. Existing format documentation is not itself proof of schema validation. The UI documentation card mentions JSON schemas, but a schema artifact was not located. |
| Frozen M1–M5 and TGP 1.0 | PASS (hash inventory) | `find src/core src/tgp -type f | sort | xargs sha256sum | sha256sum` produced `42b59c3c305d96e31205c9fd3edc49836f9a7ceb6c7c9aa0e31bedf4ac015c8a`, matching `docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`. The inventory contains 49 files. All 8 individually recorded protected canonical/solver hashes checked with `sha256sum -c` passed. |
| Lint, tests, build | BLOCKED | `bun --version` returned `command not found`; `node_modules` is absent. Per project instructions, the lockfile is Bun's `bun.lock`; no package-manager substitution was attempted. |
| Browser/Adaptive Coordinate System | NOT TESTED | No server was launched and no real browser workflow, zoom/grid/viewport invariance, download, or console inspection was performed. |
| GitHub comparison and safe sync | BLOCKED | Source is not a Git checkout. Full-tree comparison, local history preservation, and sync readiness cannot be proven. No push or Git history operation was performed. |
| Shared ChatGPT discussion | NOT TESTED | The provided share URL could not be fetched through web access (cache miss); no claims from that discussion are assumed. |

## Agent scenario evidence

The tests encode relevant expectations, but none were executed:

- 3-4-5 passport construction: test case 1.
- 3-4-6 contradiction: test case 16 expects `NO_SOLUTION`.
- `r=2` alone: test case 14 expects `MULTIPLE` and a family explorer result.
- TGP/TPE serialization round-trip and verification: test case 23.

These are test definitions, not passing test evidence. No passport JSON was generated, downloaded, or independently tampered with during this audit.

## Required follow-up before a READY verdict

1. Run `bun install --frozen-lockfile`, `bun run lint`, `bun run test`, and `bun run build` in an authorized writable checkout.
2. Exercise the browser constructor and verify download contents, import/verification behavior, and zoom/grid/viewport invariance.
3. Add an agent entry document, practical integration/verification guide, and runnable examples if agent onboarding is a release goal. Clarify whether package publication is in scope; current `private: true` prevents ordinary package distribution.
4. Add or remove the UI claim about JSON schemas based on an actual schema artifact.
5. Verify damaged passports against both changed geometry and changed/recomputed digest. Treat SHA-256 as integrity metadata, not identity authentication.
6. Compare the complete source tree in a real clone against GitHub `main`, preserve the clone's history, and prepare changes for review. Do not push without explicit approval.

## Changes made

None. This audit report is a deliverable copy; no source files, frozen modules, or Git history were changed.

# Runtime Verification Phase (2026-12-01)

This is the follow-up to the initial independent audit above. It preserves the initial findings and updates the previously blocked runtime items. No feature or architecture changes were made. The only project-tree file written is this audit report; `node_modules/` and `dist/` were generated by the requested install/build. `package.json` and `bun.lock` hashes remained unchanged.

## Stage 1 — Environment

**PASS.** Node.js `v20.19.5`, npm `10.8.2`, Bun `1.4.5` (`a7733435c`), Linux x86_64. Bun was installed in `/tmp/tpe-bun-runtime` from the npm package registry; no system package manager or `sudo` was used. The first sandboxed network request failed with `ENOTFOUND registry.npmjs.org`; after network approval, the isolated install succeeded.

**PASS.** `bun install --frozen-lockfile` exited 0 and installed 61 packages. `package.json` SHA-256 remained `80e8743e55ea4e0383624506db62a0cbe7c5a2cd88441b29910f2cced35d98b5`; `bun.lock` remained `ed0851acb03dc907906cd0d57040133b6738ffe7f6f04a8da9b6139552b51057`.

## Stage 2 — Commands

| Command | Status | Evidence |
|---|---|---|
| `bun install --frozen-lockfile` | PASS | `/outputs/TPE_runtime_logs/bun-install.log`; 61 packages installed. |
| `bun run lint` | PASS | Exit 0; `tsc --noEmit`. Full output in `/outputs/TPE_runtime_logs/bun-run-lint.log`. |
| `bun run test` | PASS | Exit 0 after rerunning with local IPC permission. All 14 configured suites ran, including TGP 1.0, 26 TPE golden/property cases, and 8 Adaptive Grid cases. Full output in `/outputs/TPE_runtime_logs/bun-run-test.log`. |
| `bun run build` | PASS | Exit 0 after rerunning with filesystem permission. Vite 8.3.8 transformed 1,727 modules. It emitted a warning that `vite.config.ts` uses `__dirname` with native config loading. Full output in `/outputs/TPE_runtime_logs/bun-run-build.log`. |

The first test attempt failed before test execution with `EPERM` creating tsx's `/tmp/tsx-1000/10.pipe`; the first build attempt failed before bundling with `ENOENT` creating `node_modules/.vite-temp`. Both succeeded unchanged after allowing the required local IPC/filesystem operations; these were sandbox restrictions, not code failures.

## Stage 3 — TPE API scenarios

The harness `outputs/TPE_runtime_logs/runtime_verify.ts` imported the existing `src/tpe/index.ts` API and called `solveTriangle`. Full machine-readable output is in `outputs/TPE_runtime_logs/runtime-api.jsonl`.

| Input | Returned status and result | Mathematical check | Status |
|---|---|---|---|
| `{A:"3", B:"4"}` | `UNIQUE`; exact `A=3, B=4, C=5, r=1, S=6` | `3²+4²=5²`; `(3+4−5)/2=1`; `3×4/2=6` | PASS |
| `{A:"3", B:"4", C:"5"}` | `UNIQUE`; same exact values | Same identities passed | PASS |
| `{A:"3", B:"4", C:"6"}` | `NO_SOLUTION`; explanation identifies `A²+B²=C²` conflict | `9+16=25 ≠ 36` | PASS |
| `{r:"2"}` | `MULTIPLE`; describes a one-parameter family and requests another independent value | One radius does not determine a unique triangle | PASS |
| `{A:"6", r:"2"}` | `UNIQUE`; `A=6, B=8, C=10, r=2, S=24` | `36+64=100`; `(6+8−10)/2=2`; `6×8/2=24` | PASS |

The last result corrects the older prompt's suggested `B=6, C=6√2`: those sides have inradius `(6+6−6√2)/2 ≠ 2`. The actual TPE result `6–8–10` satisfies the stated inputs exactly.

## Stage 4 — Passport and tamper verification

**PASS.** `createTrianglePassport({A:"3", B:"4"})` created a TPE 1.1.0 passport. `serializePassport` produced JSON, which was saved to [`TPE_3-4-5_TPE_1.1.json`](runtime-evidence/TPE_3-4-5_api_passport.json) (11,277 bytes). The file was read again, parsed, and passed to `deserializePassport` and `verifyTrianglePassport`.

- TPE version: `1.1.0`; embedded TGP version: `1.0.0`.
- TGP metadata schema ID: `tgp.triangle-geometry-passport`; spec version: `1.0.0`.
- TGP validation reports `VALID`, `schemaCompatible=true`, `versionCompatible=true`, and all 10 invariants passed. `deserializePassport` accepted the structure. No standalone JSON Schema artifact was found; this check is the implementation's schema/version validation, not validation by a separately published JSON Schema.
- Deterministic TPE digest and reproducibility digest both equal `111c539473d6e8c00ff5c19b603a13fd438080df48987feb249c204a2b98f7b0`; API verification returned `isValid=true`, `digestMatches=true`, `canonicalResidualsOk=true`.
- Independent arithmetic on values read back from JSON confirmed `3²+4²=5²`, `r=(3+4−5)/2=1`, and `S=3×4/2=6`.
- Canonical coordinates read from the passport: `A=(0,4)`, `B=(3,0)`, `C=(0,0)`.

**PASS.** A copy was modified at `reconstruction.C` and `reconstruction.exactValues.C` from 5 to 6. The independent arithmetic check failed (`25 ≠ 36`); `verifyTrianglePassport` returned invalid with `digestMatches=false`, and `deserializePassport` rejected the altered passport. The intentionally invalid example is [`TPE_3-4-5_TPE_1.1_tampered_C6.json`](runtime-evidence/TPE_3-4-5_tampered_C6.json). Digest integrity and mathematical truth were recorded as separate checks. The API check on `{A:3,B:4,C:6}` independently returned `NO_SOLUTION`.

## Stage 5 — Browser

**PASS.** Vite dev server opened the real TPE app at `http://localhost:3000/`. In the UI, `A=3` and `B=4` were entered. The rendered SVG showed the two legs, hypotenuse `C=5`, incircle, incenter `I=(1,1)`, and touch points. UI status was `UNIQUE EXACT`, validation `PASS (10/10)`, and class `CL-R1-D2`.

**PASS.** Zoom changed from 82 to 100 px/unit; adaptive grid step changed from 1 to 0.5. The grid was then switched to manual and set to 0.2. Across these UI changes, the displayed sides, center/tangency values, and digest remained the same: `44ea0484f5e483b2ffdd442e2541ef2c0eee644119f57ca305c1d0ee2f149cd6`.

**PASS.** The Chrome `Завантажити .json` control produced `/home/andrii/Загрузки/TGP1-D-a0c681f7a94089d5-tpe_1_1.json` (11,384 bytes). The browser file was parsed and passed `deserializePassport` and `verifyTrianglePassport`; digest and canonical residual checks passed, embedded TGP reported `VALID` with 10/10 invariants, and independent exact arithmetic confirmed the 3-4-5 sides, radius, and area. Its SHA-256 is `92f143be310c940583174be26e89ee99071c76c92715a23677d9b964394ace2c`. An identical copy is available as [`TPE_3-4-5_browser_download_TPE_1.1.json`](runtime-evidence/TPE_3-4-5_browser_download.json). Browser console inspection via `dev.logs({levels:["error","warn"]})` returned `[]`. Viewport resizing was not performed.

The UI-generated digest (`44ea…`) differs from the API harness digest (`111c…`) because the UI passport records normalized form provenance (`mode`, angle unit, length unit), while the direct API call contains only `A` and `B`. Both passports independently verify; the digest covers passport provenance as well as geometry.

## Stage 6 — Agent interoperability

**PARTIAL.** The public API document identifies `src/tpe/index.ts` as the entry point and documents `solveTriangle`, passport creation, verification, and serialization. A repository-aware agent can follow that path and run the tested harness. However, there is no `AGENTS.md`, no `docs/AGENT_INTEGRATION.md`, no agent example in the repository, no standalone JSON Schema file, and `package.json` is `private` without an `exports` entry. A new external agent must clone the repository, install Bun dependencies, and infer import/result details from `src/tpe/types.ts` or implementation/tests. These are concrete onboarding and distribution limits; no changes were made in this phase, per the no-feature-development scope.

## Final status

**READY WITH LIMITATIONS** for runtime behavior: install, lint, full tests, build, API reconstruction, passport JSON round-trip, digest and mathematical checks, tamper rejection, browser download read-back, and the main geometry/zoom/grid invariants passed. **Not yet ready for safe GitHub sync** because the local source remains a ZIP extraction without `.git`, so the full-tree diff/history cannot be assessed. Viewport resizing was not tested. No push or remote mutation occurred.

## Full command and runtime logs

Full successful command output and scenario records are included below and also available as separate files in the Codex outputs directory `TPE_runtime_logs/`.

### Environment and Bun installation

```text

--- environment-versions.log ---
Node.js v20.19.5
npm 10.8.2
Bun 1.4.5 (a7733435c)
Platform: Linux x86_64, kernel 6.8.0-151-generic
Project package.json SHA-256: 80e8743e55ea4e0383624506db62a0cbe7c5a2cd88441b29910f2cced35d98b5
Project bun.lock SHA-256: ed0851acb03dc907906cd0d57040133b6738ffe7f6f04a8da9b6139552b51057


--- bun-install-environment-attempt.log ---
Initial sandboxed attempt:
$ npm install --prefix /tmp/tpe-bun-runtime --no-save --no-package-lock bun
npm error code ENOTFOUND
npm error syscall getaddrinfo
npm error errno ENOTFOUND
npm error network request to https://registry.npmjs.org/bun failed, reason: getaddrinfo ENOTFOUND registry.npmjs.org

After network approval, the same command succeeded: added 2 packages in 7s. Bun 1.4.5 (a7733435c) is installed in /tmp/tpe-bun-runtime; no system package or project manifest was changed.


--- bun-install.log ---
bun install v1.4.5 (a7733435c)

+ @types/node@22.20.5
+ @types/react@19.3.0
+ @types/react-dom@19.3.0
+ autoprefixer@10.7.0
+ esbuild@0.25.12
+ tailwindcss@4.3.5
+ tsx@4.23.15
+ typescript@7.0.2
+ @tailwindcss/vite@4.3.5
+ @types/katex@0.16.8
+ @vitejs/plugin-react@6.3.0
+ katex@0.19.1
+ lucide-react@0.546.0
+ react@19.3.1
+ react-dom@19.3.1
+ vite@8.3.8

61 packages installed [671.00ms]

```

### `bun run lint`

```text
$ tsc --noEmit
```

### `bun run test`

```text
$ tsx src/tests/geometry.test.ts && tsx src/tests/incenterPartition.test.ts && tsx src/tests/core/exactM1.test.ts && tsx src/tests/core/factorizationM2.test.ts && tsx src/tests/core/classificationM3.test.ts && tsx src/tests/core/spornFacetM4S1.test.ts && tsx src/tests/core/berggrenFacetM4S2.test.ts && tsx src/tests/core/classProfileFacetM4S3.test.ts && tsx src/tests/core/classPassportM5S1.test.ts && tsx src/tests/core/classMatrixM5S2.test.ts && tsx src/tests/core/rangeCatalogM5S3.test.ts && tsx src/tests/tgp/tgp1.test.ts && tsx src/tests/tpe/tpe.test.ts && tsx src/tests/adaptiveGrid.test.ts
Running Pythagoras — Four Circles Laboratory Test Suite...

✓ Control triangle (3, 4, 5): all 8 invariants, tangencies, and central identity passed.
✓ Control triangle (4, 3, 5): all 8 invariants, tangencies, and central identity passed.
✓ Control triangle (5, 12, 13): all 8 invariants, tangencies, and central identity passed.
✓ Control triangle (4, 4, 4√2): all 8 invariants, tangencies, and central identity passed.
✓ Control triangle (1, 10, √101): all 8 invariants, tangencies, and central identity passed.
✓ Control triangle (10, 1, √101): all 8 invariants, tangencies, and central identity passed.
✓ Leg-swap symmetry (a <-> b) passed.
✓ Input validation rejected all invalid values (0, <0, NaN, ±Infinity).
✓ Micro, macro, and extreme aspect ratio stability tests passed.
✓ Spectral analysis unit tests passed successfully.
✓ Parametric spectral graph & synchronization tests (t = 0.1, 0.5, 1, 2, 10) passed.
✓ Regression tests (symmetry t <-> 1/t, t=1 edge case, smooth log trajectory) passed.
✓ Section 9: Thales Circumcircle (K_o) & Five-Circle Integration Tests passed.
✓ Section 10: Scale Parameter (lambda) & Homogeneity Law Tests passed.

================================================================
ALL 10 SECTIONS OF PYTHAGORAS — FIVE CIRCLES GEOMETRY LAB PASSED!
================================================================
Running Incenter Triangle Partition (S = SA + SB + SC = pr) Test Suite...

✓ Control triangle (3, 4, 5): SA=1.500, SB=2.000, SC=2.500, Sum=6.000 = S = pr.
✓ Control triangle (4, 3, 5): SA=2.000, SB=1.500, SC=2.500, Sum=6.000 = S = pr.
✓ Control triangle (5, 12, 13): SA=5.000, SB=12.000, SC=13.000, Sum=30.000 = S = pr.
✓ Control triangle (4, 4, 4√2): SA=2.343, SB=2.343, SC=3.314, Sum=8.000 = S = pr.
✓ Control triangle (1, 10, √101): SA=0.238, SB=2.375, SC=2.387, Sum=5.000 = S = pr.

Running geometric vertex connectivity tests...
✓ All 3 sub-triangles correctly share incenter I and connect to corresponding vertices without gaps.

Running distance from incenter to sides tests...
✓ Incenter equidistance property: distance to all 3 sides equals inradius r.

Running parametric sweep across aspect ratios...
✓ Dynamic parametric sweep passed across all test aspect ratios.

================================================================
ALL INCENTER PARTITION TESTS PASSED! S = SA + SB + SC = pr VERIFIED!
================================================================

Running M1 — Exact Computation Core Test Suite...

✓ Section 1: Pure isolation & zero float64/Number/UI coupling verified across src/core/exact/.
✓ Section 2: BigInt parsing, comparisons, divMod, exactDiv, and powBigInt passed.
✓ Section 3: GCD, LCM, and exact BigInt isqrt/square verification (up to 10^56+) passed.
✓ Section 4: ExactRational normalization, arithmetic, comparisons, and >2^53 precision passed.
✓ Section 5: Radius, diameter, 2r^2, extreme r=10^15 identities, and invalid inputs passed.

================================================================
ALL 5 SECTIONS OF M1 EXACT COMPUTATION CORE PASSED!
================================================================
Running M2 — Number Theory Engine Test Suite (with Stabilization Patch)...

✓ Section 1: Pure BigInt isolation & M1 barrel-only dependency verified across src/core/factorization/.
✓ Section 2: Modular arithmetic, MR domain validation (M2-AUD-01), and prime certification passed.
✓ Section 3: Prime factorization, 2r^2 lifting, probable-prime flagging & UNFACTORED_COMPOSITE handling passed.
✓ Section 4: All 8 mandatory control radii & standalone hyperbola hardening (M2-AUD-02) verified.
✓ Section 5: Golden benchmark totals (r=1..30: 61/174; r=1..100: 249/855) & brute-force divisor check passed.
✓ Section 6: >2^53 BigInt radii, strict reproducibility, combinatorial limit guard, and invalid input rejection passed.

================================================================
ALL 6 SECTIONS OF M2 NUMBER THEORY ENGINE PASSED (STABILIZED)!
================================================================
Running M3 — Classification Engine Test Suite...

✓ Section 1: Pure BigInt isolation & strict M1/M2 barrel dependency verified across src/core/classification/.
✓ Section 2: Radius r = 1 verification passed (3, 4, 5).
✓ Section 3: Radius r = 3 verification passed (subclasses k=1 and k=3).
✓ Section 4: Radii r=2, 6, 15, 30 subclass cardinalities and completeness verified.
✓ Section 5: Invalid triples, Euclidean recovery errors, and domain checks passed.
✓ Section 6: Systematic property invariants verified across r = 1..20.

================================================================
ALL SECTIONS OF M3 CLASSIFICATION ENGINE PASSED SUCCESSFULLY!
================================================================
Running M4-S1 SpornFacet Test Suite...

✓ Section 1: Pure BigInt/ExactRational isolation verified across src/core/facets/.
✓ Section 2: Golden Tests G1 – G6 (including normS and normP=2*normS) passed.
✓ Section 3: Negative tests G7-G8, SF-INV-02 guard & Ancestor Invariance G9 passed.
✓ Section 4: Systematic verification across r = 1..30 passed (all 174 triples verified with exact zone counts: Z0=30, Z1=116, Z2=9, Z3=19).

================================================================
ALL TESTS FOR M4-S1 SPORNFACET PASSED SUCCESSFULLY!
================================================================
Running M4-S2 BerggrenFacet Test Suite...

✓ Section 0: Pure BigInt/ExactRational isolation & zero float64 verified.
✓ Section 1: Root (3, 4, 5), direct children, and immutability passed.
✓ Sections 2 & 3: Exact A1/A2/A3 transitions (12 checks incl. A2(root)), f1/f2/f3 ratios, and legSwapped passed.
✓ Sections 4 & 5: Parent descent, root error, canonWord <-> rawWord conversions passed.
✓ Sections 6 & 7: Scaled-triple inheritance, reference depths, and x=1 depth boundary passed.
✓ Section 8: Negative tests for invalid triples and incomplete classifications passed.
✓ Section 9: Population test across r = 1..30 passed (174 total triples, 61 primitive, all BF-INV-01..06 verified).
✓ Section 10: Exhaustive primitive-tree uniqueness & reconstruction passed for finite bound r = 1..50 (110 unique primitive triples).

================================================================
ALL TESTS FOR M4-S2 BERGGRENFACET PASSED SUCCESSFULLY!
================================================================
Running M4-S3 ClassProfileFacet Test Suite...

✓ Section 0: Pure BigInt/ExactRational isolation & zero float64 verified.
✓ Section 1: All 6 Golden Tests (r = 1, 2, 3, 15, 35, 105) & immutability passed.
✓ Section 2: All 12 invariant violation checks (CPF-INV-01..12) passed.
✓ Section 3: Negative tests (P-NEG-1..4, ID/class/radius/empty-primitive guards) passed.
✓ Section 4: Large-class balanced summation test (r = 420, N = 81 > 50) passed.
✓ Section 5: Full range sweep r = 1..120 passed (120 classes, 1098 triples, 311 primitive, omega* aggregates matched).

================================================================
ALL TESTS FOR M4-S3 CLASSPROFILEFACET PASSED SUCCESSFULLY!
================================================================
Running M5-S1 ClassPassport & euclidAdapter Test Suite...

✓ Section 0: Pure BigInt isolation & M5-S1 file boundary verified.
✓ Section 1: All 6 Golden Passports (r = 1, 2, 3, 6, 35, 105) & immutability passed.
✓ Section 2: euclidAdapter direct M3 read, fallback recovery, and validation guards passed.
✓ Section 3: PROBABLE_COMPLETE computational completeness & warning preservation (CP-INV-08) passed.
✓ Section 4: Incomplete M2/M3 preservation (rowCount=null, partial M2 retained) passed.
✓ Section 5: Negative guard tests & CP-INV-01..08 mutation checks passed.
✓ Section 6: Range r = 1..30 verified (30 complete passports, 174 triples, 61 primitive).

================================================================
ALL TESTS FOR M5-S1 CLASSPASSPORT & EUCLID ADAPTER PASSED!
================================================================
Running M5-S2 ClassMatrix Test Suite...

✓ Section 0: Pure BigInt isolation & zero float64 verified for M5-S2.
✓ Section 1: All 9 Golden matrices (r = 1, 2, 3, 6, 15, 30, 35, 105, 420) & Passport alignment passed.
✓ Section 2: Lazy caching, O(1) cache identity, GEOM/SPORN reuse, copy-sort & Full === Lazy parity verified.
✓ Section 3: All CM-INV-01..08 mutation checks passed.
✓ Section 4: All negative guards passed.
✓ Section 4b: Audit BERGGREN hardening negative Tests A–E passed.
✓ Section 5: r=1..50 sweep passed (339 total rows, 110 primitive rows, 0 violations).

ALL M5-S2 CLASS MATRIX TESTS PASSED!
Running M5-S3 RangeCatalog & Barrel Export Test Suite...

✓ NEG-11: Static isolation, zero float64/Number(), and zero ClassMatrix coupling verified.
✓ Golden r = 1..30 verified: 174 total / 61 primitive.
✓ Golden r = 1..120 verified: 1098 total / 311 primitive (elapsed: 332.25 ms).
  [DIAGNOSTIC ONLY — Experimental Verification Target, not asserted as normative invariant] omegaStar breakdown (r = 1..120):
    ω*=0: actual=(classes=7, N=28, T=7, sub5r=0, min=5/1 (r=1)) | target=(classes=7, N=28, T=7, sub5r=0, min=5/1) | countsMatch=true, minMatch=true
    ω*=1: actual=(classes=76, N=533, T=152, sub5r=19, min=425/88 (r=88)) | target=(classes=76, N=533, T=152, sub5r=19, min=425/88) | countsMatch=true, minMatch=true
    ω*=2: actual=(classes=36, N=510, T=144, sub5r=21, min=169/35 (r=35)) | target=(classes=36, N=510, T=144, sub5r=21, min=169/35) | countsMatch=true, minMatch=true
    ω*=3: actual=(classes=1, N=27, T=8, sub5r=1, min=169/35 (r=105)) | target=(classes=1, N=27, T=8, sub5r=1, min=169/35) | countsMatch=true, minMatch=true
✓ Single-radius (105..105) and offset interval (31..35) verified.
✓ NEG-01 & NEG-02: InvalidRangeError assertions passed.
✓ NEG-03 (NEG-03a & NEG-03b): Two-stage M2 FactorizationOptions validation paths verified.
✓ NEG-04..NEG-08: INCOMPLETE preservation, FAIL_FAST, PROBABLE_COMPLETE (100..103), and all-incomplete verified.
✓ NEG-09: All RC-INV-01..06 structural and deep-freeze mutation tests passed.
✓ NEG-10: Deterministic repeated execution and barrel export (S1+S2+S3) parity verified.

================================================================
ALL M5-S3 RANGE CATALOG & BARREL EXPORT TESTS PASSED!
================================================================
Running TGP 1.0 Golden & Invariant Test Suite...
  [PASS] 1. Canonical 3-4-5 discrete triangle (r = 1)
  [PASS] 2. Additional Pythagorean triples & lossless r > 2^53 BigInt round-trip
  [PASS] 3. Continuous real right triangles: (1, 1, sqrt(2)), (1, sqrt(2), sqrt(3)), (4, 3, 5)
  [PASS] 4. Invalid geometric objects rejected in both domains
  [PASS] 5. Continuous mode forbids classification block on creation and deserialization
  [PASS] 6. M1-M5 -> TGP adapter produces valid discrete passports with full classification
  [PASS] 7. Incompatible passport versions and schema IDs fail cleanly
  [PASS] 8. Data loss, tampering, and corruption caught during deserialization
  [PASS] 9. Static isolation guard: standalone src/tgp core has zero M1-M5/Canonical/Legacy imports and zero float64 in discrete engine
All TGP 1.0 tests passed.
Running Triangle Passport Engine (TPE) Golden & Property Test Suite...
  [PASS] TPE: 1. Triangle 3-4-5 exact discrete passport & M1-M5 CL-R1-D2
  [PASS] TPE: 2. Triangle 5-12-13 exact discrete passport & M1-M5 CL-R2-D4
  [PASS] TPE: 3. Triangle 8-15-17 exact discrete passport & r=3
  [PASS] TPE: 4. Rational triangle 2.5-6-6.5 -> CONTINUOUS & M1-M5 NOT_APPLICABLE
  [PASS] TPE: 5. Isosceles right triangle 1-1-sqrt(2) -> CONTINUOUS, A_EQ_B
  [PASS] TPE: 6. Irrational legs 1-sqrt(2)-sqrt(3) -> CONTINUOUS, exact Pythagorean relation
  [PASS] TPE: 7. Reconstruct from A + B only
  [PASS] TPE: 8. Reconstruct from A + C only (5, 13 -> 12)
  [PASS] TPE: 9. Reconstruct from A + alpha in degrees and radians
  [PASS] TPE: 10. Reconstruct from r + A (r=2, A=5 -> B=12, C=13 and r=2, A=6 -> B=8, C=10)
  [PASS] TPE: 11. Reconstruct from r + C (r=1, C=5 -> 3-4-5 & 4-3-5)
  [PASS] TPE: 12. Reconstruct from r + S and r + P (r=2, P=30 -> 5-12-13)
  [PASS] TPE: 13. Reconstruct from S + C and P + A
  [PASS] TPE: 14. Single parameter r=2 returns MULTIPLE 1-parameter family & findTriangleFamily
  [PASS] TPE: 15. Angles only (alpha=30, beta=60) returns INSUFFICIENT_DATA
  [PASS] TPE: 16. Contradictory overdetermined A=3, B=4, C=6 preserves raw input & suggests C=5
  [PASS] TPE: 17. Contradictory r + A bound violation (r=3, A=5 <= 2r)
  [PASS] TPE: 18. Invalid inputs: negative side, alpha >= 90, non-90 gamma, P != 2p
  [PASS] TPE: 19. Canonical opposite-side geometry C=(0,0), A=(0,B), B=(A,0) & tangency residuals
  [PASS] TPE: 20. Translated, rotated, reflected 2D vertices preserve exact world-frame tangency |I - Tx| = r
  [PASS] TPE: 21. Coordinate exactness guard: rational floats are APPROXIMATE, only integer exact roots are EXACT
  [PASS] TPE: 22. Huge BigInt (> 2^53) triple preserves exact decimal strings without truncation
  [PASS] TPE: 23. Serialization round-trip & verifyTrianglePassport on TGP 1.0 and TPE 1.1
  [PASS] TPE: 24. Deterministic tgpId & comparison across passports
  [PASS] TPE: 25. Property tests: leg-swap symmetry, scaling invariance, forward-reverse consistency
  [PASS] TPE: 26. classifyTriangle strict guard returns NOT_APPLICABLE on non-exact or non-Pythagorean models
All 26 TPE Golden & Property tests passed successfully.
Running Adaptive Coordinate Grid & Scale Management Test Suite...
  [PASS] AdaptiveGrid: 1. Multi-scale AutoFit & AdaptiveGridScale for Small (3, 4, 5)
  [PASS] AdaptiveGrid: 1. Multi-scale AutoFit & AdaptiveGridScale for Medium (30, 40, 50)
  [PASS] AdaptiveGrid: 1. Multi-scale AutoFit & AdaptiveGridScale for Large (300, 400, 500)
  [PASS] AdaptiveGrid: 1. Multi-scale AutoFit & AdaptiveGridScale for Very Large (3000, 4000, 5000)
  [PASS] AdaptiveGrid: 1. Multi-scale AutoFit & AdaptiveGridScale for Micro (0.003, 0.004, 0.005)
  [PASS] AdaptiveGrid: 2. Extreme aspect ratio legs (A=1, B=100) and very small values (0.00015, 0.0002)
  [PASS] AdaptiveGrid: 3. Layer toggle (Thales circumcircle Ko) expands AutoFit bounding box safely
  [PASS] AdaptiveGrid: 4. Manual grid step vs Auto grid step & Zoom/Reset zero-drift invariance
  [PASS] AdaptiveGrid: 5. Narrow viewport prevents label crowding via AdaptiveGridScale
  [PASS] AdaptiveGrid: 6. Exact rational input (355/113) & LengthUnit (mm) preservation in passport without auto-conversion
  [PASS] AdaptiveGrid: 7. AutoFit updates screen transform across viewport resizes without changing geometry
  [PASS] AdaptiveGrid: 8. Passport UI-Independence: geometry & SHA-256 digests invariant under zoom, gridStep, and viewport changes
All Adaptive Coordinate Grid & Scale Management tests passed.
```

### `bun run build`

```text
$ vite build
(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - `__dirname` (vite.config.ts:22:40). Use `import.meta.dirname` instead
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
vite v8.3.8 building client environment for production...
transforming...
✓ 1727 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                         1.52 kB │ gzip:   0.67 kB
dist/assets/KaTeX_Size3-Regular-CTq5MqoE.woff           4.42 kB
dist/assets/KaTeX_Size4-Regular-Dl5lxZxV.woff2          4.92 kB
dist/assets/KaTeX_Size2-Regular-Dy4dx90m.woff2          5.20 kB
dist/assets/KaTeX_Size1-Regular-mCD8mA8B.woff2          5.46 kB
dist/assets/KaTeX_Size4-Regular-BF-4gkZK.woff           5.98 kB
dist/assets/KaTeX_Size2-Regular-oD1tc_U0.woff           6.18 kB
dist/assets/KaTeX_Size1-Regular-C195tn64.woff           6.49 kB
dist/assets/KaTeX_Caligraphic-Regular-Di6jR-x-.woff2    6.90 kB
dist/assets/KaTeX_Caligraphic-Bold-Dq_IR9rO.woff2       6.91 kB
dist/assets/KaTeX_Size3-Regular-DgpXs0kz.ttf            7.58 kB
dist/assets/KaTeX_Caligraphic-Regular-CTRA-rTL.woff     7.65 kB
dist/assets/KaTeX_Caligraphic-Bold-BEiXGLvX.woff        7.71 kB
dist/assets/KaTeX_Script-Regular-D3wIWfF6.woff2         9.64 kB
dist/assets/KaTeX_SansSerif-Regular-DDBCnlJ7.woff2     10.34 kB
dist/assets/KaTeX_Size4-Regular-DWFBv043.ttf           10.36 kB
dist/assets/KaTeX_Script-Regular-D5yQViql.woff         10.58 kB
dist/assets/KaTeX_Fraktur-Regular-CTYiF6lA.woff2       11.31 kB
dist/assets/KaTeX_Fraktur-Bold-CL6g_b3V.woff2          11.34 kB
dist/assets/KaTeX_Size2-Regular-B7gKUWhC.ttf           11.50 kB
dist/assets/KaTeX_SansSerif-Italic-C3H0VqGB.woff2      12.02 kB
dist/assets/KaTeX_SansSerif-Bold-D1sUS0GD.woff2        12.21 kB
dist/assets/KaTeX_Size1-Regular-Dbsnue_I.ttf           12.22 kB
dist/assets/KaTeX_SansSerif-Regular-CS6fqUqJ.woff      12.31 kB
dist/assets/KaTeX_Caligraphic-Regular-wX97UBjC.ttf     12.34 kB
dist/assets/KaTeX_Caligraphic-Bold-ATXxdsX0.ttf        12.36 kB
dist/assets/KaTeX_Fraktur-Regular-Dxdc4cR9.woff        13.20 kB
dist/assets/KaTeX_Fraktur-Bold-BsDP51OF.woff           13.29 kB
dist/assets/KaTeX_Typewriter-Regular-CO6r4hn1.woff2    13.56 kB
dist/assets/KaTeX_SansSerif-Italic-DN2j7dab.woff       14.11 kB
dist/assets/KaTeX_SansSerif-Bold-DbIhKOiC.woff         14.40 kB
dist/assets/KaTeX_Typewriter-Regular-C0xS9mPB.woff     16.02 kB
dist/assets/KaTeX_Math-BoldItalic-CZnvNsCZ.woff2       16.40 kB
dist/assets/KaTeX_Math-Italic-t53AETM-.woff2           16.44 kB
dist/assets/KaTeX_Script-Regular-C5JkGWo-.ttf          16.64 kB
dist/assets/KaTeX_Main-BoldItalic-DxDJ3AOS.woff2       16.78 kB
dist/assets/KaTeX_Main-Italic-NWA7e6Wa.woff2           16.98 kB
dist/assets/KaTeX_Math-BoldItalic-iY-2wyZ7.woff        18.66 kB
dist/assets/KaTeX_Math-Italic-DA0__PXp.woff            18.74 kB
dist/assets/KaTeX_Main-BoldItalic-SpSLRI95.woff        19.41 kB
dist/assets/KaTeX_SansSerif-Regular-BNo7hRIc.ttf       19.43 kB
dist/assets/KaTeX_Fraktur-Regular-CB_wures.ttf         19.57 kB
dist/assets/KaTeX_Fraktur-Bold-BdnERNNW.ttf            19.58 kB
dist/assets/KaTeX_Main-Italic-BMLOBm91.woff            19.67 kB
dist/assets/KaTeX_SansSerif-Italic-YYjJ1zSn.ttf        22.36 kB
dist/assets/KaTeX_SansSerif-Bold-CFMepnvq.ttf          24.50 kB
dist/assets/KaTeX_Main-Bold-Cx986IdX.woff2             25.32 kB
dist/assets/KaTeX_Main-Regular-B22Nviop.woff2          26.27 kB
dist/assets/KaTeX_Typewriter-Regular-D3Ib7_Hf.ttf      27.55 kB
dist/assets/KaTeX_AMS-Regular-BQhdFMY1.woff2           28.07 kB
dist/assets/KaTeX_Main-Bold-Jm3AIy58.woff              29.91 kB
dist/assets/KaTeX_Main-Regular-Dr94JaBh.woff           30.77 kB
dist/assets/KaTeX_Math-BoldItalic-B3XSjfu4.ttf         31.19 kB
dist/assets/KaTeX_Math-Italic-flOr_0UB.ttf             31.30 kB
dist/assets/KaTeX_Main-BoldItalic-DzxPMmG6.ttf         32.96 kB
dist/assets/KaTeX_AMS-Regular-DMm9YOAa.woff            33.51 kB
dist/assets/KaTeX_Main-Italic-3WenGoN9.ttf             33.58 kB
dist/assets/KaTeX_Main-Bold-waoOVXN0.ttf               51.33 kB
dist/assets/KaTeX_Main-Regular-ypZvNtVU.ttf            53.58 kB
dist/assets/KaTeX_AMS-Regular-DRggAlZN.ttf             63.63 kB
dist/assets/index-auKFHpyw.css                         89.86 kB │ gzip:  18.42 kB
dist/assets/index-DIrH3DQx.js                         435.74 kB │ gzip: 129.24 kB

✓ built in 1.32s
```

### TPE API scenario and passport output

```text
{"scenario":"A=3,B=4","call":"solveTriangle","input":{"A":"3","B":"4"},"status":"UNIQUE","explanation":"Successfully reconstructed unique exact discrete right triangle (A=3, B=4, C=5, r=1).","result":{"A":"3","B":"4","C":"5","r":"1","area":"6","exactValues":{"A":"3","B":"4","C":"5","r":"1","S":"6","P":"12","p":"6"}}}
{"scenario":"A=3,B=4,C=5","call":"solveTriangle","input":{"A":"3","B":"4","C":"5"},"status":"UNIQUE","explanation":"Successfully reconstructed unique exact discrete right triangle (A=3, B=4, C=5, r=1).","result":{"A":"3","B":"4","C":"5","r":"1","area":"6","exactValues":{"A":"3","B":"4","C":"5","r":"1","S":"6","P":"12","p":"6"}}}
{"scenario":"A=3,B=4,C=6","call":"solveTriangle","input":{"A":"3","B":"4","C":"6"},"status":"NO_SOLUTION","explanation":"For legs A=3 and B=4, hypotenuse must be C=5. Given C=6 violates A^2 + B^2 = C^2.","result":null}
{"scenario":"r=2","call":"solveTriangle","input":{"r":"2"},"status":"MULTIPLE","explanation":"Inradius r=2 defines a 1-parameter infinite family of right triangles parameterized by B = 2r(A - r) / (A - 2r) for A > 2r = 4. Provide one additional independent parameter (e.g. A, B, C, alpha, S, or P) to select a unique triangle.","result":null}
{"scenario":"A=6,r=2","call":"solveTriangle","input":{"A":"6","r":"2"},"status":"UNIQUE","explanation":"Successfully reconstructed unique exact discrete right triangle (A=6, B=8, C=10, r=2).","result":{"A":"6","B":"8","C":"10","r":"2","area":"24","exactValues":{"A":"6","B":"8","C":"10","r":"2","S":"24","P":"24","p":"12"}}}
{"passport":{"file":"/home/andrii/Documents/Codex/2026-12-01/https-github-com-a50kv109-triangle-passport/outputs/TPE_3-4-5_TPE_1.1.json","bytes":11277,"tpeVersion":"1.1.0","tgpVersion":"1.0.0","schema":"tgp.triangle-geometry-passport","schemaVersion":"1.0.0","tgpId":"TGP1-D-a0c681f7a94089d5","digest":"111c539473d6e8c00ff5c19b603a13fd438080df48987feb249c204a2b98f7b0","reproducibilityDigest":"111c539473d6e8c00ff5c19b603a13fd438080df48987feb249c204a2b98f7b0","verify":{"isValid":true,"digestMatches":true,"canonicalResidualsOk":true,"errors":[]},"independentMath":{"A":3,"B":4,"C":5,"r":1,"S":6,"pythagoras":true,"inradius":true,"area":true},"canonicalVertices":{"A":{"x":0,"y":4},"B":{"x":3,"y":0},"C":{"x":0,"y":0}}}}
{"tamper":{"change":"reconstruction.C: 5 -> 6","independentMathValid":false,"verifier":{"isValid":false,"digestMatches":false,"errors":["TPE deterministic digest mismatch: expected \"72b2ff4ba1c24ca6e888546d854f8a208be1e49fa46d1e65b1ca35df2a5dd597\", got \"111c539473d6e8c00ff5c19b603a13fd438080df48987feb249c204a2b98f7b0\"."]},"deserializeRejected":true,"deserializeError":"Invalid TpeTrianglePassport: TPE deterministic digest mismatch: expected \"72b2ff4ba1c24ca6e888546d854f8a208be1e49fa46d1e65b1ca35df2a5dd597\", got \"111c539473d6e8c00ff5c19b603a13fd438080df48987feb249c204a2b98f7b0\"."}}
```


### Browser download read-back

```text
{"source":"/home/andrii/Загрузки/TGP1-D-a0c681f7a94089d5-tpe_1_1.json","bytes":11384,"fileSha256":"92f143be310c940583174be26e89ee99071c76c92715a23677d9b964394ace2c","parseJson":true,"tpeVersion":"1.1.0","tgpVersion":"1.0.0","schema":"tgp.triangle-geometry-passport","schemaVersion":"1.0.0","exactValues":{"A":"3","B":"4","C":"5","r":"1","S":"6","P":"12","p":"6"},"digest":"44ea0484f5e483b2ffdd442e2541ef2c0eee644119f57ca305c1d0ee2f149cd6","digestMatchesReproducibility":true,"tgpValidation":{"status":"VALID","isValid":true,"schemaCompatible":true,"versionCompatible":true,"domain":"DISCRETE","exactness":"EXACT_INTEGER_STRING","errors":[],"warnings":[],"invariantCount":10,"passedInvariantCount":10},"apiVerification":{"isValid":true,"digestMatches":true,"canonicalResidualsOk":true,"errors":[]},"independentMath":{"pythagoras":true,"inradius":true,"area":true},"canonicalVertices":{"A":{"x":0,"y":4},"B":{"x":3,"y":0},"C":{"x":0,"y":0}}}
```
