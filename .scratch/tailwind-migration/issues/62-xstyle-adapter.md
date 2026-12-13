# point xstyle at the Tailwind adapter

Status: done — revised criteria met; full suite has known failures outside ticket 62.
Blocked by: 61
Wave: 9
Ticket: 62
Parent: `00-epic-stylex-to-tailwind-4`

## What

`xstyle` must keep working. AST-119 is a draft, and OQ3 remains open. In the normal cascade, an unlayered rule beats a layered rule, but a class string alone guarantees neither its layer nor absolute priority. Today the prop is a `StyleXStyles` value passed to `stylex.props`.

Retarget it at a Tailwind-shaped adapter: the prop accepts a class string or a style object, and its value reaches the element after the component's classes and before `style`. `mergeProps` already accepts both shapes, so most of this stage is deleting the `stylex.props` passthrough and typing the prop.

## Files

- `packages/core/src/utils/mergeProps.ts`
- every `BaseProps`/`xstyle` declaration under `packages/core/src` (measured: 258 files mention `xstyle`)
- `packages/core/src/__tests__/classNameAssertions.ts`

## Done when

- Original requirement (superseded by the delegated choice below; not met): No `stylex.props` call remains in `packages/core/src`, `packages/lab/src`, `packages/charts/src` or `packages/richtext/src`.
- Delegated choice, 2026-11-19 — revised criterion: No component-level `stylex.props` calls in production code under those four `src` directories. Official `stylex.props` calls are permitted only in the centralized compatibility bridge at `packages/core/src/utils/xstyle.ts`. Tests may retain direct calls as an independent legacy oracle. Do not bypass this restriction using an alias or `styleq`.
- A consumer `xstyle={{'--x': 'red'}}` and a consumer `xstyle="some-class"` both land on the element after the component's classes.
- A new `packages/core/src/__tests__/xstyleContract.test.ts` pins the merge order and the unlayered rule.

## Verification

- `pnpm exec vitest run packages/core/src packages/lab/src packages/charts/src packages/richtext/src`
- `pnpm -F @astryxdesign/core typecheck`

## Closure — 2026-11-19

The revised criteria are met. The original zero-call requirement remains unmet
and is superseded by the delegated compatibility-bridge decision. A grep of the
four `src` directories on 2026-11-19 found the only production `stylex.props`
call at `packages/core/src/utils/xstyle.ts:89`; the other occurrences are
comments. Direct calls in tests remain an independent legacy oracle.

The contract test covers a string `xstyle` and an object with a CSS variable.
The consumer class follows component classes, including in the fixed BaseTable.
TableRow, TableCell and TableHeaderCell accept the new forms; TableRow's public
type was extended to `AstryxXStyle`, with the breaking risk for consumers using
`.map()` documented in `.changeset/xstyle-adapter.md`. ClickableCard and
SelectableCard composition is fixed with red-green tests. Public JSDoc and
styling docs document the priority of legacy tuples and the `[sheet, [object]]`
form.

Verification on the final snapshot, manifest SHA-256
`3616f52e1df614e2d1c439a937066b911f51f1b9918826e0914fde3a3f5cae19`:

- Related ClickableCard, SelectableCard, Table, `xstyleContract.test.tsx` and
  `xstyle.test.ts` tests: 56 files, 1,038 tests, exit 0.
- Sharded Core typecheck and docs typecheck: exit 0.
- The full four-package UI suite: 26,168 passed, 4 failed, 2 skipped. Tour
  passed on rerun. Postinstall belongs to separate unfinished work under the
  `core-postinstall-symlink` changeset; its test and script were modified outside
  ticket 62.
- Selector's `announces the empty state when a load finishes with no options`
  and Tokenizer's `settles a rejecting source to no results without an unhandled
