# Canonical Geometry Specification (`CANONICAL_OPPOSITE_SIDE_V1`)

- **Canonical Frame**: $C=(0,0)$ (right angle), $A=(0,B)$ on $+Oy$, $B=(A,0)$ on $+Ox$.
- **World Frame**: Supports arbitrary 2D translations, rotations, and reflections via `vertices`.
- **Incenter & Touch Points**: Barycentric incenter $I = \frac{A V_A + B V_B + C V_C}{A + B + C}$ and touch points $T_a, T_b, T_c$ satisfying $\|I - T_x\| = r$.
