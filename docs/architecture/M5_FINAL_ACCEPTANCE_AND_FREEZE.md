# M5_FINAL_ACCEPTANCE_AND_FREEZE — Контрольная точка завершения и заморозки M5

**Проект:** `pythagorean-Triples-inradius-lab` (Pythagoras Triples Inradius Classification Laboratory)  
**Репозиторий:** `a50kv109/pythagorean-Triples-inradius-lab`  
**Контрольная точка:** `M5 — Passports & Matrices (M5-S1, M5-S2, M5-S3)`  
**Дата фиксации:** `2026-11-29`  
**Итоговый статус:** **`M5 — ACCEPTED & FROZEN BASELINE`**

---

## 1. Назначение и границы M5

Этап **M5 — Passports & Matrices** (`src/core/passports/`) реализует детерминированный слой паспортизации классов $C(r)$, многопризнаковой табличной материализации троек и последовательной агрегации диапазонов радиусов поверх замороженного вычислительного ядра **M1–M4** (`Exact Core` $\to$ `Number Theory Engine` $\to$ `Classification Engine` $\to$ `Structural Facets`).

**Принципы и границы изоляции:**
- **Строгий ациклический граф зависимостей:**
  ```text
  src/core/exact/ (M1) ◄── src/core/factorization/ (M2) ◄── src/core/classification/ (M3) ◄── src/core/facets/ (M4) ◄── src/core/passports/ (M5-S1, M5-S2, M5-S3)
  ```
- **Нулевое дублирование:** M5 не повторяет факторизацию M2, не дублирует реконструкцию троек и евклидовых параметров M3, не пересчитывает `SpornFacet` (`M4-S1`), `BerggrenFacet` (`M4-S2`) и `ClassProfileFacet` (`M4-S3`).
- **Независимость `M5-S3` от `M5-S2`:** `RangeCatalog` (`rangeCatalog.ts`) агрегирует исключительно `ClassPassportResult` (`M5-S1`) и не импортирует и не вызывает `ClassMatrix` (`classMatrix.ts`).
- **Чистая точная арифметика:** Внутри `src/core/passports/` запрещены `Math.*`, `Number()`, `parseFloat`, `parseInt`, `Float64`, React и DOM/SVG; все вычисления выполняются в `BigInt` и `ExactRational`.

---

## 2. Состав M5-S1, M5-S2 и M5-S3

| Подфаза | Целевые модули (`src/core/passports/`) | Публичный API / Назначение | Тестовый набор (`src/tests/core/`) | Статус |
| :--- | :--- | :--- | :--- | :---: |
| **`M5-S1`** | `types.ts`, `errors.ts`, `euclidAdapter.ts`, `classPassport.ts` | `buildClassPassport`, `verifyClassPassportInvariants`, `resolveEuclideanParameters`; сборка паспорта класса `CL-R{r}-D{2r}`, проверка `{x0, y0} = {v², 2u²}`, явная обработка `INCOMPLETE` и разделение вычислительной полноты и сертификации M2 (`CP-INV-01..08`). | `classPassportM5S1.test.ts` | **ACCEPTED** |
| **`M5-S2`** | `classMatrix.ts` (+ контракты в `types.ts`, `errors.ts`) | `buildFullClassMatrix`, `createLazyClassMatrix`, `verifyClassMatrixInvariants`, `verifyFullLazyMatrixParity`, `verifyPassportMatrixAlignment`, `findFullMatrixRowByX`, `getFullMatrixRowByIndex`, `ALL_MATRIX_COLUMN_GROUPS`; каркас `CORE`/`INDEX` с сортировкой поверхностной копии по `x ↑` и 5 ленивых кэшируемых групп (`ARITH`, `EUCLID`, `GEOM`, `SPORN`, `BERGGREN`) (`CM-INV-01..08`). | `classMatrixM5S2.test.ts` | **ACCEPTED** |
| **`M5-S3`** | `rangeCatalog.ts`, `index.ts` | `buildRangeCatalog`, `verifyRangeCatalogInvariants`, локализованные по решению `D1` типы и ошибки (`RangeCatalogError`, `InvalidRangeError`, `IncompleteRangeClassError`, `RangeInvariantError`), публичный barrel-экспорт `src/core/passports/index.ts`; последовательная агрегация `[rFrom, rTo]` с `'PRESERVE_AND_CONTINUE'` / `'FAIL_FAST'` (`RC-INV-01..06`). | `rangeCatalogM5S3.test.ts` | **ACCEPTED** |

---

