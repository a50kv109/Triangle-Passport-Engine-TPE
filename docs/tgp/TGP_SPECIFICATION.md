# TGP 1.0 — Triangle Geometry Passport Specification

**Статус:** Нормативный стандарт (`specVersion: "1.0.0"`)  
**Идентификатор схемы:** `tgp.triangle-geometry-passport`  
**Реализация:** `src/tgp/` (автономный пакет без зависимостей от M1–M5, Legacy или Canonical)  
**Адаптер M1–M5:** `src/tgp/adapters/m1m5Adapter.ts` (только чтение замороженного API M1–M5)

---

## 1. Назначение и границы стандарта

**TGP 1.0 (Triangle Geometry Passport)** — общий стенд-независимый паспорт **одного прямоугольного треугольника с вписанной окружностью**, предназначенный для единообразного представления, верификации и lossless-обмена данными между:

1. **Исследовательским стендом `M1–M5`** (целочисленные пифагоровы треугольники и классификация по радиусу $r$);
2. **Каноническим геометрическим стендом** (непрерывная геометрия на $\mathbb{R}^2$, координаты вершин, квадраты, окружности, дуги и углы — интеграция отложена на отдельный этап).

### Что НЕ входит в TGP 1.0

TGP 1.0 описывает **единичный геометрический объект** (один прямоугольный треугольник с вписанной окружностью) и сознательно **исключает**:

- классовые агрегаты множеств $C(r)$ (`ClassPassportResult`, `numberTheory`, `subclassSpectrum`, `profile`);
- матрицу целого класса (`ClassMatrix`, `RangeCatalog`, агрегаты по диапазону $[r_{\text{from}}, r_{\text{to}}]$);
- UI/Canvas-параметры рендеринга и legacy-имена (`triangle.a/b` с инверсией осей).

---

## 2. Жёсткое разделение доменов (`CONTINUOUS` vs `DISCRETE`)

В стандарте запрещено смешение вещественной IEEE-754 арифметики (`float64`) и точной дискретной целочисленной/рациональной арифметики (`BigInt` / точные дроби). Каждый паспорт принадлежит ровно одному домену:

| Параметр | Домен `CONTINUOUS` (Случай A) | Домен `DISCRETE` (Случай B) |
|---|---|---|
| **Назначение** | Произвольный прямоугольный треугольник в $\mathbb{R}^2$ (включая иррациональные стороны и равнобедренные $a=b$) | Целочисленный пифагоров треугольник $a,b,c,r \in \mathbb{Z}_{>0}$ |
| **`metadata.exactness`** | `'APPROXIMATE_FLOAT64'` | `'EXACT_INTEGER_STRING'` |
| **Представление чисел** | Конечные `number` (`float64`) + явный блок `tolerance: { absTol, relTol }` | Канонические десятичные строки `TgpExactIntString` (`"0"`, `"-5"`, `"123..."`) и нормализованные пары `TgpExactRational { num, den }` (`tolerance: null`) |
| **Порядок катетов** | Свободный: `A_LT_B` ($a < b$), `A_EQ_B` ($a = b$), `A_GT_B` ($a > b$) | Строгий канонический порядок M1–M5: `A_LT_B` ($0 < a < b < c$) |
| **Блок `classification`** | **Строго `null`** (запрещено приписывать `CL-R...-D...` или `PT-R...` непрерывному треугольнику) | `null` либо проверенный блок `TgpDiscreteClassification` (`M1_M5_PYTHAGOREAN_INRADIUS`) |
| **Проверка инвариантов** | Чисто вещественная с допуском `max(absTol, relTol * scale)` (без `BigInt`) | Чисто целочисленная/рациональная на `BigInt` (без `Math.*`, `Number()`, `Float64`) |

---

## 3. Восемь обязательных разделов паспорта

1. **`metadata` (`TgpFormatMetadata`):** `schema`, `specVersion`, `exactness`.
2. **`identification` (`TgpIdentification`):** детерминированный контентный `tgpId` (`TGP1-C-<16hex>` или `TGP1-D-<16hex>`), `domain`, опциональный `externalRef`.
3. **`geometry` (`TgpContinuousGeometry` | `TgpDiscreteGeometry`):** стороны $a, b, c$ (строго в opposite-vertex конвенции: $a$ напротив $A$, $b$ напротив $B$, гипотенуза $c$ напротив $C=90^\circ$), `legOrdering`, периметр $P$, полупериметр $p$, площадь $S$, площади подтреугольников $S_A, S_B, S_C$, спектральный параметр `shapeRatio = a / b` (`shapeRatioDefinition: 'a / b'`), `formT = b / a`, `asymQ = (b - a)/(a + b)`, тригонометрия $\sin A, \cos A, \tan A, \tan(A/2), \tan(B/2)$, и в `CONTINUOUS` углы $\alpha, \beta$ в радианах и градусах.
4. **`incircle` (`TgpContinuousIncircle` | `TgpDiscreteIncircle`):** радиус $r$, диаметр $D=2r$, $2r^2$, гиперболические сдвиги $x = c - b = a - 2r$, $y = c - a = b - 2r$, касательные отрезки $t_A = p - a = r + y$, $t_B = p - b = r + x$, $t_C = p - c = r$, нормированные величины Sporn `normS = S/r^2`, `normP = P/r`.
5. **`classification` (`TgpDiscreteClassification | null`):** опциональная дискретная классификация `M1–M5` (`classId`, `tripleId`, `primId`, `k`, `isPrimitive`, `primitiveRadius`, `euclid { m, n, u, v }`, опциональные `sporn`, `berggren`, `classContext`).
6. **`invariants` (`TgpInvariantsSummary`):** результаты проверки 10 обязательных инвариантов `TGP-INV-01` .. `TGP-INV-10`.
7. **`provenance` (`TgpProvenance`):** `producer`, `constructionMethod`, `sourceStandard`, `sourceIds`, опциональные `notes`.
8. **`validation` (`TgpValidationReport`):** итоговый статус `'VALID' | 'INVALID'`, совместимость схемы и версии, ошибки, предупреждения, счётчики пройденных инвариантов.

---

## 4. Правила `tgpId` и версионирования

### 4.1. Идентификатор объекта `tgpId`

- Формат: `TGP1-C-<16 hex>` (для `CONTINUOUS`) или `TGP1-D-<16 hex>` (для `DISCRETE`).
- Вычисляется детерминированно как первые 16 шестнадцатеричных символов `SHA-256` от канонизированного JSON-представления полей `{ schema, domain, externalRef, tolerance, geometry, incircle, classification, provenance }`.
- Любое изменение или повреждение геометрии, вписанной окружности, допуска, происхождения или классификации ломает `TGP-INV-10` при десериализации и проверке.

### 4.2. Версионирование и совместимость

- Формат версии строго `MAJOR.MINOR.PATCH` (`/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/`).
- Текущая версия: `1.0.0`, поддерживаемая мажорная версия: `1`.
- Паспорт совместим с `TGP 1.0` тогда и только тогда, когда `metadata.schema === 'tgp.triangle-geometry-passport'` и `major === 1`. Версии `0.x.y`, `2.x.y`, префиксы вроде `v1.0.0` и неполный semver `1.0` отклоняются с `TgpVersionError`.
