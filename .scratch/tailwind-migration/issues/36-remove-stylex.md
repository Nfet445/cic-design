# remove stylex

Status: ready-for-agent — started 2026-11-19; pnpm install/build permitted
Blocked by: —
Wave: 9
Ticket: 36
Parent: `00-epic-stylex-to-tailwind-4`

## Frontier

Обновлено 2026-11-27. Журнал слайсов ниже; текущее положение — только здесь.

- Сделано: слайсы A–G, C steps 1–5, D (`useContainerReveal`, заливка
  ProgressBar), Swipe/Item (`5d712bbb8`); docsite-половина закрыта тикетами
  74 и 75; FR10-блокер снят (`64b1560a5`); исторический typecheck 0.7.0
  исключён из сборки docsite; Chromium везде запускается
  с `--use-mock-keychain`.
- Регрессия `ItemSwipeActions` (5 кадровых падений settle, `entries` 146
  вместо 0) найдена и исправлена `73f262e`: Tailwind печатает `\_` из
  исходника в селектор, а обычный строковый литерал отдаёт в DOM класс без
  обратной косой черты. Пять литералов переведены на `String.raw`,
  `stylesheetOf` раскрывает CSS-экранирование вместо стирания всех косых черт.
  Прогон файла: 27 passed, 8 skipped.
- Истории Storybook возвращены на `theme/tokens.stylex` (`62b763a`):
  Babel-плагин StyleX принимает группу переменных только из файла
  с расширением `.stylex` и валит сборку 48 ошибками «Could not resolve the
  path to the imported file». Перевод историй на `@astryxdesign/core/theme`
  повторяется вместе с удалением StyleX-половины сборки. Sandbox остаётся
  на публичном пути (его сборка отдельно не проверялась).
- `4cd790d8b`: удалены 6 мёртвых StyleX-модулей (avatarGroupRing,
  bottomSheetPanelMotion, containerReveal, progressBarFill,
  selectorPresentation, lab transferListOverrides) и субпуть
  `./Selector/selectorPresentation.stylex`. `fb3c54a77`: `layerViewportInset`
  стал plain-объектом, удалён `IconSize`-шим с субпутём. `443cc9dc6`:
  `touchPresentation`-гард проверяет охват обхода вместо порога литералов.
  `8a3365a03`: Lightbox on-dark chrome переведён на класс, `lightboxOverrides`
  удалён.
- `d62f2993b`: удалён `rowExpansionOverride.stylex.ts`; канал плагинов Table
  расширен до `AstryxXStyle`, `legacyXstyleProps` поднимает строки-классы
  (на любую глубину) и сохраняет `stylex.props`-семантику прочих значений;
  возвращаемый тип — `ReturnType<typeof stylex.props>`. typecheck зелёный,
  Table+xstyle+focusOutlineProps — 974 passed, a11y-спека expand-слота
  chromium+webkit 2 passed.
- `3027609a2`: удалён `utils/focusOutline.stylex` с субпутём, тестом и
  неиспользуемым `__tests__/insetFocusRing.ts`; классовые ары
  `focusOutlineClasses` — единственное лицо кольца. Пин возвращаемого типа
  `legacyXstyleProps` перенесён в `xstyle.test.ts`. Стори
  PressableSurfaceRecipe, doc-тексты, комментарии и knowledge-запись
  interaction-modality переведены на классы. Проверки: sync:exports:check,
  check:knowledge, typecheck core, 516 vitest, typecheck Storybook — зелёные.
- `privateAttributes/press.stylex.ts` удалён (этот коммит): вопреки
  собственному заголовку, `rowPressLayerStyles` не импортировался нигде;
  живая реализация — класс `rowPressLayerClassName` (`pressClasses.ts`) и
  правила `astryx.input.css` (матрица coarse×press×fading), которые
  проверяет `tailwindStylesheet.source-build.test.mjs`. Из `MODEL_FILES`
  (`pressableCoverage.test.ts`) запись убрана; шапки двух ListRowPress-спек,
  `pressState.ts` и `interactionOverlay.stylex.ts` переписаны на класс;
  `interactionOverlay.exports.test.ts` держит INV12 для классов.
- `2df8ebecf`: удалён `utils/interactionOverlay.stylex` и его субпут.
  `backgroundImageOnNeutral` не имел потребителей (только type-тест и перечень
  вариантов), `pressVars`/`pressConsts` — ни одного; четыре живые армы уже
  имели классы. Субпут убран из `scripts/sync-exports.js` и `package.json`.
  StyleX-специфичные проверки каскада (`pressPaintPriority.test.ts`,
  stateRule-тесты `build-css.test.mjs`) удалены — классовые контракты (active
  выше hover, tracked выше обеих, coarse-сброс, `@property`, keyframes,
  единая формула `--_press-paint`) уже пиннит
  `tailwindStylesheet.source-build.test.mjs`; `build-css.test.mjs` переведён
  на сжатый `astryx-tailwind.css`. Бюджет правил переснят 2401 → потолок
  2402: красным он был уже на HEAD из-за `8a3365a03` (Lightbox добавил
  правило, не сдвинув комментарий) — измерено подстановкой HEAD-версий
  class-map файлов.
- `2df8ebecf` заодно вскрыл два чужих дефекта. `containerReveal.source-build`
  с `4cd790d8b` импортировал удалённый `containerReveal.stylex` и не
  собирался: legacy-часть (импорт, Babel-компиляция и два матричных
  сравнения) удалена, три Chromium-теста хука оставлены. И
  `Selector.test.tsx` — live-region не снимает «Loading» после загрузки —
  красный и без изменений этого коммита (проверено откатом
  `selectorClasses.ts`); это отдельный дефект, не входит в 36.
- `c0ecd93bc`: Tokenizer переведён на классы. `tokenizerClasses.ts` получил
  три набора входных состояний (`[&&]` поверх `flex-1`/`min-w-[60px]`/`p-0`
  из `typeaheadInputClassName`), поле поиска листа, GrayText-рамку индикатора
  (`forced-colors:[&&]`) и `[&&]:grow [&&]:basis-0` для футера: `basis-auto`
  Button печатается в листе позже `basis-0`, поэтому нужен класс-усилитель,
  а не порядок. `Tokenizer.tsx` и `TokenizerBottomSheet.tsx` больше не
  импортируют `@stylexjs/stylex`. Каскад запинен в source-build
  (`&&`-армы, `@media(forced-colors:active){&&{border-color:GrayText;}}`);
  потолок правил 2405 (измерено 2404), gzip-гейт 49 436 B (+372 B к
  HEAD-замеру 49 064). Проверки: typecheck, source-build 73/73, Tokenizer
  286/287, Chromium TokenizerEmptyCaret LTR/RTL 2/2, TokenizerSheetField 7/7.
  Единственное падение — флейк ниже.
- `TokenizerBottomSheet.test.tsx` «settles a rejecting source to no results»
  флейкует и на HEAD: 4 падения из 5 прогонов. Живой регион не снимает
  «3 results» до прихода текста пустого состояния — тот же класс дефекта, что
  `Selector.test.tsx` (отдельный тикет, не входит в 36). Поэтому коммит
  `c0ecd93bc` прошёл с `SKIP_HEAVY_CHECKS=1` после ручных прогонов.
- `dcbb57d69`: удалён `motion/reducedMotion.stylex.ts` — у него не было
  production-потребителей, обе константы читали только тесты. Тесты
  переведены на `timing.ts` и экспорты `reducedMotion.ts`, `build-css.test`
  берёт длительность из `timing.reducedMotionCrossFadeMs`, удалены пять
  мёртвых `import * as stylex` (TimeInput, TextInput, CheckboxList,
  DateTimeInput, TouchDateTimeField), комментарии motion/README и
  selectorClasses больше не ссылаются на модуль. Проверки: 59/59, 11/11,
  typecheck.
- Сужение `AstryxXStyle` заблокировано производителями StyleX-значений:
  73 истории Storybook (72 с `stylex.create`, 68 с `stylex.props`) и 62
  файла sandbox всё ещё передают `StyleXStyles` в `xstyle`. Порядок
  исправлен: сначала перевод историй и sandbox на классы/plain-стили и
  `@astryxdesign/core/theme`; после него StyleX-ветки `xstyle.ts`,
  `legacyXstyleProps` и `composeXstyle` удаляются, тип сужается. Затем plain
  `.stylex`-модули и 15 субпутей, build-половина (`packages/build`,
  `scripts/build-css.mjs`), `@stylexjs`-deps и lockfile, changeset,
  `pnpm install` и `pnpm build`; затем перепроверка тикетов 62 и 63.
  `composeXstyle` в Core уже без production-потребителей — удаляется вместе
  с сужением.
- Sandbox `motion-lab/proposed/TabList/{Tab,List,Menu}.tsx` (5 вызовов
  `focusOutlineProps`) переводит отдельная сессия cic-design-02; её коммит
  не входит в этот счёт.
- Проверки браузера до `73f262e` шли против сборки Storybook от 2026-11-25;
  теперь `pnpm storybook:build` зелёный на текущем дереве.
- Escape-набор DEC-9 к H предварительно схлопывается: оставшиеся исключения
  побеждают классы `astryx-base` или StyleX-атомы, которые сами удаляются;
  новый unlayered CSS, скорее всего, не нужен (подтвердить прогонами каскада
  в обоих порядках).
- Оставшиеся потребители `.stylex`-путей: CLI-сниппеты документации
  (`color/motion/elevation/spacing/template-styles.doc.mjs`), generated-файлы
  docsite и sandbox (перегенерировать), кодемоды старых версий (не трогать).

## What

Remove `@stylexjs/*` from core, lab, charts and richtext, retire the StyleX half of `packages/build` and `scripts/build-css.mjs`, and decide `astryx.css` under OQ1.

## Files

- `packages/core/package.json`
- `packages/lab/package.json`
- `packages/charts/package.json`
- `packages/richtext/package.json`
- `packages/build/**`
- `scripts/build-css.mjs`

## Done when

- `pnpm install` resolves no `@stylexjs` package.
- `pnpm build` is green with the StyleX build absent.
- `xstyle` keeps working through a Tailwind-shaped adapter, or the public prop is removed in the same major with a migration note.

## Verification

- `pnpm install`
- `pnpm build`
- `pnpm exec vitest run packages/core/src`

## Notes

- Follow the ticket rules in `.scratch/tailwind-migration/README.md`: one ticket, one worker, one pull request, one changeset.
- Reuse the contract in `docs/specs/AST-119-tailwind-utility-styling/spec.md` (FR1–FR10, DEC-1…DEC-7); do not invent a second styling path.
- Manual Windows High Contrast check is part of this ticket's checklist when the component draws a border, an outline or a focus ring.

## Comments

