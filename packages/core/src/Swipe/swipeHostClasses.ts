// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file swipeHostClasses.ts
 * @input The travel the gesture writes on the row root, physical px
 * @output The class a swipeable row's root takes
 * @position Style primitives; createSwipe.ts hands the class to a row through
 *   the Swipe value, and Item.tsx applies it on both swipe paths
 *
 * The root translates by the travel the gesture writes on it every frame (see
 * useSwipeAction). `pan-y` lets the browser keep scrolling the list while the
 * row owns horizontal movement. `pinch-zoom` leaves a two-finger pinch that
 * starts on the row to the browser, so the page stays zoomable (WCAG 1.4.4).
 */

import {tw} from '../utils/tw';

/**
 * The travel the swipe writes on the row root (useSwipeAction.ts).
 *
 * `String.raw` keeps the `\_` in the class the element carries: the underscore
 * starts a private variable's name and must survive Tailwind's arbitrary-value
 * rule that reads an unescaped underscore as a space. A plain string literal
 * would drop the backslash, and the built selector would no longer match.
 */
export const swipeHostClassName = tw(
  '[touch-action:pan-y_pinch-zoom]',
  String.raw`[transform:translate3d(var(--\_item-swipe-travel,0px),0,0)]`,
);
