// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file RadioListItem.press.source-build.test.mjs
 * @input The compiled Tailwind sheet and the RadioList row press classes
 * @output Verifies the row's mouse press and nested-control exclusions
 * @position Regression test for the selector that hands paint to the indicator
 */

import postcss from 'postcss';
import {describe, expect, it} from 'vitest';
import {buildAstryxTailwindCss} from '../../scripts/build-css-tailwind.mjs';
import {radioListItemPressOverlayClassName} from './radioListItemClasses';

const {rowPressPaintRadioRowClassName} =
  await import('../privateAttributes/pressClasses.ts');
/** The class token that declares the paint, without the coarse-pointer arm. */
const PAINT_CLASS = rowPressPaintRadioRowClassName
  .split(/\s+/)
  .find(className => className.startsWith('[&:active'));
/** The same paint under a coarse primary pointer. */
const COARSE_PAINT_CLASS = rowPressPaintRadioRowClassName
  .split(/\s+/)
  .find(className => className.startsWith('pointer-coarse:'));

/** The parts of a selector list, split at the commas outside any brackets. */
function listParts(list) {
  const parts = [''];
  let depth = 0;
  for (const char of list) {
    if (char === ',' && depth === 0) {
      parts.push('');
      continue;
    }
    if (char === '(' || char === '[') {
      depth += 1;
    } else if (char === ')' || char === ']') {
      depth -= 1;
    }
    parts[parts.length - 1] += char;
  }
  return parts.map(part => part.replace(/\s+/g, ''));
}

describe('the shipped RadioListItem mouse press', () => {
  it('ships the mouse and coarse arms on the host only, with paint handed down to the circle', async () => {
    const root = postcss.parse(await buildAstryxTailwindCss());
    const paint = [];
    const readers = [];
    root.walkDecls(declaration => {
      if (declaration.prop === '--_radio-row-press') paint.push(declaration);
      if (declaration.value === 'var(--_radio-row-press,transparent)')
        readers.push(declaration);
    });
    expect(paint.map(declaration => declaration.value)).toEqual([
      'var(--color-overlay-pressed)',
      'transparent',
    ]);
    for (const declaration of paint) {
      expect(declaration.parent.selector).toMatch(
        /^&:active.*:not\(:has\(button:/,
      );
      expect(declaration.parent.selector).not.toMatch(/ \*/);
    }
    expect(paint[1].parent.parent).toMatchObject({
      name: 'media',
      params: '(pointer: coarse)',
    });
    expect(readers).toHaveLength(1);
    expect(readers[0].parent.selector).toBe('&::after');
    expect(radioListItemPressOverlayClassName.split(' ')).toContain(
      'after:bg-[var(--_radio-row-press,transparent)]',
    );
  });

  it('keeps the nested-control exclusion on the row itself, and leaves a press the controller paints to its image', () => {
    expect(PAINT_CLASS).toBeDefined();
    expect(PAINT_CLASS).toMatch(
      /:active:not\(\[data-astryx-press="on"\],\[data-astryx-press="fading"\]\):not\(:has\(button:/,
    );
    expect(PAINT_CLASS).not.toMatch(/ \*/);
    expect(PAINT_CLASS).toContain(
      ':[--_radio-row-press:var(--color-overlay-pressed)]',
    );
    // A finger presses nothing into the row; only the circle answers.
    expect(COARSE_PAINT_CLASS).toBeDefined();
    expect(COARSE_PAINT_CLASS).toContain(':[--_radio-row-press:transparent]');
  });

  it('exempts the nested controls the row’s container rule names, less read-only ones and the row’s own radio', async () => {
    const {INTERACTIVE_SELECTORS} =
      await import('../hooks/useClickableContainer.ts');
    const expected = INTERACTIVE_SELECTORS.split(',').map(control =>
      control === 'input'
        ? 'input:not([type="radio"],[aria-readonly="true"]):active'
        : `${control}:not([aria-readonly="true"]):active`,
    );
    const exempt = /:not\(:has\((.*?)\)\)\]:\[--_radio-row-press/.exec(
      PAINT_CLASS,
    )?.[1];
    if (exempt == null) {
      throw new Error('the row press class names no nested-control exclusion');
    }
    expect(listParts(exempt)).toEqual(listParts(expected.join(',')));
  });
});