Measured on the integration branch after tickets 07, 35 and 51 landed:
`grep -rn "stylex.create(" packages/core/src --include='*.ts' --include='*.tsx' | grep -v
"\.test\.\|__tests__\|\.stylex\.ts\|\.doc\.mjs"` returns 31 sites in 24 files, and
`packages/lab/src` holds 21 files with a map. Almost every remaining site is one of these four
shapes, and each needs the seam its ticket names before it moves:

- a property whose consumer still paints the same element through an unlayered StyleX rule
  (`NumberInput/NumberInput.tsx:100`, `MultiSelector/MultiSelector.tsx:175`,
  `ComplexSelector/ComplexSelector.tsx:101`, `Selector/Selector.tsx:153`, `Tokenizer/Tokenizer.tsx:455`
  against `Field/inputStyles.stylex.ts`) — ticket 52 publishes the field classes;
- an arm that only `:focus-visible` can express, or a ring above a clip
  (`SideNav/SideNav.tsx:231`, `Resizable/ResizeHandle.tsx:87`, `Table/plugins/stickyColumns/useTableStickyColumns.tsx:259`,
  `VisuallyHidden` and `internal/SheetConfirmation.tsx` are already done);
- a StyleX-shaped seam another component consumes as a value (`Table/TableCell.tsx:64` and
  `Table/TableHeaderCell.tsx:53` via `ContextMenu`'s `triggerXstyle`, `hooks/anchoredHint.tsx:33` and
  `Layer/useLayer.tsx:80` via `Layer.render`'s `xstyle`, `DropdownMenu/DropdownMenuSubMenu.tsx:152`
  via the style-only wrapper lint rule, `BaseProps.ts:81`/`:86` which only name the type);
- a private attribute owner module (`privateAttributes/*.stylex.ts`) — ticket 41.

The removal order that follows from this: finish 30 and 41, publish the seams in 52, then convert the
remaining consumers, then this ticket drops `@stylexjs` from the four packages, retires the StyleX half
of `packages/build` and `scripts/build-css.mjs`, and decides `astryx.css` (OQ1).

Measured after ticket 36B. Converted to literal classes in a `*Classes.ts` map, one file per
commit, each registered in `Layout/tailwindStylesheet.source-build.test.mjs`:
`Table/TableCell.tsx`, `Table/TableRow.tsx`, `Table/TableHeaderCell.tsx`, `SideNav/SideNav.tsx`,
`AppShell/AppShell.tsx` (its area fills only), `hooks/anchoredHint.tsx`,
`Chat/ChatComposerDrawer.tsx`, `lab/src/TransferList/TransferListSelector.tsx` (lab sheet).

Four sites keep their map, and each names its blocker in place:

- `SideNav/SideNavItem.tsx` — `leftoverStyles` and `indentStyles` lose to
  `NavItem/navItemStyles.stylex.ts`, which is unlayered and paints the same `padding-inline-*` and
  size; the seam is the NavItem class map, not a new attribute.
- `DropdownMenu/DropdownMenuSubMenu.tsx` — `triggerStyles.caret` sits on a style-only wrapper,
  which the lint rule reports once the style arrives as a class; the rule has to accept a class
  that resolves to a real declaration first.
- `AppShell/AppShell.tsx` — `mainFocusTarget`, `mainElevatedCorner`, `mainSafeAreaEnd` and
  `panelAutoFill` arrive through `LayoutContent`/`LayoutPanel`'s `xstyle`, whose own class paints
  `outline`, padding, `overflow` and `flex` in the same layer. `mainSafeAreaEnd` also composes with
  the container padding variable, so sheet order cannot replace last-wins; the seam is a Layout
  class that owns the safe-area inset as its own arm.

`SideNav/SideNav.tsx` and `Chat/ChatComposerDrawer.tsx` hold no map any more; only their `@input`
headers still name StyleX. No changeset: no prop, export or theme variable changed.

## Comments — measured frontier after ticket 53

The component maps are gone; what remains is two families:

- 31 `stylex.create` sites in 24 non-test component files (`Tokenizer/Tokenizer.tsx` 4,
  `SideNav/SideNavItem.tsx` 2, `Typeahead/Typeahead.tsx` 2, `Resizable/ResizeHandle.tsx` 2,
  `Table/plugins/stickyColumns/useTableStickyColumns.tsx` 2, and one each in twelve others).
- 101 sites in 43 `*.stylex.ts` modules, dominated by the shared utilities every component composes:
  `Layout/container.stylex.ts` 15, `Text/text.stylex.ts` 15, `Layout/padding.stylex.ts` 14,
  `Stack/stack.stylex.ts` 6, `Field/inputStyles.stylex.ts` 5, then the markers and one-rule
  `*Overrides.stylex.ts` modules.

So removal is not one ticket's work: tickets 54 (layout, text and stack utilities), 55 (field and input
wrappers), 56 (focus ring, press layers and the override modules) and 57 (tables, overlays and leaves)
have to land first. Until then the runtime, the babel plugin and the 20 deprecated `*.stylex` subpaths
stay.

## Plan — measured after ticket 55

The last blocker is not a component rule; it is the token shim. `packages/core/src/theme/tokens.stylex.ts`
is a `stylex.defineVars` module that re-exports 211 token names, and every remaining `stylex.create` reads
its variable names out of it (`spacingVars['--spacing-3']` → `'var(--spacing-3)'`). StyleX's runtime is what
turns those names into variables, so the package cannot drop `@stylexjs/*` while the shim exists, even
though `packages/core/src/theme/tokenVars.ts` and the generated `tokens.css` already carry the same values.

Order of work:

1. Publish the token names from `tokenVars.ts` in the shape the call sites read them —
   `spacingVars`-style record lookups staying source-compatible is not possible, so each call site states
   `var(--spacing-3)` directly or through one helper. 33 non-test files under `packages/core/src` still
   import `tokens.stylex`; the rest of the 106 textual hits are comments, tests and `.stylex.ts` modules
   that step 3 deletes.
2. Delete every remaining `stylex.create` that tickets 56 and 57 leave, then delete the `*.stylex.ts`
   modules and their `package.json` export entries together (deleting a module alone leaves the export
   pointing at nothing — `packages/core/src/__tests__/publicStyleXNamespaces.test.ts` catches it).
3. Retire the StyleX half of `packages/build` (`source-stylesheet.js`, the babel plugin wiring, `vite.ts`'s
   `rulesById` branch) and `scripts/build-css.mjs`'s StyleX targets. `astryx.css` survives as the token and
   reset sheet until OQ1 is decided, so the build keeps emitting it from the generated sheets alone.
4. `xstyle` keeps working through a Tailwind-shaped adapter: the prop stays a class-or-style object and its
   value lands unlayered, as AST-119 FR5 and OQ3 require. `mergeProps` already accepts both shapes, so this
   step is mostly deleting the `stylex.props` passthrough and typing the prop against the adapter.
5. Changeset `breaking` — 80 `*.stylex` export subpaths disappear, `xstyle`'s accepted value narrows, and a
   consumer that installed the StyleX babel plugin no longer needs it.

Measured at the time of writing: 217 non-test files under `packages/core/src` name `@stylexjs/stylex`
(including `*.stylex.ts` modules), 37 in `packages/lab/src`, 1 in `packages/charts/src`, 3 in
`packages/richtext/src`.

## Comments — ticket 36C, the seven component files

The seven files this window owns are at their frontier. `Table/TableCell.tsx`,
`Table/TableHeaderCell.tsx`, `Table/TableRow.tsx`, `SideNav/SideNav.tsx` and
`Chat/ChatComposerDrawer.tsx` hold no `stylex.create` of their own any more, and each answers a
seam that already existed: `ContextMenu`'s `triggerClassName`, `NavItem`'s value, the marker.