rejection (FR20)` failed consistently: 3/3 reruns each and also under the
  normal invocation without `maxWorkers=1`. The mechanism is `useAnnounce`
  combining announcements in one rAF frame. `useAnnounce.ts`, both test files
  and Tour do not differ from HEAD. Replacing the only files affected by ticket
  62 in these paths, `Selector.tsx` and `Tokenizer.tsx`, with their HEAD
  versions reproduced both failures identically. Treat these as known
  environment/test limitations unrelated to ticket 62; recommend a separate
  task for deterministic announcement tests.
- Browser guard: 18 browser checks and 6 data-token tests passed on a checked
  copy before the last edits. On the final snapshot, nested setup was blocked
  by the ban on running pnpm in the isolated environment, exit 1; the guard
  itself did not run. The copy used a temporary `127.0.0.1` bind, the file was
  restored, and the snapshot was compared. The guard remains a CI check.

Neither the full suite nor the final-snapshot browser guard is green. The
following blocker and verification notes describe the earlier state, not this
closure.

## Current blocker

Work is in progress; review and final verification remain open. The tracker
status remains `ready-for-human` because `in-progress` is not one of the
repository's canonical triage labels.

The delegated choice of 2026-11-19 permits the official `stylex.props`
compatibility bridge described above; the original zero-call requirement remains
unmet. Component-level production calls outside the bridge have been checked and
are absent under the revised criterion. Direct calls in tests remain allowed.
CSS variable typing passed typecheck.

The reproducible cases of an inline object clearing a prior value with
`undefined` are fixed, and legacy StyleX continues to work. Dynamic legacy
StyleX tuples and consumer lists remain structurally ambiguous at runtime. The
legacy interpretation takes priority, as documented in public JSDoc and styling
docs. To explicitly supply an object in a consumer list, nest it as
`[sheet, [object]]`.

`TableRow` now accepts `AstryxXStyle`; the breaking type change for consumers
using `.map()` is described in the changeset. Table and cards have been fixed.

Verification evidence is limited to the snapshots and runs stated here:

- The final UI suite on the earlier snapshot reported 26,168 passed, 4 failed,
  and 2 skipped. Postinstall and Tour passed when rerun as complete files.
  Selector and Tokenizer repeated their failures; Tokenizer also reproduced on
  an earlier snapshot. The cause of the Selector failure is not established.
- On the previous snapshot, the browser guard passed 18 assertions, but exited
  1 because its nested setup invoked forbidden `pnpm`. The run used a temporary
  loopback bind in a copy.
- Typecheck and docs checks passed. After the Table fix, 946 Table tests and 25
  xstyle tests passed on an isolated copy. The card patch passed 81 tests on
  identical files before integration.
- On snapshot SHA `3616f52e1df614e2d1c439a937066b911f51f1b9918826e0914fde3a3f5cae19`,
  the combined Table, both cards, and xstyle run passed: 56 files, 1,038 tests.
  Sharded typecheck and docs typecheck both exited 0. After the runs, the main
  checkout and the copy matched for tracked and untracked files, excluding
  `.deja` and ignored files.

A browser check of a real `Button` showed that class and inline styles applied
correctly under the conditions tested, and that an unlayered consumer rule beat
a layered rule. A class alone does not guarantee an unlayered rule, and this
check does not establish absolute priority. Neither the full suite nor the guard
has passed; the ticket remains open.

## Comments — window 62b

Started from `/tmp/win-wt62b.md` on `ticket/62b-xstyle`. `poc/tailwind-layout-primitives` was already
an ancestor (its tip is this branch's base, `1cc2816b7`), so there was nothing to merge.

Measured over the window's own directories (forms, choice inputs, dates, slider/stepper, search
surfaces): `grep -rn "stylex.props(xstyle)"` went from **22 to 0**. Eight commits, one per component
or family:

- `refactor(field)` — `Field`, `FieldLabel`, `PanelSearchInput`, `FieldStatus`, `InputGroup`,
  `InputGroupText`, `FormLayout`. The `stylex` import left all seven.
- `refactor(typeahead)` — `BaseTypeahead` held `stylex.props(inputXStyle, xstyle)`, so it now keeps
  `stylex.props(inputXStyle)` in the component slot and passes `xstyleProps(xstyle).className` after
  its own classes with `{...xstyleProps(xstyle).style, ...style}` last; `TypeaheadItem` is a straight
  swap.
- `refactor(command-palette)` — five parts plus `CommandPaletteItem`, which keeps its pressed-alpha
  StyleX arm and moves the consumer class after its eight component classes.
- `refactor(stepper)` — `Step` (four roots) and `Stepper`, where `listXstyle = isHorizontal ? undefined : xstyle`
  means the vertical list carries the consumer override: that call went through the adapter too, or a
  vertical `xstyle="my-class"` string would have stopped working. `stylex` left `Stepper.tsx`.
- `refactor(calendar)`, `refactor(switch)`, `refactor(checkbox-input)`, `refactor(power-search)` —
  straight swaps. `PowerSearch` passes `xstyleProps(status && !isDisabled ? xstyle : undefined)`,
  because `status && !isDisabled && xstyle` yields `false` and the adapter would have read that as a
  style object.

Left alone on purpose, all of them separate props whose type this window may not change:
`controlXstyle` (20-odd sites in `TextInput`, `TextArea`, `NumberInput`, `FileInput`, `Tokenizer`,
`DateInput`/`DateTimeInput`/`TimeInput`/`DateRangeInput`/`CheckboxList`/`RadioList`/`Slider`),
`inputXStyle`, `contentXstyle`, `PanelSearchInput`'s private `fieldXstyle?: StyleXStyles`, `SelectorOption`'s
own `xstyle?: StyleXStyles` prop, and the Layer/Popover `xstyle: styles.popover` in `Selector`,
`MultiSelector`, `ComplexSelector` and `BaseTypeahead`'s menu. A BaseProps `xstyle` that still carries a
StyleX value — `TokenizerBottomSheet` passes `styles.sheetTokenDisabled` — keeps working, because
`xstyleProps` classifies a `$$css` value and hands it to `stylex.props`.

Divergence from the instruction's second shape: where the component style was non-empty the class slot is
`tw(componentClasses, xstyleProps(xstyle).className, className)`, i.e. the consumer class sits before the
consumer `className`, which is the order the window file spells out; the two are both consumer-owned and
never win against each other.

Verification: `pnpm exec vitest run` over the eleven touched directories — 69 files, 1898 tests, 2
failures (`Calendar.calendarSystems`, `PowerSearch.calendarSystems`), both the expected ICU/Chinese
calendar pair. `tsc --noEmit -p packages/core/tsconfig.json` reports only the three pre-existing
`locales/pseudo.json` module errors in `i18n` and `SideNav` tests. `prettier` and `eslint` on the
touched files: no new findings.

Left for whoever closes ticket 62: the `controlXstyle`/`contentXstyle`/`fieldXstyle` family and the
Layer `xstyle` still take `StyleXStyles`, and `packages/core/src/__tests__/xstyleContract.test.ts` is
not written yet.

## Comments — the prop is threaded, the type is not yet narrowed

`packages/core/src/utils/xstyle.ts` classifies the value once: a string is a class, an object is inline
style, and a legacy StyleX value still reaches its class through `stylex.props`. A dynamic
`stylex.create` entry arrives as a list, so `isStyleXValue` accepts a list whose any member carries `$$css`.

Every `xstyle` site now reads the adapter: `grep -rn "stylex.props(xstyle)" packages/core/src packages/lab/src`
returns nothing, from 173 sites. Three shapes needed care and are worth a reviewer's eye:
`BaseTypeahead` and `CommandPaletteItem` carried component styles next to the consumer value, so the slot
split into `stylex.props(componentStyles)` plus `xstyleProps(xstyle)` in the class and style slots; a
conditional `status && !isDisabled && xstyle` yields `false`, which reads as an object, so it passes
`xstyleProps(condition ? xstyle : undefined)`; and `Stepper`'s vertical arm forwards `xstyle` through a
variable that used to be `undefined`, which would have silently dropped a string class.

Still open, and the reason the type stays `StyleXStyles` for now:

- `packages/core/src/BaseProps.ts` declares `xstyle?: StyleXStyles`; narrowing it to
  `string | React.CSSProperties` is the change that makes the new shape public, and it must land with the
  subpath removals so one changeset describes one API change.
- Eleven nested props still take a StyleX value: `controlXstyle` (21 files), `triggerXstyle` (3),
  `sentinelXstyle` (2), and `inputXStyle`, `fieldXstyle`, `contentXstyle`, `containerXstyle`,
  `layerXstyle` one each. Each becomes `AstryxXStyle` and each call site passes it through `xstyleProps`.
- `packages/core/src/utils/focusOutline.stylex.ts` and `utils/interactionOverlay.stylex.ts` still export
  StyleX values that callers compose, so those two modules leave with ticket 61.

## Comments — closed

Historical note: this section does not describe the current task status. The task
remains open, and the number of bridge calls is not an acceptance criterion.

`xstyle` now takes `AstryxXStyle = string | React.CSSProperties | StyleXStyles | list`,
`BaseProps.xstyle` is narrowed to it, and every component reads it through
`xstyleProps`. A list resolves left to right; every StyleX value in it resolves in
ONE `stylex.props` call, because two resolutions of equal-specificity classes leave
the winner to the sheet's order. `Item` splits its consumer slot by shape for the
same reason: a legacy StyleX value must resolve beside the row's own paint.

Known limit, carried out of this ticket: `triggerXstyle`, `inputXStyle`,
`fieldXstyle` and `contentXstyle` still take a StyleX value, because their
declarations and call sites sit in `Popover`, `DropdownMenu`, `Typeahead`,
`Selector` and `PanelSearchInput`.
