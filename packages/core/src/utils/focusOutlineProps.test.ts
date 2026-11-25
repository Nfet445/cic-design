// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as stylex from '@stylexjs/stylex';
import {describe, expect, expectTypeOf, it} from 'vitest';
import {focusOutlineProps, focusOutlineStyles} from './focusOutline.stylex';

describe('focusOutlineProps', () => {
  it('preserves the public argument and return types', () => {
    expectTypeOf(focusOutlineProps.focusVisible).parameters.toEqualTypeOf<
      unknown[]
    >();
    expectTypeOf(focusOutlineProps.focusVisible).returns.toEqualTypeOf<
      ReturnType<typeof stylex.props>
    >();
  });

  it('composes every ring with the caller styles in one StyleX call', () => {
    const first = {
      $$css: 'first-source',
      outlineColor: 'first-color',
      display: 'first-display',
    };
    const last = {
      $$css: 'last-source',
      outlineColor: 'last-color',
      position: 'last-position',
    };
    const inline = {'--focus-test': '12px'};
    const callerStyles = [first, false, [last, inline], null, undefined];

    for (const key of Object.keys(
      focusOutlineProps,
    ) as (keyof typeof focusOutlineProps)[]) {
      const actual = focusOutlineProps[key](...callerStyles);
      const expected = stylex.props(
        focusOutlineStyles[key],
        ...(callerStyles as never[]),
      );
      expect(actual).toEqual(expected);
      expect(actual.className).toContain('last-color');
      expect(actual.className).not.toContain('first-color');
      expect(actual.className?.indexOf('first-display')).toBeLessThan(
        actual.className?.indexOf('last-position') ?? -1,
      );
      expect(actual.style).toEqual(inline);
      expect(actual['data-style-src']).toContain('first-source');
      expect(actual['data-style-src']).toContain('last-source');
    }
  });

  it('supports calls with no caller styles', () => {
    expect(Object.keys(focusOutlineProps)).toEqual([
      'focusVisible',
      'focusWithin',
      'focusWithinFirstChild',
      'suppressed',
      'publishFocusVisibleVars',
      'focusWithinOrPublished',
    ]);
    for (const key of Object.keys(
      focusOutlineProps,
    ) as (keyof typeof focusOutlineProps)[]) {
      expect(focusOutlineProps[key]()).toEqual(
        stylex.props(focusOutlineStyles[key]),
      );
    }
  });
});
