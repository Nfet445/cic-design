# Tailwind migration: ticket rules

The umbrella is `issues/00-epic-stylex-to-tailwind-4.md`; it lists the 36
children and their progress. The rules below apply to every child.

These rules are decisions, not suggestions. A ticket that breaks one is not
ready for review, and a pull request that breaks one is not merged.

## Unit of work

- A ticket is a **set of files**, not a component. Where a family record and a
  ticket disagree about a component, the file decides: a field styled in
  `Selector/` belongs to the forms ticket, the popup it opens belongs to the
  overlay ticket.
- A ticket may change at most about 10 `stylex.create` calls and 300 lines. A
  heavier member (`Table`, `Chat`, `Layout`, `DropdownMenu`, `DateInput`) is
  split inside its wave, with `Blocked by:` where the halves really depend.
- No component migrates before a current family record names it. `Table` waits
  for `family:data-tables` (ticket 26).

## One ticket, one worker, one pull request

- One ticket, one subagent (`worker`), one branch, one pull request, one
  changeset. Never two writers in one working tree.
- A slice closes with a commit before the next slice starts. A tree that
  carries several slices' uncommitted files makes the next baseline, review
  snapshot and commit non-isolatable; commit the slice as soon as its checks
  pass, even while the ticket itself stays open.
- Parallel work is allowed only when the tickets touch disjoint files, and even
  then each writer gets its own worktree.
- Wave order is the map's order. A ticket starts only when everything in its
  `Blocked by:` line is `done`.

## Base on a dirty tree

A parallel worker needs a worktree, but the branch's HEAD can lag the working
tree that actually builds (uncommitted migration work). Base the worktree on a
snapshot commit of the tree: HEAD, the index and the files stay untouched.

```sh
export GIT_INDEX_FILE="/tmp/ticket-snapshot-index.$$"
git read-tree HEAD
git add -A
snap=$(git commit-tree "$(git write-tree)" -p HEAD -m "snapshot: working tree")
git worktree add "/tmp/ticket-<n>-wt" -b "ticket/<n>-<slug>" "$snap"
rm "$GIT_INDEX_FILE"
```

Run it only while no other writer is active in the tree: `git add -A` records
whatever is there at that moment. A worktree from the built-in agent isolation
bases on the default branch, not on this snapshot.

Before running tests in a new worktree, run `pnpm install --frozen-lockfile`
inside it and pass `CI=true` when invoking `pnpm` or `vitest` from a
non-interactive shell — otherwise `vitest.global-setup.node.mjs` triggers
`ensureCoreBuiltForRun()`, which calls `pnpm -F @astryxdesign/core build` and
aborts on pnpm's dependency confirmation without a TTY.

## Definition of done

A ticket is done when all five exist:

1. `*Classes.ts` class maps, with every class literal in the map and no literal
   left in the component;
2. coverage of those classes in the package's stylesheet test, and the sheet
   inside the size gate;
3. the family's tests assert classes and variables, not declarations that jsdom
   cannot evaluate. A test that reads `getComputedStyle`, walks
   `document.styleSheets` or matches StyleX debug class names only ever passed
   because StyleX injected a real sheet at runtime. jsdom cannot parse the built
   Tailwind sheet at all — importing `packages/core/dist/astryx-tailwind.css`
   throws `Could not parse CSS stylesheet` and then `RangeError: Maximum call
stack size exceeded` inside `@acemir/cssom` on nested rules — so no component
   change can revive such an assertion. Assert the class set through
   `packages/core/src/__tests__/classNameAssertions.ts` instead, and say in the
   ticket which assertions moved and why;
4. a browser check page for the family, with the values it shows recorded in
   the pull request. When the check runs against the docsite, make it a spec
   under `apps/docsite/e2e/` and run `pnpm test:docsite-browser`; the suite
   starts the production server itself, and the spec keeps the check after the
   ticket closes;
5. a changeset (`component`, patch) and the ticket updated to `done`.

The manual Windows High Contrast check is part of the checklist whenever the
component draws a border, an outline or a focus ring. There is no browser
emulation for it in this repository, so the check is manual and its result is
written into the ticket.

## Gates

- **Size:** the package's Tailwind sheet gzip may not exceed `1.15 ×` its
  StyleX baseline at `f35022021`. Raw bytes are reported, never gated. The
  constant lives in each package's stylesheet test and changes only through a
  ticket that says why.
- **Layers:** the sheet registers `@layer reset, astryx-base, astryx-theme;`
  first, then the consumer slots. Tailwind's `@layer properties;` statement is
  removed by the build; a statement that survives breaks the contract.
