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

## `defineConsts` нельзя заменить plain-объектом, пока живы stylex.create (2026-11-27)

Проверено на `motion/reducedMotion.stylex.ts`: замена `stylex.defineConsts`
плоским объектом со строками валит `pressFeedback.test.ts` (2 теста) на
`hasReleaseFade`: Babel-плагин StyleX инлайнит значение константы в правило
только для `defineConsts`, а обычное поле объекта читает как runtime-значение
и уводит свойство в inline-стиль. Правило `animation-duration` исчезает из
инжектированного CSS. Поэтому константы (`reducedMotionFadeConsts`,
`reducedMotionKeys`) конвертируются последними — вместе с их потребителями
`press.stylex.ts`/`interactionOverlay.stylex.ts` и удалением StyleX.
`Layer/layerViewportInset` конвертирован безопасно: он не питает
`stylex.create`, а только строки, которые компоненты вставляют в свои стили.

## Сборка Storybook и StyleX-плагин (2026-11-27)

Перевод историй на `@astryxdesign/core/theme` (`925841429`) валит
`pnpm storybook:build`: Babel-плагин StyleX принимает группу переменных
только из файла с расширением `.stylex` и даёт 48 ошибок «Could not resolve
the path to the imported file». Истории возвращены на
`theme/tokens.stylex` (`62b763a`); повторный перевод входит в H вместе
с удалением StyleX-половины сборки. Проверки браузера до этого шли против
сборки Storybook от 2026-11-25 — свежая сборка обязательна перед выводами
о браузерных падениях.

## Канал плагинов Table принимает классы (2026-11-27)

`rowExpansionOverride.stylex.ts` удалён: оба эффекта (снятие отступов у
стрелки, снятие разделителя у раскрытой строки) уже выражены классами
`rowExpansionClasses` с арм-ампирсами `[&&&]`/`[&&]`. Тесты плагина
переведены с `stylex.props(...)`-ожиданий на сами классы.

Чтобы плагин мог положить класс в `xstyle`, канал render-props
(`TableRenderProps`, `HeaderRowRenderProps`, `HeaderCellRenderProps`,
`BodyRowRenderProps`, `BodyCellRenderProps`, `ScrollWrapperRenderProps`,
`scrollWrapper`) расширен с `StyleXStyles[]` (алиас `any` из
`theme/types`) до `AstryxXStyle[]`; потребительские пропсы
`TableCell`/`TableHeaderCell`/`TableRow` тоже стали `AstryxXStyle`.
`legacyXstyleProps` теперь принимает `AstryxXStyle`, поднимает строки из
вложенных списков в `className`, а всё остальное без изменений отдаёт в
`stylex.props` — порядок значений сохраняется, потому что `styleq`
одинаково разворачивает вложенные массивы и отдельные аргументы.
Проверено на runtime `stylex.props` (`lib/es/stylex.mjs`): объект без
`$$css` даёт inline-стиль, а строка внутри массива — мусорные ключи
`{0: ...}`, поэтому классы поднимаются до вызова. Возвращаемый тип
`legacyXstyleProps` оставлен `ReturnType<typeof stylex.props>` —
`focusOutlineProps.test.ts` пинит именно его, а аннотация `XStyleProps`
сужала `style` до `React.CSSProperties` и валила контракт.

Прогоны: core typecheck (source + 3 тестовых шарда + docs) зелёный,
`CI=true pnpm exec vitest run packages/core/src/Table
packages/core/src/utils/xstyle.test.ts packages/core/src/utils/focusOutlineProps.test.ts`
— 52 файла, 974 теста passed.

## press.stylex оказался мёртвым (2026-11-27)

