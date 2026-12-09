// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file focusOutlineMigration.source-build.test.mjs
 * @input Uses the Tailwind build script, Babel + StyleX compiler, PostCSS, and
 *   Playwright Chromium when installed
 * @output Verifies the migrated focus-ring call sites emit no StyleX rules of
 *   their own, ship every utility class in `@layer astryx-base`, and resolve
 *   the expected `:focus-visible` cascade in Chromium under both rule orders
 * @position Source-build and real-browser cascade regression test for the
 *   migrated `focusOutlineFocusVisibleClassName` consumers
 */

import fs from 'node:fs';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {transformAsync} from '@babel/core';
import stylexBabelPlugin from '@stylexjs/babel-plugin';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {buildAstryxTailwindCss} from '../../scripts/build-css-tailwind.mjs';
import {missingClassRules, stylesheetOf} from '../__tests__/classNameAssertions';
import {
  dateRangeInputIconButtonClassName,
  dateRangeInputPresetButtonClassName,
} from '../DateRangeInput/dateRangeInputClasses';
import {
  dropdownMenuCheckableRowClassName,
  dropdownMenuItemClassName,
  dropdownMenuTriggerFocusSuppressedClassName,
} from '../DropdownMenu/dropdownMenuClasses';
import {dropdownMenuSubMenuFrameMenuClassName} from '../DropdownMenu/dropdownMenuSubMenuClasses';
import {
  menuRowPaintedStateClassName,
  menuRowStateClassName,
} from '../DropdownMenu/menuRowStateClasses';
import {fieldInputWrapperClassName} from '../Field/fieldClasses';
import {selectorPointerRestoredFocusClassName} from '../Selector/selectorPresentationClasses';
import {sliderThumbClassName} from '../Slider/sliderClasses';
import {
  interactionOverlayBackgroundColorClassName,
} from '../utils/interactionOverlayClasses';
import {
  focusOutlineFocusVisibleClassName,
  focusOutlineWithinClassName,
} from '../utils/focusOutlineClasses';
import {tw} from '../utils/tw';
import {inputStatusIconButtonClassName} from './inputStatusIconClasses';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(CORE_ROOT, '../..');
const require = createRequire(import.meta.url);
const coreRequire = createRequire(path.join(CORE_ROOT, 'package.json'));
const postcss = coreRequire('postcss');

let chromium = null;
let hasChromium = false;
try {
  ({chromium} = await import('playwright'));
  hasChromium = fs.existsSync(chromium.executablePath());
} catch {
  hasChromium = false;
}

function splitClasses(...values) {
  return [
    ...new Set(
      values
        .flatMap(value => value.split(/\s+/))
        .filter(Boolean),
    ),
  ];
}

async function compileModuleStylexRules(relativeToSrc) {
  const file = path.resolve(__dirname, '..', relativeToSrc);
  const source = await readFile(file, 'utf8');
  const result = await transformAsync(source, {
    babelrc: false,
    configFile: false,
    filename: file,
    presets: [
      [
        require.resolve('@babel/preset-typescript'),
        {isTSX: true, allExtensions: true},
      ],
      [require.resolve('@babel/preset-react'), {runtime: 'automatic'}],
    ],
    plugins: [
      [
        stylexBabelPlugin,
        {
          dev: false,
          runtimeInjection: false,
          genConditionalClasses: true,
          treeshakeCompensation: true,
          unstable_moduleResolution: {
            type: 'commonJS',
            rootDir: REPO_ROOT,
          },
        },
      ],
    ],
  });
  return result?.metadata?.stylex ?? [];
}

function reorderContestedRules(css, order) {
  const root = postcss.parse(css);
  const baseLayer = root.nodes.find(
    node =>
      node.type === 'atrule' &&
      node.name === 'layer' &&
      node.params === 'astryx-base',
  );
  if (baseLayer == null) {
    throw new Error('Missing @layer astryx-base in built Tailwind CSS');
  }

  const focusOutlineClasses = new Set(
    splitClasses(focusOutlineFocusVisibleClassName),
  );
  const rivalClasses = new Set([
    'outline-none',
    '[&[class]]:focus-visible:[outline-offset:2px]',
  ]);

  const focusRules = [];
  const rivalRules = [];
  for (const node of [...baseLayer.nodes]) {
    if (node.type !== 'rule') {
      continue;
    }
    const unescaped = node.selector.replace(/\\/g, '');
    if (!unescaped.startsWith('.')) {
      continue;
    }
    const className = unescaped.slice(1);
    if (focusOutlineClasses.has(className)) {
      focusRules.push(node.clone());
      node.remove();
    } else if (rivalClasses.has(className)) {
      rivalRules.push(node.clone());
      node.remove();
    }
  }

  expect(focusRules).toHaveLength(7);
  expect(rivalRules).toHaveLength(2);

  const ordered =
    order === 'focus-first'
      ? [...focusRules, ...rivalRules]
      : [...rivalRules, ...focusRules];
  for (const rule of ordered) {
    baseLayer.append(rule);
  }
  return root.toString();
}

