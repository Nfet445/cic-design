# remaining consumer docs that still mention StyleX

Status: ready-for-agent
Blocked by: 36
Wave: 9
Ticket: 76
Parent: `00-epic-stylex-to-tailwind-4`

## What

Ticket 32 rewrote the four styling guides a consumer reads. Every other page
under `packages/cli/assets/docs` that still mentions StyleX stayed out of it,
because those pages belong to other tickets or are generated. This ticket
finishes the sweep once ticket 36 has removed `@stylexjs` from the repository,
so the prose describes what the package actually ships.

Criterion, measured 2026-11-27 at `f97c6413d`: `grep -ri stylex
packages/cli/assets/docs` hits 84 lines in 39 files. Ticket 32 owns 13 of them
(four guides) and this ticket owns the rest.

## Files

Pages that teach StyleX as the way to build (rewrite, do not just delete):

- `packages/cli/assets/docs/color.doc.mjs` — section "Use color tokens in
  StyleX", `tokens.stylex`, `stylex.create`
- `packages/cli/assets/docs/elevation.doc.mjs` — `shadowVars` from
  `tokens.stylex`, `stylex.create`
- `packages/cli/assets/docs/motion.doc.mjs` — `durationVars`/`easeVars`,
  `stylex.create`
- `packages/cli/assets/docs/spacing.doc.mjs` — "spacing tokens in StyleX",
  `stylex.create`
- `packages/cli/assets/docs/getting-started.doc.mjs` — installing
  `@stylexjs/stylex`, "Customize with StyleX", `stylex.create`, the
  `example-nextjs-stylex` template
- `packages/cli/assets/docs/tree/styling-advanced.doc.mjs` — `stylex.create`,
  "Use xstyle with stylex.create"
- `packages/cli/assets/docs/tree/template-styles.doc.mjs` — `tokens.stylex`,
  `stylex.create`
- `packages/cli/assets/docs/principles.doc.mjs` — "StyleX or Tailwind … both
  are first-class", `stylex.create()`; its `.dense` and `.zh` projections
  repeat the sentence, so all three move together
- `packages/cli/assets/docs/is-my-code-good.doc.mjs` and
  `packages/cli/assets/docs/tree/template-grading-rubric.doc.mjs` — the rubric
  still counts `stylex.create`/`stylex.props` as the custom-styling mechanism

Pages that mention StyleX in passing (check each, usually one sentence):

- `author-a-theme.doc.mjs`, `shadcn-compatibility.doc.draft.mjs`,
  `tree/non-css-processing.doc.mjs`
- `tree/render-pages.doc.mjs`, `tree/share-a-page.doc.mjs` — what a rendered
  page and the CLI runtime carry (ticket 34's pipeline; verify against it)
- `tree/styling-libraries.doc.mjs`, `tree/styling.doc.mjs` — index and
  namespace metadata carrying the keyword
- `tree/tokens-usage.doc.dense.mjs`, `tree/tokens-usage.doc.zh.mjs` — stale
  prose overlays over the generated `tree/tokens-usage.doc.mjs`; they still
  point at a "Usage in StyleX" section the base page no longer has

Generated, fixed through the generator and not by hand:

- `tree/tokens-{border,color,data,duration,ease,focus,font-weight,radius,shadow,size,spacing,syntax,text-size,type-scale,typography}.doc.mjs`
  — the header names `dataTokens.stylex.ts` as a source file; the header
  template lives in `scripts/generate-token-docs.mjs` (about lines 364–375 and
  403–412), npm scripts `generate:token-docs` / `check:token-docs`

## Done when

- `grep -ri stylex packages/cli/assets/docs` returns only the allowed `xstyle`
  escape hatch and deprecation sentences, plus the deprecation note ticket 35
  puts in the API reference.
- No page shows `stylex.create`, `stylex.props`, `import * as stylex`, a
  `tokens.stylex` import, or StyleX compiler setup.
- `pnpm generate:token-docs && pnpm check:token-docs` is clean, and the
  generated headers name the files that exist after ticket 36.
- `pnpm exec vitest run packages/cli` passes.
- A docs exporter's page (`styling-overview`, `getting-started`, `principles`,
  `color`, `spacing`, `motion`, `elevation`, `template-styles`) reads
  correctly through `astryx docs <topic> --dense`.

## Verification

- `grep -ri stylex packages/cli/assets/docs`
- `pnpm exec vitest run packages/cli`
- `astryx docs getting-started --dense` and `astryx docs color --dense`

## Notes

- Follow the ticket rules in `.scratch/tailwind-migration/README.md`.
- Do not hand-edit an AUTO-GENERATED page: change the generator, then run it.
- Historical mentions (a changelog entry, a migration note) may stay when they
  describe the past; they must say so, not present StyleX as a current option.
- The manual Windows High Contrast check does not apply to prose pages.
