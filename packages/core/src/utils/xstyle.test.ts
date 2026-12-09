// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file xstyle.test.ts
 * @input the consumer override shapes `xstyle` accepts
 * @output the `{className, style}` pair each shape produces
 * @position Guards the one place that classifies `xstyle`; a regression here
 *   silently drops a consumer's override on every component at once.
 */

import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import * as stylex from '@stylexjs/stylex';
import type {StyleXStyles} from '@stylexjs/stylex';
import {describe, expect, expectTypeOf, it} from 'vitest';
import {composeXstyle, legacyXstyleProps, xstyleProps} from './xstyle';

const probe = stylex.create({
  root: {color: 'red'},
  dynamic: (width: string | null | undefined) => ({minWidth: width}),
  otherDynamic: (width: string | undefined) => ({minWidth: width}),
});

// An aliased call stays out of the compiler, so the list reaches `stylex.props`
// as a runtime value.
const runtimeProps = stylex.props;

// Exercise the actual two-member production and three-member debug output.
const require = createRequire(import.meta.url);
const {transformSync} = require('@babel/core') as {
  transformSync: (
    source: string,
    options: Record<string, unknown>,
  ) => {code: string} | null;
};

function compileDynamicWidth(dev: boolean): typeof probe.dynamic {
  const output = transformSync(
    `const stylex = require('@stylexjs/stylex');
     const styles = stylex.create({width: value => ({minWidth: value})});
     styles.width;`,
    {
      filename: 'dynamic-width.cjs',
      babelrc: false,
      configFile: false,
      plugins: [
        [
          '@stylexjs/babel-plugin',
          {dev, enableDebugDataProp: dev, runtimeInjection: false},
        ],
      ],
    },
  );
  if (!output) {
    throw new Error('StyleX did not compile the dynamic fixture');
  }
  return runInNewContext(output.code, {
    require: () => stylex,
  }) as typeof probe.dynamic;
}

describe('legacyXstyleProps', () => {
  it('returns the same type as stylex.props', () => {
    expectTypeOf(legacyXstyleProps()).toEqualTypeOf<
      ReturnType<typeof stylex.props>
    >();
  });

  it.each([false, true])(
    'preserves StyleX runtime semantics with dev=%s',
    dev => {
      const width = compileDynamicWidth(dev);
      const dynamic = width('12rem');
      const unset = width(undefined);
      expect(dynamic).toHaveLength(dev ? 3 : 2);
      const key = '--x-minWidth';
      // Simulate an untyped plugin passing an inline object in a legacy slot.
      const pluginStyles = [
        dynamic,
        {[key]: undefined},
      ] as unknown as StyleXStyles;
      const args = [probe.root, pluginStyles, unset] as const;
      const expected = runtimeProps(...args);
      expect(expected.style).toEqual({[key]: '12rem'});
      expect(Boolean(expected['data-style-src'])).toBe(dev);
      expect(legacyXstyleProps(...args)).toStrictEqual(expected);
      expect(xstyleProps([dynamic, unset])).toStrictEqual(
        runtimeProps(dynamic, unset),
      );
    },
  );
});

