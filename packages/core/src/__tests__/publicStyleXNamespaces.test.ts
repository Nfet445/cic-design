// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file publicStyleXNamespaces.test.ts
 * @input Every `.stylex` subpath that @astryxdesign/core exports
 * @output Asserts the public `.stylex` subpaths hold no `stylex.create`
 *   namespace: the remaining ones export variables, constants, a marker or
 *   class builders. The runtime test keeps the checked list equal to the
 *   exported subpaths.
 * @position Guard over the public StyleX exports of packages/core
 */

import fs from 'node:fs';
import path from 'node:path';
import {describe, expect, expectTypeOf, it} from 'vitest';
import * as layerAnimations from '@astryxdesign/core/Layer/layerAnimations.stylex';
import * as layerTextReset from '@astryxdesign/core/Layer/layerTextReset.stylex';
import * as layerViewportInset from '@astryxdesign/core/Layer/layerViewportInset.stylex';
import * as container from '@astryxdesign/core/Layout/container.stylex';
import * as edgeCompensation from '@astryxdesign/core/Layout/edgeCompensation.stylex';
import * as padding from '@astryxdesign/core/Layout/padding.stylex';
import * as stack from '@astryxdesign/core/Stack/stack.stylex';
import * as stackItem from '@astryxdesign/core/Stack/stackItem.stylex';
import * as text from '@astryxdesign/core/Text/text.stylex';
import * as dataTokens from '@astryxdesign/core/theme/dataTokens.stylex';
import * as tokens from '@astryxdesign/core/theme/tokens.stylex';

/**
 * The exported `.stylex` subpaths, each with the exports that `stylex.create`
 * made. A subpath with no style namespace exports only variables, constants,
 * a marker or style builders.
 */
const styleNamespacesBySubpath = {
  './Layer/layerAnimations.stylex': [],
  './Layer/layerTextReset.stylex': [],
  './Layer/layerViewportInset.stylex': [],
  './Layout/container.stylex': [],
  './Layout/edgeCompensation.stylex': [],
  './Layout/padding.stylex': [],
  './Stack/stack.stylex': [],
  './Stack/stackItem.stylex': [],
  './Text/text.stylex': [],
  './theme/dataTokens.stylex': [],
  './theme/tokens.stylex': [],
} as const;

const modulesBySubpath: Readonly<
  Record<keyof typeof styleNamespacesBySubpath, object>
> = {
  './Layer/layerAnimations.stylex': layerAnimations,
  './Layer/layerTextReset.stylex': layerTextReset,
  './Layer/layerViewportInset.stylex': layerViewportInset,
  './Layout/container.stylex': container,
  './Layout/edgeCompensation.stylex': edgeCompensation,
  './Layout/padding.stylex': padding,
  './Stack/stack.stylex': stack,
  './Stack/stackItem.stylex': stackItem,
  './Text/text.stylex': text,
  './theme/dataTokens.stylex': dataTokens,
  './theme/tokens.stylex': tokens,
};

function isCompiledStyle(value: unknown): boolean {
  return value != null && typeof value === 'object' && '$$css' in value;
}

/**
 * Whether a module export is a namespace that `stylex.create` made. Each value
 * is a compiled style, or a dynamic style: a function that returns a compiled
 * style and its inline styles.
 */
function isStyleNamespace(value: unknown): boolean {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const styles: unknown[] = Object.values(value);
  return (
    styles.length > 0 &&
    styles.every(style => {
      if (typeof style !== 'function') {
        return isCompiledStyle(style);
      }
      const result: unknown = style('0');
      return Array.isArray(result) && isCompiledStyle(result[0]);
    })
  );
}

describe('public .stylex subpaths', () => {
  it('cover every exported .stylex subpath and carry no style namespace', () => {
    const packageJson = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8'),
    ) as {exports: Record<string, unknown>};
    const stylexSubpaths = Object.keys(packageJson.exports)
      .filter(subpath => subpath.endsWith('.stylex'))
      .sort();
    expect(Object.keys(styleNamespacesBySubpath).sort()).toEqual(
      stylexSubpaths,
    );

    for (const [subpath, module] of Object.entries(modulesBySubpath)) {
      const namespaces = Object.entries(module)
        .filter(([, value]) => isStyleNamespace(value))
        .map(([name]) => name)
        .sort();
      expect({subpath, namespaces}).toEqual({
        subpath,
        namespaces: [
          ...styleNamespacesBySubpath[
            subpath as keyof typeof styleNamespacesBySubpath
          ],
        ].sort(),
      });
    }
  });

  it('build styles that fit their use', () => {
    // Moved ahead of StyleX: these build class names now.
    expectTypeOf<
      ReturnType<typeof container.container> extends string ? true : false
    >().toEqualTypeOf<true>();
    expectTypeOf<
      ReturnType<typeof stack.stack> extends string ? true : false
    >().toEqualTypeOf<true>();
    expectTypeOf<
      ReturnType<typeof stackItem.stackItem> extends string ? true : false
    >().toEqualTypeOf<true>();
  });
});
