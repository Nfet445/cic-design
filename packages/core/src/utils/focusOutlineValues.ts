// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file focusOutlineValues.ts
 * @input The `--focus-outline-*` token references
 * @output The standard focus ring as plain CSS values, for a control that
 *   applies it imperatively
 * @position Shared values for hooks that write inline focus styles
 *
 * Use longhands so a caller can change the color without resetting the width
 * and style.
 */

import {focusVars} from '../theme/tokenVars';

/** The four longhands of the standard ring, as `HTMLElement.style` keys. */
export const FOCUS_OUTLINE_PARTS = {
  outlineWidth: focusVars['--focus-outline-width'],
  outlineStyle: focusVars['--focus-outline-style'],
  outlineColor: focusVars['--focus-outline-color'],
  outlineOffset: focusVars['--focus-outline-offset'],
} as const;

/** Clears {@link FOCUS_OUTLINE_PARTS}, one key per part so nothing lingers. */
export const FOCUS_OUTLINE_PARTS_NONE = {
  outlineWidth: '',
  outlineStyle: '',
  outlineColor: '',
  outlineOffset: '',
} as const;
