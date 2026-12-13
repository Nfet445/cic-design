# major changeset and stylex removal notes

Status: done — release plan 0.8.0 declared; CLI node tests could not run here (pnpm blocked)
Blocked by: 62
Wave: 9
Ticket: 63
Parent: `00-epic-stylex-to-tailwind-4`

## What

Write the `breaking` changeset the removal needs, and the consumer-facing notes: which subpaths disappear, what `xstyle` now accepts, and that a consumer's own StyleX babel plugin is no longer needed for Astryx but still works for the consumer's own code.

Ship the notes where a product builder looks: `packages/cli/assets/docs/**` (the styling pages ticket 32 rewrote) and the changelog entry the changeset generates.

## Files

- `.changeset/stylex-removal.md`
- `packages/cli/assets/docs/tree/css-and-tailwind.doc.mjs`, `styling-basics.doc.mjs`
- `docs/specs/AST-119-tailwind-utility-styling/spec.md` (status and OQ1 once decided)

## Done when

- `pnpm check:changesets` accepts a `breaking` entry naming the removed subpaths and the `xstyle` narrowing.
- `pnpm check:knowledge` is aligned.
- The doc pages state the migration path for a consumer that imported a `*.stylex` subpath.

## Verification

- `pnpm check:changesets`
- `pnpm check:knowledge`
- `pnpm exec vitest run --project node packages/cli`

## Comments — 2026-11-19

The notes are written, integrated, and admitted after the release plan was
raised. On 2026-11-19 the owner delegated the release-plan decision; acting on
that delegation, the fixed group (`build`, `cli`, `core`, `richtext` and the
seven theme packages) now declares `0.8.0` in `package.json`. Every internal
pin of `@astryxdesign/{core,cli,build,richtext}` at `0.7.17` was updated in the
twelve dependent `package.json` files, and the matching nineteen `specifier`
entries in `pnpm-lock.yaml` were updated so the workspace and the lockfile
agree. No publishing was done.

- `.changeset/stylex-removal.md` is a `[breaking]` / `minor` entry for core and
  CLI. It names the five published subpaths already removed on this branch —
  `DateInput/tokens.stylex`, `Indicator/indicator.markers.stylex`,
  `NavItem/navItemStyles.stylex`, `internal/indicatorPress.stylex`,
  `internal/touchHitArea.stylex` — verified by comparing `exports` with
  `v0.7.16` and `origin/main`, and states the migration for
  `truncationTooltipStyles.content` → `truncationTooltipContentClassName`.
  The fifteen still-exported `*.stylex` subpaths are described as planned for
  removal in a subsequent breaking release, not promised in this entry; `Text/
text.stylex` is a load-bearing shim on this branch and is not in the removed
  list.
- `css-and-tailwind.doc.mjs` and `styling-basics.doc.mjs` now state the
  consumer migration path: an importer of a `*.stylex` subpath moves to the
  public classes; `xstyle` accepts a class name or an inline style object;
  a consumer's own StyleX setup keeps working.
- `docs/specs/AST-119-tailwind-utility-styling/spec.md` is untouched: it
  remains `draft` with OQ1 open, and DEC-8 still contradicts that open question.
  Updating it now would record a decision nobody made.

Verification after the plan was declared:

- `node scripts/check-changesets.mjs` — passes: 626 changesets valid, main
  declares `0.8.0` (minor plan).
- `node scripts/check-knowledge.mjs` — exit 0, with 28 temporary-status
  warnings.
- `node --check` on both doc pages — passes; both load through the normal
  `parseDoc` path.
- `node scripts/check-sync.js` — passes.
- `node scripts/release/changeset-coverage.mjs pr --base origin/main` — fails
  on pre-existing branch-wide items (a missing richtext changeset and CLI
  JSON-contract changes), not on this patch.
- `vitest run --project node packages/cli` — not run: the global setup invokes
  `pnpm`, which the isolated environment forbids.

The review also corrected two things before closure: the docs now name the
`theme/tokens.stylex` and `theme/dataTokens.stylex` token subpaths explicitly
(they publish CSS custom-property maps, not classes, and point at
`@astryxdesign/core/theme/tokens`), and the changeset ties the remaining
removal and the `xstyle` narrowing to the migration completing rather than to
an already-announced version. `Text/text.stylex` is a shim on this branch and
is not listed as removed. The contributor handle `@cixzhang` passes the gate
but still needs owner confirmation as the actual author, which is why it was
kept rather than replaced by guesswork.

Ticket 36 remains blocked by its own unfinished removal work; this ticket no
longer blocks it.