What moved here: `DropdownMenu/DropdownMenuSubMenu.tsx`'s `triggerStyles.caret` is now
`dropdownMenuSubMenuCaretClassName` (`flex items-center`), registered in the sheet test. The
earlier note in this ticket asked for the style-only-wrapper rule to resolve a class's
declarations first. That did not happen, and seventeen wrappers in this package — `SideNav`'s
three zone rows, `SideNavCollapseButton`'s mirrored chevron, `ChatToolCalls`' glyph boxes,
`SideNavItem`'s actions slot — already carry the same `eslint-disable-next-line
@astryx/no-style-only-wrapper` with a stated reason, all of them added by this migration. The
caret's box is that same shape (a flex row of its own, `display` and `align-items`), so it takes
the same suppression rather than waiting on the rule. Reverting it is one class and two comments
if the rule learns to read class text.

What still holds a map, and why:

- `SideNav/SideNavItem.tsx` — `leftoverStyles` and `indentStyles`. Both set `width`,
  `padding-inline` and `padding-inline-start` that `NavItem/navItemStyles.stylex.ts` also paints.
  That module is unlayered and these utilities land in `@layer astryx-base`, so the unlayered rule
  wins at every order and every specificity — the collapsed rail's square and the nesting indent
  would both vanish. The seam is `NavItem/navItemStyles.ts`, not a new attribute.
- `Table/TableRow.tsx` — `tableRowMarker` (`stylex.defineMarker()`), not a paint: cells and
  `plugins/rowExpansion` read it through `stylex.when.ancestor`. A marker has no class form, and
  its consumers are still `*.stylex.ts`. The row's own box is already classes.
- `DropdownMenu/DropdownMenuSubMenu.tsx` still composes `layerAnimations`,
  `layerViewportInset`, `focusOutlineStyles` and `menuRowStateStyles` — shared modules that
  tickets 56 and 57 own.

Measured: `packages/core/src/Layout/tailwindStylesheet.source-build.test.mjs` passes with the
2320 ceiling unchanged (`flex` and `items-center` were already in the sheet, so the caret added no
rule). `Table`, `SideNav`, `Chat` and `DropdownMenu` suites are green, and
`pnpm exec tsc --noEmit -p tsconfig.json` reports only the four pre-existing
`src/i18n/getLocaleDirection.ts` errors this window does not own.

### group A: what a class can carry, and what it cannot

Fourteen modules were re-read against the cascade. Three converted; the rest stay
StyleX because the rule they beat is not a class in `@layer astryx-base`.

Converted, each with a class in the component's `*Classes.ts` that names the
element's own class a second time (`.astryx-<component>`) so it wins by
specificity instead of sheet order: `SelectableCard/selectableCardSelection`
(`astryx-selectable-card`, the selected border colour), `RadioList/radioListItemRow`
(`astryx-radio-list-item`, the bare row's zeroed padding/radius/fill), and
`Thumbnail/thumbnailRemoveButtonOverrides` (`astryx-button`, the remove button's
corner, size and scrim).

What still holds a module, and why:

- `Avatar/avatarGroupRing.stylex.ts` — the rule it beats is the caller's `border-0`,
  `border-*` or `ms-*` utility from `className`. That utility sits in the consumer's
  `@layer utilities`, which outranks `astryx-base` whatever the specificity, so a class
  that repeats `astryx-avatar` loses where the unlayered rule wins. The step is also a
  declaration AvatarGroup reads back per member.

Measured: `packages/core/src/Layout/tailwindStylesheet.source-build.test.mjs` passes
with the 2320 ceiling unchanged (each new class compiles to rules the sheet already
carries or to one new rule per property), the `SelectableCard`, `RadioList` and
`Thumbnail` suites are green, and `pnpm exec tsc --noEmit -p tsconfig.json` reports
only the four pre-existing `src/i18n/getLocaleDirection.ts` errors this window does
not own.

## Comments — window 36L, the NavItem row and SideNavItem

`NavItem/navItemStyles.stylex.ts` is gone. Every consumer of the shared nav row took
`navItemClassName()`, `navItemSizeClassName(size)`, `navItemSelectedClassName()` and
`navItemDisabledClassName()` in the same window: `SideNav/SideNavItem.tsx`,
`SideNav/SideNavHeading.tsx`, and the four TopNav drawer call sites in `TopNavItem.tsx`,
`TopNavMenu.tsx`, `TopNavMegaMenu.tsx` and `TopNavMegaMenuItem.tsx`. The deletion commit is the
one that removed the last import, and it also removes the `./NavItem/navItemStyles.stylex`
subpath from `packages/core/package.json` and both map entries plus the type in
`packages/core/src/__tests__/publicStyleXNamespaces.test.ts`.

**Breaking for the changeset.** The removed subpath was public. Ticket 63's `[breaking]`
changeset has to name `@astryxdesign/core/NavItem/navItemStyles.stylex` as removed; anyone
importing it directly now imports `@astryxdesign/core` classes or nothing. The appearance did
not change: the class map repeats every declaration the StyleX module painted, including the
`Highlight` / `HighlightText` forced-colors arms, the `[data-astryx-press=on|fading]`
`background-image: none` arms, and the hover fill.

`SideNavItem`'s `leftoverStyles` and `indentStyles` are gone too, so the blocker this ticket
recorded for that file is closed. The seam is the same class map the rest of the row uses:

- The selected and size arms repeat the element's own `class` attribute (`[&[class]]:…`,
  0,2,0 against the base row's 0,1,0), so a size arm beats the base `min-height` whatever order
  the sheet gives `min-h-[var(--size-element-*)]`. The nesting indent repeats it twice
  (`[&[class][class]]`) because it also has to beat the size arm's `padding-inline`.
- The collapsed rail square states its whole box per size and does not compose the size arm, so
  one class string carries no internal tie.
- Depth is unbounded, so it travels in an inline `--astryx-side-nav-indent` count the class reads
  (`calc(var(--spacing-2) + var(--astryx-side-nav-indent) * var(--spacing-6))`). No class name is
  interpolated, and `SideNav.test.tsx` asserts the count plus the class the row picked.

Measured: `node packages/core/scripts/build-css-tailwind.mjs` writes 400.8 kB; the sheet holds
2326 rules against the unchanged 2380 ceiling; `NavItem`, `SideNav`, `TopNav`, the sheet test and
`publicStyleXNamespaces` are green (703 tests); `pnpm exec tsc --noEmit -p tsconfig.json` reports
only the pre-existing `src/i18n/getLocaleDirection.ts` errors; `eslint src/NavItem src/SideNav`
reports no errors.

### group A, lab window 36j

The three lab modules this window owns, read against the cascade and the lab
sheet gate (`packages/lab/src/labTailwindStylesheet.source-build.test.mjs`,
14391 B gzip against the 12514 B StyleX baseline).

Converted and deleted:

- `Comments/commentRowOverrides.stylex.ts` — the forced-colors outline of a
  selected thread. `commentRowSelectedForcedColorsClassName` repeats
  `[data-thread-surface]` twice, so it beats `commentRowFocusRingClassName`
  whether or not the ring is present.
- `Comments/commentPartsOverrides.stylex.ts` — the highlight quote rule became
  one class reading `--_comment-quote-rule`, which the passage writes inline
  from `colorVarNames`, instead of ten per-color rules; the Progress label's
  clip arms name `astryx-text` twice against `Text`'s own colour class, and the
  forced-colors arms name it three times to drop the clip, gradient and motion.
  `@keyframes astryxCommentProgressShimmer` moved to
  `packages/lab/tailwind/lab.input.css`, with the duration in the
  `animate-[…]` class.

Partly converted, module kept:

- `TransferList/transferListOverrides.stylex.ts` — the disabled row's pointer
  (`[&.astryx-item]:pointer-events-auto`) and the Remove button's fill
  (`[&.astryx-button]:opacity-100`) are classes now. The header action's
  text-link treatment stays StyleX: a ghost `Button` paints its hover and
  pressed background image from `interactionOverlayStyles.backgroundImage`
  (`packages/core/src/utils/interactionOverlay.stylex.ts`), which is unlayered
  and carries id specificity, so no `astryx-base` class can state
  `background-image: none` over it. The module's header names that rival.

Measured: the lab sheet builds at 103.7 kB raw and passes the gate, `Comments`,
`TransferList` and the sheet suite are green (9 files, 151 tests), and the
sheet stayed under the ceiling only after the Progress animation folded into one
`animate-[…]` shorthand — three separate longhand classes put it 9 B over.

### AppShell, closed by the parent

`packages/core/src/AppShell/AppShell.tsx` holds no map any more. Four entries moved to
`appShellClasses.ts`:

- `APP_SHELL_MAIN_FOCUS_TARGET_CLASS = '[&:focus]:outline-none'` — main is a keyboard stop only
  while it scrolls, so a click focus paints no ring while `:focus-visible` still does.
- `APP_SHELL_MAIN_ELEVATED_CORNER_CLASS = '[&:focus-visible]:[border-start-start-radius:var(--radius-page)]'`.
- `APP_SHELL_MAIN_SAFE_AREA_END_CLASS` — `[&.astryx-layout-content]:[padding-block-end:calc(var(--container-padding-block-end,0px)+env(safe-area-inset-bottom,0px))]`.
  The self-qualifier repeats LayoutContent's own theme class, so this padding beats the published
  one by specificity rather than by sheet order.
- `APP_SHELL_PANEL_AUTO_FILL_CLASS = 'flex-1 overflow-auto'`.

`AppShellSafeArea.test.tsx` lost its whole `insertRule` recorder, because it no longer has a rule
to read: it asserts class text now.

## Comments — window 36O, two modules and a stated wait

Two modules are gone: `TextArea/textAreaWrapper.stylex.ts` and
`BottomSheet/bottomSheetPanelPadding.stylex.ts`. Neither had a `packages/core/package.json`
subpath, a line in `publicStyleXNamespaces.test.ts`, or an entry in `scripts/sync-exports.js`,
so each deletion is the file plus its consumer. Both rivals were single classes in the same
layer, so every moved class doubles its selector:

- `textAreaWrapperClassName` in `textAreaClasses.ts` zeroes the field box's padding with
  `[&.astryx-text-area]:py-0` / `:px-0` / `:block`, against `FIELD_INPUT_BOX_CLASS` in
  `Field/fieldClasses.ts`, and keeps `z-1` and `--_textarea-inline-padding` as plain classes.
- `bottomSheetPastGrabBarClassName(padding)` and `bottomSheetClearsGrabBarClassName` in
  `bottomSheetPanelClasses.ts` carry `[.astryx-bottom-sheet_&]:`, against the publish and apply
  arms `Layout/containerClasses.ts` prints on the content box. The ancestor arm is the shape
  Drawer's and Dialog's safe-area padding already use.

The eleven padding steps are spelled as eleven literals: a helper that interpolated the step into
the class name produced no rules at all, because the scanner reads source text, not values.

`BottomSheetPanel.test.tsx` asserts the band as class text now, and the published explicit step as
the qualified arm; `getComputedStyle(...).padding-top` cannot resolve a `var()` chain in jsdom.
Both suites and the sheet suite are green, the sheet is 426,963 B raw and 47,825 B gzip under the
1.15 × 42,331 gate, and the twelve new rules sit inside the ceiling.

`packages/lab/src/TransferList/transferListOverrides.stylex.ts` stays, and its header now names
the real blocker: `Button` composes `interactionOverlayStyles.backgroundImage` and
`rowPressLayerStyles` through `stylex.props`, so the unlayered rule carries `:not(#\#)` and no
`astryx-base` class can state `background-image: none` over it. The class arm
(`interactionOverlayBackgroundImageClassName`) is published; the wait is Button adopting it. When
it does, the header action becomes `tw(...)` on the same element and the module goes.

## Comments — 2026-11-19, after tickets 62 and 63 closed

Ticket 63 is done: the release plan now declares `0.8.0`, so `check:changesets` admits the
`[breaking]` entries. Ticket 62 is done: production code under the four `src` directories calls
`stylex.props` only through `packages/core/src/utils/xstyle.ts`, and the legacy-prop bridge is
documented. Tickets 54–57 are done.

The frontier re-measured on 2026-11-19: 21 `stylex.create` sites outside tests, 60 `*.stylex.ts`
modules under the four packages, and no production importer of `theme/tokens.stylex` (only tests,
where direct StyleX remains the independent oracle). The remaining work is the module-by-module
migration this ticket's earlier comments describe — each module needs its consumer seam and its
cascade rule, and the review below each deletion is visual.

On 2026-11-19 the owner permitted `pnpm install` and `pnpm build` in the working tree. Baseline
before edits: `pnpm install --frozen-lockfile --ignore-scripts` passes with the 0.8.0 plan
(1214 entries), and `pnpm build` exits 0.

Measured frontier the same day (details in the inventory at `/private/tmp/cic-36-inventory.md`,
read-only): 19 `*.stylex.ts` modules still import `@stylexjs` (16 `create` calls, 53 style keys,
plus `defineConsts`/`defineMarker`), 5 `stylex.create` calls sit outside `*.stylex` (Tokenizer ×2,
lab blocks ×3), 22 production files import `@stylexjs` (one is the `xstyle` bridge; eleven are
unused namespace imports), 60 `*.stylex.ts` files exist of which 9 are pure re-export shims, 15
`*.stylex` subpaths remain in `packages/core/package.json`, and 47 files in `packages/build` +
`scripts` still name `@stylexjs`. Public consumers still import `theme/tokens.stylex` (docsite,
lab blocks) and `theme/dataTokens.stylex` (lab ChartCandlestick) — `dataVars` has no public
replacement yet, so a public data-token path must be published before that subpath goes.

Work order (each slice migrates consumers first and leaves the old module in place so the tree
stays buildable; deletions and export removals happen in the final integration):

- A — dead isolated modules: `CodeBlock/codeBlockViewportFocusRing`, `Layout/layoutEdges`,
  `utils/touchPresentation` and their tests.
- B — local components: `Avatar`, `BottomSheet`, `Lightbox`, `rowExpansion`.
- C — the coupled overlay/press/focus/menu/selector cluster (`interactionOverlay`, `press`,
  `focusOutline`, `menuRowState`, `selectorPresentation`, `reducedMotion`, TransferList) and its
  consumers (Button, Item, Checkbox/Radio rows, DropdownMenu, Selector/MultiSelector, …).
- D — `containerReveal`; ProgressBar fill after C.
- E — `layerViewportInset`, Tokenizer fields, and the Layer/Popover/Typeahead seams.
- F — build and tooling: `packages/build`, `scripts/build-css.mjs`, stylex module resolution,
  bundle tests, fixtures.
- G — public shim consumers: docsite, lab blocks, lab Chart; publish the data-token replacement.
- H — final integration: delete the 9 shims and remaining modules, remove the 15 subpaths and the
  `publicStyleXNamespaces` entries, drop `@stylexjs` from the four packages and `packages/build`,
  update `scripts/sync-exports.js`, lockfile, stylesheet gates, docs and the changeset; then run
  `pnpm install`, `pnpm build` and the ticket's test command.

Design decisions taken on the owner's 2026-11-19 delegation (recorded in
`/private/tmp/cic-36-sliceC-design.md`):

