// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file template-preview-dialog.spec.ts
 * @input Production docsite templates page with a deep-linked preview
 * @output Proof that TemplatePreviewDialog opens, carries its converted
 *   size, and paints its content in the top layer
 * @position Docsite browser tests; jsdom has no top layer, no layout, and no
 *   way to notice that a stylesheet never loaded
 */

import {expect, test} from '@playwright/test';

/** The dialog carries the template name as its accessible name. */
const DIALOG = 'dialog[aria-label="AI Chat Conversation"]';

test.use({viewport: {width: 1280, height: 900}});

test('a deep-linked template preview opens a visible dialog', async ({
  page,
}) => {
  await page.goto('/templates?preview=ai-chat');

  const dialog = page.locator(DIALOG);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('open', '');

  // The open state and the sizing come from Tailwind-migrated core classes;
  // a missing core sheet leaves the dialog `display: none` and opacity 0.
  // The enter animation fades the dialog in, so wait for its rest state first.
  await expect(dialog).toHaveCSS('display', 'flex');
  await expect(dialog).toHaveCSS('opacity', '1');

  const box = await dialog.evaluate(element => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      borderRadius: style.borderRadius,
      height: rect.height,
      viewportHeight: window.innerHeight,
    };
  });

  expect(box.borderRadius).not.toBe('0px');
  // `dialogDesktop`: height `min(1078px, calc(100dvh - 32px))`.
  expect(
    Math.abs(box.height - Math.min(1078, box.viewportHeight - 32)),
  ).toBeLessThanOrEqual(1);

  await expect(dialog.getByText('auth-service.ts').first()).toBeVisible();
});
