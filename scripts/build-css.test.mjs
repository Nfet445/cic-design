// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file build-css.test.mjs
 * Integration test for build-css.mjs
 *
 * Validates that astryx.css contains expected @media wrappers and
 * prefers-reduced-motion rules, and that the touch press's release ships as a
 * real fade: the press strength is a registered `<number>` the fading arm
 * animates on the machine's own clock (utils/interactionOverlay.stylex.ts),
 * and the compositor press layer in astryx-tailwind.css releases its opacity
 * on the same clock and curve.
 */

import {describe, it, expect, beforeAll} from 'vitest';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ensureCoreBuilt} from '../packages/cli/clients/cli/commands/ensure-core-built.mjs';

/**
 * The Reduce Motion fade, read off its one source: `reducedMotionFadeConsts`
 * in motion/reducedMotion.stylex.ts. A finger's press release under Reduce
 * Motion is no longer than it. The module itself cannot be imported here,
 * since a StyleX source file only runs compiled.
 */
async function readReducedFade() {
  const source = await fs.readFile(
    path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      '../packages/core/src/motion/reducedMotion.stylex.ts',
    ),
    'utf8',
  );
  const match = source.match(/duration:\s*'([^']+)'/);
  if (match == null) {
    throw new Error('reducedMotionFadeConsts.duration not found');
  }
  return match[1];
}

/** The release's clocks as the sheet writes them: the exit token and its Reduce Motion bound. */
async function releaseClocks() {
  return {
    plain: 'var(--duration-exit)',
    reduced: `min(var(--duration-exit),${await readReducedFade()})`,
  };
}

/** A declared value without spaces, as the minified sheet writes it. */
const compact = value => value.replace(/\s+/g, '');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORE_DIST = path.resolve(ROOT, 'packages/core/dist');
const postcss = createRequire(path.resolve(CORE_DIST, '../package.json'))(
  'postcss',
);

/**
 * Extract all @media blocks from a CSS string.
 */
function extractMediaRules(css) {
  const rules = [];
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf('@media', i);
    if (idx === -1) break;

    const braceStart = css.indexOf('{', idx);
    if (braceStart === -1) break;

    let depth = 1;
    let j = braceStart + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }

    rules.push(css.slice(idx, j).trim());
    i = j;
  }
  return rules;
}

/** Remove one functional pseudo-class, including nested parentheses. */
function removeFunctionalPseudo(selector, name) {
  let result = selector;
  const needle = `:${name}(`;
  for (;;) {
    const start = result.indexOf(needle);
    if (start === -1) return result;
    let depth = 1;
    let end = start + needle.length;
    while (end < result.length && depth > 0) {
      if (result[end] === '(') depth++;
      else if (result[end] === ')') depth--;
      end++;
    }
    result = result.slice(0, start) + result.slice(end);
  }
}

