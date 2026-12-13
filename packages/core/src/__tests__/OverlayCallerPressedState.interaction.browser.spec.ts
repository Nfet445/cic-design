// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file OverlayCallerPressedState.interaction.browser.spec.ts
 * @input Nav, ComplexSelector and AvatarGroupOverflow stories
 * @output Browser checks for overlay paint and its cascade by pointer and state
 * @position Slice C overlay consumer tests against built Storybook CSS
 */

import {expect, test, type Locator} from '@astryxdesign/a11y-spec/playwright';
import {openStory, withStorybook} from '@astryxdesign/interaction-harness';

const storybook = withStorybook(test);
const transparent = 'rgba(0, 0, 0, 0)';

async function readPaint(target: Locator) {
  return target.evaluate(element => {
    const style = getComputedStyle(element);
    return {color: style.backgroundColor, image: style.backgroundImage};
  });
}

async function holdState(target: Locator, state: 'on' | 'fading' | null) {
  await target.evaluate((element, value) => {
    if (value == null) {
      element.removeAttribute('data-astryx-press');
    } else {
      element.setAttribute('data-astryx-press', value);
    }
  }, state);
}

function imageLayers(image: string) {
  return image.match(/linear-gradient\(/g)?.length ?? 0;
}

const navigation = [
  {
    name: 'SideNav',
    story: 'core-sidenav--default',
    label: 'Dashboard',
    activePaint: 'pressed',
  },
  {
    name: 'TopNav',
    story: 'core-topnav--nav-item-states',
    label: 'Selected',
    activePaint: 'selected',
  },
];

for (const {name, story, label, activePaint} of navigation) {
  test.describe(`${name} selected`, () => {
    test.use({viewport: {width: 1000, height: 800}});

    test('a coarse tracked press keeps the existing color reset and suppresses the image', async ({
      page,
    }) => {
      await openStory(page, storybook(), story);
      const row = page.getByRole('link', {name: label, exact: true});
      await expect(row).toHaveAttribute('aria-current', 'page');
      expect(
        await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
      ).toBe(true);
      const rest = await readPaint(row);
      expect(rest.color).not.toBe(transparent);
      for (const state of ['on', 'fading'] as const) {
        await holdState(row, state);
        await expect
          .poll(async () => readPaint(row))
          .toEqual({color: transparent, image: 'none'});
      }
      await holdState(row, null);
      await expect.poll(async () => readPaint(row)).toEqual(rest);
    });

    test.describe('fine pointer', () => {
      test.use({isMobile: false, hasTouch: false});

      test('keeps its existing selected hover and native active paint', async ({
        page,
      }) => {
        await openStory(page, storybook(), story);
        const row = page.getByRole('link', {name: label, exact: true});
        await expect(row).toHaveAttribute('aria-current', 'page');
        expect(
          await page.evaluate(() => matchMedia('(hover: hover)').matches),
        ).toBe(true);
        const rest = await readPaint(row);
        expect(rest.color).not.toBe(transparent);
        await row.hover();
        await expect.poll(async () => readPaint(row)).toEqual(rest);
        await page.mouse.down();
        try {
          expect(
            await row.evaluate(element => element.matches(':active')),
          ).toBe(true);
          const active =
            activePaint === 'selected'
              ? rest.color
              : await row.evaluate(element => {
                  const swatch = document.createElement('span');
                  swatch.style.backgroundColor = 'var(--color-overlay-pressed)';
                  element.append(swatch);
                  const color = getComputedStyle(swatch).backgroundColor;
                  swatch.remove();
                  return color;
                });
          await expect
            .poll(async () => readPaint(row))
            .toEqual({color: active, image: 'none'});
        } finally {
          await page.mouse.move(0, 0);
          await page.mouse.up();
        }
      });
    });
  });
}

test.describe('ComplexSelector inert paint', () => {
  test.use({isMobile: false, hasTouch: false});

  test('suppresses hover, keeps native active and tracked paint, and does not arm the controller', async ({
    page,
  }) => {
    await openStory(
      page,
      storybook(),
      'core-complexselector--disabled-with-message',
      {variant: 'ghost'},
    );
    const trigger = page.getByRole('combobox', {name: 'Fruit blend'});
    const root = page.locator('.astryx-complex-selector[data-variant=ghost]');
    await expect(trigger).toHaveAttribute('aria-disabled', 'true');
    await expect(root).toBeVisible();
    expect((await readPaint(root)).image).toBe('none');
    await root.hover({force: true});
    expect((await readPaint(root)).image).toBe('none');
    await page.mouse.down();
    try {
      expect(imageLayers((await readPaint(root)).image)).toBe(1);
      await expect(root).not.toHaveAttribute('data-astryx-press', /on|fading/);
    } finally {
      await page.mouse.up();
    }
    // A forced attribute isolates the existing class-vs-class tie. Real
    // disabled input does not put the press controller in either state.
    for (const state of ['on', 'fading'] as const) {
      await holdState(root, state);
      expect(imageLayers((await readPaint(root)).image)).toBe(1);
    }
    await holdState(root, null);
    expect((await readPaint(root)).image).toBe('none');
  });
});

test.describe('AvatarGroupOverflow neutral paint', () => {
  test('stacks touch on and fading over neutral, except when disabled', async ({
    page,
  }) => {
    await openStory(page, storybook(), 'core-avatargroupoverflow--clickable');
    const chip = page.locator('button.astryx-avatar-group-overflow');
    const neutral = (await readPaint(chip)).image;
    expect(imageLayers(neutral)).toBe(1);
    expect(
      await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
    ).toBe(true);
    // Touch-only: the native active arm is off because there is no hover.
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(
      true,
    );
    await chip.hover();
    await page.mouse.down();
    try {
      expect(await chip.evaluate(element => element.matches(':active'))).toBe(
        true,
      );
      await holdState(chip, null);
      expect((await readPaint(chip)).image).toBe(neutral);
      for (const state of ['on', 'fading'] as const) {
        await holdState(chip, state);
        const image = (await readPaint(chip)).image;
        expect(imageLayers(image)).toBe(2);
        expect(image.endsWith(neutral)).toBe(true);
      }
    } finally {
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
    await holdState(chip, 'on');
    for (const attribute of ['disabled', 'aria-disabled']) {
      await chip.evaluate(
        (element, name) => element.setAttribute(name, 'true'),
        attribute,
      );
      expect((await readPaint(chip)).image).toBe(neutral);
      await chip.evaluate(
        (element, name) => element.removeAttribute(name),
        attribute,
      );
    }
    await holdState(chip, null);
    expect((await readPaint(chip)).image).toBe(neutral);
  });

  test('a hover-capable coarse pointer keeps native active over neutral (synthetic hybrid)', async ({
    page,
  }) => {
    await openStory(page, storybook(), 'core-avatargroupoverflow--clickable');
    const chip = page.locator('button.astryx-avatar-group-overflow');
    const neutral = (await readPaint(chip)).image;
    expect(imageLayers(neutral)).toBe(1);
    expect(
      await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
    ).toBe(true);
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(
      true,
    );

    // The phone profile has no hover, so the shipped active arm is off. Force
    // that arm's media condition on a copy: this is the hybrid input where
    // `(hover: hover)` is true beside `(pointer: coarse)`.
    await page.evaluate(() => {
      const copies: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          if (!(rule instanceof CSSMediaRule)) {
            continue;
          }
          for (const inner of Array.from(rule.cssRules)) {
            if (
              inner instanceof CSSStyleRule &&
              inner.cssText.includes('--_avatar-overflow-neutral') &&
              rule.media.mediaText.includes('hover')
            ) {
              copies.push(`@media all { ${inner.cssText} }`);
            }
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          walk(sheet.cssRules);
        } catch {
          // A cross-origin sheet is none of this test's business.
        }
      }
      const style = document.createElement('style');
      style.id = 'hybrid-neutral-arm';
      style.textContent = copies.join('\n');
      document.head.append(style);
    });
    expect((await readPaint(chip)).image).toBe(neutral);

    await chip.hover();
    await page.mouse.down();
    try {
      expect(await chip.evaluate(element => element.matches(':active'))).toBe(
        true,
      );
      const active = (await readPaint(chip)).image;
      expect(imageLayers(active)).toBe(2);
      expect(active.endsWith(neutral)).toBe(true);
      await holdState(chip, 'on');
      const tracked = (await readPaint(chip)).image;
      expect(imageLayers(tracked)).toBe(2);
      expect(tracked.endsWith(neutral)).toBe(true);
      // The tracked arm reads the strength: half strength differs from active.
      await chip.evaluate(element =>
        element.style.setProperty('--astryx-press-alpha', '0.5'),
      );
      const trackedHalf = (await readPaint(chip)).image;
      expect(imageLayers(trackedHalf)).toBe(2);
      expect(trackedHalf.endsWith(neutral)).toBe(true);
      expect(trackedHalf).not.toBe(active);
    } finally {
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });

  test.describe('fine pointer', () => {
    test.use({isMobile: false, hasTouch: false});

    test('keeps the two gradient layers and honors consumer layer precedence', async ({
      page,
    }) => {
      await openStory(page, storybook(), 'core-avatargroupoverflow--clickable');
      const chip = page.locator('button.astryx-avatar-group-overflow');
      const neutral = (await readPaint(chip)).image;
      expect(imageLayers(neutral)).toBe(1);
      for (const position of ['prepend', 'append'] as const) {
        await chip.evaluate((element, where) => {
          document.querySelector('#consumer-bg-none')?.remove();
          element.classList.add('bg-none');
          const style = document.createElement('style');
          style.id = 'consumer-bg-none';
          style.textContent =
            '@layer astryx-base { .bg-none { background-image: none } }';
          // Put the early utility after Storybook's layer-order prelude.
          if (where === 'prepend') {
            document.head.querySelector('link[rel=stylesheet]')?.before(style);
          } else {
            document.head.append(style);
          }
        }, position);
        expect((await readPaint(chip)).image).toBe(neutral);
        await chip.hover();
        const image = (await readPaint(chip)).image;
        expect(imageLayers(image)).toBe(2);
        expect(image.endsWith(neutral)).toBe(true);
        await page.mouse.move(0, 0);
      }
      await chip.hover();
      const hovered = (await readPaint(chip)).image;
      expect(imageLayers(hovered)).toBe(2);
      expect(hovered.endsWith(neutral)).toBe(true);
      await page.mouse.down();
      try {
        const active = (await readPaint(chip)).image;
        expect(imageLayers(active)).toBe(2);
        expect(active).not.toBe(hovered);
        expect(active.endsWith(neutral)).toBe(true);
      } finally {
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
      await page.addStyleTag({
        content: '@layer utilities { .bg-none { background-image: none } }',
      });
      await chip.hover();
      expect((await readPaint(chip)).image).toBe('none');
    });
  });
});
