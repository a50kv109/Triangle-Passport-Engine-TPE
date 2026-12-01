# Движок паспортов треугольников — Triangle Passport Engine (TPE) v1.1.0

**Triangle Passport Engine (TPE)** — автономный интерактивный геометрический конструктор и детерминированная вычислительная система для восстановления прямоугольных треугольников по полным и частичным данным, канонического построения вписанной окружности (`CANONICAL_OPPOSITE_SIDE_V1`), верификации инвариантов и выпуска проверяемых паспортов (**TGP 1.0 / TPE 1.1**).

Репозиторий: [https://github.com/a50kv109/Triangle-Passport-Engine-TPE](https://github.com/a50kv109/Triangle-Passport-Engine-TPE)

---

## Архитектура и возможности

- **Связанный 3-зонный геометрический конструктор (`01. Построение`)**:
  1. **Интерактивный канонический чертёж (SVG) с адаптивной системой координат**: Строится строго из `CANONICAL_OPPOSITE_SIDE_V1` (`C=(0,0), A=(0,B), B=(A,0)`), отображает катеты `A, B`, гипотенузу `C`, углы $\alpha, \beta, \gamma = 90^\circ$, инцентр $I$, вписанную окружность $K_i$, радиус $r$, точки касания $T_a, T_b, T_c$, опциональную окружность Фалеса $K_o$ и разбиение через инцентр $S = S_A + S_B + S_C = pr$. Использует `AutoFit` и `AdaptiveGridScale` (красивые шаги `{1,2,5} × 10^k`, режимы сетки `Авто`/`Ручн.`, зум без дрейфа относительно курсора, панорамирование, масштабно-пропорциональное перетаскивание вершин `A` и `B` по осям и единицы длины без искажения геометрии).
  2. **Таблица параметров и ползунки**: Ввод любого подмножества `A, B, C, alpha, beta, r, S, P` (`deg` / `rad`, включая рациональные строки вида `355/113`) или 2D-координат `vertices`, а также выбор единицы длины `lengthUnit` (`unit`, `mm`, `cm`, `m`). Явно различает состояния `Введён`, `Вычислен`, `Графика` и `Конфликт`, с диагностикой противоречий и подсказками исправления.
  3. **Живой паспорт треугольника**: Синхронно формирует структурированные паспорта `TGP 1.0` и `TPE 1.1` с контрольными суммами SHA-256 (`tgpId`, `deterministicDigest`), строго не зависящими от UI-зума, шага сетки и размера окна.
- **Семираздельный самостоятельный интерфейс TPE**:
  - `01. Построение` — Связанный конструктор (графика $\leftrightarrow$ таблица $\leftrightarrow$ паспорт) и исследователь семейства по радиусу.
  - `02. Геометрия` — Расширенный чертёж, невязки касания и сопоставление канонических/мировых координат.
  - `03. Паспорт` — Полный JSON-инспектор `TGP 1.0 / TPE 1.1`, копирование, экспорт `.json` и сравнение паспортов.
  - `04. Классификация` — Проверка применимости M1–M5 (`APPLICABLE` / `NOT_APPLICABLE`), параметры Евклида $(m,n,u,v)$ и статус примитивности.
  - `05. Поиск по радиусу` — Реконструкция от вписанной окружности ($B = \frac{2r(A - r)}{A - 2r}, A > 2r$ и $xy = 2r^2$) с фильтрами целых и примитивных троек.
  - `06. Верификация` — Полный протокол проверки 10 математических и геометрических инвариантов `TPE-VAL-01..10`.
  - `07. Документация` — Навигатор по спецификациям и отчётам аудита.
- **Строгое разделение точности**: Чистая арифметика `BigInt` в режиме `EXACT` (без потери точности при $r > 2^{53}$) и контролируемая `float64` с явными допусками в режиме `APPROXIMATE`.
- **Сохранность замороженных модулей**: Подключение M1–M5 (`src/core/*`) и TGP 1.0 (`src/tgp/*`) строго в режиме read-only через адаптеры.

---

## Матрица версий

| Компонент / Артефакт | Версия / Идентификатор | Назначение |
| :--- | :--- | :--- |
| **Пакет TPE** | `1.1.0` (`package.json`) | Базовая версия самостоятельного продукта TPE |
| **Формат паспорта TPE** | `1.1.0` (`TpeTrianglePassport`) | Расширенный паспорт (provenance, каноническая геометрия, SHA-256) |
| **Стандарт паспорта TGP** | `1.0` (`TgpPassport`) | Замороженный переносимый формат паспорта (`src/tgp/**`) |
| **Каноническая модель** | `CANONICAL_OPPOSITE_SIDE_V1` | Прямой угол `C=(0,0)`, `A=(0,B)`, `B=(A,0)` |
| **Ядро M1–M5** | Заморожено (`src/core/**`) | Дискретная классификация пифагоровых троек (`36` файлов) |

---

## Быстрый старт

Требуется **Node.js 20+** и **Bun** (`bun.lock` является воспроизводимым lockfile для CI):

```bash
bun install --frozen-lockfile
bun run lint
bun run test
bun run build
bun run dev
```

*(Откройте `http://localhost:3000` в браузере. После установки зависимостей скрипты `npm run lint`, `npm test`, `npm run build` и `npm run dev` также работают эквивалентно.)*

---

## Документация

- **Архитектура и спецификации**:
  - [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
  - [`docs/architecture/TPE_ARCHITECTURE.md`](docs/architecture/TPE_ARCHITECTURE.md)
  - [`docs/architecture/TRIANGLE_SOLVER_SPEC.md`](docs/architecture/TRIANGLE_SOLVER_SPEC.md)
  - [`docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md`](docs/architecture/CANONICAL_GEOMETRY_ADAPTER.md)
  - [`docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md`](docs/architecture/ADAPTIVE_COORDINATE_SYSTEM.md)
- **Руководство пользователя и этапы**:
  - [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)
  - [`docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md`](docs/milestones/TPE_ADAPTIVE_COORDINATE_SYSTEM_MILESTONE.md)
- **Математическая модель**:
  - [`docs/mathematics/TRIANGLE_RECONSTRUCTION_MODEL.md`](docs/mathematics/TRIANGLE_RECONSTRUCTION_MODEL.md)
- **API и формат паспорта**:
  - [`docs/api/TPE_API.md`](docs/api/TPE_API.md)
  - [`docs/api/TGP_FORMAT.md`](docs/api/TGP_FORMAT.md)
- **Аудит и тестирование**:
  - [`docs/audit/REPOSITORY_EXTRACTION_AUDIT.md`](docs/audit/REPOSITORY_EXTRACTION_AUDIT.md)
  - [`docs/audit/FROZEN_COMPONENTS_INTEGRITY.md`](docs/audit/FROZEN_COMPONENTS_INTEGRITY.md)
  - [`docs/audit/TPE_V1_1_0_TECHNICAL_AUDIT.md`](docs/audit/TPE_V1_1_0_TECHNICAL_AUDIT.md)
  - [`docs/development/TPE_TESTING_STRATEGY.md`](docs/development/TPE_TESTING_STRATEGY.md)
  - [`docs/development/TPE_MIGRATION_REPORT.md`](docs/development/TPE_MIGRATION_REPORT.md)
  - [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)
  - [`docs/RELEASE_READINESS.md`](docs/RELEASE_READINESS.md)
  - [`docs/GITHUB_PUBLICATION_CHECKLIST.md`](docs/GITHUB_PUBLICATION_CHECKLIST.md)
