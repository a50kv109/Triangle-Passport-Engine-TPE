# TGP 1.0 — Integration Guide

Руководство по использованию автономного пакета `src/tgp/` и адаптера `M1–M5 -> TGP` (`src/tgp/adapters/`).

---

## 1. Архитектура зависимостей

```text
  M1-M5 (src/core/*)          [ЗАМОРОЖЕНО, без изменений]
         ^
         | (read-only)
  src/tgp/adapters/m1m5Adapter.ts
         |
         v
  src/tgp/                    [АВТОНОМНОЕ ЯДРО TGP 1.0]
         ^
         | (будущий этап, пока не реализуется)
  Canonical Stand Adapter
```

**Жёсткое правило:** файлы в корне `src/tgp/*.ts` не имеют ни одного импорта из `src/core/`, `src/math/` или `src/canonical/`.

---

## 2. Создание и проверка паспортов через ядро TGP

### 2.1. Непрерывный треугольник (`CONTINUOUS`)

```ts
import {
  createContinuousTgpPassport,
  serializeTgpPassport,
  deserializeTgpPassport,
} from '../tgp/index.ts';

const passport = createContinuousTgpPassport({
  a: 1,
  b: Math.SQRT2,
  c: Math.sqrt(3),
  externalRef: 'canonical:demo-irrational',
});

const json = serializeTgpPassport(passport, { pretty: true });
const restored = deserializeTgpPassport(json); // повторно проверяет версию, tgpId и TGP-INV-01..10
```

### 2.2. Дискретный треугольник (`DISCRETE`, без `M1–M5`)

```ts
import { createDiscreteTgpPassport } from '../tgp/index.ts';

// Можно передавать bigint или канонические строки; сохраняет точность при r > 2^53
const p = createDiscreteTgpPassport({ a: 84n, b: 187n, c: 205n });
```

---

## 3. Экспорт из исследовательского стенда `M1–M5`

Адаптер `src/tgp/adapters/m1m5Adapter.ts` предоставляет три функции только для чтения:

1. **`tgpFromM3Triple(triple, options?)`** — экспортирует объект `PythagoreanTriple` (M3), автоматически подтягивая параметры Евклида (`resolveEuclideanParameters`) и фасеты Sporn / Berggren (M4).
2. **`tgpFromM5MatrixRow(row, options?)`** — экспортирует `ClassMatrixRowFull` или `ClassMatrixRowView` из M5-S2. Если матрица ленивая и группы `SPORN`/`BERGGREN` не материализованы, можно передать `{ enrichMissingFacets: true }`.
3. **`tgpBatchFromM5Matrix(matrix, options?)`** — экспортирует все строки `FullClassMatrixResult` или `LazyClassMatrix`.

### Защита честности при передаче `ClassPassportResult`

Если в `options.classPassport` передан неполный паспорт класса (`status === 'INCOMPLETE'`), адаптер **по умолчанию выбрасывает `TgpAdapterError`**, чтобы не маскировать усечённую факторизацию под полный контекст класса. Для явного сохранения статуса `'INCOMPLETE'` необходимо передать `{ allowIncompleteClassContext: true }`.

---

## 4. Будущая интеграция с Каноническим стендом (Roadmap)

При реализации будущего адаптера Канонического стенда (`Canonical -> TGP`):
1. Используйте `createContinuousTgpPassport({ a: sideA, b: sideB, c: sideC, r: inradius })`.
2. Передавайте `sideA` в `a` и `sideB` в `b` — TGP 1.0 уже использует ту же opposite-vertex конвенцию (`shapeRatio = a / b`), поэтому инверсия осей как в Legacy не возникает.
3. Не приписывайте `classification` непрерывному паспорту, если треугольник не прошёл точное дискретное доказательство.
4. Для канонических объектов второго уровня (координаты вершин, 3 внешних квадрата $Q_a, Q_b, Q_c$, 5 окружностей $K_a, K_b, K_c, K_i, K_o$, углы дуг $\varphi_A, \varphi_B, \varphi_C$) при необходимости расширяйте стандарт минорной версией `1.1.0` через отдельное опциональное расширение, сохраняя обратную совместимость `TGP 1.x`.