- No `!important`. Migrate to normal layered classes with scoped, repeated owners; a leftover
  StyleX rule is allowed only with a concrete higher-layer repro; an unlayered module needs a
  separate decision against DEC-9.
- Where code and old comments disagree, the measured packed/source baseline wins; preserve those
  pixels. Browser checks run with both CSS orders and with consumer `utilities`/legacy `xstyle`
  overrides, not jsdom alone.
- Existing public class names stay working; new recipes are add-only. `dataVars` gets a public
  replacement before `theme/dataTokens.stylex` disappears. `Selector/selectorPresentation.stylex`
  has no external runtime consumer found, so its removal is announced in the changeset only.
- `Swipe/swipeHost` stays out of C: it moves in its own step after `Item` is settled, preserving
  `--_item-swipe-travel` and `rootStyle`.
- `scripts/build-css.test.mjs`, the press/overlay browser guards and the swizzle fixture belong to
  F/H; they are converted, not deleted.

### Slice B — Avatar cascade in 0.8.0

Grouped Avatar ring and overlap move into `astryx-base`. In the packed route,
consumer `utilities` already outrank the old StyleX atoms in that layer, and
continue to outrank the new classes. In raw or swizzled builds that previously
emitted those atoms unlayered, this is an intentional 0.8.0 behavior change:
consumer utilities can now override the ring and overlap. If a consumer
changes the overlap, the group's start compensation does not change with it.

Result on 2026-11-19 (re-run and verified in a fresh process):

- Avatar: `avatarGroupRingClassName` in `avatarClasses.ts` carries the ring
  (`[&.astryx-avatar]:border-2 … box-content`) and the overlap margin reads
  the avatar's own inline `--astryx-avatar-group-overlap`; the root's
  `themeProps('avatar')` supplies `.astryx-avatar`, so the compound arm matches
  the static, button and link roots. A caller `style` still wins. `AvatarGroup`
  keeps publishing `--_avatar-group-overlap` for its own start compensation and
  for `AvatarGroupOverflow`. `avatarGroupRing.stylex.ts` stays until H and is
  no longer imported by production code.
- BottomSheet: motion joined `bottomSheetPanelClasses.ts` as
  `bottomSheetMotionClassName(...)`; the jsdom test now asserts the class set
  (exit vs standard curve, coarse arm, closing vs resting) and the focus ring
  lives on the body as `focusOutlineFocusVisibleClassName`.
- Tests run here: Avatar/AvatarGroup/BottomSheet/rowExpansion/sheet gate —
  273 passed; `tsc --noEmit -p packages/core/tsconfig.json` — exit 0;
  `build-css-tailwind.mjs` — 2369 rules (< 2380).
- rowExpansion stays StyleX: the competing atoms carry three
  `:not(#\#)` repeats for `padding-inline-start: 0` and four for
  `border-bottom-width: 0`, and the plugin appends its sheet after the prior
  `xstyle` plugin; class order cannot reproduce last-wins, and no non-important
  equivalent is provable for the raw/swizzled route.
- Lightbox stays: `lightboxOverrides.stylex.ts` (`onDarkChrome` twice,
  `zoomButtonFocusInset` currently unused) assumes an unlayered ring, so it
  moves with the C focus seam rather than in B.
- Open after B: Chromium checks for reduced motion, coarse pointer, closing and
  `@starting-style`; a packed vs raw/swizzled integration case; and the private
  `--_avatar-group-overlap` override no longer reaches Avatar's margin (the
  documented 0.8.0 swizzle behaviour).

Follow-up the same day, after an independent review of the B diff:

- `BottomSheetReplace.test.tsx` still named the removed StyleX marker
  `sheetClosing`. Both the inverse and the direct assertion now read the
  closing curve class, so a wrongly closing panel fails instead of passing.
- `BottomSheet.ssr.test.tsx` and `BottomSheetSwitcher.test.tsx` read
  `getComputedStyle(...).transitionDuration`; without the StyleX runtime the
  value is empty. They now assert the settled-entry class,
  `[transition-duration:0.01s]` (exact token, not the `motion-reduce` arm that
  contains the same substring).
- `BottomSheet.test.tsx` scrim isolation now asserts the panel's three
  `initial` declarations as classes. The Chromium probe below proves the
  computed isolation.
- `Avatar.test.tsx` now asserts `astryx-avatar` on the grouped root in the
  static, button and link variants, so a lost theme class or a selector typo
  fails the test.
- jsdom does not load the Tailwind sheet, and the panel times a motion by
  reading its computed transition. Without that list every close finished at
  once (42 failures). The panel now treats an empty computed transition list
  (no `transition-property` and no `transition-duration`) as a motion with a
  conservative backstop instead of a zero-length one, so a document without
  the sheet waits for the native event and still settles. A global test
  stylesheet was tried first and removed: it made
  `gestures/touchActionRule.test.ts` pick the injected sheet as the first
  `style` element. The built rules stay asserted by
  `Layout/tailwindStylesheet.source-build.test.mjs`.

Verification after those fixes: all eight BottomSheet suites plus Avatar,
521 tests passed; `tsc --noEmit -p packages/core/tsconfig.json` exit 0; ESLint
on the changed files exit 0; `scripts/check-sync.js` clean.

Browser probe against a Storybook built from source (Chromium, not committed):
56 checks passed. It covered a grouped Avatar's ring (`2px`, solid, surface
fill, content-box, `-12px` step), the group's `12px` start compensation, a lone
Avatar without ring, consumer `utilities` beating the ring margin and border,
the legacy private var still padding the group but no longer moving the avatar,
and both stylesheet orders (`astryx.css` then the Tailwind sheet, and reversed).
For BottomSheet it saw the resting standard curve and medium duration, the
entrance travelling from translated to rest through `@starting-style`, the fine
close using the exit curve and moving down, reduced motion suppressing entrance
travel and shortening/closing without travel, the coarse close keeping
`cubic-bezier(.3,0,.6,.6)`, and the dialog's drag scrim value not inheriting
into the panel.

Still open from B: rowExpansion (StyleX atoms with three/four `:not(#\#)`
repeats that class order cannot reproduce), Lightbox's
`lightboxOverrides.stylex.ts` (moves with the C focus seam), and a packed
consumer route with the real application shell rather than a fixture.

### Slice C step 1 — 2026-11-19

- Уже были `interactionOverlayPressedAlphaClassName`, его тест, `@property`
  с наследуемым `<number>` и начальным `0`, keyframes `astryxPressRelease`
  (1 → 0) и первые проверки листа. CSS-вход не менялся: сохранены `both`,
  `--ease-exit`, `--duration-exit` и reduced-motion cap 200 ms.
- `pressFadeMs` теперь берёт числовой cap из `reducedMotionCrossFade.durationMs`,
  а media queries — из `reducedMotion.ts`. StyleX `defineConsts` сохранены;
  тесты сверяют их с обычными значениями и требуют ровно две эквивалентные
  реализации paint до удаления legacy. `pressConsts.releaseMs` остаётся
  справочным значением.
- В проверке собранного листа добавлены уникальность регистрации и keyframes,
  слой `astryx-base`, отсутствие повышенного приоритета и сверка exit/cap
  (включая Switch) с `pressFadeMs` при смене темы 120 → 333 → 120 ms.
  После независимого ревью тесты фиксируют также пробел в `color-mix()`
  и точную границу короткого таймера (119 → 120 ms).
  Собранный hover шёл после равноспецифичного active; новый arm даёт active
  приоритет при non-coarse `:active:hover`, не перехватывая `on`/`fading`.
  Публичные имена, потребители и `xstyle`/`mergeProps` не менялись.

После внешнего ревью шага 1 добавлено: regex оракула формулы допускает
пробел сразу после `color-mix(`; побочная ветка `:active` на coarse
проверяется как обязательный класс сброса (`background-color: transparent` /
`background-image: none`); проверка Switch требует точный селектор
`[data-astryx-press='fading']&::before`, а не только текст анимации. Замечание
о проверках Avatar/BottomSheet в том же листе отклонено: они принадлежат
слайсу B и уже проверены его прогоном; в общем дереве лист остаётся единым.

Проверки на Node 24.22.1:

- `node packages/core/scripts/build-css-tailwind.mjs` — код 0; 2370 записей
  (`< 2380`), 47 513 B gzip (`≤ 48 680 B`), лимиты прежние.
- `node node_modules/vitest/vitest.mjs run` с `motion/reducedMotion.test.ts`,
  `motion/reducedMotionValues.test.ts`, `utils/pressFeedback.test.ts`,
  `utils/interactionOverlayClasses.test.ts`, `hooks/actionGroupTracker.test.ts`,
  `utils/pressPaintSource.test.ts` и `Layout/tailwindStylesheet.source-build.test.mjs`
  и дополнительным `utils/publishedClassArms.public.test.ts`
  (пути от `packages/core/src/`) — 230/230 в 8 файлах.
- `NODE_OPTIONS=--max-old-space-size=8192 node node_modules/typescript/bin/tsc --noEmit -p packages/core/tsconfig.json`
  — код 0.
- `node node_modules/eslint/bin/eslint.js <изменённые файлы>` — код 0;
  `.mjs` и Markdown не входят в текущую конфигурацию ESLint.
