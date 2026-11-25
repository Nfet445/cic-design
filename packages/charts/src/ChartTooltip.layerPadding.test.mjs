// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChartTooltip.layerPadding.test.mjs
 * @input The Layer host, tooltip card classes, and both compiled stylesheets
 * @output Verifies the Layer reset cannot override the card's padding
 * @position Regression test for the published charts stylesheet
 */

import {createElement} from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import postcss from 'postcss';
import {describe, expect, it, vi} from 'vitest';
import {Chart} from './Chart';
import {line} from './marks';
import {buildTailwindStylesheet} from '../../build/src/tailwind-stylesheet.mjs';
import {buildAstryxTailwindCss} from '../../core/scripts/build-css-tailwind.mjs';
import {chartTooltipCardClassName} from './chartTooltipClasses';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHARTS_ROOT = path.resolve(__dirname, '..');

function layerOf(node) {
  for (let parent = node.parent; parent != null; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name === 'layer') {
      return parent.params;
    }
  }
  return undefined;
}

describe('ChartTooltip card padding', () => {
  it('puts the reset and all padding classes on the open tooltip host', () => {
    let resize;
    let observed;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          resize = callback;
        }
        observe(element) {
          observed = element;
        }
        disconnect() {}
      },
    );
    const showPopover = vi.spyOn(
      globalThis.HTMLElement.prototype,
      'showPopover',
    );
    try {
      const {container} = render(
        createElement(Chart, {
          data: [{month: 'Jan', sales: 3}],
          xKey: 'month',
          series: [line('sales')],
          tooltip: true,
        }),
      );
      expect(observed).toBeDefined();
      act(() => resize([{target: observed, contentRect: {width: 600}}]));
      const svg = screen.getByRole('img');
      const target = svg.querySelector('rect[fill="transparent"]');
      expect(target).not.toBeNull();
      svg.createSVGPoint = () => ({
        matrixTransform: () => ({x: 100, y: 100}),
      });
      target.getScreenCTM = () => ({inverse: () => ({})});
      fireEvent.pointerMove(target, {clientX: 100, clientY: 100});
      const tooltip = screen.getByRole('tooltip', {hidden: true});
      expect(tooltip.textContent).toContain('Jan');
      expect(showPopover).toHaveBeenCalledOnce();
      const host = tooltip.parentElement;
      expect(container.contains(host)).toBe(true);
      for (const className of [
        'astryx-layer-reset',
        '[padding-block-start:var(--spacing-2)]',
        '[padding-block-end:var(--spacing-2)]',
        'ps-3',
        'pe-3',
      ]) {
        expect(host.classList.contains(className), className).toBe(true);
      }
    } finally {
      showPopover.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('keeps all four card paddings above the Layer host reset', async () => {
    const [coreCss, chartsCss] = await Promise.all([
      buildAstryxTailwindCss(),
      buildTailwindStylesheet({
        root: CHARTS_ROOT,
        input: path.join(CHARTS_ROOT, 'tailwind/charts.input.css'),
        banner: 'ChartTooltip test',
      }),
    ]);

    const core = postcss.parse(coreCss);
    const charts = postcss.parse(chartsCss);
    for (const sheet of [core, charts]) {
      const first = sheet.nodes.find(node => node.type !== 'comment');
      expect(first?.type).toBe('atrule');
      expect(first?.name).toBe('layer');
      expect(first?.params).toBe('reset, astryx-base, astryx-theme');
    }

    let reset;
    core.walkRules('.astryx-layer-reset', rule => {
      reset = rule;
    });
    expect(reset).toBeDefined();
    expect(layerOf(reset)).toBe('reset');
    const paddingResets = reset.nodes.filter(node => node.prop === 'padding');
    expect(paddingResets).toHaveLength(1);
    expect(paddingResets[0].value).toBe('0');
    expect(paddingResets[0].important).not.toBe(true);

    for (const [className, property, value] of [
      [
        '[padding-block-start:var(--spacing-2)]',
        'padding-block-start',
        'var(--spacing-2)',
      ],
      [
        '[padding-block-end:var(--spacing-2)]',
        'padding-block-end',
        'var(--spacing-2)',
      ],
      ['ps-3', 'padding-inline-start', 'calc(var(--spacing-1) * 3)'],
      ['pe-3', 'padding-inline-end', 'calc(var(--spacing-1) * 3)'],
    ]) {
      expect(chartTooltipCardClassName.split(/\s+/)).toContain(className);
      let matchingRule;
      charts.walkRules(rule => {
        if (rule.selector.replace(/\\/g, '') === `.${className}`) {
          matchingRule = rule;
        }
      });
      expect(matchingRule, className).toBeDefined();
      expect(layerOf(matchingRule)).toBe('astryx-base');
      expect(
        matchingRule.nodes.some(
          node => node.prop === property && node.value === value,
        ),
      ).toBe(true);
    }
  });
});