// The step-4 claims are order-independent by specificity: the raised arms
// repeat the element's own `[class]`, so they outrank the ring, the shared
// overlay and the field box whatever order the sheet prints in. This moves
// the raised and rival rules to either end of `astryx-base` to prove it.
function reorderStepFourRules(css, order) {
  const root = postcss.parse(css);
  const baseLayer = root.nodes.find(
    node =>
      node.type === 'atrule' &&
      node.name === 'layer' &&
      node.params === 'astryx-base',
  );
  if (baseLayer == null) {
    throw new Error('Missing @layer astryx-base in built Tailwind CSS');
  }

  const raisedClasses = new Set(
    splitClasses(
      menuRowStateClassName,
      menuRowPaintedStateClassName,
      dropdownMenuTriggerFocusSuppressedClassName,
      selectorPointerRestoredFocusClassName,
    ),
  );
  const rivalClasses = new Set(
    splitClasses(
      focusOutlineFocusVisibleClassName,
      interactionOverlayBackgroundColorClassName,
      fieldInputWrapperClassName({}),
      '[&.astryx-selector:focus-within]:shadow-none',
    ),
  );

  const raisedRules = [];
  const rivalRules = [];
  for (const node of [...baseLayer.nodes]) {
    if (node.type !== 'rule') {
      continue;
    }
    const unescaped = node.selector.replace(/\\/g, '');
    if (!unescaped.startsWith('.')) {
      continue;
    }
    const className = unescaped.slice(1);
    if (raisedClasses.has(className)) {
      raisedRules.push(node.clone());
      node.remove();
    } else if (rivalClasses.has(className)) {
      rivalRules.push(node.clone());
      node.remove();
    }
  }

  expect(raisedRules.length).toBeGreaterThan(0);
  expect(rivalRules.length).toBeGreaterThan(0);

  const ordered =
    order === 'raised-first'
      ? [...raisedRules, ...rivalRules]
      : [...rivalRules, ...raisedRules];
  for (const rule of ordered) {
    baseLayer.append(rule);
  }
  return root.toString();
}

let cacheDir;
let builtCss;

beforeAll(async () => {
  cacheDir = await mkdtemp(path.join(tmpdir(), 'astryx-focus-migration-'));
  builtCss = await buildAstryxTailwindCss({cacheDir});
}, 60_000);

afterAll(async () => {
  if (cacheDir) {
    await rm(cacheDir, {recursive: true, force: true});
  }
});