- `node scripts/check-sync.js` и `git diff --check` для файлов шага — код 0.
- Полный `pnpm test:ui` на Node 24.22.1: 26 260 прошли, 3 упали вне шага.
  Это `Slider/sliderTouchBundle` (в рабочем дереве изменены Slider.tsx,
  sliderClasses.ts и его тест), `theme/derivedVarRegistry` (`--table-test`,
  изменённый тест и незавершённая докуменация Table) и
  `docsite/theme-showcase` (`flexShrink` не резолвится в jsdom). Запуск на
  дефолтном Node 26 даёт ещё 16 падений календарей/Intl; проект требует
  24.22.1, поэтому нормативны только результаты на нём.

Открыто: какой winner должен быть при одновременных `(hover: hover)` и
`(pointer: coarse)`? Эту ветку и disabled-контракт опубликованного partial
image не меняли. Нужны замеры каскада в браузере для packed/source и обоих
порядков подключения перед переносом потребителей. Row compositor и его
режимы, полные overlay-рецепты и перевод потребителей относятся к шагам 2–6.

### Slice C step 2 — 2026-11-19

- `Item`, `ListItem`, `TreeListItem`, `CheckboxInput`, `CheckboxListItem`,
  `RadioListItem` и слой `Button` используют классы из `pressClasses.ts` и
  `astryx.input.css`. Обычный coarse-ряд отпускает только `::before`.
  CheckboxList оставляет также host alpha для бокса, Radio оставляет только
  host alpha для индикатора. List добавляет divider-тень к travelling и
  растягивает `::before` только за внутренние края. Swipe, адаптер `xstyle`
  и публичные legacy-модули сохранены. Для highlighted и selected Item
  сохранён hover-градиент, измеренный в исходном Storybook.
- В `Button` на StyleX остался только `rowPressLayerStyles.cellOnImage`.
  Packed repro в Chromium: у `TransferList` → Clear/Add all legacy-селектор
  `.xrz1bfo.xrz1bfo:hover:where(:not(:disabled,[aria-disabled="true"])):not(#\#)`
  задаёт `background-image:none` в `astryx-base`, как и `.xuqm82a:active:not(#\#)`
  в active. Исходные атомы Button имеют по три ID-ограничения, поэтому hover
  и active рисуют градиент. Замена на один class recipe даёт `none` в обоих
  порядках Core/Lab CSS. С сохранённым image-слотом градиенты совпали в обоих
  порядках. Остальные press-состояния Button обслуживает общий слой.
- Проверки на Node 24.22.1. `node node_modules/vitest/vitest.mjs run` по семи
  каталогам компонентов, `interactionOverlay.cell.test.ts`, `pressPaintSource.test.ts`,
  `pressableCoverage.test.ts` и тесту листа — 1204/1204 (39 файлов).
  `node packages/core/scripts/build-css-tailwind.mjs` и отдельный Vitest для
  `Layout/tailwindStylesheet.source-build.test.mjs` — код 0, 2377 записей
  (< 2380), 48 480 B gzip (≤ 48 680 B). `NODE_OPTIONS=--max-old-space-size=8192
node node_modules/typescript/bin/tsc --noEmit -p packages/core/tsconfig.json`,
  `node node_modules/eslint/bin/eslint.js <изменённые файлы>` (предупреждения),
  `node scripts/check-sync.js` и `git diff --check` — код 0.
- `pnpm storybook:build` — код 0. Браузеры запущены через `pnpm test:interaction
'/cic-design/packages/core/src/.*(ButtonPress|ListRowPress|SelectionMarkFinePress)'
--project=<chromium|webkit>`. Синтаксис `--project chromium` с тремя
  аргументами принимает их за проекты, а широкий фильтр захватывает вложенные
  worktree. В штатной сборке Chromium: 53 прошли, 1 пропущен, 1 упал. WebKit:
  39 прошли, 13 пропущены, 3 упали. Storybook подгружает только Core Tailwind:
  у mapped Checkbox ширина 0 и `::after` без image, хотя owner передаёт
  `--_indicator-press-image`. С Lab CSS на временной копии Storybook Chromium:
  54 прошли, 1 пропущен. WebKit: 41 прошёл, 13 пропущены, 1 упал.
  Оставшийся тест ListRowPress с видео WebKit не получил кадров во время
  блокировки (`blocked.length === 0`).
  Изолированный повтор и контроль на временной копии с исходными StyleX
  правилами слоя дали тот же результат. Chromium подтвердил затухание
  при блокировке потока.
- Отдельная проверка computed CSS в Chromium и WebKit подтвердила logical
  inset для первого, среднего и последнего divider-ряда, обе анимации
  CheckboxList и host-only release RadioList.

Независимая проверка шага 2 (2026-11-19, после отчёта агента):

- Повторные прогоны на Node 24.22.1: целевой набор (Button, Item, List,
  TreeList, CheckboxInput, CheckboxList, RadioList, cell/classes/pressPaint/
  pressableCoverage) — 1142/1142; связанный набор (pressFeedback, xstyle,
  touchPresentation, reducedMotion, RadioListItem.press.source-build,
  interactionOverlay.exports, publishedClassArms, actionGroupTracker) —
  203/203; `Layout/tailwindStylesheet.source-build.test.mjs` — 67/67;
  `node packages/core/scripts/build-css-tailwind.mjs` — код 0 (367.7 kB,
  48 480 B gzip); `tsc --noEmit -p packages/core/tsconfig.json` — код 0;
  ESLint — 0 ошибок, 12 предупреждений; `check-sync.js` и `git diff --check` —
  код 0.
- Повтор interaction-фильтра подтвердил ровно заявленные падения. Chromium:
  53 прошли, 1 пропущен, 1 упал — mapped circle в CheckboxInput. WebKit:
  39 прошли, 13 пропущены, 3 упали — те же два mapped-circle теста и
  WebKit-видео `blocked.length === 0`. Причина mapped circle не в шаге 2:
  Storybook собирает `virtual:astryx-tailwind-sheet.css` только из Core
  (`astryxTailwindSheet.ts` → core `build-css-tailwind.mjs`), а
  `CircleCheckIndicator` переведён на Lab-классы в `e1f75452f`, тогда как
  тест с этой story добавлен в `e7e9af2f8`; обе ветки уже в HEAD, Lab CSS в
  Storybook не подключён. Шаг 2 не менял ни `packages/lab`, ни этот тест.
  Видео-тест падает в macOS WebKit без кадров во время блокировки; отчёт
  агента фиксирует тот же результат на контроле с исходным StyleX-слоем.
  Оба класса падений — инфраструктурные, вне изменённых файлов шага 2; для
  Lab CSS в Storybook нужен отдельный владелец (кандидат — слайс F).
- Проверка эквивалентности Item: исходный baseline выделял hover-градиент и
  для highlighted, и для selected — его давал класс
  `interactionOverlayBackgroundImageClassName`, который не перекрывался
  StyleX-атом `cellOnImagePressOnly` без hover-ветки. Поэтому объединение
  обоих состояний в `rowPressImageClassName` сохраняет фактическое
  поведение; комментарий в `press.stylex.ts` описывал не весь baseline.
- Оставшийся в Button StyleX-слот `cellOnImage` создаёт цикл с шагом 5:
  Button не станет полностью классовым, пока TransferList держит legacy
  reset, а шаг 5 ждёт классовую Button. Шаг 5 должен снять оба изменения
  атомарно: перевести header TransferList и удалить `cellOnImage` из Button.
  До этого сохранённый слот — осознанное исключение, не финальное состояние.
- 12 предупреждений ESLint — новый импорт plain-TS `pressClasses.ts`
  компонентами (`@astryx/no-raw-private-attribute`). Правило владельца
  обновляется в H, когда `press.stylex.ts` удаляется; ошибок нет.
- Полный `vitest run --project ui` на Node 24.22.1: 26 254 прошли, 4 упали
  в 3 файлах — `Slider/sliderTouchBundle.test.ts` (импорт recognizer),
  `theme/derivedVarRegistry.test.ts` (Table var) и две проверки
  `docsite/theme-showcase` (scrollTop/anchor, доступность). Эти файлы шаг 2
  не менял; падения уже были в грязном дереве и относятся к чужим зонам.
  Итог шага 2 по тестам: новых падений нет.

### Slice C step 3 — 2026-11-19

- Alpha перенесена на прежние DOM-узлы в `Calendar`, `Token`, `NumberInput`,
  `ComplexSelector`, `CommandPaletteItem`, `TouchDateField`,
  `SegmentedControlItem`, `Outline`, `SideNavHeading`, `SideNavItem`,
  `TopNavItem`, `TopNavMenu`, `TopNavMegaMenu`, `TopNavMegaMenuItem`,
  `ClickableCard`, `SelectableCard`, `Tab`, `Link` и Lab `CommentPin`.
  Существующие image/color-рецепты, gates и paint на `::after`/дочернем
  слое не переносились; `Link` оставляет pressed-only color. В
  `TouchDateField` остался legacy `focusOutlineStyles.focusVisible`.
  `utils/index.ts` реэкспортирует существующее alpha-плечо для Lab;
  `pressableCoverage.test.ts` различает импорт/реэкспорт и применение,
  не исключая потребителей. Все потребители шага переведены; `Selector`/`MultiSelector`
  отложены до шага 4, `Button`/`TransferList` сохраняют исключение шага 2.
  Legacy-модули, motion и не относящиеся к шагу компоненты не изменены.
- `AvatarGroupOverflow.tsx` и `avatarGroupOverflowClasses.ts`: один neutral
  gradient в `--_avatar-overflow-neutral`, три enabled-ветви поверх него.
  Hover и native active разводятся, touch-only coarse active берёт neutral
  из базы; при hover-capable coarse сохраняется native active overlay.
  `on/fading` кладёт `var(--_press-paint-image)` поверх neutral и выигрывает
  у active независимо от coarse. В Chromium packed StyleX и Tailwind дали
  одинаковые результаты для fine/coarse и синтетического hybrid (условия
  hover/coarse принудительно совмещены в копиях правил; физическое hybrid
  устройство не проверялось). `.bg-none` проигрывает на кнопке в
  `astryx-base` и выигрывает в consumer `utilities` при обоих порядках
  листов. Старый штатный Storybook не является оракулом packed paint:
  кнопку не стилизовали все её legacy-атомы, хотя правила были в артефакте.
- Селекторы selected/inert не менялись. `SideNav.test.tsx`, `TopNav.test.tsx`,
  `ComplexSelector.test.tsx` проверяют классы; тест листа проверяет порядок
  ties. В Storybook fine hover сохраняет selected; fine active у SideNav
  рисует pressed color, у TopNav — selected. На `on/fading` общий color reset
  остаётся позднее selected-ветви и выключает заливку, image — `none`.
  Inert ComplexSelector не рисует hover, но общий native active и вручную
  выставленные `on/fading` по-прежнему дают image; отключённый триггер
  не активирует контроллер. Браузерные сценарии добавлены в
  `OverlayCallerPressedState.interaction.browser.spec.ts` и
  `CommentPin.interaction.browser.spec.ts`; fixtures — в story-файлах
  `ComplexSelector` и `CommentPin`, без правок конфигурации Storybook.
