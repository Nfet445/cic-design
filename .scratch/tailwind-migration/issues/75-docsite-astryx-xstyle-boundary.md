# 75 — Styles at the docsite/Astryx boundary

Status: ready-for-agent
Blocked by: none
Wave: 9
Ticket: 75
Parent: `00-epic-stylex-to-tailwind-4`

## What

The docsite stops handing its own StyleX values to Astryx's consumer-style
slots: `xstyle`, and the paired `controlXstyle` / `containerXstyle`. After
Astryx narrows `xstyle` to `string | React.CSSProperties` (ticket 62, enforced
in `36-remove-stylex`), every docsite call site must already speak that
contract.

This is the style half of the docsite split; ticket 74 owns the token imports
and the playground generator. The two tickets edit disjoint files: a file that
needs both changes belongs wholly to this ticket.

Out of scope:

- Docsite's own StyleX: its `stylex.create` maps, Babel plugin and
  `@stylexjs/*` dependencies stay. Converting docsite itself to classes is a
  separate ticket, not 75.
- The historical 0.7.0 examples:
  `apps/docsite/src/__tests__/v070-blog-snippets.typecheck.tsx`
  (`controlXstyle` / `containerXstyle`) and the blog post
  `apps/docsite/src/content/blog/posts/astryx-v0-7-0.md`. They are samples of
  that release and stay as written.
- The two known `theme-showcase` test failures (`flexShrink`, `scrollTop`):
  they belong to `36-remove-stylex`, not here.
- Sandbox, Storybook and the CLI templates.

## Measured surface (2026-11-25)

- 177 `xstyle=` call sites in 47 files under `apps/docsite/src`. All values
  seen are `stylex.create` sheets, arrays or conditional entries; a value that
  already is a plain `React.CSSProperties` object stays as it is.
- One of the 177 is docsite-internal, not an Astryx slot:
  `HomePage.tsx:379` passes a sheet to `HeroReelSwipeArea`, whose own
  `xstyle?: StyleXStyles` forwards it to `stylex.props` inside
  `HeroThemeReel.tsx`. That component and its prop stay; do not convert this
  one.
- 13 live `controlXstyle=` sites in 6 files; these components expose the paired
  `controlClassName` / `controlStyle` (and `containerClassName` /
  `containerStyle`). `containerXstyle` is not used live in the docsite.
- `ThemeExplorerMobileCarousel` hands a sheet to a render prop
  (`ThemeExplorerLayout.tsx`), and callers pass it to Astryx `Carousel`'s
  `xstyle` (for example `themes/page.tsx`). The internal render prop may stay
  a StyleX type; the crossing at `Carousel` is what converts.
- `apps/docsite/src/__tests__/changelog-view.test.ts` mocks
  `@stylexjs/stylex` with only `create` and `defineConsts`; the converted
  `ChangelogView.tsx:128` will call `stylex.props`, so that test belongs to
  this ticket too. It also carries ticket 74's token mock change, since its
  `vi.mock` names the old token path. The other docsite tests that mock
  StyleX already provide `props`.

## Conversion contract

- A sheet passed to Astryx: spread the `stylex.props()` pair on the same
  element instead of using `xstyle`:

  ```tsx
  // before
  <VStack gap={8} xstyle={styles.section}>
  // after
  <VStack gap={8} {...stylex.props(styles.section)}>
  ```

  Arrays and conditionals follow `stylex.props`'s own argument shape:
  `xstyle={[rows, !show && styles.hidden]}` →
  `{...stylex.props(rows, !show && styles.hidden)}`.

- If the element already has `className` or `style`, do not stack a second
  prop: join the class strings and merge the style objects in the original
  order, so the sheet's dynamic variables keep their place. A later prop
  replaces an earlier one, it does not merge.
- `controlXstyle={sheet}` → `controlClassName={stylex.props(sheet).className}`
  plus `controlStyle={stylex.props(sheet).style}` on the components that take
  the pair. The docsite uses it on `Selector` (3), `TextInput` (7) and
  `NumberInput` (3) today; the same pair exists on `Typeahead`, `TimeInput`,
  `ComplexSelector` and `CheckboxList`. Same for `containerXstyle` →
  `containerClassName` / `containerStyle`.
- Keep `xstyle` for values that already are a class string or
  `React.CSSProperties` (a custom-property object, for instance).
- If a component turns out not to accept `className` / `style`, stop and
  record it in the ticket instead of inventing a new slot.

## Priority and behaviour

- The docsite's StyleX output is layered as well: its PostCSS plugin sets
  `useCSSLayers.before: ['reset', 'astryx-base', 'astryx-theme']`, so the
  StyleX layers are emitted after Astryx's layers and a docsite rule wins by
  layer order, not by being unlayered. Keep that order and verify it in the
  built CSS (`@layer` statements) rather than relying on class order.
- The style half must land after the component's own inline style, and an
  explicit `style` prop on the element must keep its original order relative
  to the sheet's dynamic variables (`--…` values that differ per instance).
- The elements that receive the classes must not change.

## Files

Landing and pages:

- `apps/docsite/src/app/(site)/HomePage.tsx` (keep the `HeroReelSwipeArea`
  crossing as it is)
