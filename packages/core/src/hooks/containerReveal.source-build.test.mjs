// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file containerReveal.source-build.test.mjs
 * @input Uses the hook, the built Core stylesheet and Chromium
 * @output Verifies scoped reveal, timing and consumer composition
 * @position Browser coverage for useContainerReveal
 */
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {buildAstryxTailwindCss} from '../../scripts/build-css-tailwind.mjs';
import {mergeProps} from '../utils/mergeProps';
import {useContainerReveal} from './useContainerReveal';
import {styles as legacy} from './containerReveal.stylex';
import * as stylex from '@stylexjs/stylex';
import {transformAsync} from '@babel/core';
import stylexBabelPlugin from '@stylexjs/babel-plugin';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

let chromium;
try {
  ({chromium} = await import('playwright'));
} catch {
  /* Browser is optional. */
}
const hasChromium = chromium && fs.existsSync(chromium.executablePath());
function Fixture() {
  const {getContainerProps, getContentRevealProps} = useContainerReveal();
  return React.createElement(
    'div',
    {
      ...mergeProps(getContainerProps({hoverDelay: 250}), {
        id: 'outer',
        className: 'consumer',
        style: {color: 'rgb(1, 2, 3)'},
      }),
    },
    React.createElement(
      'span',
      {...getContentRevealProps(), id: 'outer-content'},
      'outer',
    ),
    React.createElement(
      'div',
      {...mergeProps(getContainerProps(), {id: 'inner'})},
      React.createElement(
        'span',
        {...getContentRevealProps(), id: 'inner-content'},
        'inner',
      ),
    ),
  );
}
describe.runIf(hasChromium)('container reveal in Chromium', () => {
  let browser, css, legacyCss;
  beforeAll(async () => {
    browser = await chromium.launch({args: ['--use-mock-keychain']});
    css = await buildAstryxTailwindCss();
    const file = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      'containerReveal.stylex.ts',
    );
    const require = createRequire(import.meta.url);
    const result = await transformAsync(fs.readFileSync(file, 'utf8'), {
      filename: file,
      babelrc: false,
      configFile: false,
      presets: [
        [require.resolve('@babel/preset-typescript'), {allExtensions: true}],
      ],
      plugins: [
        [
          stylexBabelPlugin,
          {
            dev: false,
            runtimeInjection: false,
            genConditionalClasses: true,
            treeshakeCompensation: true,
            unstable_moduleResolution: {
              type: 'commonJS',
              rootDir: path.resolve(path.dirname(file), '../../../..'),
            },
          },
        ],
      ],
    });
    legacyCss = stylexBabelPlugin.processStylexRules(
      result.metadata.stylex,
      false,
    );
  }, 60000);
  afterAll(async () => {
    await browser?.close();
  });
  it('isolates nesting, honors dwell, merges props and yields to consumer rules', async () => {
    const page = await browser.newPage();
    try {
      await page.setContent(
        `<style>${css}</style><style>:root{--duration-fast:100ms;--ease-standard:linear} #outer{width:240px;height:160px} #inner{position:absolute;left:160px;top:80px;width:60px;height:60px} .consumer-override{opacity:.4}</style>${renderToStaticMarkup(React.createElement(Fixture))}`,
      );
      expect(await page.locator('#outer').getAttribute('class')).toContain(
        'consumer',
      );
      expect(
        await page.locator('#outer').evaluate(e => getComputedStyle(e).color),
      ).toBe('rgb(1, 2, 3)');
      await page.mouse.move(50, 50);
      await page.waitForTimeout(100);
      expect(
        await page
          .locator('#outer-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('0');
      expect(
        await page
          .locator('#inner-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('0');
      await page.waitForTimeout(350);
      expect(
        await page
          .locator('#outer-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('1');
      expect(
        await page
          .locator('#inner-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('0');
      await page
        .locator('#outer-content')
        .evaluate(e => e.classList.add('consumer-override'));
      await page.waitForTimeout(400);
      expect(
        await page
          .locator('#outer-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('0.4');
      await page.mouse.move(180, 100);
      await page.waitForTimeout(150);
      expect(
        await page
          .locator('#inner-content')
          .evaluate(e => getComputedStyle(e).opacity),
      ).toBe('1');
    } finally {
      await page.close();
    }
  });
  it('composes with equal-layer opacity and transition behavior rules', async () => {
    const page = await browser.newPage();
    try {
      function Content({preserved, inverted}) {
        const {getContentRevealProps} = useContainerReveal();
        return React.createElement(
          'span',
          {
            ...mergeProps(
              getContentRevealProps({
                isLayoutPreserved: preserved,
                isRevealInverted: inverted,
              }),
              'same-layer',
            ),
          },
          'content',
        );
      }
      const rival =
        '@layer astryx-base{.same-layer{opacity:.4;position:fixed;transition-behavior:allow-discrete}}';
      for (const [preserved, inverted] of [
        [true, false],
        [true, true],
        [false, false],
      ]) {
        await page.setContent(
          `<style>${css}${rival}</style>${renderToStaticMarkup(React.createElement(Content, {preserved, inverted}))}`,
        );
        const values = await page
          .locator('span')
          .evaluate(e => [
            getComputedStyle(e).opacity,
            getComputedStyle(e).position,
            getComputedStyle(e).transitionBehavior,
          ]);
        expect(values.slice(0, 2)).toEqual(['0.4', 'fixed']);
        if (preserved) expect(values[2]).toBe('allow-discrete');
      }
    } finally {
      await page.close();
    }
  });
  it('keeps forced visibility and reduced motion above a later same-layer class', async () => {
    const page = await browser.newPage({reducedMotion: 'reduce'});
    try {
      function Content({visibility}) {
        const {getContentRevealProps} = useContainerReveal();
        return React.createElement(
          'span',
          {
            ...mergeProps(
              getContentRevealProps({
                isLayoutPreserved: true,
                forceVisibility: visibility,
              }),
              'rival',
            ),
          },
          'content',
        );
      }
      for (const visibility of ['shown', 'hidden']) {
        await page.setContent(
          `<style>${css}@layer astryx-base{.rival{opacity:.4;transition-duration:5s}}</style>${renderToStaticMarkup(React.createElement(Content, {visibility}))}`,
        );
        expect(
          await page
            .locator('span')
            .evaluate(e => [
              getComputedStyle(e).opacity,
              getComputedStyle(e).transitionDuration,
            ]),
        ).toEqual([visibility === 'shown' ? '1' : '0', '0s']);
      }
    } finally {
      await page.close();
    }
  });
  it('lets a compiled legacy override win in either sheet order', async () => {
    const page = await browser.newPage();
    try {
      function Content() {
        const {getContentRevealProps} = useContainerReveal();
        return React.createElement(
          'span',
          {
            ...mergeProps(
              getContentRevealProps({forceVisibility: 'shown'}),
              stylex.props(legacy.contentHidden),
            ),
          },
          'content',
        );
      }
      for (const reverse of [false, true]) {
        const legacyLayer = `@layer astryx-base{${legacyCss}}`;
        await page.setContent(
          `<style>${reverse ? css + legacyLayer : legacyLayer + css}</style>${renderToStaticMarkup(React.createElement(Content))}`,
        );
        expect(
          await page.locator('span').evaluate(e => getComputedStyle(e).opacity),
        ).toBe('0');
      }
    } finally {
      await page.close();
    }
  });
  it('matches compiled StyleX states in both sheet orders', async () => {
    for (const touch of [false, true])
      for (const reduced of [false, true])
        for (const reverse of [false, true]) {
          const context = await browser.newContext({
            hasTouch: touch,
            isMobile: touch,
            reducedMotion: reduced ? 'reduce' : 'no-preference',
          });
          const page = await context.newPage();
          try {
            for (const state of ['auto', 'active', 'inactive'])
              for (const inverted of [false, true])
                for (const preserved of [false, true])
                  for (const visibility of ['auto', 'shown', 'hidden'])
                    for (const phase of [
                      'rest',
                      'hover',
                      'focus',
                      'hover-focus',
                    ]) {
                      if (touch && phase.includes('hover')) continue;
                      const samples = [];
                      for (const old of [true, false]) {
                        await page.mouse.move(600, 600);
                        const container = stylex.props(
                          legacy.container,
                          legacy.hoverDelay('120ms'),
                          state === 'active' && legacy.stateActive,
                          state === 'inactive' && legacy.stateInactive,
                        );
                        const base = inverted
                          ? preserved
                            ? legacy.concealLayoutPreserved
                            : legacy.conceal
                          : preserved
                            ? legacy.revealLayoutPreserved
                            : legacy.reveal;
                        const content = stylex.props(
                          base,
                          visibility === 'shown' && legacy.contentShown,
                          visibility === 'hidden' &&
                            (preserved
                              ? legacy.contentHiddenLayoutPreserved
                              : legacy.contentHidden),
                        );
                        function Pair() {
                          const hook = useContainerReveal();
                          const c = hook.getContainerProps({
                            hoverDelay: 120,
                            forceState: state === 'auto' ? undefined : state,
                          });
                          const r = hook.getContentRevealProps({
                            isRevealInverted: inverted,
                            isLayoutPreserved: preserved,
                            forceVisibility:
                              visibility === 'auto' ? undefined : visibility,
                          });
                          return React.createElement(
                            'div',
                            {
                              ...(old ? container : c),
                              id: 'c',
                              style: {
                                ...(old ? container.style : c.style),
                                position: 'absolute',
                                left: 10,
                                top: 10,
                                width: 100,
                                height: 80,
                              },
                            },
                            React.createElement(
                              'span',
                              old ? content : r,
                              React.createElement('button', null, 'focus'),
                            ),
                          );
                        }
                        await page.setContent(
                          `<style>@layer reset, astryx-base, astryx-theme; :root{--duration-fast:175ms;--ease-standard:linear}</style><style>${reverse ? css + legacyCss : legacyCss + css}</style>${renderToStaticMarkup(React.createElement(Pair))}`,
                        );
                        if (phase.includes('hover'))
                          await page.mouse.move(80, 70);
                        if (phase.includes('focus'))
                          await page.locator('button').focus();
                        samples.push(
                          await page.evaluate(async () => {
                            const element = document.querySelector('span');
                            getComputedStyle(element).opacity;
                            await new Promise(requestAnimationFrame);
                            for (const animation of element.getAnimations())
                              animation.finish();
                            const c = getComputedStyle(
                                document.querySelector('#c'),
                              ),
                              r = getComputedStyle(element);
                            return [
                              '--_reveal-opacity',
                              '--_reveal-position',
                              '--_reveal-delay',
                              '--_reveal-delay-reduced',
                              '--_conceal-opacity',
                              '--_fade-delay',
                            ]
                              .map(p =>
                                c.getPropertyValue(p).replaceAll(' ', ''),
                              )
                              .concat([
                                r.opacity,
                                r.position,
                                r.transitionProperty,
                                r.transitionDuration,
                                r.transitionTimingFunction,
                                r.transitionDelay,
                                r.transitionBehavior,
                              ]);
                          }),
                        );
                      }
                      expect(
                        samples[1],
                        JSON.stringify({
                          touch,
                          reduced,
                          reverse,
                          state,
                          inverted,
                          preserved,
                          visibility,
                          phase,
                        }),
                      ).toEqual(samples[0]);
                    }
          } finally {
            await context.close();
          }
        }
  }, 120000);
});
