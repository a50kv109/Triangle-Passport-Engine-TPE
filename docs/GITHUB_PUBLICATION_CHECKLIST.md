# GitHub Publication Checklist — Triangle Passport Engine (TPE) v1.1.0

**Target Repository:** `https://github.com/a50kv109/Triangle-Passport-Engine-TPE`  
**Package Version:** `1.1.0` (`triangle-passport-engine`)  
**Status Legend:** `DONE` | `PENDING` | `BLOCKED` | `NOT APPLICABLE`

---

## 1. Repository Readiness Matrix

| Category | Item | Status | Notes / Evidence |
| :--- | :--- | :--- | :--- |
| **Product & Code** | Standalone 7-section `TpeWorkspace` mounted directly in `src/App.tsx` | **DONE** | Zero parent-lab shell framing |
| **Product & Code** | Adaptive Coordinate System (`adaptiveGrid.ts`, `CoordinateGrid.tsx`, `TpeCanonicalBoard.tsx`, rational `355/113`, `LengthUnit`) | **DONE** | Verified across $10^{-4}$..$10^4$ scales |
| **Core Integrity** | Frozen M1–M5 (`src/core/**`, 36 files) and TGP 1.0 (`src/tgp/**`, 13 files) unmodified | **DONE** | SHA-256 verified (`42b59c3c...`) in `docs/audit/FROZEN_COMPONENTS_INTEGRITY.md` |
| **Core Integrity** | `src/canonical/**`, `src/tpe/solver.ts`, `src/tpe/canonicalAdapter.ts` preserved unmodified | **DONE** | Baseline byte sizes & SHA-256 recorded |
| **Documentation** | `README.md`, `README_RU.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CITATION.cff` | **DONE** | Synchronized to TPE v1.1.0 & Bun CI |
| **Documentation** | `docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md` & `docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md` | **DONE** | Created and cross-linked |
| **Documentation** | `docs/ARCHITECTURE.md`, `USER_GUIDE.md`, `PROJECT_STATUS.md`, `RELEASE_READINESS.md`, `RELEASE_NOTES_v1.1.0.md`, `TESTING.md`, `GITHUB_REPOSITORY_STRUCTURE.md` | **DONE** | Synchronized; 0 broken markdown relative links |
| **CI & Lockfile** | Single reproducible lockfile (`bun.lock`) aligned with `package.json` (`triangle-passport-engine`) | **DONE** | `bun install --frozen-lockfile` verified in clean temp dir |
| **CI & Lockfile** | `.github/workflows/ci.yml` configured (`setup-node@v4` + `setup-bun@v2`, `bun install --frozen-lockfile`, `lint`, `test`, `build`) | **DONE** | Local commands verified; remote GitHub run pending push |
| **Verification** | `bun run lint` (`tsc --noEmit`) | **DONE** | Passed (`exit 0`) |
| **Verification** | Full `bun run test` / `npm test` (geometry, incenter partition, M1–M5, TGP 1.0, 26 TPE tests, Adaptive Grid + Passport UI-Independence tests) | **DONE** | Passed (`exit 0`) |
| **Verification** | `bun run build` (`vite build`) | **DONE** | Clean production build in `dist/` |
| **Security & Hygiene** | Secret scan, `.gitignore`, `.env.example`, MIT `LICENSE`, removed unused `src/assets` image | **DONE** | 0 secrets/API keys; MIT headers preserved |
| **External Checks** | Headless browser visual E2E screenshots (Playwright / Chromium) | **NOT APPLICABLE** *(in sandbox)* / **PENDING** *(local)* | Chromium/Playwright absent in container |
| **Git & GitHub** | Local `git init` / `git commit` / `git push` to `origin main` | **BLOCKED** *(in sandbox)* / **PENDING** *(owner local)* | No `.git` directory or GitHub credentials in container |
| **Git & GitHub** | Remote GitHub Actions CI run (`TPE CI`) green on `main` | **PENDING** | Runs automatically after owner pushes to GitHub |
| **Git & GitHub** | Release tag `v1.1.0` creation | **PENDING** | Create only **after** `TPE CI` passes on GitHub `main` |

---

## 2. Exact Owner Commands for Local Commit & Push

*(Do **NOT** create `v1.1.0` tag until GitHub Actions `TPE CI` passes cleanly on `main`.)*

```bash
# 1. Extract the clean source archive into your local project directory (or verify inside working copy)
git init -b main
git remote add origin https://github.com/a50kv109/Triangle-Passport-Engine-TPE.git

# 2. Verify clean status (node_modules/, dist/, .env* must remain untracked/ignored)
git status

# 3. Run local pre-push verification
bun install --frozen-lockfile
bun run lint
bun run test
bun run build

# 4. Stage, commit, and push to main
git add .
git commit -m "chore(release): finalize TPE v1.1.0 docs, adaptive coordinate system, and CI"
git push -u origin main

# 5. AFTER GitHub Actions CI passes on main, create and push the release tag:
# git tag -a v1.1.0 -m "Triangle Passport Engine (TPE) v1.1.0"
# git push origin v1.1.0
```

---

## 3. GitHub Repository Metadata

- **Repository Name:** `Triangle-Passport-Engine-TPE`
- **Package Name:** `triangle-passport-engine` (`1.1.0`)
- **Description:** Deterministic geometry reconstruction, verification, canonical construction, adaptive SVG visualization, and passportization engine for right-angled triangles (TPE v1.1.0).
- **Topics:** `geometry`, `triangle`, `pythagorean-triples`, `incircle`, `typescript`, `mathematics`, `passport`, `adaptive-grid`.
