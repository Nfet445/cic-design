// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file menuRowStateClasses.ts
 * @input Reads the row paint variables a held pointer sets on the row
 * @output The focused and held fills of a menu row, and the ring's inset
 * @position Style primitives; scanned by the Tailwind build
 *
 * The fill is drawn through one variable, so the row's `:active` paint stays
 * above its `:focus` fill as the two declarations did inside one StyleX
 * style. A menu row also composes the shared hover and press overlay, whose
 * `:active:hover` and press-attribute arms reach (0,3,0): the paint rule
 * repeats the element's own `[class]` to reach (0,4,0), so the row's fill wins
 * whatever order the sheet prints in.
 */

import {tw} from '../utils/tw';

/**
 * The fill and the inset ring offset every menu row shares. The row paints
 * the hover overlay on focus, and the pressed overlay while a held finger or
 * pen lights it (`menuPressLitRowClassName` sets the variable).
 */
const MENU_ROW_STATE_CLASS = tw(
  '[--_menu-row-paint:transparent]',
  '[&:focus]:[--_menu-row-paint:var(--_menu-row-focus-paint,var(--color-overlay-hover))]',
  // The ring and its offset share one tier, so the inset must outrank the
  // ring's own `focus-visible` offset.
  '[&[class][class]]:[outline-offset:calc(-1_*_var(--focus-outline-width))]',
  '[&[class][class][class]]:[background-color:var(--_menu-row-paint)]',
);

/** The row's `:focus` fill and its inset ring offset. */
export const menuRowStateClassName = MENU_ROW_STATE_CLASS;

/**
 * The item row and the sub-menu trigger also repaint the held look: the
 * pressed paint only where hover exists. Under a finger the row a press BEGAN
 * on would otherwise stay painted while the highlight (focus) moves to the
 * row under the finger — two rows lit. A held finger or pen sets
 * `--_menu-row-active-paint` on the menu, so only the lit row keeps the look.
 */
export const menuRowPaintedStateClassName = tw(
  MENU_ROW_STATE_CLASS,
  '[@media(hover:hover)]:[&[class]:active:where(:not(:disabled,[aria-disabled=true]))]:[--_menu-row-paint:var(--_menu-row-active-paint,var(--color-overlay-pressed))]',
);
