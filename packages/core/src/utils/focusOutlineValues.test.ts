// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {
  FOCUS_OUTLINE_PARTS,
  FOCUS_OUTLINE_PARTS_NONE,
} from './focusOutlineValues';
import {
  FOCUS_OUTLINE_PARTS as FROM_STYLEX,
  FOCUS_OUTLINE_PARTS_NONE as FROM_STYLEX_NONE,
} from './focusOutline.stylex';

describe('focus outline plain values', () => {
  it('names the token references the styles read', () => {
    expect(FOCUS_OUTLINE_PARTS).toEqual({
      outlineWidth: 'var(--focus-outline-width)',
      outlineStyle: 'var(--focus-outline-style)',
      outlineColor: 'var(--focus-outline-color)',
      outlineOffset: 'var(--focus-outline-offset)',
    });
  });

  it('clears every part', () => {
    expect(Object.keys(FOCUS_OUTLINE_PARTS_NONE)).toEqual(
      Object.keys(FOCUS_OUTLINE_PARTS),
    );
    for (const value of Object.values(FOCUS_OUTLINE_PARTS_NONE)) {
      expect(value).toBe('');
    }
  });

  it('keeps the values the StyleX subpath published', () => {
    expect(FROM_STYLEX).toBe(FOCUS_OUTLINE_PARTS);
    expect(FROM_STYLEX_NONE).toBe(FOCUS_OUTLINE_PARTS_NONE);
  });
});
