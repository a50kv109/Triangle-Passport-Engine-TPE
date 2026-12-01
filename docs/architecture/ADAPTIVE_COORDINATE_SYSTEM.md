# Adaptive Coordinate System — Architecture & Engineering Specification

**Product:** Triangle Passport Engine (TPE) v1.1.0  
**Target Modules:** `src/geometry/adaptiveGrid.ts`, `src/geometry/transforms.ts`, `src/components/geometry/CoordinateGrid.tsx`, `src/components/geometry/TpeCanonicalBoard.tsx`, `src/tpe/exactHelpers.ts`, `src/tpe/types.ts`, `src/tpe/passport.ts`  
**Mathematical Model:** `CANONICAL_OPPOSITE_SIDE_V1`  

---

## 1. Purpose & Motivation

A right-angled triangle passportized by TPE can span vastly different numerical orders of magnitude — from microscopic legs $(A = 0.003,\; B = 0.004)$ or $(0.00015,\; 0.0002)$ through textbook scales $(3, 4)$ and rational inputs $(\frac{355}{113}, 4)$ up to macro scales $(3000, 4000)$ or extreme aspect ratios $(1, 100)$.

Rendering such models on a fixed screen scale (e.g., constant `55 px/unit` and fixed `gridStep = 1`) causes micro-triangles to collapse to a sub-pixel dot and macro-triangles to overflow far outside the SVG canvas, while dense grid lines cause label collisions and SVG DOM lag.

The **Adaptive Coordinate System** solves this by strictly separating mathematical geometry from screen projection, adaptive grid subdivision, and HUD formatting.

---

## 2. Strict Separation of Concerns (4 Independent Layers)

| Layer | Responsibility | Source of Truth | Mutates Math Model? |
| :--- | :--- | :--- | :--- |
| **1. Mathematical Coordinates** | Canonical vertices $C=(0,0), A=(0,B), B=(A,0)$ (or active world vertices), incenter $I$, touch points $T_a, T_b, T_c$, lengths $A, B, C, r$, and exact strings. | `CanonicalGeometryModel` (`src/tpe/canonicalAdapter.ts`) | **N/A (Authoritative)** |
| **2. ViewScale** | Isotropic pixel-per-unit ratio `scale` (CSS px / math unit, bounded to $[10^{-6}, 10^8]$) and screen origin `origin: { x, y }`. | `computeAutoFitTransform`, `zoomAroundPoint` (`src/geometry/adaptiveGrid.ts`) & `toScreen` / `toMath` (`src/geometry/transforms.ts`) | **Never** |
| **3. GridStep** | Major grid line spacing `gridStep` in mathematical units (`'auto' \| 'manual'`), plus anti-crowding `lineStride` and `labelStride`. | `computeAdaptiveGridScale` (`src/geometry/adaptiveGrid.ts`) | **Never** |
| **4. DisplayPrecision** | Decimal vs. scientific string formatting for grid ticks, scale HUD, and coordinate labels (`formatGridNumber`, `formatMathDisplayValue`). | `computeStepPrecision`, `formatGridNumber`, `formatMathDisplayValue` | **Never** |

Because **Mathematical Coordinates** never depend on **ViewScale**, **GridStep**, or **DisplayPrecision**, all issued `TGP 1.0` and `TPE 1.1` passports — including every geometric metric and cryptographic SHA-256 digest (`tgpId`, `deterministicDigest`) — are invariant under UI zooming, panning, viewport resizing, and grid mode switching.

---

## 3. `AutoFit` Algorithm (`computeCanonicalBoundingBox` & `computeAutoFitTransform`)

### 3.1 Exact Object Bounding Box
`computeCanonicalBoundingBox(model, { includeCircumcircle })` computes the axis-aligned `BoundingBox2D` enclosing:
- Triangle vertices $A, B, C$;
- Incircle $K_i$ extremal bounds $[I_x - r,\; I_x + r] \times [I_y - r,\; I_y + r]$;
- Tangency points $T_a, T_b, T_c$;
- Optional Thales circumcircle $K_o$ bounds $[O_{ox} - R_o,\; O_{ox} + R_o] \times [O_{oy} - R_o,\; O_{oy} + R_o]$, where $O_o = \frac{A + B}{2}$ and $R_o = \frac{C}{2}$, whenever the `K_o` layer is toggled on.

