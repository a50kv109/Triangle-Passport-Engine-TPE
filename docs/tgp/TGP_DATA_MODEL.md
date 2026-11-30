# TGP 1.0 — Data Model & TypeScript Contracts

**Файл реализации:** `src/tgp/types.ts`  
**Сериализация:** `src/tgp/serialization.ts`

---

## 1. Базовые скалярные типы (Lossless Exactness)

```ts
export type TgpDomain = 'CONTINUOUS' | 'DISCRETE';
export type TgpExactnessMode = 'APPROXIMATE_FLOAT64' | 'EXACT_INTEGER_STRING';
export type TgpLegOrdering = 'A_LT_B' | 'A_EQ_B' | 'A_GT_B';

// Строка вида /^(0|-?[1-9][0-9]*)$/ без научной нотации и ведущих нулей
export type TgpExactIntString = string;

// Каноническая несократимая дробь: den > 0, gcd(|num|, den) = 1, ноль = { num: "0", den: "1" }
export interface TgpExactRational {
  readonly num: TgpExactIntString;
  readonly den: TgpExactIntString;
}
```

### Почему `DISCRETE` использует строки вместо `number` и сырых `BigInt` в JSON

1. `JSON.stringify` выбрасывает `TypeError` на нативном `bigint`.
2. Преобразование в `number` (`float64`) безвозвратно портит числа при $r > 2^{53} - 1$ (`Number.MAX_SAFE_INTEGER`).
3. Хранение `TgpExactIntString` и `TgpExactRational` делает JSON-представление нативно сериализуемым, человекочитаемым и абсолютно точным для произвольно больших радиусов; внутри `discreteValidation.ts` значения парсятся обратно в `bigint` без участия `Number()` или `Math.*`.

---

## 2. Иерархия корневого объекта `TgpPassport`

```ts
export type TgpPassport = TgpContinuousPassport | TgpDiscretePassport;
```

| Поле | `TgpContinuousPassport` | `TgpDiscretePassport` | Обязательность |
|---|---|---|---|
| `metadata.schema` | `'tgp.triangle-geometry-passport'` | `'tgp.triangle-geometry-passport'` | Обязательно |
| `metadata.specVersion` | `'1.0.0'` (`1.x.y`) | `'1.0.0'` (`1.x.y`) | Обязательно |
| `metadata.exactness` | `'APPROXIMATE_FLOAT64'` | `'EXACT_INTEGER_STRING'` | Обязательно |
| `identification.tgpId` | `'TGP1-C-...'` | `'TGP1-D-...'` | Обязательно |
| `identification.domain` | `'CONTINUOUS'` | `'DISCRETE'` | Обязательно |
| `identification.externalRef` | `string \| null` | `string \| null` | Опционально |
| `tolerance` | `{ absTol: number; relTol: number }` | `null` | Обязательно (`null` в `DISCRETE`) |
| `geometry` | `TgpContinuousGeometry` | `TgpDiscreteGeometry` | Обязательно |
| `incircle` | `TgpContinuousIncircle` | `TgpDiscreteIncircle` | Обязательно |
| `classification` | `null` | `TgpDiscreteClassification \| null` | Обязательно (`null` в `CONTINUOUS`) |
| `invariants` | `TgpInvariantsSummary` | `TgpInvariantsSummary` | Обязательно |
| `provenance` | `TgpProvenance` | `TgpProvenance` | Обязательно |
| `validation` | `TgpValidationReport` | `TgpValidationReport` | Обязательно |

---

## 3. Геометрические поля и отображение обозначений

Согласовано с `MATHEMATICAL_NOTATION_STANDARD.md` и `CANONICAL_SEMANTIC_CONTRACT.md`:

| Поле TGP | Математический смысл | Связь с Canonical (`sideA/B/C`) | Связь с M1–M5 |
|---|---|---|---|
| `geometry.a` | Катет напротив $A$ ($\alpha$) | `sideA` | `a` (в `DISCRETE` $a < b$) |
| `geometry.b` | Катет напротив $B$ ($\beta$) | `sideB` | `b` |
| `geometry.c` | Гипотенуза напротив $C=90^\circ$ | `sideC` | `c` |
| `geometry.shapeRatio` | $\rho = a / b = \tan\alpha$ | `shapeRatio` (`'sideA / sideB'`) | `tanA` (`a / b`) |
| `geometry.formT` | $b / a = \cot\alpha$ | `1 / shapeRatio` | `formT` (`b / a`) |
| `geometry.asymQ` | $(b - a) / (a + b)$ | `(sideB - sideA) / (sideA + sideB)` | `asymQ` |
| `geometry.subtriangleAreaA/B/C` | $S_A=\frac{ar}{2}, S_B=\frac{br}{2}, S_C=\frac{cr}{2}$ | `subtriangleAreaA/B/C` | $\frac{1}{2} \cdot \text{side} \cdot r$ |
| `incircle.r`, `D`, `twoRSquared` | $r$, $2r$, $2r^2$ | `inradius`, `2 * inradius` | `r`, `D`, `2r^2` |
| `incircle.x`, `y` | $x = c - b = a - 2r$, $y = c - a = b - 2r$ | `tangentSegB - r`, `tangentSegA - r` | `x`, `y` |
| `incircle.tangentSegA/B/C` | $p - a$, $p - b$, $p - c = r$ | `tangentSegA/B/C` | `r + y`, `r + x`, `r` |
| `incircle.normS`, `normP` | $S/r^2$, $P/r = 2 \cdot \text{normS}$ | `area / r^2`, `perimeter / r` | `normS`, `normP` |

---

## 4. Опциональный блок классификации `TgpDiscreteClassification`

Присутствует **только** в домене `DISCRETE` (либо `null`, если дискретный треугольник создан без `M1–M5` метаданных):

- `taxonomy`: `'M1_M5_PYTHAGOREAN_INRADIUS'`
- `classId`: `'CL-R{r}-D{2r}'`
- `tripleId`: `'PT-R{r}-K{k}-X{x}'`
- `primId`: `'PT-R{r0}-K1-X{x0}'`
- `k`, `isPrimitive`, `primitiveRadius` ($r_0 = r / k$)
- `euclid`: `{ m, n, u, v }` с точными соотношениями $n = u$, $m = u + v$, $r = k \cdot u \cdot v$
- `sporn?`: `{ spornX, spornY, spornZone, rayBaseR0, parityCase }`
- `berggren?`: `{ appliesToPrimitiveAncestor, isRoot, canonWord, rawWord, treeDepth, parentOperator, parentId }`
- `classContext?`: лёгкая ссылка на `ClassPassportResult` (`classPassportSpecVersion`, `status`, `certificationStatus`, `totalClassCountN`, `primitiveClassCountT`, `omegaStar`, `tauR`) — без включения таблиц/матриц класса.
