# GitHub Repository Structure

Recommended directory tree for `triangle-passport-engine`:

```
triangle-passport-engine/
├── CHANGELOG.md
│   CITATION.cff
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── README_RU.md
├── SECURITY.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── CANONICAL_GEOMETRY.md
│   ├── CLASSIFICATION_INTEGRATION.md
│   ├── GITHUB_PUBLICATION_CHECKLIST.md
│   ├── GITHUB_REPOSITORY_STRUCTURE.md
│   ├── LIMITATIONS.md
│   ├── MATHEMATICAL_MODEL.md
│   ├── NUMERICAL_PRECISION.md
│   ├── PASSPORT_SPECIFICATION.md
│   ├── RELEASE_NOTES_v1.1.0.md
│   ├── SOLVER_SPECIFICATION.md
│   ├── TESTING.md
│   ├── VALIDATION_AND_ERRORS.md
│   └── audit/
│       └── TPE_V1_1_0_TECHNICAL_AUDIT.md
├── src/
│   ├── canonical/      # (Read-only canonical geometry stand)
│   ├── core/           # (Read-only M1-M5 classification core)
│   ├── tgp/            # (Read-only TGP 1.0 passport standard)
│   ├── tpe/            # [Core TPE Engine: Solver, Adapter, Passport]
│   └── tests/
│       └── tpe/        # [26 TPE Golden & Property tests]
```
