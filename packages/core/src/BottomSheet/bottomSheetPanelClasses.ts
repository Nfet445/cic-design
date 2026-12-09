// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file bottomSheetPanelClasses.ts
 * @input The panel's height state, its keyboard inset, and the sheet's custom
 *   properties
 * @output Utility class strings for the sheet, the grab bar, the scrolling
 *   body, the content box and the band its block-start padding clears
 * @position BottomSheet style primitives; scanned by the Tailwind build
 *
 * `pointer-events` has two arms in one class set and both may apply in a
 * render, so the function prints one arm at a time. Motion classes select
 * exclusive states where declarations would otherwise compete.
 *
 * The block-start arms below repeat `.astryx-bottom-sheet`, the sheet's own
 * class, so their ancestor compound outranks the single-class layout container
 * rules that publish and apply the same padding in this same layer.
 */

import type {CSSProperties} from 'react';

import type {SpacingStep} from '../utils/types';
import {tw} from '../utils/tw';

/**
 * The keyboard inset is a value, not a variant: the content box's `::after`
 * reads it from a variable this element writes inline, so a consumer `xstyle`
 * still overrides the reservation.
 */
export type BottomSheetPanelInstanceStyle = CSSProperties &
  Partial<Record<'--astryx-bottom-sheet-keyboard-inset', string>>;

const SHEET = tw(
  'box-border',
  'relative',
  'flex',
  'flex-col',
  'min-h-0',
  'w-full',
  'max-w-[640px]',
  'bg-[var(--color-background-surface)]',
  // A hairline on the three edges that face the scrim, so the sheet's side
  // edges stay visible in dark mode. The block-end edge sits below the
  // viewport and carries none.
  '[border-block-start-width:var(--border-width)]',
  '[border-block-start-style:solid]',
  '[border-block-start-color:var(--color-border)]',
  '[border-inline-start-width:var(--border-width)]',
  '[border-inline-start-style:solid]',
  '[border-inline-start-color:var(--color-border)]',
  '[border-inline-end-width:var(--border-width)]',
  '[border-inline-end-style:solid]',
  '[border-inline-end-color:var(--color-border)]',
  'rounded-t-[var(--radius-container)]',
  'shadow-[var(--shadow-high)]',
  'outline-none',
  'overflow-hidden',
  'pb-[calc(env(safe-area-inset-bottom,0px)_+_var(--_sheet-reserve,48px))]',
  'mb-[calc(-1_*_var(--_sheet-reserve,48px))]',
  'will-change-[transform,opacity]',
);

export function bottomSheetMotionClassName({
  isClosing,
  isCrossFade,
  isFading,
  isEntrySettled,
}: {
  isClosing: boolean;
  isCrossFade: boolean;
  isFading: boolean;
  isEntrySettled: boolean;
}): string {
  return tw(
    '[transition-property:transform,opacity]',
    isEntrySettled
      ? '[transition-duration:0.01s]'
      : isClosing && isCrossFade
        ? '[transition-duration:0.01s,200ms]'
        : tw(
            '[transition-duration:var(--duration-medium)]',
            'motion-reduce:[&.astryx-bottom-sheet]:[transition-duration:0.01s]',
            'motion-reduce:pointer-coarse:[&.astryx-bottom-sheet.astryx-bottom-sheet]:[transition-duration:0.01s,200ms]',
          ),
    isClosing
      ? tw(
          '[transition-timing-function:var(--ease-exit)]',
          'pointer-coarse:[&.astryx-bottom-sheet]:[transition-timing-function:cubic-bezier(0.3,0,0.6,0.6)]',
        )
      : '[transition-timing-function:var(--ease-standard)]',
    isClosing && !isCrossFade
      ? tw(
          '[transform:translateY(100%)]',
          'motion-reduce:[&.astryx-bottom-sheet]:[transform:translateY(0)]',
        )
      : '[transform:translateY(0)]',
    isFading || (isClosing && isCrossFade)
      ? 'opacity-0'
      : tw(
          'opacity-100',
          isClosing &&
            'motion-reduce:pointer-coarse:[&.astryx-bottom-sheet]:opacity-0',
        ),
    '[@starting-style]:[&.astryx-bottom-sheet.astryx-bottom-sheet]:[transform:translateY(100%)]',
    'motion-reduce:[@starting-style]:[&.astryx-bottom-sheet.astryx-bottom-sheet.astryx-bottom-sheet]:[transform:translateY(0)]',
    '[@starting-style]:[&.astryx-bottom-sheet.astryx-bottom-sheet]:opacity-100',
    'motion-reduce:pointer-coarse:[@starting-style]:[&.astryx-bottom-sheet.astryx-bottom-sheet.astryx-bottom-sheet]:opacity-0',
    '[--_sheet-scrim-opacity:initial]',
    '[--_sheet-scrim-duration:initial]',
    '[--_sheet-scrim-easing:initial]',
  );
}

export interface BottomSheetPanelClassState {
  /** The sheet occupies 'hug' rather than its height budget. */
  isHug: boolean;
  /** A retained sheet that took no pointer input. */
  isInactive: boolean;
}

