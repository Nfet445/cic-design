// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommentPin.interaction.browser.spec.ts
 * @input CommentPin with and without a consumer StyleX release override
 * @output Computed release animation and paint on the CommentPin button
 * @position Browser coverage for the supported consumer xstyle cascade
 */

import {expect, test} from '@astryxdesign/a11y-spec/playwright';
import {openStory, withStorybook} from '@astryxdesign/interaction-harness';

const storybook = withStorybook(test);

test('consumer legacy xstyle wins over the layered press release fill mode', async ({
  page,
}) => {
  await openStory(page, storybook(), 'lab-commentpin--legacy-press-override');
  const defaultPin = page.getByRole('button', {name: 'Default release'});
  const overridePin = page.getByRole('button', {
    name: 'Legacy release override',
  });
  for (const pin of [defaultPin, overridePin]) {
    await pin.evaluate(element =>
      element.setAttribute('data-astryx-press', 'fading'),
    );
    await expect(pin).toHaveCSS('animation-name', 'astryxPressRelease');
    await expect(pin).not.toHaveCSS('background-image', 'none');
  }
  await expect(defaultPin).toHaveCSS('animation-fill-mode', 'both');
  await expect(overridePin).toHaveCSS('animation-fill-mode', 'forwards');
});
