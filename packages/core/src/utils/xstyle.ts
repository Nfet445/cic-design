// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file xstyle.ts
 * @input a consumer's `xstyle` value
 * @output the `{className, style}` pair an element needs
 * @position Consumer override slot; every component reads it through
 *   `mergeProps(base, xstyleProps(xstyle), classes, style)`
 *
 * `xstyle` is the consumer's escape hatch. A class is passed as is, and the CSS
 * cascade determines its priority. A `CSSProperties` object sets inline styles.
 *
 * ```tsx
 * <Button xstyle="my-app-button" />
 * <Button xstyle={{'--button-width': '12rem'}} />
 * ```
 */

import * as stylex from '@stylexjs/stylex';
import type {
  CompiledStyles,
  InlineStyles,
  StyleXArray,
  StyleXStyles,
} from '@stylexjs/stylex';

type CSSCustomProperties = {
  [key: `--${string}`]: string | number | undefined;
};

// Keep React.CSSProperties in the union so typed CSSProperties values stay
// assignable. Forbid array and string keys so the custom-property index
// signature does not admit array-like or string-like objects.
type ForbiddenNonCssKeys = {
  [
    K in Exclude<
      keyof ReadonlyArray<unknown> | keyof string,
      keyof React.CSSProperties | 'toString' | 'toLocaleString' | 'valueOf'
    >
  ]?: never;
} & {
  [key: number]: never;
};

type AstryxStyleObject = React.CSSProperties &
  CSSCustomProperties &
  ForbiddenNonCssKeys & {
    // React DOM calls this method on the style object during rendering.
    hasOwnProperty: (key: PropertyKey) => boolean;
  };

/**
 * A consumer's override: a class, a style object, a legacy StyleX value, or a
 * list of those. Inline style objects merge left to right. Class declarations
 * follow the CSS cascade.
 *
 * At any nesting depth, a list shaped like a legacy dynamic StyleX tuple takes
 * precedence over the same shape as a consumer list: one or two compiled
 * StyleX sheets followed by an inline object. To use the object as a consumer
 * inline override, nest it separately: `[sheet, [object]]`. This matters when
 * a property is `undefined`: a consumer object clears an earlier inline value,
 * while StyleX skips it in a dynamic tuple.
 */
export type AstryxXStyle =
  | string
  | React.CSSProperties
  | AstryxStyleObject
  | StyleXStyles
  | ReadonlyArray<AstryxXStyle | false | null | undefined>;

export type XStyleProps = {
  className?: string;
  'data-style-src'?: string;
  style?: React.CSSProperties;
};

/** One argument of a legacy StyleX slot, as `stylex.props` takes it. */
type LegacyStyleXArgument = StyleXArray<
  | CompiledStyles
  | Readonly<[CompiledStyles, InlineStyles]>
  | boolean
  | null
  | undefined
>;

/**
 * Legacy-only slots pass their arguments through without consumer-list
 * semantics, so a nested StyleX list keeps StyleX's rules (an `undefined`
 * inline entry does not clear an earlier value). A class string is lifted out
 * at any nesting depth and joins `className`; a plugin channel that used to
 * carry only StyleX values can now contribute a class without changing how the
 * values around it resolve. Everything else reaches `stylex.props` as it is:
 * a plain object is an inline style there (it carries no `$$css` mark), and a
 * dynamic tuple keeps its own inline entry.
 */
export function legacyXstyleProps(
  ...styles: ReadonlyArray<AstryxXStyle>
): ReturnType<typeof stylex.props> {
  const styleXValues: LegacyStyleXArgument[] = [];
  const classes: string[] = [];
  const collect = (value: AstryxXStyle | false | null | undefined): void => {
    if (typeof value === 'string') {
      classes.push(value);
      return;
    }
    // `stylex.props` flattens lists, so lifting classes from a nested list
    // leaves the order of the values around them unchanged.
    if (Array.isArray(value)) {
      if (isDynamicTuple(value)) {
        styleXValues.push(value as LegacyStyleXArgument);
        return;
      }
      for (const entry of value as ReadonlyArray<
        AstryxXStyle | false | null | undefined
      >) {
        collect(entry);
      }
      return;
    }
    styleXValues.push(value as LegacyStyleXArgument);
  };
  for (const style of styles) {
    collect(style);
  }
  const resolved = stylex.props(...styleXValues);
  return classes.length === 0
    ? resolved
    : {
        ...resolved,
        className: [resolved.className, ...classes].filter(Boolean).join(' '),
      };
}

/**
 * Classify an `xstyle` value into the two slots an element accepts.
 *
 * A list is flattened left to right: classes join, style objects shallow-merge
 * so the later one wins, and every StyleX value in the list resolves together
 * in one call, because two resolutions of equal-specificity classes would be
 * decided by the sheet's order rather than by the list's. A component that
 * composes its own paint with the caller's value passes one list, and the
 * caller's entry sits last so it still wins.
 *
 * A StyleX value is still accepted while the package ships StyleX; that branch
 * goes away with the last `*.stylex` export, and the prop's type narrows to
 * `string | React.CSSProperties` in the same change.
 */
