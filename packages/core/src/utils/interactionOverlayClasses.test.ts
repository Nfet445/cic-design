// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file interactionOverlayClasses.test.ts
 * @input The colour arms of the shared overlay class map
 * @output Asserts each colour arm keeps the hover and press arms its StyleX
 *   twin (interactionOverlay.stylex.ts) declares: the pointer guards, the
 *   coarse-pointer drop, and the two press arms that yield to the image
 * @position Beside utils/interactionOverlayClasses.ts; the stylesheet test
 *   (Layout/tailwindStylesheet.source-build.test.mjs) asserts the built rules
 */

import {describe, expect, it} from 'vitest';
import {reducedMotionCrossFade} from '../motion/uikit/timing';
import {
  interactionOverlayBackgroundColorClassName,
  interactionOverlayPressedAlphaClassName,
  interactionOverlayPressedBackgroundColorClassName,
} from './interactionOverlayClasses';

const HOVER_ARM = '[background-color:var(--color-overlay-hover)]';
const PRESSED_ARM = '[background-color:var(--color-overlay-pressed)]';

describe('the overlay colour arms', () => {
  it('paints the hover tone under a fine pointer and the press on any', () => {
    const overlay = interactionOverlayBackgroundColorClassName;
    expect(overlay).toContain(
      `[@media(hover:hover)]:[&:hover:where(:not(:disabled,[aria-disabled=true]))]:${HOVER_ARM}`,
    );
    expect(overlay).toContain(
      `[&:active:where(:not(:disabled,[aria-disabled=true]))]:${PRESSED_ARM}`,
    );
  });

  it('drops the :active paint under a coarse pointer', () => {
    for (const overlay of [
      interactionOverlayBackgroundColorClassName,
      interactionOverlayPressedBackgroundColorClassName,
    ]) {
      expect(overlay).toContain(
        `[&:active:where(:not(:disabled,[aria-disabled=true]))]:pointer-coarse:[background-color:transparent]`,
      );
    }
  });

  it('drops the colour while the controller paints the press', () => {
    for (const overlay of [
      interactionOverlayBackgroundColorClassName,
      interactionOverlayPressedBackgroundColorClassName,
    ]) {
      expect(overlay).toContain(
        '[&[data-astryx-press=on][data-astryx-press=on]]:[background-color:transparent]',
      );
      expect(overlay).toContain(
        '[&[data-astryx-press=fading][data-astryx-press=fading]]:[background-color:transparent]',
      );
    }
  });

  it('adds no hover arm to the pressed-only arm', () => {
    expect(interactionOverlayPressedBackgroundColorClassName).not.toContain(
      HOVER_ARM,
    );
  });
});

describe('the touch press strength and release arm', () => {
  it('declares the press paint formula and animates the strength 1 -> 0 on fading', () => {
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[--_press-paint:color-mix(in_srgb,var(--color-overlay-pressed)_calc(var(--astryx-press-alpha)*100%),transparent)]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[--_press-paint-image:linear-gradient(var(--_press-paint),var(--_press-paint))]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=on]]:[--astryx-press-alpha:1]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=fading]]:[--astryx-press-alpha:1]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=fading]]:[animation-name:astryxPressRelease]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=fading]]:[animation-duration:var(--duration-exit)]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      `[&[data-astryx-press=fading]]:motion-reduce:[animation-duration:min(var(--duration-exit),${reducedMotionCrossFade.durationMs}ms)]`,
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=fading]]:[animation-timing-function:var(--ease-exit)]',
    );
    expect(interactionOverlayPressedAlphaClassName).toContain(
      '[&[data-astryx-press=fading]]:[animation-fill-mode:both]',
    );
  });
});