- `apps/docsite/src/app/(site)/_landing/{AboutShowcase,BlogShowcase,CliPreview,ComponentsPreview,DiscoverShowcase,FeaturesShowcase,ThemesPreview}.tsx`
- `apps/docsite/src/app/(site)/_landing/hero/{HeroFloatingCards,HeroThemeReel}.tsx`
- `apps/docsite/src/app/(site)/{community,templates,themes}/page.tsx`
- `apps/docsite/src/app/(docs)/components/page.tsx`

Playground:

- `apps/docsite/src/app/playground/{PlaygroundClient,PreviewStage}.tsx`
- `apps/docsite/src/app/playground/themeEditor/{BaseStylesPanel,ColorSwatch,ComponentTokensPanel,RawTokensPanel,ThemeEditor,TokenRow}.tsx`
- `apps/docsite/src/app/playground/propertyEditor/{PropertyEditor,targetingOverlay}.tsx`

Components:

- `apps/docsite/src/components/{ChangelogView,InlineCode,MarkdownText,SearchPalette,SiteFooter,TemplatePreviewDialog,ThemeExplorerLayout,ThemeHeading,ThemePackagePage,ThemeShowcaseTile}.tsx`
- `apps/docsite/src/components/blog/{AuthorByline,BlogArticle,BlogCard,BlogFeatureCard,BlogIndex,ReleaseCoverArt}.tsx`
- `apps/docsite/src/components/component-detail/{Accessibility,ComponentDetailClient,InteractivePreview}.tsx`
- `apps/docsite/src/components/docs/{CodeBlock,DocPageLayout,PackageStubPage,ProseBlock,TableBlock}.tsx`
- `apps/docsite/src/templateDemoContent/demoContent.tsx`

Tests:

- `apps/docsite/src/__tests__/changelog-view.test.ts` — retarget the token
  mock to the public entry and add `props` to the StyleX mock.

The sixteen source files shared with ticket 74 are inside these groups
(`HomePage`, seven `_landing` files, `BlogArticle`, `BlogIndex`,
`ChangelogView`, `ComponentDetailClient`, `DocPageLayout`, `PackageStubPage`,
`ThemeShowcaseTile`, `demoContent`). This ticket also applies ticket 74's
token replacement there: import the `*Vars` objects from
`@astryxdesign/core/theme`, not from `theme/tokens.stylex` and not from
`theme/tokens` (which exports resolvers, not the groups). `changelog-view.test.ts`
mocks that import, so it changes in the same window as `ChangelogView.tsx`.

## Windows

One ticket, one pull request, one worker; the windows are reviewable commits
and each one ends green. Suggested order:

1. Playground and editors (10 files) — the largest and most interactive.
2. Shared components and blog (25 files, plus `changelog-view.test.ts` with
   `ChangelogView.tsx`).
3. Landing and pages (14 files).
4. The sixteen shared files' token imports, folded into the files above as
   each is touched.

## Done when

- No docsite file passes a `stylex.create` value to `xstyle`,
  `controlXstyle` or `containerXstyle` of an Astryx component; the one
  docsite-internal `HeroReelSwipeArea` crossing and the historical 0.7.0
  example are the only exceptions.
- The same elements receive the same declarations: static rules as classes,
  dynamic values as inline styles, with unchanged precedence.
- A browser check in Chromium covers at least: the landing hero and floating
  cards, community and templates pages, blog index and article, the theme
  showcase tile, the playground theme editor and `PreviewStage`, and
  `TemplatePreviewDialog`. It checks both CSS orders and records the pages and
  values in the pull request.
- Any test that read `getComputedStyle` for a converted element asserts the
  class instead (README criterion 3).
- The sixteen shared files and `changelog-view.test.ts` import or mock no
  `theme/tokens.stylex`.
- Together with 74, the case-insensitive
  `grep -rn -i 'tokens\.stylex' apps/docsite/src apps/docsite/scripts` finds
  only the two historical `dataTokens.stylex` lines at
  `v070-blog-snippets.typecheck.tsx:41` and
  `content/blog/posts/astryx-v0-7-0.md:459`. The `-i` matters: both spell
  `Tokens` with a capital T, so a lowercase pattern misses them.

## Verification

Node 24.22.1 (`.nvmrc`); build the workspace first in a fresh worktree
(`pnpm build`).

- `pnpm -F @astryxdesign/docsite typecheck`
- `pnpm -F @astryxdesign/docsite test`
- `pnpm -F @astryxdesign/docsite build`
- `pnpm -F @astryxdesign/docsite dev` plus the Chromium checks above
- `git diff --check`

No changeset: the docsite is an application, not a published package. The
library-side changeset stays with `36-remove-stylex`.

## Notes

- The docsite runs a custom Next.js; read `apps/docsite/AGENTS.md` before
  editing code.
- Ticket rules: `.scratch/tailwind-migration/README.md`. The 10-creation and
  300-line guidance is about component style maps; this ticket converts no
  `stylex.create` map, but keep each window small and reviewable.
- Per the approved split, downstream numbers are reserved: 80 — final
  compatibility removal (the work now carried by `36-remove-stylex`), 81 —
  re-verification of tickets 62 and 63.