Файл `privateAttributes/press.stylex.ts` (354 строки) называл себя
единственной оставшейся StyleX-картой строки, «которую класс не может
выразить». На деле `rowPressLayerStyles` не импортируется нигде: живая
реализация — `rowPressLayerClassName` из `pressClasses.ts` плюс правила в
`tailwind/astryx.input.css`, и `tailwindStylesheet.source-build.test.mjs`
проверяет в блоке этого класса всю матрицу coarse×press×fading, включая
`@keyframes astryxRowPressRelease`. Файл удалён; из `MODEL_FILES`
(`utils/pressableCoverage.test.ts`) запись убрана, шапки двух
ListRowPress-спек, `__tests__/pressState.ts` и `interactionOverlay.stylex.ts`
переписаны на класс. `interactionOverlay.exports.test.ts` теперь держит
INV12 для класса (`rowPressLayerClassName` и соседи), а не для
`rowPressLayerStyles`.

Урок: заголовок модуля — не доказательство его живости; перед конверсией
проверять импорты экспорта (`git grep <exportName>`), а не описание файла.

## `interactionOverlay.stylex` удалён (2026-11-27, `2df8ebecf`)

Модуль держал пять вариант. Четыре (`backgroundColor`, `backgroundImage`,
`pressedBackgroundColor`, `pressedAlpha`) давно имели класс-близнецов;
`backgroundImageOnNeutral` не имел ни одного потребителя — только
`interactionOverlayXstyle.test.tsx` и перечень вариантов в
`pressFeedback.test.ts`; `pressVars`/`pressConsts` не импортировались нигде.
Классы-близнецы создавать не стали: нейтральная арма удалена вместе с
модулем, а не перенесена.

Субпут `./utils/interactionOverlay.stylex` убран из `scripts/sync-exports.js`
(генератор переписал `packages/core/package.json`). Проверки каскада,
привязанные к StyleX-компиляции, удалены (`pressPaintPriority.test.ts` и
stateRule-тесты в `scripts/build-css.test.mjs`): их контракты уже пиннит
`Layout/tailwindStylesheet.source-build.test.mjs` на классовой стороне.
`build-css.test.mjs` переведён на сжатый `dist/astryx-tailwind.css`
(регистрация `@property`, `@keyframes astryxPressRelease`, единственная
формула `--_press-paint`, плюс прежняя проверка слоя строки). В
`pressPaintSource.test.ts` остался один адаптер —
`interactionOverlayClasses.ts`.

Бюджет правил `source-build` был красным на HEAD: `8a3365a03` (Lightbox)
добавил одно правило, не сдвинув комментарий с 2400. Измерено подстановкой
HEAD-версий всех `*Classes.ts` (сканируются только они): 2401 и на HEAD.
Потолок переснят на 2402 с записью причины.

`containerReveal.source-build.test.mjs` с `4cd790d8b` импортировал удалённый
`containerReveal.stylex` и падал на сборе импорта — ни один прогон этого не
видел, пока не понадобились колокейтед-тесты каталога `hooks`. Урок: при
удалении StyleX-модуля искать не только импорты его экспортов, но и тесты,
которые читают файл по пути или компилируют его Babel-плагином.

Отдельный дефект, не исправлен: `Selector.test.tsx` (hasSearch) не снимает
«Loading» из live-region после загрузки; воспроизводится без изменений этого
коммита (откат `selectorClasses.ts`), один из двух тестов ещё и флакует.

## Tokenizer переведён на классы (2026-11-27, `c0ecd93bc`)

`Tokenizer.tsx` держал три входных состояния в inline `stylex.create`
(`inputAtMax`, `inputCompact`, `inGroupInput`), `TokenizerBottomSheet.tsx` —
три ключа листа. Класс-путь уже был открыт: `BaseTypeahead.inputXStyle` и
`PanelSearchInput.fieldXstyle` принимают `AstryxXStyle`, а `xstyleProps`
поднимает строки-классы, так что менять `BaseTypeahead` не пришлось. Состояния
ввода встали в `tokenizerClasses.ts` с `[&&]` — против `flex-1`,
`min-w-[60px]` и `p-0` из `typeaheadInputClassName` иначе решает порядок
листа, а не состояние.

