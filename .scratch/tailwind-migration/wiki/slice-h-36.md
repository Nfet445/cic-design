# Слайс H тикета 36 (финальное удаление StyleX)

Источник: тикет `.scratch/tailwind-migration/issues/36-remove-stylex.md`, `spec:AST-119`, `spec:AST-066`.

## База

2026-11-27, `poc/tailwind-layout-primitives@f97c6413d` (HEAD), рабочее дерево
с незакоммиченным Frontier тикета 36 и `derivedVarRegistry.test.ts`.

## Открытые блокеры

- FR10 закрыт 2026-11-27 (коммит до `1061a11bf` + локальный): `Item` и
  `ListItem` несут `motion/animator.ts` из-за
  `pressFeedback -> reducedMotion -> animator`. `defaultPrefersReducedMotion`
  и `defaultIsCoarsePointer` перенесены в `motion/reducedMotion.ts`,
  `animator` импортирует и реэкспортирует их. Прогон:
  `vitest run scripts/touch-support-bundle.test.mjs` — 16/16.
- Браузерная проверка `ItemSwipeActions` (Chromium, Storybook под
  `f97c6413d`): 22 прошли, 8 пропущены, **5 упали** — все кадровые проверки
  settle (`entries` 146 вместо 0; `expect(past?.fill).toBeCloseTo(1, 2)`).
  Первый прогон после слайса Swipe/Item; падение не разобрано. Гипотезы:
  регрессия `swipeHostClasses` (entries не прилипают) либо дроп кадров под
  нагрузкой (в тот момент Chrome держал десятки ГБ). Нужен чистый повтор.
  **Опровергнуто 2026-11-27**: чистый повтор дал те же 5; это не флак.
  Причина — экранирование, см. «Регрессия свайпа» ниже.

## Регрессия свайпа: причина и фикс (2026-11-27)

Диагноз на `f97c6413d`: CSS-правило `transform` собрано верно, но его
селектор не совпадает с классом элемента. В исходнике класс записан
обычным строковым литералом с `\_`; Tailwind читает сырой текст и печатает
в селектор литеральную обратную косую черту (`\\_`), а JavaScript съедает
`\_` и кладёт в DOM `_`. В кадре settle при travel 193,48 px: pin −146,
sign −1, travel 0, open 146; WAAPI добавил translate 146, computed
`transform` был `none`, сумма 146 вместо нуля.

Исправлено `73f262e`: пять литералов переведены на `String.raw`, поэтому
класс в DOM сохраняет `\_`; `stylesheetOf` в `classNameAssertions.ts`
раскрывает CSS-экранирование (`\\(.)` → `$1`) вместо стирания всех косых
черт, и контракт «у каждого класса есть правило» теперь видит такое
расхождение. Прогоны: `Item.test.tsx` 171/171,
`tailwindStylesheet.source-build` 70/70, весь
`ItemSwipeActions.interaction.browser.spec.ts` (chromium) — 27 passed,
8 skipped.

## Сборка Storybook и StyleX-плагин (2026-11-27)

Перевод историй на `@astryxdesign/core/theme` (`925841429`) валит
`pnpm storybook:build`: Babel-плагин StyleX принимает группу переменных
только из файла с расширением `.stylex` и даёт 48 ошибок «Could not resolve
the path to the imported file». Истории возвращены на
`theme/tokens.stylex` (`62b763a`); повторный перевод входит в H вместе
с удалением StyleX-половины сборки. Проверки браузера до этого шли против
сборки Storybook от 2026-11-25 — свежая сборка обязательна перед выводами
о браузерных падениях.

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

## Инвентаризация (2026-11-27, замеры вручную)

