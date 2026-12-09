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
  let browser, css;
  beforeAll(async () => {
    browser = await chromium.launch({args: ['--use-mock-keychain']});
    css = await buildAstryxTailwindCss();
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
});
