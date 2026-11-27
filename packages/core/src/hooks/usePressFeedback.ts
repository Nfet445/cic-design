// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

/**
 * @file usePressFeedback.ts
 * @input The document-level press controller (utils/pressFeedback.ts)
 * @output Exports usePressFeedback
 * @position Core hook; every component that paints a press calls it and
 *   spreads its result on the element that paints
 *
 * SYNC: When modified, update:
 * - /packages/core/src/hooks/index.ts
 * - /packages/core/src/hooks/usePressFeedback.doc.mjs
 * - /packages/core/src/utils/pressFeedback.ts
 */

import {useEffect} from 'react';
import {installPressFeedback, pressableProps} from '../utils/pressFeedback';

/**
 * Mark an element as a pressable surface of the touch press model, and make
 * sure the document-level controller that drives it is installed.
 *
 * Spread the result on the element that paints the press, and compose
 * `interactionOverlayBackgroundImageClassName` and
 * `interactionOverlayPressedAlphaClassName` (from `@astryxdesign/core/utils`)
 * on the same element: the image arm draws the system's hover and press
 * overlay, and the alpha arm carries the press's strength and release. Under
 * a finger the controller tracks the press the way UIKit tracks a control and
 * writes its attribute on the element while the press is held and for the
 * release; the composed classes paint the pressed token on the first frame
 * and fade it over the release, keeping `:active` for a mouse on a desktop.
 * On a phone or
 * tablet the stylesheet drops `:active` for every press, so the controller
 * also paints a mouse, trackpad or Space-key press there, at once. A press is
 * themed through `--color-overlay-pressed`, which the hold, the flash and the
 * fade all read.
 * Every Astryx component that paints a press already does this; reach for it
 * when a local component paints its own press and must behave like the rest
 * of the system under a finger.
 *
 * Installation is shared and counted: the first mounted pressable installs
 * the controller, the last one to unmount removes it. No per-element listener
 * or state is added — a press costs one attribute write on one element.
 *
 * @example
 * ```
 * const pressable = usePressFeedback();
 * return (
 *   <button
 *     {...pressable}
 *     className={[
 *       ownButtonClassName,
 *       interactionOverlayBackgroundImageClassName,
 *       interactionOverlayPressedAlphaClassName,
 *     ].join(' ')}
 *   />
 * );
 * ```
 */
export function usePressFeedback(): typeof pressableProps {
  // Syncs the shared document listener for press feedback with this mount.
  useEffect(() => installPressFeedback(), []);
  return pressableProps;
}
