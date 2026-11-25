// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file selectorPresentationClasses.ts
 * @input The field border tokens
 * @output The shared focus-return chrome for Selector and MultiSelector
 * @position Style primitives; scanned by the Tailwind build
 *
 * A pointer-restored focus keeps `:focus-within` but not `:focus-visible`, so
 * the field box would paint its `:focus-within` border and inset shadow at
 * (0,2,0) and the chrome's `focus-within` shadow reset sits at (0,3,0). Each
 * arm repeats the element's own `[class]` to outrank them. The outline and
 * shadow arms go one step further: they also erase MultiSelector's
 * `focusOutlineWithinClassName`, whose `:has(:focus-visible)` arm is (0,3,0),
 * and settle the shadow reset against the chrome's own at the same weight.
 */

import {tw} from '../utils/tw';

/** The chrome a trigger takes while a pointer dismissal restores its focus. */
export const selectorPointerRestoredFocusClassName = tw(
  '[&[class][class]]:[border-color:var(--color-border-emphasized)]',
  '[&[class][class][class]]:[box-shadow:none]',
  '[&[class][class][class]]:[outline-width:0]',
  '[&[class][class][class]]:[outline-style:none]',
);
