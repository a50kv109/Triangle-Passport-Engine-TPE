# TGP 1.0 — M1–M5 Compatibility & Audit Report

**Статус замороженных модулей M1–M5:** `src/core/{exact,factorization,classification,facets,passports}` и `src/tests/core/*.test.ts` — **0 байт изменений** (подтверждено сверкой SHA-256).

---

## 1. Аудит: что унаследовано из M1–M5 vs что специально разработано для TGP 1.0

| Источник | Элементы | Решение для TGP 1.0 | Обоснование |
|---|---|---|---|
| **Из M1–M5** (`ExactRational`, `ClassMatrixRow`, `SpornFacet`, `BerggrenFacet`) | Точная рациональная модель `{ num, den }`; формулы гиперболы $x=c-b$, $y=c-a$, $xy=2r^2$; безразмерные инварианты `sinA, cosA, tanA, tanHalfA, tanHalfB, formT, asymQ, normS, normP`; `classification` (`classId`, `tripleId`, `primId`, $k$, `euclid {m,n,u,v}`, `sporn`, `berggren`, лёгкий `classContext`) | Унаследовано в `TGP 1.0` с переводом `bigint` в lossless десятичные строки | Обеспечивает точность при $r > 2^{53}$ и полную совместимость с M1–M5 без привязки ядра TGP к `src/core/` |
| **Оставлено строго внутри M1–M5** | `ClassPassportResult`, `numberTheory` ($2$-адическая степень, $\omega^*, \tau(r), T, N$), `subclassSpectrum`, `ClassProfileFacetResult` (`cMin`, `hasSub5rCompression`, гистограммы зон), `ClassMatrix` (`ARITH`, ленивые группы), `RangeCatalog` | **НЕ включено в ядро TGP 1.0** | Эти сущности описывают *класс троек $C(r)$* и интервал $[r_{\text{from}}, r_{\text{to}}]$, а не геометрию единичного треугольника |
| **Разработано специально для TGP 1.0** | Строгий split доменов `CONTINUOUS` (`float64` + `tolerance`) и `DISCRETE` (`EXACT_INTEGER_STRING`); opposite-vertex `legOrdering` (`A_LT_B \| A_EQ_B \| A_GT_B`); `tangentSegA/B/C` (мост к Canonical); `shapeRatio = a/b`; контентный `tgpId` (`SHA-256`); semver `1.0.0`; верифицирующий сериализатор/десериализатор; 10 инвариантов `TGP-INV-01..10` | Реализовано в автономном пакете `src/tgp/` | Обеспечивает работу как с непрерывными треугольниками (включая $(1, 1, \sqrt{2})$), так и с точными пифагоровыми тройками |

---

## 2. Согласованность ключевых контрактов (результаты аудита кода M1–M5)

При аудите реального кода M3 (`classifyTriple.ts`) и M5-S1 (`euclidAdapter.ts`) были выявлены и точно зафиксированы два критических инварианта, которые адаптер и дискретный валидатор TGP проверяют строго:

1. **Формат `primId`:** M3 формирует `PT-R{primitiveRadius}-K1-X{x0}` (а не отдельный префикс `PRIM-`).
2. **Евклидовы параметры `(m, n, u, v)`:** в M3 и `euclidAdapter.ts` $n = u$, $m = u + v$, $\gcd(m,n)=1$, $m+n \equiv 1 \pmod 2$, $r = k \cdot u \cdot v$, и $(x_0, y_0) \in \{(v^2, 2u^2), (2u^2, v^2)\}$. Дискретный валидатор `TGP-INV-09` проверяет именно эти соотношения и реконструкцию $(a,b,c)$ из $(m,n,k)$.
3. **Изоляция каталога `src/core/passports/`:** тесты `classPassportM5S1.test.ts` и `classMatrixM5S2.test.ts` сканируют все `.ts`-файлы в `src/core/passports/` на отсутствие `float64`-примитивов. Размещение TGP в отдельном пакете `src/tgp/` полностью сохраняет изоляцию `M5`.

---

## 3. Открытые вопросы (требуют решения перед интеграцией с Canonical Stand)

1. **Нужны ли в `TGP 1.1` опциональные блоки второго уровня Canonical Stand** (координаты $(0,0),(0,b),(a,0)$, 3 внешних квадрата $Q_a,Q_b,Q_c$, 5 окружностей $K_a,K_b,K_c,K_i,K_o$, центральные углы дуг $\varphi_A,\varphi_B,\varphi_C$), или Canonical Stand должен хранить их в обёртке поверх базового `TGP 1.0`?
2. **Политика дискретной ориентации при обмене с Canonical Stand:** в `DISCRETE` домен требует $0 < a < b < c$ (`A_LT_B`), тогда как в Canonical Stand (режим `Vertex-Preserving`) $a = \text{sideA}$ может быть больше `b = sideB`. Будет ли будущий Canonical->TGP адаптер выполнять каноническую нормализацию $(a,b) \mapsto (\min,\max)$ только при явном запросе дискретной классификации, или сохранять исходную ориентацию в `CONTINUOUS`?
3. **Порог допуска по умолчанию в `CONTINUOUS`:** в `TGP 1.0` задано `{ absTol: 1e-9, relTol: 1e-9 }`. Достаточен ли этот порог для всех сценариев Canonical Stand и Legacy-моста, или UI-пресеты с округлением до 6 знаков (`clampVal`) должны передавать кастомный `tolerance` (например, `1e-5`)?
