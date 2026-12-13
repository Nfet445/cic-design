---
'@astryxdesign/core': minor
'@astryxdesign/cli': minor
---

[breaking] Migrate away from Astryx StyleX subpaths

The following published subpaths have been removed:

- `@astryxdesign/core/DateInput/tokens.stylex`
- `@astryxdesign/core/Indicator/indicator.markers.stylex`
- `@astryxdesign/core/NavItem/navItemStyles.stylex`
- `@astryxdesign/core/internal/indicatorPress.stylex`
- `@astryxdesign/core/internal/touchHitArea.stylex`

The remaining Astryx `*.stylex` subpaths will be removed when the StyleX
migration completes. Replace imports with equivalent classes from
`@astryxdesign/core` where available, or use your own CSS classes. Token
subpaths publish CSS custom-property maps rather than classes. Use
`@astryxdesign/core/theme/tokens` for general tokens and import `dataVars`
from `@astryxdesign/core/theme/dataTokens` for chart colors. The latter
returns the same `var(--color-data-…)` references without a StyleX compiler.
If you used
`truncationTooltipStyles.content` for tooltip content in an earlier version,
replace it with `truncationTooltipContentClassName` from `@astryxdesign/core`.

When the removal completes, `xstyle` will accept class names and inline style
objects instead of StyleX values. The StyleX Babel plugin will no longer be
needed for Astryx; keep your normal StyleX compiler setup if your own code uses
StyleX. Until then, the existing legacy compatibility remains.

Component classes now ship inside `@layer astryx-base`, so the cascade order is
`reset < astryx-base < astryx-theme < utilities`. Your own utility beats an
Astryx component class without `!important`, where StyleX's unlayered atoms
used to outrank it; it also outranks a component restyle a theme places in
`astryx-theme`. Theme tokens are variables both layers read, so a theme still
restyles both at once. Where your stylesheet depended on Astryx styling winning
over your utility (a `bg-none` over a component's background image, for
example), the utility now wins; this is the intended cascade, not a regression.

@cixzhang