- `*.stylex.ts`: 55 файлов (core 53, lab 1, richtext 1; charts 0). Из них
  реально используют StyleX (`from '@stylexjs'` или
  `stylex.create/defineVars/defineConsts/defineMarker`): **14**. Остальные 41 —
  обычные TS-модули с историческим суффиксом: 30+ `privateAttributes/*.stylex.ts`
  (атрибуты/маркеры без StyleX), а также публичные стилевые шимы
  (`Layout/container`, `Layout/padding`, `Text/text`, `Stack/stack*`,
  `Layer/layerAnimations`, `layerTextReset`, `Layout/edgeCompensation`), уже
  экспортирующие класс-билдеры. Их не «переписывать» — удалять/переименовывать
  вместе с subpath.
- `stylex.create` вне `.stylex.ts`/тестов: только `Tokenizer/Tokenizer.tsx:458`
  и `Tokenizer/TokenizerBottomSheet.tsx:98`.
- Публичные subpath `.stylex` в `packages/core/package.json`: 15 (tokens,
  dataTokens, IconSize, layerAnimations, layerTextReset, layerViewportInset,
  container, edgeCompensation, padding, selectorPresentation, stack, stackItem,
  text, focusOutline, interactionOverlay). Удаляются все.
- Настоящий держатель `@stylexjs` в теме: type-only `VarGroup` в
  `theme/tokenVars.ts:19` и `theme/dataTokenVars.ts:18` → замена локальным типом.
- Потребители шима вне тестов: Storybook 49 файлов, sandbox ~14 файлов,
  docsite generated (перегенерировать), CLI docs сниппеты (color/motion/
  elevationation/spacing/template-styles `.doc.mjs`), текстовые упоминания
  в CLI assets и кодемоды старых версий (не трогать).
- Зависимости `@stylexjs`: peer в core/charts/richtext/lab (stylex) и build
  (babel-plugin, unplugin); dev в root/charts/cli/richtext/lab/core (babel-plugin)
  и build (postcss-plugin, stylex, unplugin); `dependencies` в cli (babel-plugin).
  CLI остаётся на StyleX (`page-worker.mjs:80` рендерит потребительский код) —
  не входит в скоп 36.

## Escape-набор DEC-9 к H (2026-11-27, предварительно)

Разбор 14 модулей с `@stylexjs` показывает, что настоящих членов escape-набора
(правило обязано победить _потребительский_ utility) почти не остаётся:

- `Lightbox/lightboxOverrides.stylex.ts` — оба правила побеждают классы
  `astryx-base` (`outline-offset: 0` кольца; `text-inherit` у Button/Text),
  а не consumer utility → конвертируемо повтором квалификатора.
- `Table/plugins/rowExpansion/rowExpansionOverride.stylex.ts` — соперник —
  StyleX-значение предыдущего плагина, которое само удаляется; внутрислойный
  конфликт решается специфичностью.
- `Layer/layerViewportInset.stylex.ts` — `defineConsts`, чистые строки, не
  правила: переводится в plain-TS константы.
- `Avatar/avatarGroupRing` — уже мигрирован в классы в 0.8.0 (изменение
  каскада задокументировано в changeset).
- Мёртвые/шимы без production-потребителей: `bottomSheetPanelMotion`,
  `hooks/containerReveal`, `ProgressBar/progressBarFill`, `Selector/
selectorPresentation`, `Icon/IconSize`.
- `privateAttributes/press.stylex.ts` — не правило, а маркер/переменные,
  читаемые `pressFeedback.ts:61`; переводится в class/attribute-модуль, как
  pressClasses.
- `lab/TransferList/transferListOverrides.stylex.ts` — блокер (unlayered
  `interactionOverlayStyles.backgroundImage` у Button) исчезает вместе со
  StyleX; классовая рука уже опубликована.

Вывод: новый unlayered CSS, скорее всего, не нужен; DEC-9 меняется в сторону
«после удаления StyleX escape-набор пуст». Требует подтверждения прогонами
каскада в обоих порядках, как советует ревью.

## Известные фоновые падения (не H)

`Slider/sliderTouchBundle`, `theme/derivedVarRegistry` (`--table-test`),
`docsite/theme-showcase` (`flexShrink`, `scrollTop`; значатся за тикетом 75).
