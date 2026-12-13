# Тикет 32: границы документации

## Решение (2026-11-27, пользователь + lead)

Тикет 32 закрывается **только по четырём своим гайдам**:

- `packages/cli/assets/docs/styling-overview.doc.mjs`
- `packages/cli/assets/docs/tree/css-and-tailwind.doc.mjs`
- `packages/cli/assets/docs/tree/tokens-and-setup.doc.mjs`
- `packages/cli/assets/docs/tree/styling-basics.doc.mjs`
- плюс `packages/cli/foundation/agent-docs/agent-docs.mjs`

Остальные страницы, упоминающие StyleX, выносятся в **тикет 76**,
заблокированный тикетом 36 (физическое удаление StyleX).

Причина: критерий «`grep -ri stylex packages/cli/assets/docs` пуст» затрагивал
35 чужих файлов. Среди них:

- `tokens-*.doc.mjs` — AUTO-GENERATED: правится генератором, а не руками;
  имена вроде `dataTokens.stylex.ts` уйдут вместе с тикетом 36;
- `render-pages`, `share-a-page` — конвейер рендера, тикет 34;
- `styling-advanced`, `template-styles`, `styling-libraries`,
  `template-grading-rubric` — шаблоны/лабы, тикеты 45 и 47;
- корневые гайды (`getting-started`, `principles`, `color`, `spacing`,
  `motion`, `elevation`, `author-a-theme`, `is-my-code-good`,
  `shadcn-compatibility`) — упоминания вскользь.

Подробная классификация — в теле тикета 76. Аудит 2026-11-27 на `f97c6413d`:

- 13 хитов — разрешённые `xstyle`/deprecation-строки в трёх из четырёх гайдов
  (`tokens-and-setup` чист);
- 15 — AUTO-GENERATED `tokens-*.doc.mjs`, шапка из
  `scripts/generate-token-docs.mjs` (~строки 364–375 и 403–412);
- 56 — 21 авторская страница: 39 хитов учат StyleX как способу сборки
  (`color`, `elevation`, `motion`, `spacing`, `getting-started`,
  `styling-advanced`, `template-styles`, `principles` + проекции,
  `is-my-code-good`, `template-grading-rubric`), 17 — упоминания вскользь.

Таблицы «caps» в сгенерированном agent-docs блоке нет на 2026-11-27:
`generateCompressedIndex` собирает только буллеты и команды.

## Чек-лист тикета на 2026-11-27

Из шести пунктов «What each doc must say» покрыто пять; пробелы:

- `styling-basics` всё ещё показывает `import * as stylex` + `stylex.create`;
- «`xstyle` неслоёный и побеждает любой класс» не сказано ни в одном гайде:
  гайды описывают каскад, а AST-119 (spec:78–80) привязывает «unlayered» к
  правилам потребителя, не к `xstyle`.

## Состояние на `f97c6413d`

- Попытка 1 (`e57550d22`) откачена на стволе `0fd4a683b`.
- Попытка 2 (`cbe5cf30c`, merge `4221bb736`) в HEAD.
- Коммит `9ea5d16ae` (2026-11-25, контракт тикета 62) вернул дословные повторы
  в `css-and-tailwind` и `styling-basics` — страж `core-doc-quality` сейчас
  красный. См. [Конфликт двух стражей](doc-guard-conflict.md).
- В `styling-basics` остался работающий пример `stylex.create` («A StyleX
  override»), который тикет 32 велит убрать.

## Что осталось сделать в 32

1. Починить красный страж дедупликации, не потеряв контракт `xstyle`.
2. Убрать пример `stylex.create` из `styling-basics`.
3. Сверить четыре гайда с чек-листом тикета и закрыть 32 в эпике и трекере.
