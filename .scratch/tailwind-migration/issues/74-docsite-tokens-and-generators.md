# 74 — Tokens and docsite generators

Status: done — реализовано в ветке `ticket/74-docsite-tokens` (worktree `/private/tmp/tailwind-4-tickets/wt74`), база `9f60f8af`; влито в `poc/tailwind-layout-primitives` коммитом `0685fd11f`; сборка/типы/тесты зелёные, ревью-замечание поправлено, см. «Comments — closed»
Blocked by: none
Wave: 9
Ticket: 74
Parent: `00-epic-stylex-to-tailwind-4`

## What

The docsite stops importing Core's deprecated StyleX token shim, and the
playground generator stops emitting it. This is the token half of the docsite
split out of `36-remove-stylex`; ticket 75 owns every file that also crosses
the StyleX/`xstyle` boundary, so the two tickets edit disjoint files and can
start in parallel.

In scope:

- `@astryxdesign/core/theme/tokens.stylex` imports under `apps/docsite/src`.
- `apps/docsite/scripts/generate-scope.mjs`, which emits the import and the
  `require` specifier into the generated playground scope.
- The scope assertion that names the specifier.
- The one code comment that names the path.

Out of scope:

- The historical 0.7.0 examples:
  `apps/docsite/src/__tests__/v070-blog-snippets.typecheck.tsx` and the blog
  post `apps/docsite/src/content/blog/posts/astryx-v0-7-0.md` (both import
  `dataVars` from `theme/dataTokens.stylex`). They are samples of that release
  and stay as written.
- Docsite's own StyleX: its `stylex.create` maps, Babel plugin and
  `@stylexjs/*` dependencies stay. Removing them is not part of 74 or 75.
- CLI documentation code samples under `packages/cli/assets/docs/**`; they
  stay with ticket 32 and the reserved verification ticket 81.
- Sandbox and Storybook consumers; they remain with `36-remove-stylex`.

## Measured surface (2026-11-25)

- 24 files under `apps/docsite/src` name `theme/tokens.stylex`: 21 live
  imports, one `vi.mock` path in `changelog-view.test.ts` (owned by 75), one
  assertion in `playground-scope.test.ts:213`, and one comment at
  `monacoSetup.ts:188`.
- `generate-scope.mjs:287` emits
  `import * as astryxTokens from '@astryxdesign/core/theme/tokens.stylex'`,
  and `:406` maps that specifier to `astryxTokens` in the generated scope.
- The generated scope maps `'@astryxdesign/core/theme'` to
  `{Theme: ControlledTheme, defineTheme}`. A playground user who imports a
  token group from the public entry would currently get `undefined`.

## Replacement contract

- Import the same `*Vars` objects from `@astryxdesign/core/theme`. That
  package entry re-exports `colorVars`, `spacingVars`, `radiusVars`,
  `shadowVars`, `typeScaleVars`, the defaults and their name types from
  `tokenVars`; the values are the same `var(--…)` references, so rendered
  output does not change.
- Do not substitute `@astryxdesign/core/theme/tokens` blindly: that module
  exports the `tokenVar`/`tokenVars` resolvers, not the per-family `*Vars`
  groups. A path swap there does not compile to the same value.
- A literal `var(--…)` string is equivalent where a file already writes CSS
  values by hand, and it avoids the barrel in a module that needs nothing
  else. Either form is acceptable; the compiled reference must stay identical.
- Emit the namespace import from `@astryxdesign/core/theme` and merge it into
  the existing scope entry so the controlled wrapper still wins:
  `'@astryxdesign/core/theme': {...astryxTokens, Theme: ControlledTheme, defineTheme}`.
  Remove the `tokens.stylex` import and specifier, and update the assertion in
  `playground-scope.test.ts` to the new shape.
- Update the comment at `monacoSetup.ts:188`, so a final search for the old
  path is clean.

## Files this ticket owns

- `apps/docsite/src/app/(site)/_landing/TemplatesPreview.tsx`
- `apps/docsite/src/components/component-detail/ShowcasePreview.tsx`
- `apps/docsite/src/components/docs/AnchorHeading.tsx`
- `apps/docsite/src/components/proseLink.ts`
- `apps/docsite/src/components/SharedTopNav.tsx`
- `apps/docsite/src/app/playground/monacoSetup.ts` (comment only)
- `apps/docsite/scripts/generate-scope.mjs`
- `apps/docsite/src/__tests__/playground-scope.test.ts`

The generated scope is not checked in; `pnpm -F @astryxdesign/docsite generate`
recreates it.

## Not this ticket — owned wholly by 75

The sixteen source files that need both a token import change and a
style-boundary change belong entirely to ticket 75 (never two writers in one
file). `apps/docsite/src/__tests__/changelog-view.test.ts` also goes to 75: its
token mock follows the component's new import, and its StyleX mock must gain
`props` once `ChangelogView.tsx` stops using `xstyle`. Ticket 75 applies the
same token replacement above; this ticket must not touch them:

- `apps/docsite/src/app/(site)/HomePage.tsx`
- `apps/docsite/src/app/(site)/_landing/AboutShowcase.tsx`
- `apps/docsite/src/app/(site)/_landing/BlogShowcase.tsx`
- `apps/docsite/src/app/(site)/_landing/CliPreview.tsx`
- `apps/docsite/src/app/(site)/_landing/ComponentsPreview.tsx`
- `apps/docsite/src/app/(site)/_landing/DiscoverShowcase.tsx`
- `apps/docsite/src/app/(site)/_landing/FeaturesShowcase.tsx`
- `apps/docsite/src/app/(site)/_landing/ThemesPreview.tsx`
- `apps/docsite/src/components/blog/BlogArticle.tsx`
- `apps/docsite/src/components/blog/BlogIndex.tsx`
- `apps/docsite/src/components/ChangelogView.tsx`
- `apps/docsite/src/components/component-detail/ComponentDetailClient.tsx`
- `apps/docsite/src/components/docs/DocPageLayout.tsx`
- `apps/docsite/src/components/docs/PackageStubPage.tsx`
- `apps/docsite/src/components/ThemeShowcaseTile.tsx`
- `apps/docsite/src/templateDemoContent/demoContent.tsx`

## Done when

- Every file owned here imports no `@astryxdesign/core/theme/tokens.stylex`.
- Regeneration emits no `tokens.stylex` import or specifier, and the public
  theme entry in the generated scope exposes the token groups next to the
  controlled `Theme`.
- In the files owned here, `grep -rn -i 'tokens\.stylex' apps/docsite/src apps/docsite/scripts`
  finds nothing. Repo-wide, the search is a joint gate with 75 and, once both
  land, matches only the two historical `dataTokens.stylex` lines:
  `v070-blog-snippets.typecheck.tsx:41` and
  `content/blog/posts/astryx-v0-7-0.md:459`. The search must be
  case-insensitive: both spell `Tokens` with a capital T.
- Rendering is unchanged: converted maps still emit the same `var(--…)`
  references.

## Verification

Node 24.22.1 (`.nvmrc`); build the workspace first in a fresh worktree
(`pnpm build`), because `generate` imports Core's compiled theme entry.

- `pnpm -F @astryxdesign/docsite generate`
- `pnpm -F @astryxdesign/docsite typecheck`
- `pnpm -F @astryxdesign/docsite exec vitest run src/__tests__/playground-scope.test.ts`
- `pnpm -F @astryxdesign/docsite build`
- `git diff --check`

## Notes

- The docsite runs a custom Next.js; read `apps/docsite/AGENTS.md` before
  editing code.
- Ticket rules: `.scratch/tailwind-migration/README.md`.
- Per the approved split, downstream numbers are reserved: 80 — final
  compatibility removal (the work now carried by `36-remove-stylex`), 81 —
  re-verification of tickets 62 and 63.

## Comments — closed

Реализация: импорты `tokens.stylex` убраны у всех восьми файлов владения; ссылки на токены
заменены литералами `var(--…)` (тот же скомпилированный код), `monacoSetup.ts` обновлён под
публичный вход `theme/tokens`; `generate-scope.mjs` публикует группы токенов через
`@astryxdesign/core/theme` и переопределяет `Theme` на `ControlledTheme`; `playground-scope.test.ts`
ассертит новую форму.

Проверено (Node 24.22.1):

- `pnpm -F @astryxdesign/docsite build` — exit 0, 0 ошибок StyleX-резолва;
- `pnpm -F @astryxdesign/docsite exec vitest run src/__tests__/playground-scope.test.ts` — 20/20;
- `pnpm -F @astryxdesign/docsite exec tsc --noEmit` — exit 0;
- `pnpm -F @astryxdesign/docsite exec vitest run src/__tests__/prose-link.test.ts` — 5/5;
- `git diff --check 9f60f8af` — чисто.

Ревью (Standards/Spec): Spec — 0 замечаний. Standards — одно замечание: комментарий в
`monacoSetup.ts` называл `theme/tokens` примером плоского файла, который «обслуживает превью»,
хотя раннер резолвит только `@astryxdesign/core/theme`; пример убран из комментария (поправлено).

Особенность: компилятор StyleX требует, чтобы токен-группы внутри `stylex.create` импортировались
из модуля `.stylex.ts` — публичный вход `theme/tokens` вызывает `Could not resolve the path to the
imported file`. Тикет явно разрешает эквивалент: «compiled reference must stay identical» — выбрана
литеральная форма `var(--…)`.

Совместный гейт с 75: вне `src/generated` поиск `grep -rn -i 'tokens\.stylex' apps/docsite/src apps/docsite/scripts`
даёт только исторические строки. Остаточные совпадения в сгенерированном `docsRegistry.ts` происходят
из примеров `packages/cli/assets/docs/**/*.doc.mjs` — вне объёма владения этого сплита (см. тикет 75,
Comments — closed).