/** Specificity tuple for the generated selectors used by the state guard. */
function specificity(selector) {
  const withoutWhere = removeFunctionalPseudo(selector, 'where');
  const ids = (withoutWhere.match(/#/g) ?? []).length;
  const classes = (withoutWhere.match(/\.[a-zA-Z0-9_-]+/g) ?? []).length;
  const attributes = (withoutWhere.match(/\[[^\]]+\]/g) ?? []).length;
  const pseudos = (
    withoutWhere.match(/:(?!:|not\(|is\(|has\()[a-zA-Z-]+/g) ?? []
  ).length;
  return [ids, classes + attributes + pseudos, 0];
}

function stateRule(css, {property, token, state, media}) {
  const lines = css.split('\n');
  // The token as the fallback of another variable is one component's own
  // paint, not the shared overlay this guard orders.
  const asFallback = new RegExp(
    `var\\(--[\\w-]+,\\s*var\\(--color-overlay-${token}\\)`,
  );
  return lines.find(line => {
    const inHoverMedia = line.includes('@media (hover: hover)');
    return (
      inHoverMedia === media &&
      line.includes(`:${state}:where(`) &&
      !line.includes('::') &&
      line.includes(`${property}:`) &&
      line.includes(`var(--color-overlay-${token})`) &&
      !asFallback.test(line)
    );
  });
}

function selectorFromRule(rule) {
  const declaration = rule.lastIndexOf('{');
  const mediaBody = rule.indexOf('{');
  return rule
    .slice(rule.includes('@media') ? mediaBody + 1 : 0, declaration)
    .trim();
}

describe('build-css astryx.css', () => {
  let astryxCss;
  let tailwind;

  beforeAll(async () => {
    // Core — including its `build:css` step that emits astryx.css — is built
    // ONCE by the node project's globalSetup (vitest.global-setup.node.mjs →
    // ensureCoreBuilt). This call is an idempotent, race-safe no-op that just
    // guarantees dist is present. Do NOT run a full `pnpm build` here: it
    // launched a whole-monorepo build (all cores, ~2min) concurrently with the
    // rest of the suite, starving other tests into nondeterministic timeouts.
    ensureCoreBuilt();
    astryxCss = await fs.readFile(path.join(CORE_DIST, 'astryx.css'), 'utf8');
    tailwind = postcss.parse(
      await fs.readFile(path.join(CORE_DIST, 'astryx-tailwind.css'), 'utf8'),
    );
  }, 180_000);

  it('contains @media rules', () => {
    const mediaRules = extractMediaRules(astryxCss);
    expect(mediaRules.length).toBeGreaterThan(0);
    console.log(`astryx.css has ${mediaRules.length} @media rules`);
  });

  it('contains prefers-reduced-motion rules', () => {
    const mediaRules = extractMediaRules(astryxCss);
    const motionRules = mediaRules.filter(r =>
      r.includes('prefers-reduced-motion'),
    );
    expect(motionRules.length).toBeGreaterThan(0);
    console.log(
      `astryx.css has ${motionRules.length} prefers-reduced-motion rules`,
    );
  });

  it.each(['background-color', 'background-image'])(
    'emits %s pressed after hover at equal specificity',
    property => {
      const hover = stateRule(astryxCss, {
        property,
        token: 'hover',
        state: 'hover',
        media: true,
      });
      const pressed = stateRule(astryxCss, {
        property,
        token: 'pressed',
        state: 'active',
        media: true,
      });

      expect(hover).toBeDefined();
      expect(pressed).toBeDefined();
      expect(specificity(selectorFromRule(pressed))).toEqual(
        specificity(selectorFromRule(hover)),
      );
      expect(astryxCss.indexOf(pressed)).toBeGreaterThan(
        astryxCss.indexOf(hover),
      );
    },
  );

  it.each(['background-color', 'background-image'])(
    'keeps the bare %s pressed rule for touch input',
    property => {
      expect(
        stateRule(astryxCss, {
          property,
          token: 'pressed',
          state: 'active',
          media: false,
        }),
      ).toBeDefined();
    },
  );

  it('no transition-duration:0s rules appear outside @media blocks', () => {
    const zeroTransitionRegex =
      /\.[a-z][a-z0-9_-]+[^{}]*\{[^}]*transition-duration:\s*0s[^}]*\}/g;
    const matches = [...astryxCss.matchAll(zeroTransitionRegex)];

    for (const match of matches) {
      const position = match.index;
      const before = astryxCss.slice(0, position);
      const mediaStarts = [...before.matchAll(/@media[^{]*\{/g)];
      const isWrapped = mediaStarts.some(m => {
        const mediaStart = m.index;
        const afterMedia = astryxCss.slice(mediaStart);
        let depth = 0;
        for (let i = 0; i < afterMedia.length; i++) {
          if (afterMedia[i] === '{') depth++;
          else if (afterMedia[i] === '}') {
            depth--;
            if (depth === 0) {
              return mediaStart + i > position;
            }
          }
        }
        return false;
      });

      expect(isWrapped).toBe(true);
    }

    if (matches.length > 0) {
      console.log(
        `Verified ${matches.length} transition-duration:0s rules are all inside @media blocks`,
      );
    }
  });

  it('does not produce per-component CSS files', async () => {
    // Verify the cleanup — no common.css or per-component styles.css
    await expect(
      fs.access(path.join(CORE_DIST, 'common.css')).then(
        () => true,
        () => false,
      ),
    ).resolves.toBe(false);
  });

  describe('the touch press release (utils/interactionOverlay.stylex.ts)', () => {
    const lines = () => astryxCss.split('\n');

    it('registers the press strength as an interpolable number, once', () => {
      // The pressed overlay is a gradient layer, and gradients do not
      // interpolate; the registered number the layer reads does. This is the
      // declaration that makes the release a fade rather than a step.
      const registrations =
        astryxCss.match(/@property --astryx-press-alpha \{[^}]*\}/g) ?? [];
      expect(registrations).toHaveLength(1);
      expect(registrations[0]).toContain('syntax: "<number>"');
      expect(registrations[0]).toContain('initial-value: 0');
      expect(astryxCss).toMatch(/:root[^{]*\{--astryx-press-alpha:0;?\}/);
    });

    it("animates the strength 1 → 0 on the fading arm, on the theme's exit duration", async () => {
      const keyframes = astryxCss.match(
        /@keyframes ([\w-]+)\{from\{--astryx-press-alpha:1;?\}to\{--astryx-press-alpha:0;?\}\}/,
      );
      expect(keyframes).not.toBeNull();
      // The overlay's arms on the element itself; the compositor press
      // layer's `::before` arms have their own block below.
      const fading = lines().filter(
        line =>
          line.includes('[data-astryx-press="fading"]') &&
          !line.includes('::before'),
      );
      expect(
        fading.some(line => line.includes(`animation-name:${keyframes[1]}`)),
      ).toBe(true);
      const durationsOf = reduced =>
        fading
          .filter(line => line.includes('prefers-reduced-motion') === reduced)
          .map(line => line.match(/animation-duration:\s*([^;}]+)/)?.[1])
          .filter(Boolean);
      // One clock, the theme's exit duration, which the controller reads
      // too, and its Reduce Motion arm, no longer than the Reduce Motion
      // fade. A press layer that fades on the compositor (Switch's) runs on
      // it too.
      const clocks = await releaseClocks();
      for (const reduced of [false, true]) {
        const durations = durationsOf(reduced);
        expect(durations.length).toBeGreaterThan(0);
        expect(durations.map(compact), durations.join(' | ')).toEqual(
          durations.map(() => (reduced ? clocks.reduced : clocks.plain)),
        );
      }
      // The onset is instant: nothing animates on the on arm.
      const on = lines().filter(line =>
        line.includes('[data-astryx-press="on"]'),
      );
      expect(on.length).toBeGreaterThan(0);
      expect(on.some(line => line.includes('animation'))).toBe(false);
    });

    it('declares the press paint once, as the pressed token at the strength, and paints every touch arm through it', () => {
      // The one source: `--_press-paint`, the pressed token mixed at the
      // press's strength, declared by the shared overlay styles on the element
      // the controller writes to. StyleX deduplicates the identical
      // declaration across the variants, so the shipped sheet carries it once.
      const declarations = lines().filter(line =>
        /\{--_press-paint:/.test(line),
      );
      expect(declarations).toHaveLength(1);
      expect(declarations[0]).toContain('var(--color-overlay-pressed)');
      expect(declarations[0]).toContain('var(--astryx-press-alpha)');
      expect(declarations[0]).not.toContain('--color-overlay-hover');
      // No second copy of the formula anywhere in the sheet.
      const formulas = astryxCss.match(
        /color-mix\(in srgb,\s*var\(--color-overlay-pressed\)\s*calc\(/g,
      );
      expect(formulas).toHaveLength(1);
      for (const state of ['on', 'fading']) {
        expect(
          lines().some(
            line =>
              line.includes(`[data-astryx-press="${state}"]`) &&
              line.includes('var(--_press-paint'),
          ),
        ).toBe(true);
      }
      const rowPaint = [];
      tailwind.walkRules('.astryx-row-press-layer', rule => {
        rule.walkDecls('background-image', declaration => {
          rowPaint.push({
            media: declaration.parent.params,
            paint: declaration.value,
          });
        });
      });
      expect(rowPaint).toEqual([
        {media: 'not (pointer: coarse)', paint: 'var(--_press-paint-image)'},
        {media: '(pointer: coarse)', paint: 'none'},
      ]);
      // Not the hover strength: under a finger there is no hover to land on,
      // and a paint that stepped there would still have to step off.
      const arms = lines().filter(line =>
        /\[data-astryx-press="(?:on|fading)"\]/.test(line),
      );
      expect(arms.some(line => line.includes('--color-overlay-hover'))).toBe(
        false,
      );
    });
  });
  it('ships the compositor release in the packed Tailwind sheet', async () => {
    const css = compact(tailwind.toString());
    const {plain, reduced} = await releaseClocks();
    expect(css).toContain(
      '@keyframesastryxRowPressRelease{from{opacity:1;}to{opacity:0;}}',
    );
    expect(css).toContain('&[data-astryx-press=on]{&::before{opacity:1;}}');
    expect(css).toContain(
      `&[data-astryx-press=fading]{&::before{opacity:0;animation-duration:${plain};animation-timing-function:var(--ease-exit);animation-fill-mode:both;@media(prefers-reduced-motion:reduce){animation-duration:${reduced};}`,
    );
    expect(css).toContain('::before{animation-name:astryxRowPressRelease;}');
  });

  describe('Layout header/footer padding collapse (Layout/layoutEdges.stylex.ts)', () => {
    it('ships no :has() on the layout followed by a descendant * for the header or footer', () => {
      // `.anchor:has(…) *` makes engines restyle everything inside the layout
      // on any change in it; the collapse uses sibling markers instead.
      const costly = astryxCss
        .split('\n')
        .filter(
          line =>
            /astryx-layout-(header|footer)/.test(line) && /:has\(/.test(line),
        );
      expect(costly).toEqual([]);
    });
  });

  describe("the list rows' touch hit layer", () => {
    it('gives an interactive row its hit layer only under a coarse pointer', () => {
      const inset = ['top', 'right', 'bottom', 'left']
        .map(
          side =>
            `calc((var(--astryx-hit-inset-${side},0px)+var(--_hit-border-${side},0px))*-1)`,
        )
        .join('');
      const bands = [];
      tailwind.walkDecls('inset', declaration => {
        if (
          declaration.parent.selector === '&::after' &&
          declaration.value.includes('--astryx-hit-inset-top')
        ) {
          bands.push(declaration);
        }
      });
      expect(bands).toHaveLength(1);
      const [band] = bands;
      expect(compact(band.value)).toBe(inset);
      expect(band.parent.parent).toMatchObject({
        name: 'media',
        params: '(pointer:coarse)',
      });
      const fixedHeights = [];
      for (const sheet of [postcss.parse(astryxCss), tailwind]) {
        sheet.walkDecls('min-height', declaration => {
          if (/^(52|62)px$/.test(declaration.value))
            fixedHeights.push(declaration);
        });
      }
      expect(fixedHeights).toEqual([]);
    });

    it('declares a row’s border width on its layer alone, so content inside the row never inherits it', () => {
      const borders = [];
      tailwind.walkDecls(/^--_hit-border-/, declaration => {
        borders.push([declaration.parent.selector, declaration.value]);
      });
      expect(borders).toEqual([
        ['&::after', 'var(--border-width)'],
        ['&:last-child::after', '0px'],
      ]);
    });
  });
});
