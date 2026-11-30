# Mathematical Model of Right-Triangle Reconstruction

## 1. Fundamental Identities

For a right triangle with legs $A, B > 0$, hypotenuse $C > 0$, inradius $r > 0$, area $S > 0$, perimeter $P = A + B + C$, and semiperimeter $p = P/2$:

1. **Pythagorean Identity**: $A^2 + B^2 = C^2$
2. **Inradius Identity**: $r = \frac{A + B - C}{2} = \frac{AB}{A + B + C} = p - C$
3. **Hyperbola Shift Relation (Sporn / M1)**:
   Defining $x = A - 2r = C - B$ and $y = B - 2r = C - A$:
   $$xy = 2r^2$$
4. **Area-Inradius Identity**:
   $$S = \frac{AB}{2} = r \cdot p$$
5. **Tangent Segment Partition**:
   - $t_A = p - A = B - r$ (segment at vertex $A$)
   - $t_B = p - B = A - r$ (segment at vertex $B$)
   - $t_C = p - C = r$ (segment at right vertex $C$)
   satisfying $t_A + t_C = B$, $t_B + t_C = A$, $t_A + t_B = C$.

## 2. Incircle-First Reconstruction (`r` Fixed)

### 2.1 Given `r` and Leg `A` (`A > 2r`)
From $y = \frac{2r^2}{A - 2r}$ and $B = 2r + y$:
$$B = \frac{2r(A - r)}{A - 2r}, \qquad C = \sqrt{A^2 + B^2}$$
The domain boundary $A \to 2r^+$ yields $B \to +\infty$; the isosceles symmetry point occurs at $A = B = (2 + \sqrt{2})r$.

### 2.2 Given `r` and Hypotenuse `C`
From $A + B = C + 2r$ and $AB = 2r(C + r)$, the legs $A, B$ are roots of:
$$t^2 - (C + 2r)t + 2r(C + r) = 0$$
with discriminant $\Delta = (C + 2r)^2 - 8r(C + r) = C^2 - 4rC - 4r^2$.
Real positive solutions exist iff:
$$C \ge (2 + 2\sqrt{2})r$$

### 2.3 Given `r` and Area `S` (or Perimeter `P = 2S / r`)
Since $p = S / r$ and $C = p - r$, we have $A + B = p + r$ and $AB = 2S$, yielding:
$$t^2 - (p + r)t + 2S = 0$$
Real positive solutions exist iff:
$$S \ge (3 + 2\sqrt{2})r^2$$

### 2.4 Given `r` and Acute Angle `alpha`
From the tangent segments at $A$ and $B$:
$$B = r\left(1 + \cot\frac{\alpha}{2}\right), \qquad A = r\left(1 + \cot\frac{\beta}{2}\right), \qquad \beta = \frac{\pi}{2} - \alpha$$

### 2.5 Discrete Family (`r` in `Z+`, Integer Triples)
For integer $r \in \mathbb{Z}_{>0}$, all positive integer solutions correspond bijectively to factorizations $x \cdot y = 2r^2$ ($x, y \in \mathbb{Z}_{>0}$):
$$A = 2r + x, \qquad B = 2r + y, \qquad C = 2r + x + y$$
This connects continuous Incircle-First reconstruction directly to M1–M5 discrete radius classes (`src/core/classification/`).