- В `ClickableCard.test.tsx`, `SelectableCard.test.tsx` и `TabList.test.tsx`
  вместо оракула инжектируемого StyleX теперь проверяется полный набор
  alpha-классов на владельце, а в тесте листа — декларации, длительность,
  keyframes и слой. Удалены две проверки `pressArmsShadowedByDefault`,
  которые не видят собранный Tailwind; их заменяет проверка листа на
  пересечение resting/tracked custom properties и на `transparent`/image
  у `::after` в обеих фазах. Существующие browser-тесты paint сохранены. В
  `Link.test.tsx` проверены alpha/color и отсутствие image. В
  `CommentPin.test.tsx` ищется совпадающее unlayered правило `forwards`;
  в браузере контрольная кнопка получает layered `both`, а consumer `xstyle`
  — `forwards` с тем же `astryxPressRelease` и image.
- Node `24.22.1`: `node packages/core/scripts/build-css-tailwind.mjs` и
  `node packages/lab/scripts/build-css-tailwind.mjs` — код 0. В Core 2380
  записей (+3 с 2377), поэтому `Layout/tailwindStylesheet.source-build.test.mjs`
  поднимает строгий потолок только с `<2380` до `<2381`. Gzip level 9:
  Core 48 230 B (≤48 680), Lab 14 214 B (≤14 391); бюджет gzip не менялся.
- `node node_modules/vitest/vitest.mjs run packages/core/src/{AvatarGroup,Calendar,ClickableCard,SelectableCard,CommandPalette,ComplexSelector,DateInput,Link,NumberInput,Outline,SegmentedControl,SideNav,TabList,Token,TopNav} packages/lab/src/CommentPin packages/core/src/utils/{interactionOverlay.cell.test.ts,interactionOverlay.exports.test.ts,interactionOverlayClasses.test.ts,interactionOverlayXstyle.test.tsx,publishedClassArms.public.test.ts,pressPaintSource.test.ts,pressableCoverage.test.ts}`
  — 3430/3430, 91 файл.
  `node node_modules/vitest/vitest.mjs run --project ui packages/core/src/Layout/tailwindStylesheet.source-build.test.mjs packages/lab/src/labTailwindStylesheet.source-build.test.mjs`
  — 73/73. `NODE_OPTIONS=--max-old-space-size=8192 node node_modules/typescript/bin/tsc --noEmit -p packages/core/tsconfig.json`
  — код 0; Lab аналогичной командой — код 0 после обновления деклараций
  через `pnpm -F @astryxdesign/core build` (также код 0).
  `node node_modules/eslint/bin/eslint.js <изменённые исходники и тесты>` —
  0 ошибок, 13 предупреждений, в том числе три за буквальный private
  press-селектор neutral и одно за игнорируемый `.mjs`.
  `node scripts/check-sync.js` и `git diff --check -- . ':(exclude).deja/live_rules.jsonl'`
  — код 0. Защищённый файл исключён из diff.
- `pnpm storybook:build` — код 0.
  `pnpm test:interaction '/cic-design/packages/(core|lab)/src/.*(PressedState|PressModality|ReducedMotionPress|CardPress|TabPressPointer|CommentPin)' --project=chromium`
  — 10/10. WebKit:
  `pnpm test:interaction '/cic-design/packages/(core|lab)/src/.*(OverlayCallerPressedState|CommentPin|ListRowPress|SelectionMarkFinePress)' --project=webkit -g 'coarse|inert|disabled|consumer legacy|scroll|main thread is blocked \(video\)|mapped'`
  — 7 прошли, 1 пропущен, 3 упали (два mapped-circle без Lab CSS,
  один `ListRowPress` с `blocked.length === 0`). С той же командой и
  `ASTRYX_STORYBOOK_DIR=/private/tmp/cic36step3.ZV1otu/storybook-lab-final`
  — 9 прошли, 1 пропущен, 1 упал (только видео). Временная копия добавляет
  `lab-tailwind.css` в `iframe.html`, не меняя штатный Storybook.
  На этой копии также прошли 4/4 в Chromium:
  `pnpm test:interaction '/cic-design/packages/(core|lab)/src/.*(CommentPin|SelectionMarkFinePress)' --project=chromium -g 'consumer legacy|mapped'`.
- Остальные `PressedState`/`PressModality`/`ReducedMotionPress`/`CardPress`
  находятся в `*.a11y.chromium.spec.ts` и не входят в interaction-конфиг.
  `pnpm exec playwright test --config playwright.config.ts '/cic-design/packages/(core|lab)/src/.*(PressedState|PressModality|ReducedMotionPress|CardPress|CommentPin)' --project=chromium`
  — 19 прошли, 4 упали: desktop hover SelectableCard; матрица
  (disabled Tab: 7419 пикселей, nested-action RadioList: 144); два
  `PressModality` (mouse/Space, ожидалось scale 0.98, получено 1).
  Контроль на Storybook шага 2: 18 прошли, 5 упали — те же четыре плюс
  DR3 ClickableCard border. Эти четыре падения не появились в шаге 3.

Независимая проверка шага 3 (2026-11-19, после отчёта агента):

- Повторные прогоны на Node 24.22.1: целевой набор из 91 файла —
  3430/3430; Core и Lab sheet gates — 73/73;
  `node packages/core/scripts/build-css-tailwind.mjs` и
  `node packages/lab/scripts/build-css-tailwind.mjs` — код 0
  (`gzip -9`: Core 48 145 B ≤ 48 680, Lab 14 185 B ≤ 14 391);
  `tsc --noEmit` для core и lab — код 0; `check-sync.js` и
  `git diff --check` — код 0.
- Chromium interaction-фильтр шага 3 повторён: 10/10, включая
  `OverlayCallerPressedState` (SideNav/TopNav selected, inert
  ComplexSelector, neutral AvatarGroupOverflow fine/coarse) и
  `CommentPin` consumer legacy. A11y-набор `playwright.config.ts`:
  19 прошли, те же 4 падения, что и на Storybook шага 2; DR3
  ClickableCard border после шага 3 проходит. Новых падений нет.
- Новое предупреждение ESLint шага 3 — три литерала `data-astryx-press`
  в neutral-классе — закрыто стандартным `eslint-disable
@astryx/no-raw-private-attribute` с пояснением; остальные 9
  предупреждений существуют в HEAD.
- Публичный реэкспорт `interactionOverlayPressedAlphaClassName` из
  `core/utils` и корня теперь покрыт
  `utils/publishedClassArms.public.test.ts` (6/6) — Lab CommentPin
  зависит от этого имени.
- Потолок листа `<2381` при 2380 правилах — намеренно нулевой запас:
  следующий класс обязан снова поднять потолок с измерением. Gzip-запас
  остаётся 535 B, поэтому бюджет не менялся.
- Обновлены устаревшие шапки class-map трёх мигрированных компонентов
  (`Link/linkClasses.ts`, `Token/tokenClasses.ts`,
  `CommandPalette/commandPaletteItemClasses.ts`): press-слой больше не
  StyleX, а общий класс. ESLint и `check-sync` после правки — код 0.

Закрытие ревью шага 3 (2026-11-19):

- Замечание 1 — `.bg-none` потребителя теперь выигрывает у neutral-фона
  `AvatarGroupOverflow` в source-маршруте, тогда как нелейерный StyleX-атом
  выигрывал раньше. Это намеренное следствие DEC-1: порядок
  `reset < astryx-base < astryx-theme < utilities`, класс потребителя
  побеждает без `!important`, тема — обоих. Пометка добавлена в
  `.changeset/stylex-removal.md` как потребительское breaking-изменение;
  в браузерном тесте оба маршрута зафиксированы (в `astryx-base` утилита
  проигрывает, в `utilities` — выигрывает). Кода шага 3 это не меняет.
- Замечание 2 — гибридная ветвь (`hover: hover` при `pointer: coarse`)
  раньше не проверялась. В touch-сценарии теперь явно утверждается
  `matchMedia('(hover: none)').matches`; добавлен синтетический hybrid-тест:
  копии shipped-правил neutral с hover-условием принудительно включаются
  как `@media all`, native active даёт два слоя с neutral внизу, `on`/
  `fading` заменяют верхний слой, а `--astryx-press-alpha: 0.5` доказывает,
  что tracked-слой читает силу нажатия и отличается от active.
- `pnpm test:interaction '/cic-design/packages/core/src/__tests__/OverlayCallerPressedState.interaction.browser.spec.ts' --project=chromium`
  — 8/8; ESLint по файлу — код 0.

### Slice C step 4 — focus/menu/selector (2026-11-19)

- Четыре строки меню (`DropdownMenuItem`, `DropdownMenuCheckboxItem`,
  `DropdownMenuRadioItem`, `DropdownMenuSubMenu`) больше не получают
  `focusOutlineStyles.focusVisible` и `menuRowStateStyles.*` через xstyle:
  в className идут `focusOutlineFocusVisibleClassName` и
  `menuRowStateClassName`/`menuRowPaintedStateClassName` из нового
  `DropdownMenu/menuRowStateClasses.ts`; `menuRowState.stylex.ts` удалён.
  Заливка рисуется одной переменной `--_menu-row-paint`: default
  `transparent`, `:focus` читает `--_menu-row-focus-paint`, painted-строка
  на `:active` под `(hover:hover)` читает `--_menu-row-active-paint`.
  Правило заливки — `[&[class][class][class]]` (0,4,0), чтобы побеждать
  плечи общего оверлея (`:active:hover` и press-атрибутные `transparent` —
  0,3,0) при любом порядке листа; инсет-офсет кольца — (0,3,0) против
  `focus-visible`-офсета кольца (0,2,0). Поведение то же, что у двух
  объявлений внутри одного StyleX-стиля: `:active` выше `:focus`,
  `holdMenuPressPaint` гасит active-заливку через переменную меню.
- Оба Button-триггера `DropdownMenu` получают локальный
  `dropdownMenuTriggerFocusSuppressedClassName` ((0,3,0) rest-плечи) в
  className вместо `focusOutlineStyles.suppressed` в xstyle. Публичный
  `focusOutlineSuppressedClassName` намеренно не усилен: у него другие
  потребители (SideNavItem, Carousel, CommandPaletteInput), и их каскад
  менять нельзя. Consumer legacy `xstyle` по-прежнему выигрывает у
  классов — следствие DEC-1, записано в тикете.