Главный урок — про футер листа. `grow basis-0` как обычные утилиты
проигрывают: корень Button несёт `basis-auto`, и лист печатает `basis-auto`
после `basis-0` (48 891 против 47 017 в собранном CSS). Пришлось усилить
`[&&]:basis-0` (и `[&&]:grow` для симметрии). Правило: прежде чем полагаться
на утилиту поверх чужого класса, смотреть в собранном листе порядок обоих
правил, а не предполагать, что «последний класс в className» победит.

Рамка индикатора в forced colors — `forced-colors:[&&]:border-[color:GrayText]`
(0,2,0 против одиночной утилиты рамки). Source-build пиннит каскад прямо:
`blockOf` каждого `&&`-арма и точная форма
`@media(forced-colors:active){&&{border-color:GrayText;}}`; `stylesheetOf`
считает вложенные `&&`-армы одним ключом, поэтому бюджет правил вырос лишь
на три записи (2401 → 2404, потолок 2405). Gzip-гейт: 49 064 B на HEAD →
49 436 B; поднят `gzipBudget` с причиной — атомы жили в компонентном
`stylex.create`, который никогда не входил в legacy-лист пакета (только
`theme/dataTokens.stylex.ts`), так что компенсации на той стороне нет.

`TokenizerBottomSheet.test.tsx` «settles a rejecting source…» оказался
флейком на HEAD: 4 падения из 5 прогонов, живой регион не снимает
«3 results» до текста пустого состояния (тот же класс, что `Selector.test.tsx`).
Первые прогоны сравнения «HEAD проходит» были единичной удачей; вывод —
повторять прогон, прежде чем винить свой дифф.

## `reducedMotion.stylex.ts` оказался мёртвым (2026-11-30, `dcbb57d69`)

Модуль с `defineConsts` (`reducedMotionFadeConsts`, `reducedMotionKeys`) не
имел production-потребителей: обе константы читали только тесты, а живой код
давно берёт значения из `motion/uikit/timing.ts`, а ключи пишет литералами.
Урок из вики («`defineConsts` нельзя заменить plain-объектом, пока живы
`stylex.create`») больше не сдерживал: `stylex.create`-потребителей у
констант не осталось. Заодно нашлись пять мёртвых `import * as stylex`
(TimeInput, TextInput, CheckboxList, DateTimeInput, TouchDateTimeField) —
`noUnusedLocals` выключен, поэтому typecheck их не видел.

Сужение `AstryxXStyle` пока невозможно: 73 истории Storybook и 62 файла
sandbox ещё передают `StyleXStyles` в `xstyle`. Порядок работ исправлен:
сначала эти два производителя, потом удаление StyleX-ветвей `xstyle.ts`
(`legacyXstyleProps`, `composeXstyle`, `isStyleXValue`, `data-style-src`) и
сужение типа. `composeXstyle` уже без production-потребителей.

## Уборка worktree задачи 36 (2026-11-27)

Три worktree слайса H (`/private/tmp/h-wt-{fr10,sandbox,storybook}`, база
`12df2665c`) сняты, ветви `ticket/36-h-*` удалены. Незакоммиченные патчи
сохранены до удаления: `.scratch/tailwind-migration/patches/sandbox-theme-imports.patch`
(перевод импортов sandbox на `@astryxdesign/core/theme`) и
`storybook-theme-imports.patch` (49 историй); `.gitignore` прячет `*.patch`,
поэтому они лежат только в рабочем дереве, не в коммите. Оба станут сырьём для
повторного перевода историй/sandbox после удаления StyleX-половины сборки:
сейчас эти импорты валят сборку Storybook, потому что Babel-плагин StyleX
требует `.stylex`-файл. База — snapshot-коммит `12df2665c`, он не входит
в `poc/tailwind-layout-primitives`; при необходимости содержимое
восстанавливается из патчей.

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
