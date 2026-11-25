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

/* eslint-disable no-useless-escape -- A class escapes the underscore that
   starts a private variable's name, so the stylesheet build reads it as
   literal; JavaScript reads the same string as a plain underscore. */

import {tw} from '../utils/tw';

/** The travel the swipe writes on the row root (useSwipeAction.ts). */
export const swipeHostClassName = tw(
  '[touch-action:pan-y_pinch-zoom]',
  '[transform:translate3d(var(--\_item-swipe-travel,0px),0,0)]',
);