describe('focus-outline migration source build', () => {
  it('ships every migrated focus-ring and component class in @layer astryx-base', () => {
    const sheet = stylesheetOf(builtCss);
    const classes = splitClasses(
      focusOutlineFocusVisibleClassName,
      inputStatusIconButtonClassName,
      dateRangeInputIconButtonClassName({isDisabled: false}),
      dateRangeInputIconButtonClassName({isDisabled: true}),
      dateRangeInputPresetButtonClassName({isDisabled: false}),
      dateRangeInputPresetButtonClassName({isDisabled: true}),
      dropdownMenuSubMenuFrameMenuClassName,
      sliderThumbClassName({
        isHorizontal: true,
        isDisabled: false,
        isPressed: false,
        hasTouchTarget: false,
      }),
      sliderThumbClassName({
        isHorizontal: false,
        isDisabled: true,
        isPressed: true,
        hasTouchTarget: true,
      }),
    );

    expect(missingClassRules(sheet, classes)).toEqual([]);
    expect(
      sheet.blockOf('[&[class]]:focus-visible:[outline-offset:2px]'),
    ).toBe('&[class]{&:focus-visible{outline-offset:2px;}}');
    expect(
      sheet.blockOf('focus-visible:[outline-offset:var(--focus-outline-offset)]'),
    ).toBe('&:focus-visible{outline-offset:var(--focus-outline-offset);}');
    expect(sheet.ruleFor('outline-none')).toBe(
      '--tw-outline-style:none;outline-style:none;',
    );
  });

  it('ships the menu-row, suppression and pointer-restored class rules', () => {
    const sheet = stylesheetOf(builtCss);
    const classes = splitClasses(
      menuRowStateClassName,
      menuRowPaintedStateClassName,
      dropdownMenuTriggerFocusSuppressedClassName,
      selectorPointerRestoredFocusClassName,
    );
    expect(missingClassRules(sheet, classes)).toEqual([]);
    // The row's inset offset and fill, raised over the shared overlay's
    // `:active:hover` and press-attribute arms by repeating `[class]`.
    expect(
      sheet.blockOf(
        '[&[class][class]]:[outline-offset:calc(-1_*_var(--focus-outline-width))]',
      ),
    ).toBe(
      '&[class][class]{outline-offset:calc(-1*var(--focus-outline-width));}',
    );
    expect(
      sheet.blockOf(
        '[&[class][class][class]]:[background-color:var(--_menu-row-paint)]',
      ),
    ).toBe('&[class][class][class]{background-color:var(--_menu-row-paint);}');
    // The row paints through one variable so `:active` stays above `:focus`.
    expect(
      sheet.blockOf(
        '[&:focus]:[--_menu-row-paint:var(--_menu-row-focus-paint,var(--color-overlay-hover))]',
      ),
    ).toBe(
      '&:focus{--_menu-row-paint:var(--_menu-row-focus-paint,var(--color-overlay-hover));}',
    );
    expect(
      sheet.blockOf(
        '[@media(hover:hover)]:[&[class]:active:where(:not(:disabled,[aria-disabled=true]))]:[--_menu-row-paint:var(--_menu-row-active-paint,var(--color-overlay-pressed))]',
      ),
    ).toBe(
      '@media(hover:hover){&[class]:active:where(:not(:disabled,[aria-disabled=true])){--_menu-row-paint:var(--_menu-row-active-paint,var(--color-overlay-pressed));}}',
    );
    // The trigger's suppression and the pointer-restored chrome.
    expect(
      sheet.blockOf('[&[class][class][class]]:[outline-width:0]'),
    ).toBe('&[class][class][class]{outline-width:0;}');
    expect(sheet.blockOf('[&[class][class][class]]:[box-shadow:none]')).toBe(
      '&[class][class][class]{box-shadow:none;}',
    );
    // Forced colors replace the focused row's translucent fill with the page
    // color, so the row's classes must force none of their own; the ring the
    // browser maps to Highlight is the row's visible focus mark.
    for (const name of splitClasses(
      dropdownMenuItemClassName({
        isDestructive: false,
        isDisabled: false,
        size: 'md',
      }),
      dropdownMenuCheckableRowClassName({isDisabled: false}),
      focusOutlineFocusVisibleClassName,
      menuRowStateClassName,
      menuRowPaintedStateClassName,
    )) {
      const block = sheet.blockOf(name) ?? '';
      expect(block, name).not.toContain('forced-colors');
      expect(block.toLowerCase(), name).not.toContain('highlight');
    }
  });

  it('emits zero StyleX rules from the migrated modules', async () => {
    for (const file of [
      'hooks/useInputStatusIcon.tsx',
      'DateRangeInput/DateRangeInput.tsx',
      'Slider/Slider.tsx',
      'DropdownMenu/DropdownMenuSubMenu.tsx',
      'DropdownMenu/DropdownMenuItem.tsx',
      'DropdownMenu/DropdownMenuCheckboxItem.tsx',
      'DropdownMenu/DropdownMenuRadioItem.tsx',
      'DropdownMenu/DropdownMenu.tsx',
      'ProgressBar/ProgressBar.tsx',
      'DateInput/TouchDateField.tsx',
      'Selector/Selector.tsx',
      'MultiSelector/MultiSelector.tsx',
    ]) {
      expect(await compileModuleStylexRules(file), file).toEqual([]);
    }
  });
});

