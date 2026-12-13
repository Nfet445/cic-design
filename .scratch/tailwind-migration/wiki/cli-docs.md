# Документация CLI (Astryx docs)

## Где что лежит

На 2026-11-27 (`f97c6413d`):

- `packages/cli/assets/docs/*.doc.mjs` — корневые гайды (`styling-overview`,
  `getting-started`, `principles`, `color`, `spacing`, `motion`, `elevation`,
  `author-a-theme`, `is-my-code-good`, …). Проекции `*.dense.mjs` и `*.zh.mjs`
  лежат рядом с базовой страницей.
- `packages/cli/assets/docs/tree/` — дерево тем (`css-and-tailwind`,
  `styling-basics`, `tokens-and-setup`, `styling-advanced`, `template-styles`,
  `render-pages`, …).
- `packages/cli/assets/docs/tree/tokens-*.doc.mjs` — **AUTO-GENERATED**, в
  шапке стоит `// AUTO-GENERATED — do not edit manually.`; руками не правятся.

## Стражи

- `packages/cli/test/core-doc-quality.test.mjs` — «no two guides repeat a
  passage word for word», плотность прозы, указатели-ссылки.
- `packages/cli/test/docs-graph.test.mjs` — граф тем и ссылок.
- `packages/cli/foundation/doc-compiler/split-topic-keywords.test.mjs` —
  ключевые слова тем не дублируются между namespace'ами.
- `packages/cli/foundation/agent-docs/` — probe стилевой системы
  (`detectStylingSystem`): Astryx Tailwind sheet → StyleX-компилятор →
  `tailwindcss` → `css`. На 2026-11-27 tailwind уже выигрывает у StyleX.
- `__golden__/no-icon-set/` — скелетные дайджесты; правка прозы на месте не
  двигает структуру блоков и не ломает голдены.

## Цена проверки

`pnpm check:cli` требует упакованных тарболов и идёт около 17 минут; для
локальной итерации достаточно прогона четырёх наборов выше (~1 минута).
