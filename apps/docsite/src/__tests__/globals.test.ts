// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Guards the docsite's global stylesheet: the app must load every core
 * component sheet, including the one that carries Tailwind-migrated
 * components. A missing import leaves those components unstyled in the built
 * site, and jsdom cannot notice because it never loads the sheet.
 */

import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {describe, expect, it} from 'vitest';

const require = createRequire(import.meta.url);
const viteRequire = createRequire(require.resolve('vite/package.json'));
const postcss = viteRequire('postcss') as {
  parse: (source: string) => {
    nodes: Array<{
      type: string;
      name?: string;
      params?: string;
      nodes?: unknown;
    }>;
  };
};
const css = readFileSync(
  new URL('../app/globals.css', import.meta.url),
  'utf8',
);

function hasActiveImport(source: string, stylesheet: string): boolean {
  const nodes = postcss.parse(source).nodes;
  for (const node of nodes) {
    if (node.type === 'comment') {
      continue;
    }
    if (node.type !== 'atrule') {
      return false;
    }
    if (node.name === 'import' && !node.nodes) {
      if (
        node.params === `'${stylesheet}'` ||
        node.params === `"${stylesheet}"`
      ) {
        return true;
      }
      continue;
    }
    if (node.name === 'charset' || (node.name === 'layer' && !node.nodes)) {
      continue;
    }
    return false;
  }
  return false;
}

describe('docsite global styles', () => {
  it.each([['astryx.css'], ['astryx-tailwind.css']])(
    'imports the exported core %s',
    filename => {
      const stylesheet = `@astryxdesign/core/${filename}`;
      const manifest = JSON.parse(
        readFileSync(
          new URL(`../../../../packages/core/package.json`, import.meta.url),
          'utf8',
        ),
      ) as {exports: Record<string, {default: string}>};

      expect(hasActiveImport(css, stylesheet)).toBe(true);
      expect(manifest.exports[`./${filename}`]?.default).toBe(
        `./dist/${filename}`,
      );
    },
  );

  it('rejects commented and nested imports', () => {
    const stylesheet = '@astryxdesign/core/astryx-tailwind.css';
    const rule = `@import '${stylesheet}';`;

    expect(hasActiveImport(`/* ${rule} */`, stylesheet)).toBe(false);
    expect(hasActiveImport(`@media screen { ${rule} }`, stylesheet)).toBe(
      false,
    );
  });
});
