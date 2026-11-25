// Copyright (c) Meta Platforms, Inc. and affiliates.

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
const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8');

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

function hasFirstLayersImport(source: string): boolean {
  const first = postcss
    .parse(source)
    .nodes.find(node => node.type !== 'comment');
  return (
    first?.type === 'atrule' &&
    first.name === 'import' &&
    !first.nodes &&
    (first.params === "'./layers.css'" || first.params === '"./layers.css"')
  );
}

describe('sandbox global styles', () => {
  it('imports the layer order before any other significant node', () => {
    expect(hasFirstLayersImport(css)).toBe(true);
    expect(hasFirstLayersImport('/* comment */ @import "./layers.css";')).toBe(
      true,
    );
    expect(
      hasFirstLayersImport(
        "@layer astryx-theme, astryx-base; @import './layers.css';",
      ),
    ).toBe(false);
    expect(
      hasFirstLayersImport("@import './other.css'; @import './layers.css';"),
    ).toBe(false);
    expect(hasFirstLayersImport("/* @import './layers.css'; */")).toBe(false);
  });

  it('declares the expected layer order in layers.css', () => {
    const layers = readFileSync(
      new URL('./layers.css', import.meta.url),
      'utf8',
    );
    const first = postcss
      .parse(layers)
      .nodes.find(node => node.type !== 'comment');

    expect(first?.type).toBe('atrule');
    expect(first?.name).toBe('layer');
    expect(first?.nodes).toBeUndefined();
    expect(first?.params?.split(',').map(name => name.trim())).toEqual([
      'reset',
      'astryx-base',
      'astryx-theme',
      'product',
    ]);
  });

  it.each([
    ['core', 'astryx-tailwind.css'],
    ['lab', 'lab-tailwind.css'],
  ])('imports the exported %s Tailwind stylesheet', (pkg, filename) => {
    const stylesheet = `@astryxdesign/${pkg}/${filename}`;
    const manifest = JSON.parse(
      readFileSync(
        new URL(`../../../../packages/${pkg}/package.json`, import.meta.url),
        'utf8',
      ),
    ) as {exports: Record<string, {default: string}>};

    expect(hasActiveImport(css, stylesheet)).toBe(true);
    expect(manifest.exports[`./${filename}`]?.default).toBe(
      `./dist/${filename}`,
    );
  });

  it('rejects commented, nested, and late imports', () => {
    const stylesheet = '@astryxdesign/core/astryx-tailwind.css';
    const rule = `@import '${stylesheet}';`;

    expect(hasActiveImport(`/* ${rule} */`, stylesheet)).toBe(false);
    expect(hasActiveImport(`@media screen { ${rule} }`, stylesheet)).toBe(
      false,
    );
    expect(hasActiveImport(`body {} ${rule}`, stylesheet)).toBe(false);
  });
});
