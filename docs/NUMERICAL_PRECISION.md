# Numerical Precision & Arithmetic Discipline

- **EXACT / DISCRETE**: Uses pure `BigInt`, exact integer square roots (`exactSqrtBigInt`), and lossless decimal strings (`TgpExactIntString`) without float64 truncation.
- **APPROXIMATE / CONTINUOUS**: Uses IEEE-754 `float64` with explicit tolerances ($\absTol = 10^{-9}$, $\relTol = 10^{-9}$).
