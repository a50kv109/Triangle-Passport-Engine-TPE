# User Guide — Triangle Passport Engine (TPE) v1.1.0

This practical guide explains how to launch, operate, and inspect **Triangle Passport Engine (TPE) v1.1.0**.

---

## 1. Launching the Application

1. Install dependencies from the reproducible lockfile (requires Node.js 20+ and Bun):
   ```bash
   bun install --frozen-lockfile
   ```
2. Start the development server:
   ```bash
   bun run dev   # or: npm run dev
   ```
3. Open `http://localhost:3000` in your browser.
   *(Default view opens on **`01. Constructor`** with the classic right triangle $A = 3,\; B = 4,\; C = 5,\; r = 1$.)*

---

## 2. Standalone Workspace Sections (7 Modules)

Use the top navigation bar in `TpeWorkspace` (`RU / UK / EN` language switch available in header) to navigate across all 7 modules:

1. **`01. Constructor` (`01. Построение`)** — Connected 3-zone workspace linking the interactive SVG canvas (`TpeCanonicalBoard`), Parameter Table & Sliders, Family Explorer, and live `TGP 1.0 / TPE 1.1` Passport summary.
2. **`02. Canonical Geometry` (`02. Геометрия`)** — Expanded multi-layer canvas comparing `CANONICAL_OPPOSITE_SIDE_V1` coordinates (`C=(0,0), A=(0,B), B=(A,0)`) against active world-frame coordinates, incircle $K_i$, touch points $T_a, T_b, T_c$, and tangency residuals.
3. **`03. Passport` (`03. Паспорт`)** — Complete JSON inspector for both `TGP 1.0` and `TPE 1.1` passports, copy/download `.json`, and side-by-side passport comparison (`compareTrianglePassports`).
4. **`04. M1–M5 Classification` (`04. Классификация`)** — Strict read-only `APPLICABLE` / `NOT_APPLICABLE` guard displaying Euclid parameters $(m,n,u,v)$, `classId`, `tripleId`, and primitivity status when exact integer Pythagorean invariants hold.
5. **`05. Radius Search` (`05. Поиск по радиусу`)** — Incircle-First reconstruction exploring $B = \frac{2r(A - r)}{A - 2r}$ ($A > 2r$) and $xy = 2r^2$ with optional `integerOnly` and `primitiveOnly` filters; click any result row to load it into the constructor.
6. **`06. Verification` (`06. Верификация`)** — Full invariant checklist (`TPE-VAL-01..10`) showing pass/fail status and exact verification details.
7. **`07. Documentation` (`07. Документация`)** — Quick reference index pointing to repository architecture, solver, API, and audit documents.

---

## 3. Reconstructing Triangles & Handling Units / Rationals

In **`01. Constructor`**, you can define a triangle using either:
- **Parameter Table (`A, B, C, alpha, beta, r, S, P`):**
  - Enter any consistent subset of parameters; toggle angle units (`deg` / `rad`) and provenance `lengthUnit` (`unit`, `mm`, `cm`, `m`).
  - Supports integers (`3000`), decimals (`0.003`), and exact rational fractions (`355/113`). Rational strings preserve their raw notation in `inputProvenance` and canvas labels without unit auto-conversion.
  - Status badges distinguish `Given`, `Computed`, `Dragged`, and `Conflict`. Contradictory inputs (e.g., `A=3, B=4, C=6`) never get silently rewritten; TPE displays `NO_SOLUTION` with one-click repair suggestions.
- **2D Coordinates (`vertices`):** Switch to the **2D Coordinates** tab to reconstruct a triangle from arbitrary rotated, translated, or reflected 2D vertices `(Ax, Ay), (Bx, By), (Cx, Cy)` and toggle between **Canonical Frame** and **World Frame** on the board.
- **Underdetermined Families (`MULTIPLE`):** Supplying only inradius `r` (or `r` + `C`) activates the Solution Family Explorer or branch selector.

---

## 4. Adaptive Coordinate System Controls (`TpeCanonicalBoard`)

The SVG board automatically adapts to triangles spanning $10^{-4}$ to $10^{4}$+ units without changing underlying mathematical coordinates or passport digests:

- **AutoFit & Reset:** Clicking **AutoFit** (or changing parameters/layers while AutoFit is active) computes an isotropic 1:1 view scale centering the triangle, incircle $K_i$, touch points, and (when toggled on) Thales circumcircle $K_o$ cleanly inside the padded viewport.
- **Zoom & Pan:** Scroll the mouse wheel (zooms around cursor) or click `+` / `-` buttons (zooms around center); drag empty canvas space to pan.
- **Auto / Manual Grid Step:**
  - **`Auto` (default):** Selects nice `{1, 2, 5} × 10^k` grid steps and suppresses overlapping tick labels automatically—even on narrow mobile viewports.
  - **`Manual`:** Choose a preset nice step from the dropdown or type any custom positive step; `lineStride`/`labelStride` guards prevent SVG crowding when zooming far out.
- **Direct Vertex Dragging:** In `CANONICAL_STANDARD` mode, drag vertex `A=(0, B)` along `+Y` or vertex `B=(A, 0)` along `+X` using scale-proportional snapping tailored to the active `gridStep`.
- **Layer Toggles & Inspection:** Toggle `Grid`, `Labels`, `Angles α,β`, `Radius r`, `Partition I` ($S = S_A + S_B + S_C = pr$), and `Thales K_o`. Hover over any element to inspect live coordinates and formulas in the bottom HUD alongside active `Grid step` and `Scale (px/unit)`.
