# TGP 1.0 — Validation Rules & Mathematical Invariants

**Модули верификации:**
- Диспетчер: `src/tgp/validation.ts` (`verifyTgpPassport`, `assertValidTgpPassport`)
- Непрерывный движок (`float64`): `src/tgp/continuousValidation.ts`
- Дискретный движок (`BigInt`): `src/tgp/discreteValidation.ts`
- Десериализатор: `src/tgp/serialization.ts`

---

## 1. Правила допуска в `CONTINUOUS` vs `DISCRETE`

### 1.1. `CONTINUOUS` (приблизительная вещественная арифметика)
- Все линейные, угловые и тригонометрические поля должны быть конечными (`Number.isFinite`) и строго положительными (кроме знакового `asymQ = (b - a)/(a + b) \in (-1, 1)`).
- Параметры допуска `tolerance: { absTol, relTol }` обязаны быть конечными и строго положительными (по умолчанию `absTol = 1e-9`, `relTol = 1e-9`).
- Критерий равенства величин $u$ и $v$:
  $$|u - v| \le \max\!\left(\text{absTol},\; \text{relTol} \cdot \max(1, |u|, |v|)\right).$$
- `classification` обязан быть строго `null`.

### 1.2. `DISCRETE` (точная целочисленная/рациональная арифметика)
- `tolerance` обязан быть `null`.
- Все целые поля парсятся исключительно регулярным выражением `/^(0|-?[1-9][0-9]*)$/` и проверяются через `BigInt`. Десятичные точки, научная нотация, `NaN`, `Infinity` немедленно отклоняются с `TgpValidationError`.
- Все рациональные поля `TgpExactRational` обязаны быть нормализованы: $\text{den} > 0$, $\gcd(|\text{num}|, \text{den}) = 1$, для нуля строго `{ num: "0", den: "1" }`.

---

## 2. Реестр десяти обязательных инвариантов (`TGP-INV-01` .. `TGP-INV-10`)

| ID | Название | Математическое условие | Особенность по доменам |
|---|---|---|---|
| `TGP-INV-01` | Положительность и строгое неравенство треугольника | $a,b,c > 0$, $a+b>c$, $a+c>b$, $b+c>a$, $c > \max(a,b)$ | Точное сравнение в обоих доменах |
| `TGP-INV-02` | Тождество Пифагора | $a^2 + b^2 = c^2$ | С допуском в `CONTINUOUS`; точное `a*a + b*b === c*c` в `DISCRETE` |
| `TGP-INV-03` | Тождество радиуса вписанной окружности | $r > 0$, $2r = a + b - c$, $r(a+b+c) = ab$ | С допуском в `CONTINUOUS`; точное `BigInt` равенство в `DISCRETE` |
| `TGP-INV-04` | Сдвиги гиперболы и диаметр | $D = 2r$, $x = c-b = a-2r$, $y = c-a = b-2r$, $xy = 2r^2$ | Проверяет алгебру гиперболы Спорна $xy = 2r^2$ |
| `TGP-INV-05` | Периметр, полупериметр и отрезки касательных | $P = a+b+c = 2p$, $p = 3r+x+y$, $t_A = p-a$, $t_B = p-b$, $t_C = r$ | Связывает M1–M5 $(x,y)$ и Canonical `tangentSegA/B/C` |
| `TGP-INV-06` | Площадь и разбиение из инцентра | $S = \frac{ab}{2} = pr = S_A + S_B + S_C$, $S_X = \frac{x_{\text{side}} r}{2}$ | В `DISCRETE` суммирование выполняется точной рациональной арифметикой |
| `TGP-INV-07` | Тригонометрия и параметр формы | $\sin^2 A + \cos^2 A = 1$, $\text{shapeRatio} = \tan A = \frac{a}{b}$, $\text{formT} = \frac{b}{a}$, $\text{asymQ} = \frac{b-a}{a+b}$, $\tan\frac{A}{2} = \frac{r}{r+y}$, $\tan\frac{B}{2} = \frac{r}{r+x}$ | В `CONTINUOUS` дополнительно $\alpha^\circ + \beta^\circ = 90^\circ$ |
| `TGP-INV-08` | Нормированная связка Спорна | $\text{normS} = \frac{S}{r^2}$, $\text{normP} = \frac{P}{r}$, $\text{normP} = 2\cdot\text{normS}$ | В `DISCRETE` точное равенство `TgpExactRational` |
| `TGP-INV-09` | Чистота домена, порядок катетов и классификация | `CONTINUOUS`: `classification === null`, согласованный `legOrdering`; `DISCRETE`: $0 < a < b < c$, `legOrdering === 'A_LT_B'`, согласованный блок `classification` | Проверяет `classId`, `tripleId`, `primId`, $k=\gcd(a,b,c)$, $k r_0 = r$, M1–M5 Евклидовы $(m,n,u,v)$, `spornX/Y`, `berggren.treeDepth` |
| `TGP-INV-10` | Целостность контента (`tgpId`) | `identification.tgpId === computeDeterministicTgpId(...)` | Ловит любую тихую порчу, усечение или подмену полей при сериализации/десериализации |

---

## 3. Проверка при десериализации (`deserializeTgpPassport`)

При чтении JSON выполняются последовательно:
1. Проверка синтаксиса JSON и наличия всех обязательных секций (`TgpSerializationError`).
2. Проверка `metadata.schema` и `metadata.specVersion` (`TgpVersionError`).
3. Повторный прогон `assertValidTgpPassport` по математическим инвариантам `TGP-INV-01..10` (`TgpInvariantError` / `TgpValidationError`).
4. Проверка подлинности сохранённых флагов `validation.status === 'VALID'`, `invariants.allPassed === true` и полноты массива `invariants.checks[]`.