### 3.2 Isotropic Projection & Viewport Padding
Given SVG viewport dimensions $(W, H)$ and safe UI padding (`top: 64, right: 48, bottom: 66, left: 58` in `TpeCanonicalBoard.tsx` to clear the floating top toolbar and bottom HUD):

$$W_{\text{use}} = \max(80,\; W - \text{padLeft} - \text{padRight}), \qquad H_{\text{use}} = \max(80,\; H - \text{padTop} - \text{padBottom})$$

$$\text{scale} = \operatorname{clamp}\!\left(\min\!\left(\frac{W_{\text{use}}}{\max(\Delta x, 10^{-12})},\; \frac{H_{\text{use}}}{\max(\Delta y, 10^{-12})}\right),\; 10^{-6},\; 10^8\right)$$

Using a single scalar `scale` for both axes (`scale_X === scale_Y`) guarantees:
- **1:1 metric isotropy:** right angles remain visually $90^\circ$ and circles $K_i, K_o$ remain true geometric circles (never ellipses).
- **Centered placement:** the bounding-box midpoint maps directly to the center of the padded viewport:
  $$x_{\text{origin}} = x_{\text{center,screen}} - x_{\text{center,math}} \cdot \text{scale}, \qquad y_{\text{origin}} = y_{\text{center,screen}} + y_{\text{center,math}} \cdot \text{scale}$$

### 3.3 AutoFit Lifecycle in `TpeCanonicalBoard.tsx`
- **Initial SSR / First Paint:** `initialFit` runs synchronously via `useMemo` so the very first render already uses `computeAutoFitTransform` instead of a hardcoded pixel scale.
- **Model Change:** Entering new parameters or switching scenarios triggers `AutoFit` automatically (suppressed during live vertex dragging `activeDrag === 'A' | 'B'` so the triangle does not jump beneath the pointer).
- **Layer Toggle / Resize:** Toggling `K_o` or resizing the container re-runs `AutoFit` whenever `isAutoFit === true`, and pauses automatically if the user manually zooms or pans (`isAutoFit = false`) until **AutoFit / Reset** is clicked.

---

## 4. `AdaptiveGridScale` Algorithm (`computeAdaptiveGridScale`)

### 4.1 Nice-Number Candidate Generation (`{1, 2, 5} × 10^k`)
From visible mathematical spans $\text{span}_X = W / \text{scale}$ and $\text{span}_Y = H / \text{scale}$, let $\text{span}_{\min} = \min(\text{span}_X, \text{span}_Y)$. Targeting `targetDivisions = 7` major cells (clamped to readable viewport limits):

$$\text{idealStep} = \frac{\text{span}_{\min}}{\text{targetDivisionsEffective}}, \qquad k_0 = \left\lfloor \log_{10}(\max(10^{-12}, \text{idealStep})) \right\rfloor$$

Candidates are generated across $k \in [k_0 - 2,\; k_0 + 2]$ with mantissas $\{1, 2, 5\}$.

### 4.2 Anti-Overlap Label Spacing & Optimal Step Selection
For each candidate step $s$, `computeStepPrecision(s)` determines decimal places (or scientific notation for $|s| < 10^{-4}$ or $|s| \ge 10^7$), and `estimateMinLabelSpacingPx` estimates the rendered label width from the maximum visible coordinate magnitude and `unitLabel`:

$$\text{minSpacingPx} = \max\!\left(54,\; (\text{len}(\text{label}) + 0.5 \cdot \text{unitChars}) \cdot 7.2 + 24\right)$$

Any candidate with $s \cdot \text{scale} < 0.92 \cdot \text{minSpacingPx}$ is rejected to prevent tick text collisions. Surviving candidates minimize logarithmic deviation from the target pixel cell size plus soft penalties outside $3.5 \le \text{divs}_{\min} \le 12$. Seven nearby nice steps are returned as `presetSteps` for the manual step selector.

### 4.3 Drift-Free Integer-Indexed Grid Rendering (`CoordinateGrid.tsx`)
Grid lines are indexed directly by integer multiples $k \in \mathbb{Z}$ around the mathematical origin $x = 0, y = 0$:

$$x_k = \text{origin}_x + (k \cdot \text{effectiveStep}) \cdot \text{scale}, \qquad y_k = \text{origin}_y - (k \cdot \text{effectiveStep}) \cdot \text{scale}$$

Cumulative floating-point addition is avoided, ensuring lines remain locked to exact axis coordinates across arbitrary zoom/pan interactions. In `'manual'` mode, `lineStride` ($\ge 1$ when `stepPx < 6`) and `labelStride` ($\ge 1$ when `effectiveLinePx < requiredLabelPx`) protect SVG DOM performance and legibility even if a user specifies a tiny manual step and zooms far out.

---

## 5. Manual Controls, Vertex Dragging & Rational/Unit Handling

- **Zoom & Pan:** Wheel zoom anchors at the cursor position via `zoomAroundPoint`; `+` / `-` buttons anchor at viewport center. Both preserve anchor mathematical coordinates to machine precision (`< 1e-11` relative drift) and set `isAutoFit = false`. Background drag updates `originOffset` cleanly.
- **Auto / Manual Grid Step:** Toolbar toggle switches between `'auto'` and `'manual'`, exposing `presetSteps` dropdown and direct numeric input (`manualStepInput`).
- **Scale-Proportional Vertex Dragging:** Dragging vertex $A=(0, B)$ along $+Oy$ or vertex $B=(A, 0)$ along $+Ox$ snaps to $\text{snapUnit} = \max(10^{-7}, \text{gridStep} / 10)$ with floor $\max(10^{-6}, \text{gridStep} / 20)$, enabling smooth dragging at $0.003$ scale as well as $3000$ scale without fixed `[0.5, 50]` clamps.
- **Rational Input (`"355/113"`):** `tryParseExactRationalString` in `src/tpe/exactHelpers.ts` parses `"num/den"` cleanly into `approx = Number(num) / Number(den)`, while `rawInput` preserves the literal string `"355/113"` in the passport provenance and canvas label (`355/113 (≈3.14159)`).
- **Length Units (`LengthUnit`):** `TpeWorkspace` and `TpeCanonicalBoard` support `'unit' | 'mm' | 'cm' | 'm'` stored inside `passport.inputProvenance.units.lengthUnit` strictly as provenance/display metadata without implicit numerical unit conversion.

---

## 6. Architectural Invariants

1. **ACI-INV-01 (Projection Non-Mutation):** Changing `scale`, `originOffset`, `viewportWidth`, `viewportHeight`, `gridMode`, or `manualGridStep` **must never** alter `CanonicalGeometryModel`, `TriangleSolution`, or issued `TGP 1.0` / `TPE 1.1` passport digests (`tgpId`, `deterministicDigest`).
2. **ACI-INV-02 (Isotropic Euclidean Preservation):** Screen transformation `toScreen` applies identical scalar magnification `scale` on $X$ and $Y$ axes (`scale_X === scale_Y > 0`), preserving right angles ($\gamma = 90^\circ$) and circularity of $K_i$ and $K_o$.
3. **ACI-INV-03 (Readable Non-Overlapping Grid):** Under `'auto'` mode (and via `labelStride` in `'manual'` mode), adjacent displayed tick labels maintain pixel separation sufficient to avoid overlap across $[10^{-4}, 10^4]$ coordinate magnitudes and narrow viewports (`320x320`+).

---

## 7. Practical Numeric Bounds & Known Limitations

- **View Scale Clamping:** `MIN_VIEW_SCALE = 1e-6` to `MAX_VIEW_SCALE = 1e8` CSS px per unit. Extremely tiny triangles below $\sim 10^{-7}$ or huge triangles above $\sim 10^{9}$ hit view scale clamping or IEEE-754 SVG coordinate precision limits when projected to pixels.
- **Float64 vs. BigInt Boundary:** While `TriangleSolver` and `TpeTrianglePassport` retain lossless `BigInt` strings in `exactValues` even beyond $2^{53}$, SVG rendering (`toScreen`) operates in IEEE-754 `float64` pixels and is intended for practical interactive ranges.
- **Visual E2E Status:** `adaptiveGrid.ts` and SSR renders of `TpeCanonicalBoard` are verified programmatically across all scale regimes; interactive pointer dragging and DOM layout screenshots require a browser environment (not installed in the headless container).
