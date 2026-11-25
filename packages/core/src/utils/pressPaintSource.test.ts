// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file pressPaintSource.test.ts
 * @input The core source tree
 * @output Only the StyleX and Tailwind overlay adapters publish the same paint formula
 * @position Guards the one-source rule for the press paint: a copied
 *   `color-mix` across files is where a component quietly stops responding to
 *   the theme while the rest keep working. Components paint
 *   `var(--_press-paint)` / `var(--_press-paint-image)` instead.
 */

import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {describe, expect, it} from 'vitest';

const SRC = join(__dirname, '..');
const FORMULA =
  /color-mix\(\s*in[\s_]+srgb,\s*(?:\$\{colorVars\['--color-overlay-pressed'\]\}|var\(--color-overlay-pressed\))[\s_]*calc\(/g;

const STYLE_X_ADAPTER = 'utils/interactionOverlay.stylex.ts';
const CLASS_ADAPTER = 'utils/interactionOverlayClasses.ts';
const PAINT =
  'color-mix(insrgb,var(--color-overlay-pressed)calc(var(--astryx-press-alpha)*100%),transparent)';

function* sourceFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist') {
        continue;
      }
      yield* sourceFiles(path);
    } else if (
      /\.(ts|tsx|mjs)$/.test(entry) &&
      !/\.test\.(ts|tsx|mjs)$/.test(entry)
    ) {
      yield path;
    }
  }
}

describe('the touch press paint adapters', () => {
  it('publish one equivalent formula each and leave all other code to read it', () => {
    const publishers = new Map<string, string[]>();
    for (const file of sourceFiles(SRC)) {
      const code = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '');
      const formulas = Array.from(
        code.matchAll(FORMULA),
        match => code.slice(match.index).split(/[`\]'\n]/)[0],
      );
      if (formulas.length > 0) {
        publishers.set(relative(SRC, file).split('\\').join('/'), formulas);
      }
    }
    expect([...publishers.keys()].sort()).toEqual(
      [STYLE_X_ADAPTER, CLASS_ADAPTER].sort(),
    );
    for (const formulas of publishers.values()) {
      expect(
        formulas.map(formula =>
          formula
            .replace('${PRESS_ALPHA}', 'var(--astryx-press-alpha)')
            .replace(/[\s_]/g, ''),
        ),
      ).toEqual([PAINT]);
    }
  });
});