describe('xstyleProps', () => {
  it('treats a class as a class', () => {
    expect(xstyleProps('my-app-button')).toEqual({className: 'my-app-button'});
  });

  it('treats a style object as inline style, so it wins over any rule', () => {
    const override = {'--button-width': '12rem'} as React.CSSProperties;
    expect(xstyleProps(override)).toEqual({style: override});
  });

  it('still carries a legacy StyleX value to its class', () => {
    const {className, style} = xstyleProps(probe.root);
    expect(className).toBe(stylex.props(probe.root).className);
    expect(style).toBeUndefined();
  });

  it('keeps debug sheets with source locations out of inline styles', () => {
    // The test compiler disables debug data. The sandbox compiler stamps each
    // sheet with its source location instead of the boolean marker.
    const root: typeof probe.root = Object.assign({}, probe.root, {
      $$css: 'probe.js:1',
    });
    const dynamic = probe
      .dynamic('12rem')
      .map(member =>
        '$$css' in member ? {...member, $$css: 'probe.js:2'} : member,
      ) as unknown as ReturnType<typeof probe.dynamic>;
    expect(xstyleProps(root)).toStrictEqual(runtimeProps(root));
    expect(composeXstyle([root], dynamic)).toStrictEqual(
      runtimeProps(root, dynamic),
    );
  });

  it('still carries a dynamic StyleX value, which arrives as a list', () => {
    const value = probe.dynamic('12rem');
    expect(xstyleProps(value)).toEqual(runtimeProps(value));
  });

  it('composes a list left to right, the later entry winning', () => {
    const first = {
      '--button-width': '8rem',
      color: 'blue',
    } as React.CSSProperties;
    const second = {color: 'red'} as React.CSSProperties;
    expect(xstyleProps([first, second])).toEqual({
      style: {'--button-width': '8rem', color: 'red'},
    });
  });

  it('lets an inline object clear a prior value even beside StyleX', () => {
    const result = xstyleProps([
      probe.dynamic('12rem'),
      {color: 'red'},
      [{color: undefined}],
    ]);
    expect(result.style).toHaveProperty('color', undefined);
    expect(Object.values(result.style ?? {})).toContain('12rem');
  });

  it('preserves a class and inline style in a mixed consumer list', () => {
    const result = composeXstyle(
      [],
      [probe.root, 'consumer-item', {color: 'red'}],
    );
    expect(result.className?.split(' ')).toContain('consumer-item');
    expect(result.style).toEqual({color: 'red'});
  });

  it('keeps consumer classes around nested StyleX values', () => {
    expect(
      xstyleProps([[probe.root, 'keep-me', probe.root]]).className?.split(' '),
    ).toContain('keep-me');
    expect(
      xstyleProps([probe.root, ['keep-me', probe.root]]).className?.split(' '),
    ).toContain('keep-me');
    const classes = xstyleProps([
      'prefix',
      probe.root,
      'middle',
      probe.root,
    ]).className?.split(' ');
    expect(classes).toContain('prefix');
    expect(classes).toContain('middle');
  });

  it('keeps an inline style between repeated StyleX values', () => {
    expect(
      xstyleProps([probe.root, {color: 'blue'}, probe.root]).style,
    ).toEqual({
      color: 'blue',
    });
  });

  it('keeps a consumer class between repeated StyleX values', () => {
    const {className} = xstyleProps([probe.root, 'keep-me', probe.root]);
    expect(className?.split(' ')).toContain('keep-me');
  });

  it('appends a class after a StyleX value so the class still wins', () => {
    const {className} = xstyleProps([probe.root, 'my-app-button']);
    expect(className).toBe(
      `${stylex.props(probe.root).className} my-app-button`,
    );
  });

  it('does not erase a dynamic variable when a later StyleX value is undefined', () => {
    const first = probe.dynamic('12rem');
    const second = probe.otherDynamic(undefined);
    expect(xstyleProps([first, [second]])).toEqual(runtimeProps(first, second));
  });

  it('does not replay a dynamic variable at a later static StyleX entry', () => {
    const dynamic = probe.dynamic('12rem');
    const override = {'--x-minWidth': '24rem'} as React.CSSProperties;
    for (const later of [probe.root, probe.otherDynamic(undefined)]) {
      expect(composeXstyle([], [dynamic, override, later])).toStrictEqual({
        className: runtimeProps(dynamic, later).className,
        style: override,
      });
    }
  });

  it('keeps an explicit inline clear inside a nested conditional list', () => {
    const override = {opacity: undefined};
    expect(
      composeXstyle([], [probe.root, [false, null, override, undefined]]),
    ).toStrictEqual({
      className: runtimeProps(probe.root).className,
      style: override,
    });
  });

  it('keeps StyleX null class resets when merging dynamic values', () => {
    const first = probe.dynamic('12rem');
    const reset = probe.dynamic(null);
    expect(composeXstyle([first], reset)).toStrictEqual(
      runtimeProps(first, reset),
    );
  });

  it('uses legacy semantics for a flat pair indistinguishable from a production tuple', () => {
    expect(xstyleProps([probe.root, {opacity: undefined}])).toStrictEqual(
      runtimeProps(probe.root),
    );
  });

  it('preserves inline variable order around dynamic StyleX values', () => {
    const dynamic = probe.dynamic('12rem');
    const laterDynamic = probe.dynamic('24rem');
    const dynamicStyle = runtimeProps(dynamic).style as React.CSSProperties;
    const laterStyle = runtimeProps(laterDynamic).style as React.CSSProperties;
    const key = Object.keys(dynamicStyle)[0];
    expect(key).toBeTruthy();
    const before = {[key]: 'before'} as React.CSSProperties;
    const after = {[key]: 'after'} as React.CSSProperties;
    expect(
      xstyleProps([dynamic, before, laterDynamic]).style?.[
        key as keyof React.CSSProperties
      ],
    ).toBe(laterStyle[key as keyof React.CSSProperties]);
    expect(
      xstyleProps([dynamic, after]).style?.[key as keyof React.CSSProperties],
    ).toBe('after');
  });

  it('keeps mixed nested lists and dynamic StyleX values', () => {
    const dynamic = probe.dynamic('12rem');
    const result = xstyleProps([
      probe.root,
      [dynamic, 'consumer-class', {color: 'blue'}],
    ]);
    const resolved = runtimeProps(probe.root, dynamic);
    expect(result.className).toBe(`${resolved.className} consumer-class`);
    expect(result.style).toEqual({...resolved.style, color: 'blue'});
  });

  it('flattens a nested list', () => {
    expect(
      xstyleProps([
        ['my-app-button', {color: 'red'}],
        undefined,
        'my-app-field',
      ]),
    ).toEqual({className: 'my-app-button my-app-field', style: {color: 'red'}});
  });

  it('states nothing when the consumer states nothing', () => {
    expect(xstyleProps(undefined)).toEqual({});
    expect(xstyleProps('')).toEqual({});
  });

  it('accepts CSS custom properties without a cast and clears them with undefined', () => {
    expect(xstyleProps({'--button-width': '12rem'})).toEqual({
      style: {'--button-width': '12rem'},
    });
    expect(xstyleProps({'--alpha': 1, color: 'blue'})).toEqual({
      style: {'--alpha': 1, color: 'blue'},
    });
    expect(xstyleProps([{'--x': 'red'}, {'--x': undefined}])).toEqual({
      style: {'--x': undefined},
    });

    const css: React.CSSProperties = {color: 'red'};
    const typedVars: React.CSSProperties &
      Partial<Record<'--a' | '--b', string>> = {'--a': '1'};
    expect(xstyleProps([css, {'--x': 'red'}, typedVars])).toEqual({
      style: {color: 'red', '--x': 'red', '--a': '1'},
    });
  });

  it('rejects invalid style objects and array or string shapes at compile time', () => {
    const trimObj = {trim: () => ''};
    const mapObj = {map: () => []};
    const checkTypes = () => {
      // @ts-expect-error unknown CSS property
      xstyleProps({colr: 'red'});
      // @ts-expect-error unknown CSS property alongside custom property
      xstyleProps({'--x': 'red', colr: 'blue'});
      // @ts-expect-error single-dash key is not a CSS custom property
      xstyleProps({'-x': 'red'});
      // @ts-expect-error boolean is not a valid custom property value
      xstyleProps({'--x': true});
      // @ts-expect-error invalid custom property value alongside valid CSS
      xstyleProps({'--x': true, color: 'blue'});
      // @ts-expect-error array/string length property
      xstyleProps({length: 1});
      // @ts-expect-error numeric index key
      xstyleProps({0: 'red'});
      // @ts-expect-error undefined numeric index key
      xstyleProps({0: undefined});
      // @ts-expect-error array method
      xstyleProps({map: () => []});
      // @ts-expect-error fresh string method
      xstyleProps({trim: () => ''});
      // @ts-expect-error non-fresh string method
      xstyleProps(trimObj);
      // @ts-expect-error non-fresh array method
      xstyleProps(mapObj);
      // @ts-expect-error StyleX pseudo-element object
      xstyleProps({'::before': {color: 'red'}});
      // @ts-expect-error Date instance
      xstyleProps(new Date());
      // @ts-expect-error function value
      xstyleProps(() => {});
    };
    expect(typeof checkTypes).toBe('function');
  });
});
