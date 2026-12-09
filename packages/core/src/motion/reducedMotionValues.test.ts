// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file reducedMotionValues.test.ts
 * @input Core's class maps and the reduced-motion cross-fade timing
 * @output The duration, duration cap, and curve literals agree with the timing table.
 * @position Tailwind reads literal class names, not TypeScript values.
 */

import {readdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {describe, expect, it} from 'vitest';
import {REDUCED_MOTION_FADE_QUERY} from './reducedMotion';
import {reducedMotionCrossFade} from './uikit/timing';

describe("the cross-fade's values spelled in components", () => {
  it('equal the timing table wherever a fade arm spells them', () => {
    const root = resolve(__dirname, '..');
    // A class spells the Reduce Motion fade key either as Tailwind's two
    // stacked variants or as the media query itself, written as a variant.
    const spellings = [
      'motion-reduce:pointer-coarse:',
      `[@media_${REDUCED_MOTION_FADE_QUERY.replaceAll(' ', '_')}]:`,
    ];
    const spelled: string[] = [];
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, {withFileTypes: true})) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== 'node_modules' && entry.name !== '__tests__') {
            walk(path);
          }
        } else if (
          entry.name.endsWith('Classes.ts') &&
          !/\.(test|spec|stories)\.ts$/.test(entry.name)
        ) {
          const source = readFileSync(path, 'utf8');
          for (const spelling of spellings) {
            for (
              let at = source.indexOf(spelling);
              at >= 0;
              at = source.indexOf(spelling, at + 1)
            ) {
              const className = source
                .slice(at + spelling.length)
                .split(/[\s'`]/)[0];
              const duration =
                /(?:duration-\[|\[transition-duration:)([^\]]+)\]/.exec(
                  className,
                )?.[1];
              const easing =
                /(?:ease-\[|\[transition-timing-function:)([^\]]+)\]/.exec(
                  className,
                )?.[1];
              const where = `${path.slice(root.length)}: ${className}`;

              if (duration != null) {
                const times = Array.from(
                  duration.matchAll(/([\d.]+)(ms|s)\b/g),
                  ([, value, unit]) =>
                    Number(value) * (unit === 's' ? 1000 : 1),
                );
                for (const [index, ms] of times.entries()) {
                  // A leading 10 ms settling transition is not the opacity fade.
                  if (
                    ms === 0 ||
                    (index === 0 && ms === 10 && times.length === 2)
                  ) {
                    continue;
                  }
                  spelled.push(where);
                  if (ms !== reducedMotionCrossFade.durationMs) {
                    offenders.push(where);
                  }
                }
              }
              if (easing != null && easing.startsWith('cubic-bezier')) {
                spelled.push(where);
                if (
                  easing.replace(/[_\s]/g, '') !==
                  `cubic-bezier(${reducedMotionCrossFade.curve.join(',')})`
                ) {
                  offenders.push(where);
                }
              }
            }
          }
        }
      }
    };
    walk(root);
    // A pattern that stopped matching would pass with nothing checked.
    expect(spelled.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