## 3. Таблица статусов M1–M5

| Уровень | Компонент | Статус |
| :--- | :--- | :---: |
| **M1** | Exact Computation Core (`src/core/exact/`) | **FROZEN** |
| **M2** | Number Theory Engine (`src/core/factorization/`) | **FROZEN** |
| **M3** | Classification Engine (`src/core/classification/`) | **FROZEN** |
| **M4** | Structural Facets (`M4-S1`, `M4-S2`, `M4-S3`, `src/core/facets/`) | **FROZEN** |
| **M5-S1** | ClassPassport & EuclidAdapter (`src/core/passports/`) | **ACCEPTED** |
| **M5-S2** | ClassMatrix — `Full` & `Lazy` (`src/core/passports/classMatrix.ts`) | **ACCEPTED** |
| **M5-S3** | RangeCatalog & Barrel Export (`src/core/passports/rangeCatalog.ts`, `index.ts`) | **ACCEPTED** |
| **M5 (Aggregate)** | Passports & Matrices Baseline | **ACCEPTED & FROZEN BASELINE** |

---

## 4. Принятые архитектурные решения

1. **`Q1 = CLOSED`:** M5 напрямую наследует $q = \frac{b - a}{a + b}$ (`asymQ`) из замороженного `M4-S1` (`SpornFacetResult.asymQ`) без переопределения.
2. **`D1` (`APPROVED`):** Все типы и классы ошибок `M5-S3` локализованы в `src/core/passports/rangeCatalog.ts` и публикуются через barrel-модуль `src/core/passports/index.ts`; общие `types.ts` и `errors.ts` (`M5-S1`/`M5-S2`) не изменялись.
3. **`D2` (`MITIGATED — LIMITATION DOCUMENTED`):** Внешний вызов `analyzeRadiusNumberTheory(r, factorizationOptions)` выполняется до M3; если внешний результат M2 неполон, `RangeCatalog` не вызывает `classifyRadius(r)`, передавая в `buildClassPassport` неполную оболочку M3. Замороженный M3 остаётся неизменным и при полном внешнем M2 запускает собственные `1 + τ(r)` вызовов M2 с параметрами по умолчанию.
4. **`D3` (`APPROVED`):** Структурированный вход `buildRangeCatalog(input: BuildRangeCatalogInput)` предотвращает перестановку границ диапазона `rFrom` / `rTo`.
5. **`D4` (`COMPLETED`):** Изоляционные фильтры `/rangeCatalog/i` в `classPassportM5S1.test.ts` и `classMatrixM5S2.test.ts` сужены строго до производственных файлов `M5-S1` и `M5-S2` без изменения логики модулей.
6. **`D5` (`MITIGATED`):** `ClassMatrix` исключена из `RangeCatalog`; переходные массивы классификации и фасетов освобождаются после сборки паспорта каждого радиуса.
7. **Семантика полноты и ошибок:**
   - `buildClassPassport` (`M5-S1`) при неполном M2 или M3 возвращает `status: 'INCOMPLETE'` с сохранением доступных частичных данных M2, `profile = null`, `subclassSpectrum = []`, `expectedMatrixSummary = { rowCount: null, isSortedByX: false, firstTripleId: null, lastTripleId: null }` (`MissingProfileError` выбрасывается только при полных M2 и M3 без профиля).
   - `ClassMatrix` (`M5-S2`) строго отклоняет неполную классификацию (`IncompleteClassificationError`) и проверяет математическую реконструкцию примитивного предка в `CM-INV-07` через `applyCanonWord` / `applyRawWord` (`M4-S2`).
   - `RangeCatalog` (`M5-S3`) при наличии хотя бы одного `INCOMPLETE`-класса в режиме `'PRESERVE_AND_CONTINUE'` сохраняет `rangeTotalTriplesCount = null` и `rangeTotalPrimitiveTriplesCount = null` (при вычислении `completeSubsetMetrics` строго по `COMPLETE`-классам), а в режиме `'FAIL_FAST'` немедленно выбрасывает `IncompleteRangeClassError` (поле `terminatedEarly` удалено из контракта как недостижимое).
   - Валидация `FactorizationOptions` делегируется непосредственно нативным ошибкам M2 (`InvalidFactorizationInputError`, `InvalidBigIntInputError`); внутренние сбои контракта не маскируются как `INCOMPLETE`.
8. **Стабильность публичного API:** Изменение принятого публичного API `M5` допускается только при доказанном дефекте и отдельном архитектурном решении.

---

## 5. Golden Results

