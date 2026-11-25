// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file interactionOverlayClasses.ts
 * @input The theme's overlay colours, the registered `--astryx-press-alpha`
 *   strength and `astryxPressRelease` keyframes from `tailwind/astryx.input.css`
 * @output The class arms of the system's hover and press overlay — the image
 *   one, beside `interactionOverlayStyles.backgroundImage`, the two colour ones,
 *   beside `backgroundColor` and `pressedBackgroundColor`, and the touch press
 *   strength/release arm, beside `pressedAlpha`
 * @position Published from `@astryxdesign/core/utils` for a composer that draws
 *   the overlay on its own surface without StyleX; the Tailwind build scans it
 *   for class names
 *
 * SYNC: When modified, update:
 * - /packages/core/src/Layout/tailwindStylesheet.source-build.test.mjs
 * - /packages/core/tailwind/astryx.input.css (`@property --astryx-press-alpha`,
 *   `@keyframes astryxPressRelease`)
 *
 * The press arrives as the `data-astryx-press` attribute the controller writes
 * (`on` while the press is held, `fading` through the release); its strength
 * `--astryx-press-alpha` and release animation belong to
 * `interactionOverlayPressedAlphaClassName` (and `interactionOverlayStyles.pressedAlpha`
 * for StyleX callers), and the paint arms read `--_press-paint-image` with a
 * full-strength fallback when composed alone.
 */

import {tw} from './tw';

/* eslint-disable @astryx/no-raw-private-attribute -- Tailwind scans class text,
   so the press attribute has to appear literally in a class name; the owner
   module cannot supply it through interpolation. Doubling the attribute raises
   the arm above the hover and `:active` arms, whose pseudo-classes carry the
   same weight as one attribute. */
/**
 * The hover and press overlay as a `background-image` on the surface itself:
 * the hover token under a fine pointer, the pressed token on `:active`, and the
 * controller's paint while it holds the press attribute.
 *
 * A coarse pointer drops the `:active` paint: a finger raises it through the
 * controller's attribute instead, and a touch surface would otherwise paint
 * both. Disabled and `aria-disabled` surfaces paint nothing.
 */
export const interactionOverlayBackgroundImageClassName = tw(
  '[@media(hover:hover)]:[&:hover:where(:not(:disabled,[aria-disabled=true]))]:[background-image:linear-gradient(var(--color-overlay-hover),var(--color-overlay-hover))]',
  '[@media(hover:hover)]:[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-image:linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed))]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-image:linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed))]',
  // Win over hover without changing the existing coarse + hover overlap.
  '[@media(hover:hover)_and_(not_(pointer:coarse))]:[&:active:hover:where(:not(:disabled,[aria-disabled=true])):where(:not([data-astryx-press=on],[data-astryx-press=fading]))]:[background-image:linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed))]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:pointer-coarse:[background-image:none]',
  '[&[data-astryx-press=on][data-astryx-press=on]]:[background-image:var(--_press-paint-image,linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed)))]',
  '[&[data-astryx-press=fading][data-astryx-press=fading]]:[background-image:var(--_press-paint-image,linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed)))]',
);

/**
 * The same overlay as a `background-color`, for a surface whose state fill is
 * a colour and not an image: the hover token under a fine pointer, the pressed
 * token on `:active`, and the controller's paint while it holds the press
 * attribute.
 *
 * Activation of the press also paints an image on the surface (the image arm
 * above, or a layer the surface owns); both press arms drop the colour so the
 * press paints once.
 */
export const interactionOverlayBackgroundColorClassName = tw(
  '[@media(hover:hover)]:[&:hover:where(:not(:disabled,[aria-disabled=true]))]:[background-color:var(--color-overlay-hover)]',
  '[@media(hover:hover)_and_(not_(pointer:coarse))]:[&:active:hover:where(:not(:disabled,[aria-disabled=true])):where(:not([data-astryx-press=on],[data-astryx-press=fading]))]:[background-color:var(--color-overlay-pressed)]',
  '[@media(hover:hover)]:[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-color:var(--color-overlay-pressed)]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-color:var(--color-overlay-pressed)]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:pointer-coarse:[background-color:transparent]',
  '[&[data-astryx-press=on][data-astryx-press=on]]:[background-color:transparent]',
  '[&[data-astryx-press=fading][data-astryx-press=fading]]:[background-color:transparent]',
);

/**
 * The pressed colour alone, for a control whose hover answer is its own: a
 * press paints the system's pressed overlay without adding a hover fill the
 * control never had.
 */
export const interactionOverlayPressedBackgroundColorClassName = tw(
  '[@media(hover:hover)]:[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-color:var(--color-overlay-pressed)]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:[background-color:var(--color-overlay-pressed)]',
  '[&:active:where(:not(:disabled,[aria-disabled=true]))]:pointer-coarse:[background-color:transparent]',
  '[&[data-astryx-press=on][data-astryx-press=on]]:[background-color:transparent]',
  '[&[data-astryx-press=fading][data-astryx-press=fading]]:[background-color:transparent]',
);

/**
 * The touch press's strength and release, and no paint of its own, for the
 * element the controller writes to when the pressed paint lives elsewhere
 * (a card's or thumbnail's `::after`, an indicator wrapper, a tab's hover
 * layer). Declares `--_press-paint` and `--_press-paint-image` at
 * `--astryx-press-alpha`, sets the strength to 1 on `on` and `fading`, and
 * animates it 1 → 0 on `fading` over the theme's exit tokens.
 */
export const interactionOverlayPressedAlphaClassName = tw(
  '[--_press-paint:color-mix(in_srgb,var(--color-overlay-pressed)_calc(var(--astryx-press-alpha)*100%),transparent)]',
  '[--_press-paint-image:linear-gradient(var(--_press-paint),var(--_press-paint))]',
  '[&[data-astryx-press=on]]:[--astryx-press-alpha:1]',
  '[&[data-astryx-press=fading]]:[--astryx-press-alpha:1]',
  '[&[data-astryx-press=fading]]:[animation-name:astryxPressRelease]',
  '[&[data-astryx-press=fading]]:[animation-duration:var(--duration-exit)]',
  '[&[data-astryx-press=fading]]:motion-reduce:[animation-duration:min(var(--duration-exit),200ms)]',
  '[&[data-astryx-press=fading]]:[animation-timing-function:var(--ease-exit)]',
  '[&[data-astryx-press=fading]]:[animation-fill-mode:both]',
);
/* eslint-enable @astryx/no-raw-private-attribute */