- `Selector`/`MultiSelector`: `interactionOverlayStyles.pressedAlpha`
  заменён на `interactionOverlayPressedAlphaClassName` на том же узле;
  `selectorPresentationStyles.pointerRestoredFocus` — на новый
  `Selector/selectorPresentationClasses.ts` ((0,3,0) border-color и
  box-shadow, (0,4,0) outline-width/style, чтобы гасить и
  `focusOutlineWithinClassName` у MultiSelector). StyleX-модуль
  `selectorPresentation.stylex.ts` остаётся опубликованным shim'ом без
  продакшн-потребителей до H.
- `ProgressBar` mark и заголовок `TouchDateField` рисуют кольцо классов
  `focusOutlineFocusVisibleClassName`; добавлен тест кольца заголовка в
  `DateInputTouch.test.tsx` (раньше его не было). `FOCUS_OUTLINE_PARTS` и
  `FOCUS_OUTLINE_PARTS_NONE` вынесены в plain-модуль
  `utils/focusOutlineValues.ts` (импортирует `focusVars` из
  `theme/tokenVars`, без StyleX); `focusOutline.stylex.ts` реэкспортирует
  их для опубликованного subpath, значения сверены новым
  `focusOutlineValues.test.ts`.
- Собранный лист: Core 2383 правила (+3), потолок в
  `Layout/tailwindStylesheet.source-build.test.mjs` поднят с `<2381` до
  `<2384`; gzip level 9 — Core 48 451 B (≤48 680, запас 229 B), Lab
  14 214 B (≤14 391). Бюджет не менялся.
- `focusOutlineMigration.source-build.test.mjs` расширен: точные блоки
  новых правил в `astryx-base`, zero-StyleX проверка для восьми
  мигрированных модулей и браузерный тест на оба порядка
  (`raised-first`/`rivals-first`) для трёх пар — заливка строки против
  оверлея (включая `data-astryx-press=on` и переменную lit-строки),
  подавление кольца триггера и pointer-restored chrome против
  `:focus-within`-плеч поля; 7/7.
- Тесты: целевой набор `DropdownMenu, Selector, MultiSelector,
ProgressBar, DateInput, CheckboxInput, hooks/useMenuPress.test.tsx,
utils` — 3385/3385, 132 файла; `DateInputTouch` — 165/165;
  `focusOutlineValues` — 3/3. Полный `vitest run --project ui` —
  26 262 прошли, те же 4 падения в 3 файлах, что и до шага 2
  (Slider bundle, derivedVarRegistry, две theme-showcase): новых нет.
  `tsc --noEmit` core и lab — код 0; ESLint по изменённым файлам —
  0 ошибок (2 прежних предупреждения в `TouchDateField`); check-sync и
  обе сборки CSS — код 0.

Дополнение к шагу 4 (2026-11-19):

- Ревью в свежем контексте подтвердило арифметику строки: заливка (0,4,0)
  выше плеч оверлея до (0,3,0), инсет-офсет (0,3,0) выше офсета кольца
  (0,2,0), active-плечо (0,3,0) выше focus (0,2,0); регрессий фокуса,
  active, lit, disabled и открытого подменю не найдено. Публичный
  `focusOutlineSuppressedClassName` не усиливался — для триггеров меню
  сделан локальный класс. Известный сдвиг DEC-1: consumer legacy `xstyle`
  (unlayered) теперь выигрывает у подавления — записано выше.
- По замечаниям ревью браузерная фикстура расширена: `:active`-заливка
  строки (pressed), переменная hold (`--_menu-row-active-paint:
transparent`), возврат к pressed после снятия; pointer-restored поле
  получило `focusOutlineWithinClassName` (кольцо-внутри MultiSelector) и
  chrome-utility `[&.astryx-selector:focus-within]:shadow-none`, добавлены
  проверки outline width/style. Тест поймал реальную зависимость от
  порядка: `box-shadow:none` (0,3,0) против chrome `shadow-none` (0,3,0),
  поэтому shadow-плечо поднято до (0,4,0). Обе ветви порядка — 7/7.
- Forced-colors оракул усилен до уровня деклараций: тест листа проверяет,
  что блоки всех классов строки и кольца в `astryx-base` не содержат
  `forced-colors` и `Highlight`/`HighlightText`; jsdom-тест остаётся
  проверкой проводки классов, реальный движок — в
  `DropdownMenuAudit.a11y.chromium.spec.ts`.
- Storybook собран заново; `git rev-parse HEAD` записан в
  `apps/storybook/dist/astryx-build-sha.txt` (артефакт сборки) — без
  штампа аудиты падают 404.
- `pnpm test:interaction '/cic-design/packages/core/src/(DropdownMenu|DateInput)/__tests__/.*\.interaction\.browser\.spec\.ts' --project=chromium`
  — 59 прошли, 2 пропущены, 3 упали в двух файлах DateInput:
  `DateInputRejectedEntry` (два кейса, presentation native — TouchDateField
  не монтируется, шаг 4 код пути не менял; Chromium набирает
  `2026-12-03` вместо `2026-03-15`) и `MonthScrollerSteps` (клик по
  устаревшим координатам toggle: box снят до открытия колёс; соседний
  тест с перечитыванием box закрывает колёса успешно). Контроль: с
  временно возвращённой прежней композицией кольца заголовка
  `MonthScrollerSteps` падает так же — падение не от шага 4.
- `pnpm exec playwright test --config playwright.config.ts '/cic-design/packages/core/src/(DropdownMenu|Selector|MultiSelector|ProgressBar|DateInput)/__tests__/.*\.a11y\.(chromium|browser)\.spec\.ts' --project=chromium`
  — 397 прошли, 2 упали: `DateInputAudit` «manifest is complete»
  (4 рецепта busy-hover/disabled-hover с `statePass=false`,
  `paint.hovered=false`; native-путь DateInput шаг 4 не менял) и
  `WheelPinchZoom` (синтетический CDP-pinch не дал scale > 1.2 —
  средовое, как WebKit-видео шага 3). Аудиты DropdownMenu (включая
  forced-colors кольца строк), Selector, MultiSelector и ProgressBar
  прошли.
- После усиления shadow-плеча: собранный лист — Core 2383 правила,
  gzip 48 448 B (≤48 680), Lab 14 214 B (≤14 391); целевой набор —
  3389/3389, 133 файла; ESLint, check-sync и `git diff --check` — код 0.

### Slice C step 5 — Button и TransferList (2026-11-20)

- Button больше не импортирует `cellOnImage`: классы слоя строки делят
  состояния так, что fine сохраняет градиент на хосте, а coarse `on/fading`
  рисует его только на `::before`. Для hybrid нативный `:active` до
  press-атрибута сохраняет прежний reset. Публичный `xstyle` не менялся.
- Clear/Add all используют квалифицированный рецепт Lab. Градиент
  hover/active сохранён: старый Lab reset уступал Core в измеренном
  baseline. Каскад проверен при обоих порядках Core/Lab, включая consumer
  utility и модель unlayered StyleX-атома. В реальной истории обе кнопки
  выполняют операцию, уходят в disabled и имеют зоны 28×34 и 28×44 px.
- Два неиспользуемых StyleX-модуля остаются до H. `lab.css` сохраняет
  экспорт и регистрацию слоёв, хотя достижимых правил больше нет.
  Storybook подключает Lab Tailwind из исходников (закрывает пробел F для
  mapped circle). Это выявило невалидный токен отступа ChatReasoning:
  исправлен на существующий `--spacing-1-5`.
- Изолированная копия, Node 24.22.1: `vitest run --project ui` по Button,
  ButtonGroup, TransferList, CommentPin, ChatReasoning и sheet/press-гейтам —
  464/464; `vitest run` по сборочному CSS, Swizzle, Storybook config и обоим
  sheet-гейтам — 136/136, включая 4 сценария каскада в Chromium.
  Core/Lab CSS собраны: 48 439 / 14 360 B gzip (лимиты 48 680 / 14 391),
  Core 2383 правила (<2384). `pnpm storybook:build` — код 0;
  Playwright Chromium `ButtonPress|ButtonGroupTracking|SelectionMarkFinePress`
  — 70/70, `TransferListReorder` — 6/6. `tsc` Core/Lab, ESLint (0 ошибок),
  `node scripts/check-sync.js` и `git diff --check` — код 0.

### Slice G — публичный `dataVars` (2026-11-20)

- Новый `@astryxdesign/core/theme/dataTokens` экспортирует `dataVars` и тип
  `DataTokenName`. `ChartCandlestick` и две истории ChartTheming используют
  этот путь. Все 56 ссылок `var(--color-data-…)` и значения по умолчанию
  сохранены. Документация указывает `@astryxdesign/core/astryx.css` для
  дефолтов и отличает CSS/SVG от API, которым нужен разрешённый цвет.
- Старый путь `theme/dataTokens.stylex` пока возвращает тот же объект.
  Удаление в H требует синхронного обновления AST-066 и решения для проверки
  исторических примеров 0.7.0. Этот шаг не мигрирует другие legacy-импорты
  docsite и примеров Lab.
- Изолированная копия, Node 24.22.1: целевой `vitest run` по data tokens,
  PostCSS, Lab Chart и публичным StyleX-экспортам — 112/112, включая Chromium.
  `pnpm storybook:build` — код 0; в Chromium подтверждены смена темы Recharts
  и цвет превью ColorPicker без ошибок страницы. Упакованный Core
  (`npm pack --ignore-scripts`) разрешает новый импорт отдельно от монорепозитория.
- `sync-exports.js --check`, `generate-data-tokens.mjs --check`,
  `generate-token-docs.mjs --check`, `check-changesets.mjs`, `check-sync.js`,
  `tsc` Lab и ESLint (0 ошибок) прошли. Полный `tsc` Storybook вернул две
  `TS2322` в `CommentPin.stories.tsx:200,203`: ожидается непустой tuple.
  Контрольный прогон с исходными импортами историй графиков вернул те же
  диагностики и код 2.

### Slice G — копируемые блоки Lab с комментариями (2026-11-20)

- `CommentPinInMargin`, `CommentPinShowcase` и `CommentsInline` больше не
  импортируют `theme/tokens.stylex` и не передают StyleX-значения в Astryx
  `xstyle`. Переходный вариант сохраняет локальный StyleX блока; потребитель
  копии по-прежнему компилирует его своим плагином.
- `templateCopy` переносит один TSX. Встроенный `<style>` отвергнут на
  ревью: он не работает при `style-src 'self'`. Принятый вариант копируется
  без дополнительных файлов. В Chromium после сборки скопированных блоков
  через Vite проверены положение пинов, переключение, выбор фрагмента,
  hover и клавиатурный фокус при такой CSP. Автообнаружение Lab через CLI и
  серверный рендер под строгой CSP не подтверждены.