describe.runIf(hasChromium)(
  'focus-outline migration real-browser cascade under contested CSS order',
  () => {
    let browser;

    beforeAll(async () => {
      browser = await chromium.launch({
        args: ['--no-sandbox', '--use-mock-keychain'],
      });
    }, 60_000);

    afterAll(async () => {
      await browser?.close();
    });

    it.each(['focus-first', 'rivals-first'])(
      'preserves focus ring, 2px status offset, pointer suppression, and theme/consumer overrides (%s)',
      async order => {
        const contestedCss = reorderContestedRules(builtCss, order);
        const page = await browser.newPage();
        try {
          const statusClasses = tw(
            focusOutlineFocusVisibleClassName,
            inputStatusIconButtonClassName,
          );
          const sliderBaseClasses = sliderThumbClassName({
            isHorizontal: true,
            isDisabled: false,
            isPressed: false,
            hasTouchTarget: false,
          });
          const sliderKeyboardClasses = tw(
            focusOutlineFocusVisibleClassName,
            sliderBaseClasses,
          );
          const submenuKeyboardClasses = tw(
            dropdownMenuSubMenuFrameMenuClassName,
            focusOutlineFocusVisibleClassName,
          );
          const presetClasses = tw(
            focusOutlineFocusVisibleClassName,
            dateRangeInputPresetButtonClassName({isDisabled: false}),
          );

          await page.setContent(`<!doctype html>
<html>
<head>
<style>${contestedCss}</style>
<style>
:root {
  --focus-outline-width: 2px;
  --focus-outline-style: solid;
  --focus-outline-color: rgb(10, 20, 30);
  --focus-outline-offset: 3px;
  --radius-full: 9999px;
  --color-accent: rgb(0, 100, 200);
  --color-text-primary: rgb(17, 24, 39);
  --color-overlay-hover: rgba(0, 0, 0, 0.05);
  --color-accent-muted: rgba(0, 100, 200, 0.15);
  --color-text-accent: rgb(0, 100, 200);
  --color-text-disabled: rgb(156, 163, 175);
  --color-background-muted: rgb(229, 231, 235);
  --color-tint-hover: rgb(255, 255, 255);
  --color-overlay-pressed: rgba(0, 0, 0, 0.1);
  --spacing-1: 4px;
  --spacing-2: 8px;
  --spacing-0-5: 2px;
  --duration-fast: 0s;
  --ease-standard: linear;
  --font-family-body: sans-serif;
  --text-label-size: 14px;
  --text-label-leading: 1.4;
}
@layer astryx-theme {
  .astryx-date-range-input-preset:focus-visible {
    outline-color: rgb(220, 38, 38);
  }
}
@layer utilities {
  .consumer-focus-override:focus-visible {
    outline-color: rgb(22, 163, 74);
    outline-offset: 6px;
  }
}
</style>
</head>
<body>
  <button id="status-btn" type="button" class="${statusClasses}">!</button>
  <div id="slider-thumb-kbd" role="slider" tabindex="0" class="${sliderKeyboardClasses}"></div>
  <div id="slider-thumb-ptr" role="slider" tabindex="0" class="${sliderBaseClasses}"></div>
  <div id="submenu-frame-kbd" role="menu" tabindex="0" class="${submenuKeyboardClasses}"></div>
  <div id="submenu-frame-ptr" role="menu" tabindex="0" class="${dropdownMenuSubMenuFrameMenuClassName}"></div>
  <button id="preset-btn" type="button" class="${presetClasses}">Last 7 days</button>
  <button id="preset-themed" type="button" class="astryx-date-range-input-preset ${presetClasses}">Themed preset</button>
  <button id="preset-consumer" type="button" class="astryx-date-range-input-preset ${presetClasses} consumer-focus-override">Consumer preset</button>
</body>
</html>`);

          const readOutline = id =>
            page.$eval(`#${id}`, el => {
              const style = getComputedStyle(el);
              return {
                activeId: document.activeElement?.id ?? null,
                focusVisible: el.matches(':focus-visible'),
                outlineStyle: style.outlineStyle,
                outlineWidth: style.outlineWidth,
                outlineColor: style.outlineColor,
                outlineOffset: style.outlineOffset,
              };
            });

          for (const id of [
            'status-btn',
            'slider-thumb-kbd',
            'submenu-frame-kbd',
            'preset-btn',
          ]) {
            expect(await readOutline(id), `${id} at rest`).toMatchObject({
              outlineStyle: 'none',
              outlineWidth: '0px',
              outlineOffset: '0px',
            });
          }

          const expectedFocused = [
            [
              'status-btn',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(10, 20, 30)',
                outlineOffset: '2px',
              },
            ],
            [
              'slider-thumb-kbd',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(10, 20, 30)',
                outlineOffset: '3px',
              },
            ],
            [
              'slider-thumb-ptr',
              {
                outlineStyle: 'none',
              },
            ],
            [
              'submenu-frame-kbd',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(10, 20, 30)',
                outlineOffset: '3px',
              },
            ],
            [
              'submenu-frame-ptr',
              {
                outlineStyle: 'none',
              },
            ],
            [
              'preset-btn',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(10, 20, 30)',
                outlineOffset: '3px',
              },
            ],
            [
              'preset-themed',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(220, 38, 38)',
                outlineOffset: '3px',
              },
            ],
            [
              'preset-consumer',
              {
                outlineStyle: 'solid',
                outlineWidth: '2px',
                outlineColor: 'rgb(22, 163, 74)',
                outlineOffset: '6px',
              },
            ],
          ];

          for (const [id, expected] of expectedFocused) {
            await page.keyboard.press('Tab');
            expect(await readOutline(id), `${id} (${order})`).toEqual({
              activeId: id,
              focusVisible: true,
              outlineColor: expect.any(String),
              outlineOffset: expect.any(String),
              outlineWidth: expect.any(String),
              ...expected,
            });
          }
        } finally {
          await page.close();
        }
      },
    );
  },
);

