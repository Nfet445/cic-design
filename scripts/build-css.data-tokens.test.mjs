// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file build-css.data-tokens.test.mjs
 * @input Built Core CSS and the generated compatibility view of dataVars
 * @output Proves the prebuilt stylesheet owns exactly one canonical data group
 * @position Distribution regression guard for spec:AST-066 FR3/FR12
 */

import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {beforeAll, describe, expect, it} from 'vitest';
import {dataTokenDefaults} from '../packages/core/src/theme/domainTokens/dataTokens';
import {ensureCoreBuilt} from '../packages/cli/clients/cli/commands/ensure-core-built.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const normalize = value => value.replace(/\s+/g, '').toLowerCase();

describe('prebuilt Core data variables (spec:AST-066)', () => {
  let css;
  beforeAll(async () => {
    ensureCoreBuilt();
    css = await fs.readFile(
      path.join(ROOT, 'packages/core/dist/astryx.css'),
      'utf8',
    );
  }, 180_000);

  it('resolves the public entry in Node with every legacy reference unchanged', () => {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
      import assert from 'node:assert/strict';
      import {dataVars} from '@astryxdesign/core/theme/dataTokens';
      import {dataVars as legacy} from '@astryxdesign/core/theme/dataTokens.stylex';
      assert.equal(dataVars, legacy);
      process.stdout.write(JSON.stringify(dataVars));
    `,
      ],
      {cwd: path.join(ROOT, 'packages/core'), encoding: 'utf8'},
    );
    expect(JSON.parse(output)).toEqual(
      Object.fromEntries(
        Object.keys(dataTokenDefaults).map(name => [name, `var(${name})`]),
      ),
    );
  });

  it('defines all 56 defaults exactly once with canonical values', () => {
    expect(Object.keys(dataTokenDefaults)).toHaveLength(56);
    const declarations = [...css.matchAll(/(--color-data-[\w-]+):([^;}]+)/g)];
    expect(declarations).toHaveLength(56);
    for (const [name, value] of Object.entries(dataTokenDefaults)) {
      const matches = declarations.filter(match => match[1] === name);
      expect(matches, name).toHaveLength(1);
      expect(normalize(matches[0][2]), name).toBe(normalize(value));
    }
  });

  it('declares the group on :root beside the token defaults, inside the layer', () => {
    const layer = css.indexOf('@layer astryx-base {');
    expect(layer).toBeGreaterThan(0);
    const blocks = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)];
    const data = blocks.find(match =>
      match[2].includes('--color-data-categorical-blue:'),
    );
    const colors = blocks.find(match => match[2].includes('--color-accent:'));
    expect(data).toBeDefined();
    expect(colors).toBeDefined();
    expect(data.index).toBeGreaterThan(layer);
    expect(data[1].trim()).toBe(':root');
    expect(colors[1].trim()).toBe(':root');
    expect(
      css
        .slice(data.index + data[0].length)
        .trim()
        .endsWith('}'),
    ).toBe(true);
  });
});