/** The class set of the sheet panel. */
export function bottomSheetPanelClassName({
  isHug,
  isInactive,
}: BottomSheetPanelClassState): string {
  return tw(
    SHEET,
    isHug
      ? tw('h-fit', 'max-h-[calc(92dvh_+_var(--_sheet-reserve,48px))]')
      : '[height:calc(var(--_sheet-budget)_+_var(--_sheet-reserve,48px))]',
    isInactive ? 'pointer-events-none' : 'pointer-events-auto',
  );
}

// The bar floats over the body rather than taking a row in the flex column, so
// scrolled content rides up under the pill.
const HANDLE_BAR = tw(
  'absolute',
  'inset-block-start-0',
  'inset-inline-start-0',
  'inset-inline-end-0',
  'z-1',
  'flex',
  'items-center',
  'justify-center',
  'h-[var(--spacing-6)]',
  // Opaque surface behind the pill itself, fading out across the lower half
  // so content emerging below has no visible cut line.
  'bg-[linear-gradient(to_bottom,var(--color-background-surface)_60%,transparent)]',
  // WebKit can draw this bar under the scrolling body's own layer while the
  // sheet's transform animates; a layer of its own keeps it above the body.
  'will-change-transform',
  'touch-pinch-zoom',
  'cursor-grab',
  '[&:is(:disabled,[aria-disabled="true"])]:cursor-default',
  // The pill is decoration on the grab bar itself, with no role.
  "before:content-['']",
  'before:w-[var(--size-element-lg)]',
  'before:h-[var(--spacing-1)]',
  'before:rounded-[var(--radius-full)]',
  'before:bg-[var(--color-border)]',
);

/** The class set of the floating grab bar. */
export const bottomSheetHandleBarClassName = HANDLE_BAR;

const BODY = tw(
  'grow',
  'min-h-0',
  'box-border',
  'touch-pan-y',
  '[outline-offset:0]',
  'focus-visible:[outline-offset:calc(-1*var(--focus-outline-width))]',
  // The scrolling area paints the surface across the sheet's whole inner box,
  // so a theme's inset --shadow-high ring shows evenly instead of only in the
  // gap where opaque content ends.
  'bg-[var(--color-background-surface)]',
  'pb-0',
);

/** The keyboard's scroll padding at the end of a Tall sheet's content. */
const TALL_KEYBOARD_BODY = '[scroll-padding-block-end:48px]';

/** The class set of the scrolling body. */
export function bottomSheetBodyClassName(isTall: boolean): string {
  return tw(BODY, isTall && TALL_KEYBOARD_BODY);
}

const CONTENT = tw('flow-root', 'box-border', 'h-full', 'min-h-fit');

// In flow after the content's own children, so its height stays inside the
// content box Firefox resolves as `auto` in the block axis.
const TALL_KEYBOARD_CONTENT = tw(
  "after:content-['']",
  'after:block',
  'after:h-0',
  'after:pointer-events-none',
);

/** The content box's class set, with the keyboard inset its `::after` reserves. */
export function bottomSheetContentClassName({
  isTall,
  hasKeyboardInset,
}: {
  isTall: boolean;
  hasKeyboardInset: boolean;
}): string {
  return tw(
    CONTENT,
    isTall && TALL_KEYBOARD_CONTENT,
    hasKeyboardInset && 'after:h-[var(--astryx-bottom-sheet-keyboard-inset)]',
  );
}

// An explicit padding publishes only the part past the grab bar's band, so a
// Section that escapes the published padding still starts below the bar.
const PAST_GRAB_BAR: Record<SpacingStep, string> = {
  0: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-0)_-_var(--spacing-6)),0px)]',
  0.5: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-0-5)_-_var(--spacing-6)),0px)]',
  1: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-1)_-_var(--spacing-6)),0px)]',
  1.5: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-1-5)_-_var(--spacing-6)),0px)]',
  2: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-2)_-_var(--spacing-6)),0px)]',
  3: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-3)_-_var(--spacing-6)),0px)]',
  4: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-4)_-_var(--spacing-6)),0px)]',
  5: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-5)_-_var(--spacing-6)),0px)]',
  6: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-6)_-_var(--spacing-6)),0px)]',
  8: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-8)_-_var(--spacing-6)),0px)]',
  10: '[.astryx-bottom-sheet_&]:[--container-padding-block-start:max(calc(var(--spacing-10)_-_var(--spacing-6)),0px)]',
};

/** What an explicit padding step publishes past the grab bar's band. */
export function bottomSheetPastGrabBarClassName(padding: SpacingStep): string {
  return PAST_GRAB_BAR[padding];
}

/**
 * The band under the grab bar, applied on top of the published padding:
 * `max(padding, the bar)` in all.
 */
export const bottomSheetClearsGrabBarClassName =
  '[.astryx-bottom-sheet_&]:[padding-block-start:calc(var(--container-padding-block-start,_0px)_+_var(--spacing-6))]';