describe.runIf(hasChromium)(
  'step-4 cascade under contested CSS order',
  () => {
    let browser;

    beforeAll(async () => {
      browser = await chromium.launch({
        args: ['--no-sandbox', '--use-mock-keychain'],
      });
    }, 60_000);

    afterAll(async () => {
      await browser?.close();
    });

    it.each(['raised-first', 'rivals-first'])(
      'keeps the row fill, the trigger suppression and the pointer-restored chrome (%s)',
      async order => {
        const contestedCss = reorderStepFourRules(builtCss, order);
        const page = await browser.newPage();
        try {
          const rowClasses = tw(
            focusOutlineFocusVisibleClassName,
            menuRowPaintedStateClassName,
            interactionOverlayBackgroundColorClassName,
          );
          const suppressedClasses = tw(
            focusOutlineFocusVisibleClassName,
            dropdownMenuTriggerFocusSuppressedClassName,
          );
          const fieldClasses = fieldInputWrapperClassName({});
          // The MultiSelector trigger carries the within-ring and the chrome's
          // shadow reset beside the pointer-restored chrome.
          const restoredClasses = tw(
            fieldClasses,
            focusOutlineWithinClassName,
            selectorPointerRestoredFocusClassName,
            '[&.astryx-selector:focus-within]:shadow-none',
          );

          await page.setContent(`<!doctype html>
<html>
<head>
<style>${contestedCss}</style>
<style>
:root {
  --focus-outline-width: 2px;
  --focus-outline-style: solid;
  --focus-outline-color: rgb(10, 20, 30);
  --focus-outline-offset: 3px;
  --color-accent: rgb(0, 100, 200);
  --color-accent-muted: rgba(0, 100, 200, 0.15);
  --color-border-emphasized: rgb(55, 65, 81);
  --color-background-surface: rgb(255, 255, 255);
  --color-overlay-hover: rgba(0, 0, 0, 0.05);
  --color-overlay-pressed: rgba(0, 0, 0, 0.1);
  --border-width: 1px;
  --radius-element: 8px;
  --spacing-1: 4px;
  --spacing-2: 8px;
  --duration-fast: 0s;
  --ease-standard: linear;
}
</style>
</head>
<body>
  <div id="menu-row" role="menuitem" tabindex="0" style="width:120px;height:32px" class="${rowClasses}"></div>
  <button id="trigger-suppressed" type="button" class="${suppressedClasses}">More</button>
  <div id="field-plain" class="${fieldClasses}"><input id="field-plain-input" /></div>
  <div id="field-restored" class="astryx-selector ${restoredClasses}"><input id="field-restored-input" /></div>
</body>
</html>`);

          const read = id =>
            page.$eval(`#${id}`, el => {
              const style = getComputedStyle(el);
              return {
                focusVisible: el.matches(':focus-visible'),
                backgroundColor: style.backgroundColor,
                outlineStyle: style.outlineStyle,
                outlineWidth: style.outlineWidth,
                outlineColor: style.outlineColor,
                outlineOffset: style.outlineOffset,
                borderColor: style.borderColor,
                boxShadow: style.boxShadow,
              };
            });

          await page.keyboard.press('Tab');
          expect(await read('menu-row'), `menu row (${order})`).toEqual({
            focusVisible: true,
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
            outlineStyle: 'solid',
            outlineWidth: '2px',
            outlineColor: 'rgb(10, 20, 30)',
            outlineOffset: '-2px',
            borderColor: expect.any(String),
            boxShadow: expect.any(String),
          });

          // The shared overlay's press-attribute arms write `transparent` at
          // (0,3,0); the row's fill at (0,4,0) keeps its paint.
          await page.$eval('#menu-row', el =>
            el.setAttribute('data-astryx-press', 'on'),
          );
          expect(
            (await read('menu-row')).backgroundColor,
            `menu row held (${order})`,
          ).toBe('rgba(0, 0, 0, 0.05)');
          // And it reads the variable the lit class sets.
          await page.$eval('#menu-row', el =>
            el.style.setProperty('--_menu-row-focus-paint', 'rgb(1, 2, 3)'),
          );
          expect(
            (await read('menu-row')).backgroundColor,
            `menu row lit (${order})`,
          ).toBe('rgb(1, 2, 3)');
          await page.$eval('#menu-row', el => {
            el.removeAttribute('data-astryx-press');
            el.style.removeProperty('--_menu-row-focus-paint');
          });

          // The pressed paint: `:active` above `:focus`, and the menu's hold
          // variable above both.
          const rowBox = await page
            .locator('#menu-row')
            .boundingBox();
          if (rowBox == null) {
            throw new Error('no menu row box');
          }
          await page.mouse.move(
            rowBox.x + rowBox.width / 2,
            rowBox.y + rowBox.height / 2,
          );
          await page.mouse.down();
          expect(
            (await read('menu-row')).backgroundColor,
            `menu row pressed (${order})`,
          ).toBe('rgba(0, 0, 0, 0.1)');
          // holdMenuPressPaint sets this variable on the menu while a held
          // finger lights one row; the pressed paint yields to it.
          await page.$eval('#menu-row', el =>
            el.style.setProperty('--_menu-row-active-paint', 'transparent'),
          );
          expect(
            (await read('menu-row')).backgroundColor,
            `menu row held paint (${order})`,
          ).toBe('rgba(0, 0, 0, 0)');
          await page.$eval('#menu-row', el =>
            el.style.removeProperty('--_menu-row-active-paint'),
          );
          expect(
            (await read('menu-row')).backgroundColor,
            `menu row pressed again (${order})`,
          ).toBe('rgba(0, 0, 0, 0.1)');
          await page.mouse.up();

          // The Button paints its ring at (0,2,0); the suppression at (0,3,0)
          // keeps it off even while `:focus-visible` matches.
          await page.keyboard.press('Tab');
          expect(
            await read('trigger-suppressed'),
            `suppressed trigger (${order})`,
          ).toMatchObject({
            focusVisible: true,
            outlineStyle: 'none',
            outlineWidth: '0px',
            outlineOffset: '0px',
          });

          // The control field shows its accent focus chrome...
          await page.$eval('#field-plain-input', el => el.focus());
          const plain = await read('field-plain');
          expect(plain.borderColor, `plain field (${order})`).toBe(
            'rgb(0, 100, 200)',
          );
          expect(plain.boxShadow, `plain field (${order})`).not.toBe('none');

          // ...and a pointer-restored trigger erases it at (0,3,0)/(0,4,0),
          // including the within-ring the MultiSelector trigger carries.
          await page.$eval('#field-restored-input', el => el.focus());
          const restored = await read('field-restored');
          expect(restored.borderColor, `restored field (${order})`).toBe(
            'rgb(55, 65, 81)',
          );
          expect(restored.boxShadow, `restored field (${order})`).toBe('none');
          expect(restored.outlineStyle, `restored field (${order})`).toBe(
            'none',
          );
          expect(restored.outlineWidth, `restored field (${order})`).toBe(
            '0px',
          );
        } finally {
          await page.close();
        }
      },
    );
  },
);
