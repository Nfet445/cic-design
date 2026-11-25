// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file `astryx docs styling/styling-basics`: what a component's classes are,
 * the className and style merge order, a per-instance value as a class plus a
 * custom property, the xstyle escape hatch, and rest props.
 */

/** @type {import('@astryxdesign/cli/authoring').ReferenceDoc} */

export const docs = {
  type: 'generic',
  name: 'styling-basics',
  title: 'Basics',
  placement: {parent: 'namespace:styling', slot: 'guides', order: 10},
  category: 'guide',
  description:
    'What a component\u2019s classes are, the className and style merge order, a per-instance value as a class plus a custom property, the xstyle escape hatch, and rest props.',
  keywords: [
    'style',
    'className',
    'classes',
    'rest props',
    'data-testid',
    'ref',
  ],

  sections: [
    {
      title: 'Overview',
      content: [
        {
          type: 'prose',
          text: 'Style a component with its props, then a class on `className`, then a token in your own CSS. All three compute to the same design tokens.',
        },
        {
          type: 'table',
          headers: ['Approach', 'Use for', 'Example'],
          rows: [
            [
              'Component props',
              'A spacing step, an axis, a size, or a variant the component offers',
              '`<Stack gap={2}>`',
            ],
            [
              'className',
              'A property the props do not name, or a class of your own',
              '`<Card className="rounded-[var(--radius-element)]">`',
            ],
            [
              'Tokens in your CSS',
              'Your own markup and page chrome',
              '`background: var(--color-background-card);`',
            ],
            [
              'xstyle',
              'A component-specific class, inline style, or StyleX override',
              '`<Card xstyle={styles.tight} />`',
            ],
          ],
        },
        {
          type: 'prose',
          text: 'Theming and dark mode work whichever you choose. For other styling libraries, see {@link namespace:styling-libraries}.',
        },
      ],
    },
    {
      title: 'What a Component Renders',
      content: [
        {
          type: 'prose',
          text: 'A component writes literal classes, and the package stylesheet holds the declaration behind each one. Two props, two class sets:',
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'The classes two props produce',
          code: `import {Button, Stack, StackItem} from '@astryxdesign/core';

// flex flex-col gap-2
<Stack gap={2}>
  <StackItem>One</StackItem>
  <StackItem>Two</StackItem>
</Stack>

// bg-[var(--color-accent)] text-[var(--color-on-accent)]
<Button label="Save" variant="primary" />`,
        },
        {
          type: 'prose',
          text: 'Each class reads a token, so a theme switch changes what it computes to and nothing is rebuilt. The class set is what a test asserts, and it stays stable: a class exists because the component writes it.',
        },
      ],
    },
    {
      title: 'className and style Props',
      content: [
        {
          type: 'prose',
          text: 'Every component accepts standard `className` and `style` props. `className` is appended after the component\u2019s own classes, but class attribute order does not determine the CSS cascade. Layer order, specificity, and stylesheet order decide which class declaration wins. `style` is merged last and overrides normal class declarations; `!important` rules can take precedence.',
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'One class, one override',
          code: `import {Card} from '@astryxdesign/core';

// An unlayered rule for this class can override the card's layered radius.
<Card className="rounded-[var(--radius-element)]">...</Card>`,
        },
        {
          type: 'prose',
          text: 'For layout and wrapper styling, Tailwind utilities on `className` work well. For a component-specific override, first check whether a prop already offers the value: a prop computes a class the theme still reaches, which a class of your own does not.',
        },
      ],
    },
    {
      title: 'A Value the Props Do Not Cover',
      content: [
        {
          type: 'prose',
          text: 'A per-instance value reaches the DOM two ways, and only the first is safe. A prop that takes the value writes it into a custom property on the element and names a class that reads it: `<Card width={320}>` renders `w-[var(--astryx-card-width)]` and sets `--astryx-card-width: 320px` inline. Nothing is declared inline, so your own class can still override the width.',
        },
        {
          type: 'prose',
          text: 'For your own element, do the same: the value goes in a custom property, the declaration in a class. A normal inline declaration instead would override normal class declarations, including one inside a media query; `!important` rules can take precedence.',
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'A computed width as a class plus a variable',
          code: `import type {CSSProperties} from 'react';

const panelWidth = '20rem';

<div
  className="w-[var(--app-panel-width)]"
  style={{'--app-panel-width': panelWidth} as CSSProperties}
/>`,
        },
        {
          type: 'prose',
          text: 'Name the variable after its owner, so a second one on the same element cannot collide, and read it from one class only.',
        },
      ],
    },
    {
      title: 'Migrating from StyleX Subpaths',
      content: [
        {
          type: 'prose',
          text: 'If you import an Astryx `*.stylex` subpath, migrate to an equivalent class exported from `@astryxdesign/core` where available, or write your own CSS class. If you used `truncationTooltipStyles.content` from `@astryxdesign/core/Text/text.stylex` for tooltip content in an earlier version, replace it with `truncationTooltipContentClassName` from `@astryxdesign/core`. Token subpaths publish CSS custom-property references rather than classes. Use `@astryxdesign/core/theme/tokens` for general tokens and `@astryxdesign/core/theme/dataTokens` for `dataVars`, or read the same `var(--…)` names from CSS. Pass a class to `className` or `xstyle`, or pass a `React.CSSProperties` object to `xstyle`.',
        },
        {
          type: 'prose',
          text: 'In the planned breaking release, the remaining Astryx `*.stylex` subpaths will be removed and `xstyle` will narrow to classes and style objects. The StyleX Babel plugin will no longer be needed for Astryx. Until that removal is complete, the existing StyleX compatibility still applies. Your own StyleX code continues to work and still needs its normal compiler setup.',
        },
      ],
    },
    {
      title: 'The xstyle Escape Hatch',
      content: [
        {
          type: 'prose',
          text: "`xstyle` accepts a class name string, a `React.CSSProperties` inline style object (with or without CSS custom properties), a `StyleXStyles` value from `stylex.create()`, or a list. Lists can include `false`, `null`, or `undefined`. A list, including a nested list, shaped like `[compiled StyleX, inline object]` or `[compiled StyleX, compiled StyleX, inline object]` is indistinguishable from a dynamic StyleX tuple and uses legacy StyleX semantics. To treat that object as a consumer inline override, put it in its own list: `[styles.tight, [{'--card-padding': undefined}]]`. An `undefined` property in a consumer inline object clears an earlier inline value; StyleX skips it in a dynamic tuple. `style` takes priority over inline values from `xstyle`. Use a StyleX compiler when writing StyleX styles.",
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'A StyleX override',
          code: `import * as stylex from '@stylexjs/stylex';
import {Card} from '@astryxdesign/core';

const overrides = stylex.create({
  tight: {padding: 'var(--spacing-6)'},
});

<Card xstyle={overrides.tight}>...</Card>`,
        },
        {
          type: 'prose',
          text: 'Classes from `xstyle` and `className` follow the CSS cascade, including layer order, specificity, and stylesheet order. An inline style overrides normal class declarations, but `!important` rules can take precedence.',
        },
      ],
    },
    {
      title: 'Rest Props (Prop Drilling)',
      content: [
        {
          type: 'prose',
          text: 'Components extend HTML attributes and spread rest props onto their root DOM element. This means data-* attributes, aria-* attributes, event handlers, and other HTML props pass through automatically.',
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'Data attributes, event handlers, and ARIA',
          code: `<Card
  data-testid="user-card"
  data-user-id={user.id}
  onMouseEnter={handleHover}
  aria-label="User profile card"
>
  ...
</Card>`,
        },
        {
          type: 'code',
          lang: 'tsx',
          label: 'Ref forwarding',
          code: `const cardRef = useRef<HTMLDivElement>(null);
<Card ref={cardRef}>...</Card>`,
        },
        {
          type: 'prose',
          text: 'A few HTML attributes are intentionally omitted from the base type (contentEditable, dangerouslySetInnerHTML). children is not in the base type either; components that accept children declare it explicitly, so slot-based components don\u2019t silently drop JSX children.',
        },
      ],
    },
  ],
};