- **Overrides:** `xstyle`, `className` and `style` stay unlayered and merge
  last, so a consumer rule still wins. A state that has to beat a base class
  from another map uses a variant with its own specificity (`aria-pressed:`),
  never class order in a shared layer.
- **Compiled text:** every class is a literal in a `*Classes.ts` file. A class
  assembled by interpolation reaches the DOM with no rule behind it, and the
  stylesheet test is what catches it.

- An arbitrary value that calls `calc()` loses the underscores of any variable it reads: Tailwind
  normalises the expression and prints `var(-- table-row-glide-offset,0px)`, which is invalid CSS and
  silently does nothing. The same name survives in a plain property form
  (`[bottom:var(--_table-row-glide-offset,0px)]`) and in a utility form
  (`-mb-[var(--_table-row-divider-width,0px)]` emits
  `margin-bottom: calc(var(--…) * -1)`). When a rule needs the negated value, publish the negation as
  its own property from script (`--_table-row-glide-bottom`) instead of writing `calc(-1 * var(…))`.
- Text in a `.ts`/`.tsx` module that is not named `*Classes.ts` never reaches the sheet: the build's
  `@source` glob is `../src/**/*Classes.ts`. A class map placed beside its logic compiles to nothing,
  and the sheet test catches it as a missing rule.

## Traps that cost a window each

- An inset focus ring is a value, not a second utility. The shared ring reads
  `var(--focus-outline-offset)`, so set that variable on the element instead of
  adding a second `outline-offset` class that would tie at (0,2,0) and settle by
  sheet order.
- A utility whose value is a `var()` with a fallback writes no rule; use the
  property form. `overflow-x-[var(--x,clip)]` produced zero rules across four
  builds, one of them cache-free, while `[overflow-x:var(--x,clip)]` emitted
  both classes and turned the sheet test green.
- A deprecated `.stylex.ts` shim that re-exports a class map under its old name
  is not a source for that name. `swizzle` read the shim's subpath and turned
  `import {iconBoxClassName} from '../Icon/iconBoxClasses'` into
  `import {iconBoxSizeStyles as iconBoxClassName} from
'@astryxdesign/core/Icon/IconSize.stylex'` — a different value under a
  misleading name. `choosePublic` now keeps a `.stylex` subpath out of an
  import whose origin is a plain module.

- `mergeProps(xds, stylexResult, classNameOrStyle, style)` takes a **class
  string** or a **style object** as its third argument, never `{className}`.
  A migrated map is a string: join it with `tw()`, and never hand it to
  `stylex.props()`, which only accepts StyleX values.
- An arbitrary value can lose to a plain utility on ordering, not on wording:
  `font-[var(--font-weight-semibold)]` prints **before** `.font-medium`, and two
  opacities or two backgrounds are ordered by the sheet. Use the stock utility
  (`font-semibold`) or move the state into a variant whose selector carries the
  specificity (`[&[aria-disabled=true]]:opacity-…`, `aria-pressed:bg-…`).
- Keyframes live in `packages/core/tailwind/astryx.input.css` as
  `@keyframes astryxX`, because the build scans class maps only. A duration
  computed from tokens is spelled out inside the arbitrary class, never
  interpolated.
- A rule that must beat the layer's own utilities — a padding `container()`
  sets, a motion arm that has to outrank another animation — stays in its own
  tiny `.stylex.ts` beside the component, with one sentence saying why. Three
  such files exist (`Card/cardBorder.stylex.ts`,
  `Dialog/dialogFullscreenSafeArea.stylex.ts`,
  `AlertDialog/alertDialogTouchMotion.stylex.ts` and `Drawer/drawerContentSafeArea.stylex.ts`).
- Every class-coverage ticket edits the same block of
  `packages/core/src/Layout/tailwindStylesheet.source-build.test.mjs`, so its
  merge always conflicts. Resolve by keeping **both** sides at the statement
  level, add the `it(` closer or `import {` opener the halves need, remove any
  extra `  });` that closes the `describe` early, and run `node --check` before
  vitest. Then set one ceiling with the measured number in the comment.
- Migrating one component trips four guards at once, and every one wants the
  class map rather than an exception: `theme/derivedVarRegistry.test.ts` (a new
  variable needs the `*.doc.mjs` `theming.vars[]`/`derived[]` entry, a
  `theme/derivedVarRegistry.ts` record and its `DIR_TO_REGISTRY_KEY` line),
  `theme/themeMotion.test.ts` (a literal `var()` must be read from the map once
  it moves), `theme/themingTargets.test.ts` (an exception that no longer applies
  is deleted, not kept) and `theme/dynamicType.test.ts` together with
  `inputFontFloor.test.ts` (repoint to the map file). Otherwise the guard fails
  **after** the merge, in whichever ticket merges next.
