// Copyright (c) Meta Platforms, Inc. and affiliates.

import {mkdtemp, rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {expect, test} from 'vitest';

import {buildAstryxTailwindCss} from '../../scripts/build-css-tailwind.mjs';
import {stylesheetOf} from '../__tests__/classNameAssertions';

const cases = [
  ['[margin-top:calc(-1_*_var(--_field-status-overlap,var(--spacing-1-5)))]', 'margin-top:calc(-1*var(--_field-status-overlap,var(--spacing-1-5)));'],
  ['ps-[calc(-1_*_var(--_avatar-group-overlap))]', 'padding-inline-start:calc(-1*var(--_avatar-group-overlap));'],
  ['pb-[calc(env(safe-area-inset-bottom,0px)_+_var(--_sheet-reserve,48px))]', 'padding-bottom:calc(env(safe-area-inset-bottom,0px)+var(--_sheet-reserve,48px));'],
  ['mb-[calc(-1_*_var(--_sheet-reserve,48px))]', 'margin-bottom:calc(-1*var(--_sheet-reserve,48px));'],
  ['max-h-[calc(92dvh_+_var(--_sheet-reserve,48px))]', 'max-height:calc(92dvh+var(--_sheet-reserve,48px));'],
  ['[height:calc(var(--_sheet-budget)_+_var(--_sheet-reserve,48px))]', 'height:calc(var(--_sheet-budget)+var(--_sheet-reserve,48px));'],
  ['[&::after]:[inset-inline-start:calc(var(--spacing-4)_+_var(--_codeblock-gutter-width)+var(--spacing-3))]', 'inset-inline-start:calc(var(--spacing-4)+var(--_codeblock-gutter-width)+var(--spacing-3));'],
  ['pb-[max(var(--_tab-strip-bleed),calc(-1_*_var(--_tab-indicator-bottom,-1px)))]', 'padding-bottom:max(var(--_tab-strip-bleed),calc(-1*var(--_tab-indicator-bottom,-1px)));'],
  ['-mb-[max(var(--_tab-strip-bleed),calc(-1_*_var(--_tab-indicator-bottom,-1px)))]', 'margin-bottom:calc(max(var(--_tab-strip-bleed),calc(-1*var(--_tab-indicator-bottom,-1px)))*-1);'],
];

test('core stylesheet preserves private variables in calculated utilities', async () => {
  const cacheDir = await mkdtemp(path.join(tmpdir(), 'astryx-css-regression-'));
  try {
    const css = await buildAstryxTailwindCss({cacheDir});
    const sheet = stylesheetOf(css);
    for (const [className, declaration] of cases) {
      expect(sheet.ruleFor(className) ?? sheet.blockOf(className), className).toContain(declaration);
    }
    expect(css).not.toMatch(/var\(--\s+[\w-]+/);
    const require = createRequire(import.meta.url);
    const tailwindRequire = createRequire(require.resolve('@tailwindcss/postcss'));
    const {transform} = tailwindRequire('lightningcss');
    expect(() => transform({filename: 'astryx.css', code: Buffer.from(css), minify: true})).not.toThrow();
  } finally {
    await rm(cacheDir, {recursive: true, force: true});
  }
});
