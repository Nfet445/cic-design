# Слайс H тикета 36 (финальное удаление StyleX)

Источник: тикет `.scratch/tailwind-migration/issues/36-remove-stylex.md`, `spec:AST-119`, `spec:AST-066`.

## База

2026-11-27, `poc/tailwind-layout-primitives@f97c6413d` (HEAD), рабочее дерево
с незакоммиченным Frontier тикета 36 и `derivedVarRegistry.test.ts`.

## Открытые блокеры

- FR10 (`scripts/touch-support-bundle.test.mjs`, 16 тестов, 2 падают): `Item`
  и `ListItem` одни несут `motion/animator.ts` (35 555 B). Цепочка с коммита
  `147ae9b`:
  `Item/Item.tsx -> useClickableContainer -> pressFeedback -> reducedMotion -> animator`,
  `ListItem -> CheckboxInput -> usePressFeedback -> pressFeedback -> reducedMotion -> animator`.
  Причина: `utils/pressFeedback.ts:58` читает `REDUCED_MOTION_QUERY` из
  `motion/reducedMotion`, который импортирует `./animator` (строки 48-49).
  Кандидат-фикс: перенести `defaultPrefersReducedMotion`/`defaultIsCoarsePointer`
  из `motion/animator.ts:1222,1231` в `motion/reducedMotion.ts`, вернуть
  реэкспорт из animator (чтобы `__tests__/PresentedHitTestingLab.tsx:28` не
  сломался). Оба читают `window.matchMedia` в момент вызова.
- Storybook собран под HEAD (`apps/storybook/dist/astryx-build-sha.txt` =
  f97c6413d), поэтому браузерные прогоны (`ItemSwipeActions` и др.) возможны.

## Потребители шимов на 2026-11-27

- Storybook: 49 файлов в `apps/storybook/stories` импортируют
  `@astryxdesign/core/theme/tokens.stylex`; группы `colorVars`, `spacingVars`,
  `typographyVars` и др. используются как значения `style={{...}}`.
  Замена: тот же импорт из `@astryxdesign/core/theme` (реэкспортирует все
  группы из `tokenVars`, проверено на `theme/index.ts:127-139`).
- `@astryxdesign/core/theme/dataTokens` уже существует (слайс G) и экспортирует
  `dataVars`/`DataTokenName`; `theme/dataTokens.stylex.ts` — чистый шим-реэкспорт
  из `./dataTokenVars` (без StyleX). `scripts/build-css.data-tokens.test.mjs:40`
  сверяет равенство `dataVars` из обоих путей.
- `scripts/sync-exports.js:98-101` держит запись `./theme/dataTokens.stylex`
  (source: `src/theme/dataTokens.stylex.ts`).
- `packages/build/src/source-stylesheet.js:61` — `STYLEX_ENTRIES =
{[CORE]: ['theme/dataTokens.stylex.ts']}` — удаляется вместе с модулем.
- Исторический пример `apps/docsite/src/__tests__/v070-blog-snippets.typecheck.tsx`
  импортирует `dataVars` из `@astryxdesign/core/theme/dataTokens.stylex` и входит
  в tsconfig docsite (`**/*.ts(x)`) — решение по нему нужно до удаления subpath.

## Контракт сборки (StyleX-половина)

`packages/build/src/babel.js` (обёртка `@stylexjs/babel-plugin`),
`packages/build/src/vite.ts` (`@stylexjs/unplugin`, `virtual:stylex.css`,
rulesById), `packages/build/src/source-stylesheet.js`, `packages/build/build.mjs`
(проверка зависимостей), `scripts/build-css.mjs` (StyleX-таргеты).

## Известные фоновые падения (не H)

`Slider/sliderTouchBundle`, `theme/derivedVarRegistry` (`--table-test`),
`docsite/theme-showcase` (`flexShrink`, `scrollTop`; значатся за тикетом 75).