- A test that leans on jsdom computing a declaration from a class breaks the
  moment the class arrives: `user.click` used to reject a disabled row because
  the StyleX rule gave it `pointer-events: none`, and once
  `Item/itemDisabledClassName` became a class the click went through. Assert
  the class on the row (`classesOf(node).includes('pointer-events-none')`) and
  that the handler stayed silent, never the computed value.
- Tailwind reads class text, so an **interpolated** class never exists: a
  variant built as `` `[@media(hover:hover)]:[&:is(${SCOPE}:hover_*)]` `` compiles
  to nothing and the sheet silently omits it. Spell the whole class out; a
  shared prefix costs bytes, not correctness. The same bites the built sheet
  checks: `grep -c` for the plain selector found `0` while the escaped selector
  was there all along — grep for `clip:rect` or the declaration, not for the
  class name.
- `mergeProps` takes **at most four** arguments (`base, overrides,
classNameOrStyle, style`). A fifth argument is silently dropped along with
  `className` and `style` on the same element, and the unit tests that read a
  computed value then fail in the browser, not in jsdom. When you need both a
  props object and a class string: `mergeProps(base, extraProps, tw(a, b), style)`.
- A private attribute that a class text must name needs a doubled spelling to
  win on specificity, not on order: `[data-astryx-overlay-scope][data-astryx-overlay-scope]`
  in the ancestor variant, because one attribute ties with the hidden state's own
  utility inside `@layer astryx-base` and the sheet order then decides. The owner
  module still lives in `privateAttributes/<name>.stylex.ts`, and the class file
  carries one narrow `eslint-disable @astryx/no-raw-private-attribute` whose
  reason names the owner.
- Deleting a `*.stylex.ts` module also means deleting its `packages/core/package.json`
  export entry. A subpath whose `source` no longer exists fails
  `__tests__/publicStyleXNamespaces.test.ts` with `expected [18] to deeply equal
[20]`, and only there.
- Concurrency: three windows is the safe number. Six made every suite four
  minutes long and killed the windows at their 1800 s limit with the work
  uncommitted.

## Release and rollback

- One wave is one release. Rollback is a revert of the wave's pull request, not
  a forward fix, unless a later wave already depends on it - and then the
  reason is written in the ticket.
- Consumer surfaces (`packages/cli`, Storybook, `internal/vibe-tests`) follow
  the last core family. `packages/themes` keeps its packages and only renames
  the bridge it emits.
- The `stylex` subpaths of `@astryxdesign/core` (80 export entries) are marked
  `@deprecated` for one release, then removed in a major together with the
  StyleX build.

## Reviews

- The records owner (`cixzhang`) is a required reviewer on every wave. The
  records amend in the same pull request; there is no separate records pull
  request.
- The pull request states the writing-rubric results for every record it
  touches (`docs/contributing/spec-writing.md`, R1-R7).

## Known failures

`packages/core/src` carries 14 tests that fail on `main` too, from ICU and
Temporal behaviour on Node 26 (`Calendar`, `PowerSearch.calendarSystems`,
`Timestamp`, `postinstall`, four `utils/` calendar tests). A wave must not make
them worse and must not fix them; a change in that count is a finding.

- A utility cannot cancel an unlayered declaration. `@layer astryx-base` loses to every
  unlayered StyleX rule at any order, so a rest state that writes `outline-width: 0` to keep a
  wrapper's ring off while its child rings itself has to stay StyleX until the ring application
  itself is a class; `!important` would beat the theme instead. Ticket 53 records the cases.
- A StyleX rule that must beat a utility wins by selector, not by order: StyleX emits
  `:not(#\#)`, which outranks any plain utility inside the same layer. So an exception module
  (`Comment`/`Schedule`/`transferList` overrides in `packages/lab`) can stay StyleX and still
  win — write down the exact utility it beats, not "because it is unlayered".

## Gates that must exist, not just pass

- A check nobody runs is not a gate. Before a wave closes, name the command that
  fails when the invariant breaks, and the job that runs it:
  `node packages/<pkg>/scripts/build-css-tailwind.mjs` plus the package's
  `*TailwindStylesheet.source-build.test.mjs` (the sheet), `@astryx/no-invisible-class`
  (class text the scanner cannot read), `@astryx/no-raw-private-attribute`
  (a private attribute outside its owner), `pnpm check:migration-map` (this map
  against the ticket headers), and `node scripts/pre-commit-checks.mjs`
  (typecheck plus the tests beside the staged files).
- `.github/workflows/ci.yml` runs on a pull request whose **base** is `main`,
  `release/**` or `poc/**`. A draft pull request runs nothing until it is marked
  ready, so flip it to ready before asking for a review.
