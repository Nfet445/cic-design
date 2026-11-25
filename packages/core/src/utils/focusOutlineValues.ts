// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file focusOutlineValues.ts
 * @input The `--focus-outline-*` token references
 * @output The standard focus ring as plain CSS values, for a control that
 *   applies it imperatively
 * @position Plain module beside `focusOutline.stylex.ts`; the `.stylex`
 *   module keeps the StyleX styles, this one the values a hook writes
 *
 * Longhands, not the `outline` shorthand, for the same reason the styles are:
 * a shorthand resets every longhand it covers, so a caller could not re-color
 * the ring without restating its width and style. Keys are camelCase to match
 * `HTMLElement.style`, so `FOCUS_OUTLINE_PARTS` spreads straight onto an
 * element.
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