export function xstyleProps(xstyle?: AstryxXStyle): XStyleProps {
  return resolveXstyle(xstyle);
}

export function composeXstyle(
  styles: ReadonlyArray<
    CompiledStyles | StyleXStyles | false | null | undefined
  >,
  xstyle?: AstryxXStyle,
): XStyleProps {
  return mergeXStyleList([...styles, xstyle]);
}

function resolveXstyle(xstyle?: AstryxXStyle | CompiledStyles): XStyleProps {
  if (xstyle == null) {
    return {};
  }
  if (Array.isArray(xstyle)) {
    return mergeXStyleList([xstyle]);
  }
  if (typeof xstyle === 'string') {
    return xstyle.length > 0 ? {className: xstyle} : {};
  }
  const legacy = xstyle as StyleXStyles;
  if (isStyleXValue(legacy)) {
    return legacyXstyleProps(legacy);
  }
  return {style: xstyle as React.CSSProperties};
}

function mergeXStyleList(
  values: ReadonlyArray<
    AstryxXStyle | CompiledStyles | false | null | undefined
  >,
): XStyleProps {
  // Every StyleX value in the list resolves in ONE `stylex.props` call: two
  // separate calls would hand back two classes of equal specificity, and the
  // sheet's order would then decide which one wins instead of the list's.
  const styleXValues: StyleXStyles[] = [];
  const parts: XStyleProps[] = [];
  const inlineOwners = new Map<string, XStyleProps>();
  let firstStyleX: XStyleProps | undefined;
  function collect(
    value: AstryxXStyle | CompiledStyles | false | null | undefined,
  ): void {
    if (value == null || value === false) {
      return;
    }
    if (isCompiledSheet(value) || isDynamicTuple(value)) {
      const part: XStyleProps = {};
      firstStyleX ??= part;
      parts.push(part);
      styleXValues.push(value);
      if (Array.isArray(value)) {
        for (const [key, entry] of Object.entries(value[value.length - 1])) {
          // StyleX ignores undefined; it does not take ownership of the key.
          if (entry !== undefined) {
            inlineOwners.set(key, part);
          }
        }
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        collect(entry);
      }
      return;
    }
    parts.push(resolveXstyle(value));
  }
  for (const value of values) {
    collect(value);
  }
  const merged: XStyleProps = {};
  if (firstStyleX) {
    const resolved = legacyXstyleProps(...styleXValues);
    firstStyleX.className = resolved.className;
    if (resolved['data-style-src']) {
      merged['data-style-src'] = resolved['data-style-src'];
    }
    // A resolved variable belongs only at its last writer. Replaying it at a
    // later static sheet would overwrite an intervening consumer style.
    for (const [key, entry] of Object.entries(resolved.style ?? {})) {
      const owner = inlineOwners.get(key);
      if (owner) {
        owner.style = {...owner.style, [key]: entry};
      } else {
        // No inline entry claimed the key (an undefined one does not), so it
        // belongs to the resolved StyleX output itself.
        firstStyleX.style = {...firstStyleX.style, [key]: entry};
      }
    }
  }
  const classes: string[] = [];
  let style: React.CSSProperties | undefined;
  for (const part of parts) {
    if (part.className) {
      classes.push(part.className);
    }
    if (!part.style) {
      continue;
    }
    for (const [key, value] of Object.entries(part.style)) {
      // An explicit `undefined` clears the value an earlier entry set.
      style = {...style, [key]: value};
    }
  }
  if (classes.length > 0) {
    merged.className = classes.join(' ');
  }
  if (style) {
    merged.style = style;
  }
  return merged;
}

function isCompiledSheet(value: unknown): value is CompiledStyles {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    (value as {$$css?: unknown}).$$css != null
  );
}

// StyleX emits one or two sheets followed by the inline object. A consumer
// list with exactly this shape is indistinguishable and keeps StyleX semantics.
function isDynamicTuple(value: unknown): value is StyleXStyles {
  if (!Array.isArray(value) || (value.length !== 2 && value.length !== 3)) {
    return false;
  }
  const inline = value[value.length - 1];
  return (
    isCompiledSheet(value[0]) &&
    (value.length === 2 || isCompiledSheet(value[1])) &&
    typeof inline === 'object' &&
    inline !== null &&
    !Array.isArray(inline) &&
    !isCompiledSheet(inline)
  );
}

/**
 * A StyleX value is marked by `$$css`; a style object is not. A list counts
 * as StyleX only when every non-empty entry is a StyleX value. Mixed lists
 * need separate handling so consumer classes and styles are not passed to StyleX.
 */
export function isStyleXValue(value: unknown): value is StyleXStyles {
  if (Array.isArray(value)) {
    let hasStyleX = false;
    for (const member of value) {
      if (member == null || member === false) {
        continue;
      }
      if (!isStyleXValue(member)) {
        return false;
      }
      hasStyleX = true;
    }
    return hasStyleX;
  }
  return isCompiledSheet(value);
}