### `M5-S3 RangeCatalog`
- **`r = 1..30`:** `30` классов, `174` всего троек ($N$), `61` примитивная тройка ($T$), `isRangeComplete = true` (контрольные точки: `r=1`: `1/1`, `r=6`: `6/2`, `r=30`: `18/4`).
- **`r = 1..120`:** `120` классов, `1098` всего троек ($N$), `311` примитивных троек ($T$), `isRangeComplete = true`, строгие `assert`-проверки сумм `omegaStarDistribution` (`sum(classCount) = 120n`, `sum(N) = 1098n`, `sum(T) = 311n`, `sum(sub5r) = sub5rCompressionClassesCount`).
- **`r = 105..105`:** `1` класс, `27` всего троек, `8` примитивных троек.
- **`r = 31..35`:** `5` записей (`entries[0].r = 31n` .. `entries[4].r = 35n`).

### `M5-S1 ClassPassport` и `M5-S2 ClassMatrix`
- **Паспорта `M5-S1`:** Golden-векторы `r = 1, 2, 3, 6, 35, 105` и диапазон `r = 1..30` (`30` полных паспортов, `174` / `61`).
- **Матрицы `M5-S2`:** Golden-матрицы `r = 1, 2, 3, 6, 15, 30, 35, 105, 420`, совместное выравнивание `verifyPassportMatrixAlignment`, строгий паритет `Full === Lazy` во всех порядках материализации и диапазон `r = 1..50` (`339` всего строк, `110` примитивных строк).

---

## 6. Нормативные инварианты и экспериментальные результаты

Архитектура жёстко разделяет четыре категории утверждений:

| Категория | Состав | Статус и гарантия |
| :--- | :--- | :--- |
| **1. Нормативные инварианты** | `CP-INV-01..08` (`M5-S1`), `CM-INV-01..08` (`M5-S2`), `RC-INV-01..06` (`M5-S3`, включая глубокий recursive `Object.isFrozen`) | Проверяются верификаторами инвариантов и негативными мутационными тестами (`NEG-09` и аналоги в S1/S2). |
| **2. Golden Tests** | Точные агрегированные эталоны (`1..30` $\to$ `174/61`, `1..120` $\to$ `1098/311`, `105..105` $\to$ `27/8`, `31..35` $\to$ `5` записей, Golden-векторы S1/S2) | Проверяются строгими `assert`-утверждениями в автоматических тестах. |
| **3. Experimental Verification Target** | Погрупповая $\omega^*$-разбивка для `r = 1..120` (`ω*=0`: `7` классов, `28/7`, `0/7`, min `5/1`; `ω*=1`: `76` классов, `533/152`, `19/76`, min `425/88`; `ω*=2`: `36` классов, `510/144`, `21/36`, min `169/35`; `ω*=3`: `1` класс `r=105`, `27/8`, `1/1`, min `169/35`) | Сохраняет статус **Experimental Verification Target**. Совпадение в живом прогоне (`countsMatch=true, minMatch=true`) **не** превращает эти показатели в математический закон или нормативный инвариант. |
| **4. Диагностические наблюдения** | `[DIAGNOSTIC ONLY]`-логирование сравнения $\omega^*$-разбивки и замеров времени выполнения в `rangeCatalogM5S3.test.ts` | Не является нормативной гарантией теста и не подменяет строгие `assert`-проверки. |

---

## 7. Решение по `NEG-05`

Зафиксирован окончательный согласованный сценарий **`NEG-05`** в `docs/architecture/M5_S3_RANGE_CATALOG_DESIGN.md` и `src/tests/core/rangeCatalogM5S3.test.ts`:
- **Диапазон и контрольное число:** `rFrom = 10402n`, `rTo = 10404n`, контрольное составное число **`10403 = 101 × 103`**.
- **Опции факторизации:** `{ trialDivisionLimit: 2n, trialDivisionProofMaxN: 100n, maxPollardIterations: 0n }` при политике `'PRESERVE_AND_CONTINUE'`.
- **Обоснование (по коду замороженного `M2`):** Прежний сценарий `r = 34..36` (`35 = 5 × 7`) не достигал Pollard-Brent, так как таблица `PROBABLE_PRIME_FIXED_BASES` (`2n..97n` в `primality.ts`) обнаруживала делитель `5n` (`TRIAL_DIVISION_DIVISOR`) и немедленно расщепляла `35n`, а высокий порог по умолчанию `DEFAULT_TRIAL_PROOF_MAX_N = 10_000_000_000n` запускал бы точное пробное деление. Для `10403 = 101 × 103` (все делители $> 97$) при `trialDivisionProofMaxN: 100n` выполняется ветка `MILLER_RABIN_WITNESS` и срабатывает лимит `maxPollardIterations: 0n` (`POLLARD_ITERATION_LIMIT_REACHED`), пропуская `classifyRadius(10403n)` через неполную оболочку M3 (`completeCount = 2n`, `incompleteCount = 1n`, `incompleteRadii = [10403n]`, `completenessReason = 'INCOMPLETE_FACTORIZATION'`, `twoExponent = 0n`, `N = null`, предупреждения `POLLARD_ITERATION_LIMIT_REACHED` и `INCOMPLETE_FACTORIZATION`).

