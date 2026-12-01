# GitHub Repository Structure

Actual directory layout for `Triangle-Passport-Engine-TPE` (`triangle-passport-engine` v1.1.0):

```text
Triangle-Passport-Engine-TPE/
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CITATION.cff
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── README_RU.md
├── SECURITY.md
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docs/
│   ├── ARCHITECTURE.md
│   ├── GITHUB_PUBLICATION_CHECKLIST.md
│   ├── GITHUB_REPOSITORY_STRUCTURE.md
│   ├── LIMITATIONS.md
│   ├── MATHEMATICAL_MODEL.md
│   ├── NUMERICAL_PRECISION.md
│   ├── PASSPORT_SPECIFICATION.md
│   ├── PROJECT_STATUS.md
│   ├── RELEASE_NOTES_v1.1.0.md
│   ├── RELEASE_READINESS.md
│   ├── SOLVER_SPECIFICATION.md
│   ├── TESTING.md
│   ├── USER_GUIDE.md
│   ├── VALIDATION_AND_ERRORS.md
│   ├── api/
│   │   ├── TGP_FORMAT.md
│   │   └── TPE_API.md
│   ├── architecture/
│   │   ├── ADAPTIVE_COORDINATE_SYSTEM.md
│   │   ├── CANONICAL_GEOMETRY_ADAPTER.md
│   │   ├── TPE_ARCHITECTURE.md
│   │   └── TRIANGLE_SOLVER_SPEC.md
│   ├── audit/
│   │   ├── FROZEN_COMPONENTS_INTEGRITY.md
│   │   ├── REPOSITORY_EXTRACTION_AUDIT.md
│   │   └── TPE_V1_1_0_TECHNICAL_AUDIT.md
│   ├── development/
│   │   ├── TPE_MIGRATION_REPORT.md
│   │   └── TPE_TESTING_STRATEGY.md
│   ├── mathematics/
│   │   └── TRIANGLE_RECONSTRUCTION_MODEL.md
│   └── milestones/
│       └── TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── canonical/          # Protected CANONICAL_OPPOSITE_SIDE_V1 stand
    ├── components/
    │   ├── geometry/       # TpeCanonicalBoard.tsx, CoordinateGrid.tsx, etc.
    │   └── workspace/      # Standalone 7-section TpeWorkspace.tsx
    ├── core/               # Frozen M1–M5 discrete classification core (36 files)
    ├── geometry/           # adaptiveGrid.ts, transforms.ts
    ├── tgp/                # Frozen TGP 1.0 passport standard (13 files)
    ├── tpe/                # Core TPE engine (solver, adapter, validation, passport, API)
    └── tests/
        ├── adaptiveGrid.test.ts
        ├── geometry.test.ts
        ├── incenterPartition.test.ts
        ├── core/           # Frozen M1–M5 test suites (9 files)
        ├── tgp/            # TGP 1.0 test suite
        └── tpe/            # 26 TPE golden & property tests
```
