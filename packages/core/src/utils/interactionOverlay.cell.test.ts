// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file interactionOverlay.cell.test.ts
 * @input The row press classes and the components that compose them
 * @output Verifies the classes land on the press owner and stay out of Card
 * @position The declaration proofs are in Layout/tailwindStylesheet.source-build.test.mjs
 */

import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createElement} from 'react';
import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {Item} from '../Item/Item';
import {TreeList} from '../TreeList/TreeList';
import {expectClassSet} from '../__tests__/classNameAssertions';
import {durationToMs} from '../__tests__/pressState';
import {
  rowPressImageClassName,
  rowPressLayerClassName,
} from '../privateAttributes/pressClasses';
import {
  interactionOverlayBackgroundColorClassName,
  interactionOverlayPressedAlphaClassName,
} from './interactionOverlayClasses';
import {PRESS_FADE_MS} from './pressGesture';

it('resolves, without a theme, to the clock the controller checks the release at', () => {
  expect(durationToMs('var(--duration-exit)')).toBe(PRESS_FADE_MS);
});

it('keeps the row layer out of the Card bundle', () => {
  // The shared overlay reaches nearly every component (`.stylex` modules
  // are side effects in core's package.json), so whatever it imports does
  // too. esbuild runs in its own process: it needs a native TextEncoder.
  const script = [
    "import {build} from 'esbuild';",
    'const result = await build({',
    `  entryPoints: ${JSON.stringify([resolve(__dirname, '../Card/index.ts')])},`,
    "  bundle: true, write: false, format: 'esm', logLevel: 'silent',",
    "  external: ['react', 'react-dom', 'react/*', 'react-dom/*', '@stylexjs/stylex'],",
    '});',
    'process.stdout.write(result.outputFiles.map(file => file.text).join("\\n"));',
  ].join('\n');
  const bundle = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', script],
    {cwd: resolve(__dirname, '../../../..'), encoding: 'utf8'},
  );
  // The shared overlay reaches the Card…
  expect(bundle).toContain('astryx-press-alpha');
  // …and brings none of the row layer's constants.
  expect(bundle).not.toContain(rowPressLayerClassName);
});

describe('row press classes', () => {
  it.each([
    [
      'plain',
      {},
      interactionOverlayBackgroundColorClassName,
      rowPressImageClassName,
    ],
    [
      'selected',
      {isSelected: true},
      rowPressImageClassName,
      interactionOverlayBackgroundColorClassName,
    ],
    [
      'highlighted',
      {isHighlighted: true},
      rowPressImageClassName,
      interactionOverlayBackgroundColorClassName,
    ],
    [
      'highlighted and selected',
      {isHighlighted: true, isSelected: true},
      rowPressImageClassName,
      interactionOverlayBackgroundColorClassName,
    ],
  ] as const)('chooses one surface for a %s Item', (_, state, paint, other) => {
    render(
      createElement(Item, {
        label: 'Row',
        onClick: () => {},
        'data-testid': 'row',
        ...state,
      }),
    );
    const row = screen.getByTestId('row');
    expect(row).toHaveAttribute('data-astryx-pressable');
    expectClassSet(row, {
      includes: [
        ...paint.split(' '),
        rowPressLayerClassName,
        ...interactionOverlayPressedAlphaClassName.split(' '),
      ],
      excludes: other.split(' '),
    });
  });

  it('puts the image, strength and layer on the TreeList press owner', () => {
    render(
      createElement(TreeList, {
        items: [{id: 'a', label: 'Row', onClick: () => {}}],
      }),
    );
    const row = screen
      .getByRole('treeitem')
      .querySelector('[data-astryx-pressable]')!;
    expectClassSet(row, {
      includes: [
        rowPressImageClassName,
        rowPressLayerClassName,
        ...interactionOverlayPressedAlphaClassName.split(' '),
      ],
      excludes: interactionOverlayBackgroundColorClassName.split(' '),
    });
  });

  it('a row without an action paints no press layer', () => {
    render(createElement(Item, {label: 'Static', 'data-testid': 'row'}));
    const row = screen.getByTestId('row');
    expect(row).not.toHaveAttribute('data-astryx-pressable');
    expectClassSet(row, {
      excludes: [
        rowPressLayerClassName,
        ...interactionOverlayBackgroundColorClassName.split(' '),
        rowPressImageClassName,
        ...interactionOverlayPressedAlphaClassName.split(' '),
      ],
    });
  });
});
