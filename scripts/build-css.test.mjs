// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file build-css.test.mjs
 * Integration test for build-css.mjs
 *
 * Validates that astryx.css contains expected @media wrappers and
 * prefers-reduced-motion rules, and that the touch press's release ships as a
 * real fade: the press strength is a registered `<number>` the fading arm
 * animates on the machine's own clock (utils/interactionOverlayClasses.ts and
 * tailwind/astryx.input.css), and the compositor press layer in
 * astryx-tailwind.css releases its opacity on the same clock and curve.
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
    // The press release's Reduce Motion arm is a class rule, so it ships in
    // the packed Tailwind sheet.
    const motionRules =
      tailwind.toString().match(/@media[^{]*prefers-reduced-motion[^{]*\{/g) ??
      [];
    expect(motionRules.length).toBeGreaterThan(0);
    console.log(
      `astryx-tailwind.css has ${motionRules.length} prefers-reduced-motion rules`,
    );
  });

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

  describe('the touch press release in the packed Tailwind sheet', () => {
    // The class arms (utils/interactionOverlayClasses.ts) and the
    // registration they read (tailwind/astryx.input.css) ship in
    // astryx-tailwind.css; the StyleX half of the model is gone.
    const packed = () => compact(tailwind.toString());

    it('registers the press strength as an interpolable number, once', () => {
      // The pressed overlay is a gradient layer, and gradients do not
      // interpolate; the registered number the layer reads does. This is the
      // declaration that makes the release a fade rather than a step.
      const registrations =
        packed().match(/@property--astryx-press-alpha\{[^}]*\}/g) ?? [];
      expect(registrations).toHaveLength(1);
      expect(registrations[0]).toContain('syntax:"<number>"');
      expect(registrations[0]).toContain('initial-value:0');
    });

    it("animates the strength 1 → 0 on the fading arm, on the theme's exit duration", async () => {
      const css = packed();
      expect(css).toContain(
        '@keyframesastryxPressRelease{from{--astryx-press-alpha:1;}to{--astryx-press-alpha:0;}}',
      );
      // The overlay's arms on the element itself; the compositor press
      // layer's `::before` arms have their own block below.
      expect(css).toContain(
        '&[data-astryx-press=fading]{animation-name:astryxPressRelease;}',
      );
      const {plain, reduced} = await releaseClocks();
      expect(css).toContain(
        `&[data-astryx-press=fading]{animation-duration:${plain};}`,
      );
      expect(css).toContain(
        `&[data-astryx-press=fading]{@media(prefers-reduced-motion:reduce){animation-duration:${reduced};}}`,
      );
      // The onset is instant: nothing animates on the on arm.
      expect(css).toContain(
        '&[data-astryx-press=on]{--astryx-press-alpha:1;}',
      );
      expect(css).not.toContain('&[data-astryx-press=on]{animation');
    });

    it('declares the press paint once, as the pressed token at the strength, and paints every touch arm through it', () => {
      // The one source: `--_press-paint`, the pressed token mixed at the
      // press's strength, declared by the shared overlay class on the element
      // the controller writes to. Tailwind registers the utility once even
      // though every overlay arm composes the class text.
      const css = packed();
      const declarations = css.match(/--_press-paint:color-mix\(/g) ?? [];
      expect(declarations).toHaveLength(1);
      const formula =
        '--_press-paint:color-mix(insrgb,var(--color-overlay-pressed)calc(var(--astryx-press-alpha)*100%),transparent)';
      expect(css).toContain(formula);
      // Not the hover strength: under a finger there is no hover to land on,
      // and a paint that stepped there would still have to step off.
      expect(formula).not.toContain('--color-overlay-hover');
      for (const state of ['on', 'fading']) {
        expect(
          css,
          state,
        ).toContain(
          `&[data-astryx-press=${state}][data-astryx-press=${state}]{background-image:var(--_press-paint-image,linear-gradient(var(--color-overlay-pressed),var(--color-overlay-pressed)));}`,
        );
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