---

## 8. Контроль целостности замороженных модулей

Независимая сверка полных снимков репозитория подтвердила полную сохранность базовой линии:
- **34 файла замороженных производственных модулей** (`src/core/exact/*.ts` [5], `src/core/factorization/*.ts` [10], `src/core/classification/*.ts` [8], `src/core/facets/*.ts` [6], `src/core/passports/{classMatrix,classPassport,errors,euclidAdapter,types}.ts` [5]) побайтово совпадают по SHA-256 и не содержат посторонних изменений.
- **Файлы реализации M5-S3:** `src/core/passports/rangeCatalog.ts` и `src/core/passports/index.ts` сохранены без изменений после прохождения приёмочного прогона (`npx tsc --noEmit`, `npm test` 11/11 наборов, `npm run build`, `lint_applet`, `compile_applet`).
- **Git-статус рабочей среды:** Среда не содержит `.git` (`fatal: not a git repository`), поэтому искусственные commit SHA или git-теги не создавались и не заявляются.

---

## 9. Известные ограничения

1. **Внутренние вызовы M2 в замороженном M3 (`2 + τ(r)`):** `classifyRadius(r)` / `buildSubclasses(r)` не принимают `FactorizationOptions` и при полном внешнем M2 выполняют `1 + τ(r)` внутренних вызовов `analyzeRadiusNumberTheory` с настройками по умолчанию (`2 + τ(r)` суммарно на полный радиус). Внешние `factorizationOptions` в `RangeCatalog` контролируют только внешний вызов M2.
2. **Ошибка подкласса в M3:** При сбое внутреннего вызова M2 для подкласса `r/k` (`subM2.counters === null`) замороженный `buildSubclasses` выбрасывает `SubclassMismatchError` (контрактное исключение не маскируется как `INCOMPLETE`).
3. **Условная проверка primality-опций M2:** Опции этапа сертификации простоты (`deterministicMillerRabinMax`, `trialDivisionProofMaxN`, `probablePrimeRounds`) проверяются M2 только при входе в `certifyPrimality()` (`NEG-03b`).
4. **Бюджеты крупных полупростых чисел и делителей:** Полупростые числа $> 30\text{--}40$ знаков без малых делителей могут достигать лимита итераций/времени M2 (`INCOMPLETE_FACTORIZATION`); высокосоставные радиусы с $\tau(2r^2) > 500{,}000$ ограничены защитой комбинаторного перебора (`INCOMPLETE_DIVISOR_ENUMERATION`).
5. **Сложность пути дерева Берггрена `M4-S2`:** Реконструкция и самопроверка пути имеют сложность $O(d)$ ($d \le r_0 - 1$, достигается при $x_0 = 1$), что измеряется в `rangeCatalogM5S3.test.ts` на `r = 1..120`.

---

## 10. Исключённый и отложенный объём

- **`TransversalFacet` (`M5-S4` / `TRANSVERSAL`: `commonLegPrimA`, `commonHypPrimC`):** **Deferred** — не реализован и не входит в текущую замороженную базовую линию M5.
- **`Price tree`:** **Excluded** — исключён из архитектуры проекта.
- **Последующие этапы (`M6 — Independent Verifier`, `M7 — Geometric Projection`, `M8 — Export & Analytics`):** Вне объёма настоящей контрольной точки.

---

## 11. Дата фиксации и статус контрольной точки

- **Дата контрольной точки:** `2026-11-29`
- **Официальный статус:** **`M5 — ACCEPTED & FROZEN BASELINE`**
- **Правило дальнейшего развития:** Любые новые работы (`M5-S4 TransversalFacet` или переход к `M6–M8`) должны начинаться с отдельного архитектурного решения поверх замороженного базового уровня `M1–M5`, без пересмотра принятых контрактов `M1–M5` без доказанного дефекта.