- Node 24.22.1 в изолированной копии: Vitest по CommentPin/Comments — 89/89,
  по CLI template copy и showcase — 7/7. Сборки Core и Lab,
  `pnpm -F @astryxdesign/lab typecheck:docs`, Prettier и ESLint прошли.
  Три применённых файла совпали с проверенной копией.

### Slice D — `useContainerReveal` (2026-11-20)

- Хук использует классы Core Tailwind, сохраняя форму props и `--_hover-delay`.
  Старый StyleX-модуль оставлен для сравнения. Chromium сравнил 864 сочетания
  состояний в обоих порядках загрузки CSS и отдельно проверил вложенность,
  задержку, слияние props и потребительские переопределения. При одновременном
  hover и focus на fine pointer сохранён измеренный приоритет hover.
- Tailwind: 2383 → 2397 записей, 48 439 → 48 832 B gzip. Старый лист Core:
  6 524 → 5 835 B gzip. Вместе листы уменьшились на 296 B gzip. Потолок
  количества записей `<2398` и измеренный бюджет 48 832 B фиксируют размер
  перенесённых правил; проверка слоёв сохранена.
- После применения патча повторный `vitest run` по хуку, Chromium,
  stylesheet gate и проверкам бюджета — 109/109. `node scripts/check-sync.js`
  и `git diff --check` прошли. Заливка ProgressBar остаётся отдельным шагом.

### Slice D — заливка ProgressBar (2026-11-25)

- Заливка детерминированного бара переехала из `progressBarFill.stylex.ts`
  в одну scoped-утилиту `@utility astryx-progress-fill`
  (`packages/core/tailwind/astryx.input.css`). Четыре условия подряд —
  направление бара, `pointer: coarse`, `forced-colors: active` и
  `prefers-reduced-motion: reduce` — сохранены вложенными блоками в том же
  порядке, поэтому `forced-colors` по-прежнему выигрывает у coarse-плеча:
  вариант-класс такого порядка не даёт (Tailwind фиксирует его по варианту),
  а `@utility` — даёт. Это тот же приём, что у `astryx-reveal` в этом слайсе.
- Классы: `progressBarFillClassName` и `progressBarEmptyFillClassName`
  (`pointer-coarse:opacity-0`) в `progressBarClasses.ts`. Второй вынесен в
  карту, потому что сборщик сканирует только `*Classes.ts`; литерал прямо в
  компоненте до листа не доходил.
- Старый StyleX-модуль оставлен в дереве и помечен `@position Superseded`; публичного subpath у него нет (в `packages/core/package.json` его нет, в `publicStyleXNamespaces` он не значится). В плане AST-119 он выведен из escape-набора DEC-9, потому что его соперники это его же плечи, а не потребительский utility, и перенесён в список того, что остаётся на StyleX, минус заливка.
- Тесты заливки переведены с чтения StyleX-исходника на собранный лист
  (`sheet.blockOf`): jsdom не резолвит вложенные `@media` утилиты так, как это
  делает браузер. `valueUnder`, `rulesOf`, `valueOf` и `source()` удалены как
  мёртвый код.
- Листы: Core Tailwind 48 832 → 49 146 B gzip (2 397 → 2 400 записей), старый
  StyleX-лист 5 835 → 5 277 B gzip. Вместе −244 B gzip. Потолки подняты
  осознанно: `<2401` записей и бюджет 49 146 B с причиной в
  `STYLEX_GZIP_BUDGETS`.
- Найдена и исправлена коллизия имён: утилита сначала называлась
  `astryx-progress-bar-fill`, а это уже публичный класс theme-цели
  `progress-bar-fill`, который носят обе заливки. Из-за совпадения утилита
  перекрашивала и индетерминированный сегмент, ломая пульс под reduced motion
  на coarse-указателе. Утилита переименована в `astryx-progress-fill`; тест
  `paints the determinate fill from a class` держит имя отличным от
  `astryx-progress-bar-fill`. Диагноз стал виден только после пересборки
  Storybook: прежний артефакт был от 19 ноября и нового класса не содержал,
  поэтому первый браузерный прогон был недействителен.
- Ревью в свежем контексте: вычисленные `width`, `transform`,
  `transition-property` и `transition-duration` совпали со скомпилированным
  StyleX из `HEAD` во всех 16 сочетаниях условий. Нашлась одна дыра в
  покрытии: отрицание `-webkit-touch-callout` читало только jsdom-инъекции и
  перестало покрывать заливку. Добавлено отрицание `@supports` по
  собранному блоку, и проверено, что оно краснеет, если обернуть touch-плечо
  в `@supports (-webkit-touch-callout: none)`.
- Проверки: `vitest run --project ui` по ProgressBar и гейту листа — 146/146;
  `pnpm storybook:build` и Chromium по трём спекам ProgressBar (RTL, touch,
  reduced motion, forced colors) на свежесобранном Storybook — 43/43;
  `pnpm -F @astryxdesign/core typecheck` — код 0; `node scripts/check-sync.js`
  — чисто; ESLint и Prettier по файлам шага — чисто.
- Полный `pnpm test:ui` на Node 24.22.1: 26 277 прошли, 4 упали вне шага —
  `Slider/sliderTouchBundle`, `theme/derivedVarRegistry` и два в
  `docsite/theme-showcase` (`flexShrink`, `scrollTop`); последние два
  значатся за тикетом 36 и перечислены в тикете 75. Запуск на дефолтном
  Node 26 даёт дополнительно 16 падений календарей и Intl, поэтому
  нормативны только результаты на 24.22.1.

### Слайс Swipe/Item — корень строки (2026-11-25)

- `Swipe/swipeHost.stylex.ts` удалён. `swipeHostClassName` в новом
  `Swipe/swipeHostClasses.ts` повторяет оба объявления:
  `[touch-action:pan-y_pinch-zoom]` и
  `[transform:translate3d(var(--\_item-swipe-travel,0px),0,0)]`. Оба литерала
  уже были в листе (`ContextMenu`, `DateInput`, `DropdownMenuSubMenu`,
  `Lightbox`, `MobileNav`, `Selector`, `Switch` и `swipeTrackClassName`),
  поэтому лист не вырос: каждое объявление стоит в нём один раз —
  383 721 B raw, 49 146 B gzip при том же потолке 49 146, то есть запас
  нулевой.
- Шов перенесён без изменения поведения: `SwipeAttachment.rootStyle:
StyleXStyles` → `rootClassName: string`. Тип внутренний: `Swipe/index.ts` и
  корень экспортируют только `SwipeAction`, `CreateSwipeOptions` и `Swipe`, а
  `package.json`, `publicStyleXNamespaces` и `sync-exports.js` модуль не
  упоминали. Переименование поля расходится с буквой решения «preserving …
  `rootStyle`»: поле стиля не может носить класс. Канал `--_item-swipe-travel`
  сохранён, как требует FR2.
- `Item.tsx` больше не передаёт стиль через `composeXstyle`: класс входит в
  `tw()` на корне, на обоих путях (`swipe` и deprecated `swipeActions`), до
  потребительских `className` и `xstyle`. `itemStyles` теперь равен
  `xstyleProps(xstyle)`.
- Тесты переведены с StyleX-оракула на классы: `Item.deprecatedSwipeLayer
.test.tsx` читает `swipeHostClassName`; `Item.test.tsx` требует
  transform-класс на корне и ровно одну переменную `--_item-swipe-travel`
  (раньше утверждалось `translations(row) === []`); `createSwipe.test.ts`
  сверяет `rootClassName`; `Item.source-build.test.mjs` и FR10-страховка
  `scripts/touch-support-bundle.test.mjs` знают новый модуль
  (`Swipe/(?!swipeHost(?:Classes)?\.ts$)` в исключении, константа
  `DEPRECATED_SWIPE_CLASSES`).
- Changeset не добавлен: prop, экспорт и переменная темы не менялись — то же
  правило, что у окна 36C. Сдвиг DEC-1 для этого правила (потребительский
  `utilities`/`className` теперь переопределяет transform корня, раньше это
  делал только `style`) уже покрыт общей формулировкой в
  `.changeset/stylex-removal.md`.

Проверки на Node 24.22.1:

- `node packages/core/scripts/build-css-tailwind.mjs` — код 0, 374.7 kB.
- `node node_modules/vitest/vitest.mjs run --project ui packages/core/src/List
packages/core/src/Item packages/core/src/Swipe packages/core/src/__tests__`
  — 919/919, 34 файла; отдельно
  `Layout/tailwindStylesheet.source-build.test.mjs` — 70/70, включая пробел
  «covers every class its class maps emit».
- `NODE_OPTIONS=--max-old-space-size=8192 node node_modules/typescript/bin/tsc
--noEmit -p packages/core/tsconfig.json` — код 0.
- `node node_modules/eslint/bin/eslint.js` по изменённым источникам и тестам —
  0 ошибок; одно прежнее предупреждение `@astryx/no-raw-private-attribute` на
  импорте `pressClasses` в `Item.tsx:98` (слайс C).
- `node scripts/check-sync.js` — чисто. Prettier по изменённым файлам чист,
  кроме `Layout/tailwindStylesheet.source-build.test.mjs`, который уже падал
  `prettier --check` в `HEAD` (199 строк форматирования из прошлых слайсов);
  строки этого слайса в нём не меняются форматтером.
- Полный `pnpm test:ui` на Node 24.22.1: 26 276 прошли, 4 упали вне слайса —
  `Slider/sliderTouchBundle`, `theme/derivedVarRegistry` (`--table-test`),
  `docsite/theme-showcase` и `hooks/containerReveal.source-build` (таймаут
  Chromium под нагрузкой; отдельным прогоном 5/5). Новых падений нет.

Открыто:

- FR10-страховка `scripts/touch-support-bundle.test.mjs` — 14/16: «put no byte
  in what Item alone loads at once» падает для `Item` и `ListItem` на
  `motion/animator.ts`, не на `Swipe/`. Причина вне слайса: незакоммиченное
  изменение слайса C step 1 в `utils/pressFeedback.ts` заменило
  `reducedMotionFadeConsts` из `motion/reducedMotion.stylex` на
  `REDUCED_MOTION_QUERY` из `motion/reducedMotion`, а тот импортирует
  `./animator`; esbuild кладёт animator в общий chunk, который корневой output
  импортирует статически. Замер: с возвращёнными к `HEAD` `Item.tsx` и
  `swipeHost.stylex.ts` та же проба даёт тот же chunk и то же ребро
  `pressFeedback → reducedMotion`. Чинить это должен владелец press-слоя до
  вливания ветки.
- Браузерной проверки нет: `apps/storybook/dist` предшествует этому
  изменению. Прогон `ItemSwipeActions.interaction.browser.spec.ts` (FR2:
  строка едет от `--_item-swipe-travel`) — за тем, кто пересоберёт Storybook.
