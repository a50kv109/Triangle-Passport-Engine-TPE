# Mathematical Model of TPE

## 1. Core Relations

For a right triangle with legs $A, B$, hypotenuse $C$, inradius $r$, area $S$, perimeter $P$, and semiperimeter $p = P/2$:

- $A^2 + B^2 = C^2$
- $\alpha + \beta = 90^\circ$ ($\pi/2 \text{ rad}$)
- $r = \frac{A + B - C}{2} = \frac{AB}{A + B + C} = p - C$
- $S = \frac{AB}{2} = r \cdot p$
- $P = A + B + C$

## 2. Incircle-First Family Relations

Given inradius $r$:
- Hyperbola shifts: $x = A - 2r = C - B$, $y = B - 2r = C - A$, satisfying $xy = 2r^2$.
- Incircle leg relation: $B = \frac{2r(A - r)}{A - 2r}$ for $A > 2r$.
- Discrete integer triples: $xy = 2r^2$ factorizations where $A = 2r + x$, $B = 2r + y$, $C = 2r + x + y$.
