// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file labTailwindStylesheet.source-build.test.mjs
 * @input Uses the shared Tailwind build and the stylesheet harness in
 *   `core/src/__tests__/classNameAssertions`
 * @output Verifies the shipped lab stylesheet declares what the components can
 *   emit: every class the maps produce has a rule, the sheet stays inside its
 *   size gate, and the rules sit behind a registered layer order
 * @position Cases for the declaration half of the styling contract (AST-119
 *   FR8, FR10); the components' own tests assert the class set
 */

import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';

import {buildTailwindStylesheet} from '../../build/src/tailwind-stylesheet.mjs';
import {buildAstryxTailwindCss} from '../../core/scripts/build-css-tailwind.mjs';
import {buttonClassName} from '../../core/src/Button/buttonClasses';
import {
  rowPressImageClassName,
  rowPressLayerClassName,
} from '../../core/src/privateAttributes/pressClasses';
import {interactionOverlayPressedAlphaClassName} from '../../core/src/utils/interactionOverlayClasses';
import {
  describeTailwindStylesheet,
  STYLEX_GZIP_BUDGETS,
} from '../../core/src/__tests__/classNameAssertions';
import * as chatEmojiPickerClasses from './Chat/chatEmojiPickerClasses';
import * as chatReactionBarClasses from './Chat/chatReactionBarClasses';
import * as chatReasoningClasses from './ChatReasoning/chatReasoningClasses';
import * as chatTypingIndicatorClasses from './Chat/chatTypingIndicatorClasses';
import * as chatUnreadDividerClasses from './Chat/chatUnreadDividerClasses';
import * as chatVirtualizerClasses from './Chat/chatVirtualizerClasses';
import * as circularProgressClasses from './CircularProgress/circularProgressClasses';
import * as codeEditorClasses from './CodeEditor/codeEditorClasses';
import * as scrollEdgeEffectClasses from './internal/scrollEdgeEffectClasses';
import * as svgIconClasses from './SVGIcon/svgIconClasses';
import * as commentPinClasses from './CommentPin/commentPinClasses';
import * as commentActionsClasses from './Comments/commentActionsClasses';
import * as commentComposerClasses from './Comments/commentComposerClasses';
import * as commentMarkdownClasses from './Comments/commentMarkdownClasses';
import * as commentPartsClasses from './Comments/commentPartsClasses';
import * as commentRowClasses from './Comments/commentRowClasses';
import * as circleCheckClasses from './CircleCheckIndicator/circleCheckClasses';
import {
  circleBarClassName,
  circleCheckmarkClassName,
  circleClassName,
} from './CircleCheckIndicator/circleCheckClasses';
import * as commentsClasses from './Comments/commentsClasses';
import * as dialogHeroHeaderClasses from './DialogHeroHeader/dialogHeroHeaderClasses';
import * as diffViewerClasses from './DiffViewer/diffViewerClasses';
import * as emojiPickerClasses from './EmojiPicker/emojiPickerClasses';
import * as lineClampClasses from './LineClamp/lineClampClasses';
import * as listInputClasses from './ListInput/listInputClasses';
import * as loadingMessageClasses from './loadingMessageClasses';
import * as logStreamClasses from './LogStream/logStreamClasses';
import * as scheduleClasses from './Schedule/scheduleClasses';
import * as navigationStackClasses from './NavigationStack/navigationStackClasses';
import * as pageControlClasses from './PageControl/pageControlClasses';
import * as radialChartClasses from './Radial/radialChartClasses';
import * as selectableCardGroupClasses from './SelectableCardGroup/selectableCardGroupClasses';
import * as tabBarClasses from './TabBar/tabBarClasses';
import * as statClasses from './Stat/statClasses';
import * as transferListClasses from './TransferList/transferListClasses';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const sheet = await buildTailwindStylesheet({
  root: ROOT,
  compact: true,
  input: path.resolve(ROOT, 'tailwind/lab.input.css'),
  banner: 'Astryx Lab Pre-compiled Tailwind CSS — experimental components',
});

/** Every class this package's migrated maps can emit, one token each. */
function labClassNames() {
  const names = new Set();
  const add = value => {
    for (const className of value.split(/\s+/)) {
      if (className !== '') {
        names.add(className);
      }
    }
  };
  for (const map of [
    chatEmojiPickerClasses,
    chatReactionBarClasses,
    chatReasoningClasses,
    chatTypingIndicatorClasses,
    chatUnreadDividerClasses,
    chatVirtualizerClasses,
    circularProgressClasses,
    codeEditorClasses,
    commentActionsClasses,
    commentComposerClasses,
    commentMarkdownClasses,
    commentPartsClasses,
    commentPinClasses,
    commentRowClasses,
    circleCheckClasses,
    svgIconClasses,
    commentsClasses,
    dialogHeroHeaderClasses,
    diffViewerClasses,
    emojiPickerClasses,
    lineClampClasses,
    listInputClasses,
    loadingMessageClasses,
    logStreamClasses,
    navigationStackClasses,
    pageControlClasses,
    radialChartClasses,
    scheduleClasses,
    scrollEdgeEffectClasses,
    statClasses,
    tabBarClasses,
    transferListClasses,
  ]) {
    for (const [name, value] of Object.entries(map)) {
      // A factory takes its state as an argument; its arms are added below.
      if (typeof value === 'function') {
        continue;
      }
      if (name.endsWith('ClassName')) {
        add(value);
      } else if (name.endsWith('ClassNames')) {
        for (const variant of Object.values(value)) {
          add(variant);
        }
      }
    }
  }
  // The circle's maps are factories, so each state and size is named here.
  for (const size of ['sm', 'md']) {
    add(circleClassName({size, isFilled: true, isDisabled: false}));
    add(circleClassName({size, isFilled: false, isDisabled: false}));
    add(circleClassName({size, isFilled: false, isDisabled: true}));
    add(circleCheckmarkClassName({size, isVisible: true}));
    add(circleCheckmarkClassName({size, isVisible: false}));
    add(circleBarClassName({size, isVisible: true}));
    add(circleBarClassName({size, isVisible: false}));
  }
  return [...names];
}

// The baseline is the lab StyleX sheet as measured at f35022021 (12 514 B
// gzip), when 54 of its 58 `stylex.create` calls were still StyleX. The
// constant records that measurement, not a gate the sheet can reach: the
// StyleX sheet now holds only the rules that must outrank a utility or read a
// marker.
describeTailwindStylesheet({
  name: 'dist/lab-tailwind.css',
  css: sheet,
  classNames: labClassNames(),
  budget: STYLEX_GZIP_BUDGETS.lab,
});

describe.runIf(existsSync(chromium.executablePath()))(
  'TransferList header action cascade',
  () => {
    let browser;
    let coreSheet;

    beforeAll(async () => {
      coreSheet = await buildAstryxTailwindCss();
      browser = await chromium.launch({args: ['--use-mock-keychain']});
    }, 60_000);

    afterAll(async () => {
      await browser?.close();
    });

    const buttonClasses = [
      'astryx-button',
      buttonClassName({
        variant: 'ghost',
        size: 'sm',
        elevation: 'none',
        isIconOnly: false,
        isInactive: false,
        isTrulyDisabled: false,
        isGrouped: false,
        orientation: 'horizontal',
      }),
      rowPressImageClassName,
      rowPressLayerClassName,
      interactionOverlayPressedAlphaClassName,
      transferListClasses.transferListHeaderActionClassName,
    ].join(' ');

    async function mountAction(page, core, order) {
      await page.setContent(`
      <style>${order === 'core first' ? core + sheet : sheet + core}</style>
      <style>
        :root {
          --size-element-sm: 28px;
          --spacing-2: 8px;
          --spacing-3: 12px;
          --radius-element: 6px;
          --text-label-size: 12px;
          --text-label-leading: 16px;
          --font-weight-medium: 500;
          --text-body-size: 14px;
          --text-body-weight: 400;
          --text-body-leading: 20px;
          --color-text-primary: rgb(0, 0, 0);
          --color-text-accent: rgb(45, 80, 195);
          --color-overlay-hover: rgb(235, 235, 235);
          --color-overlay-pressed: rgb(215, 215, 215);
          --duration-exit: 400ms;
          --ease-exit: ease-out;
        }
        @layer utilities { .consumer-reset { background-image: none; } }
        .legacy-reset:not(#\\#) { background-image: none; }
      </style>
      <button class="${buttonClasses}">Add all</button>
    `);
      return page.getByRole('button', {name: 'Add all'});
    }

    it.each(['core first', 'lab first'])(
      'preserves a mouse press and header layout (%s)',
      async order => {
        const page = await browser.newPage();
        try {
          const action = await mountAction(page, coreSheet, order);
          const style = () =>
            action.evaluate(element => {
              const css = getComputedStyle(element);
              return {
                image: css.backgroundImage,
                decoration: css.textDecorationLine,
                color: css.color,
                padding: css.padding,
                radius: css.borderRadius,
                font: [css.fontSize, css.fontWeight, css.lineHeight],
              };
            });
          expect(await style()).toEqual({
            image: 'none',
            decoration: 'none',
            color: 'rgb(45, 80, 195)',
            padding: '0px',
            radius: '0px',
            font: ['14px', '400', '20px'],
          });
          const box = await action.boundingBox();
          expect(Math.min(box.height, box.width)).toBeGreaterThanOrEqual(24);
          await action.hover();
          expect(await style()).toMatchObject({
            image: 'linear-gradient(rgb(235, 235, 235), rgb(235, 235, 235))',
            decoration: 'underline',
          });
          await page.mouse.down();
          expect((await style()).image).toBe(
            'linear-gradient(rgb(215, 215, 215), rgb(215, 215, 215))',
          );
          await page.mouse.up();
          for (const override of ['consumer-reset', 'legacy-reset']) {
            await action.evaluate(
              (element, className) => element.classList.add(className),
              override,
            );
            expect((await style()).image).toBe('none');
            await page.mouse.down();
            expect((await style()).image).toBe('none');
            await page.mouse.up();
            await action.evaluate(
              (element, className) => element.classList.remove(className),
              override,
            );
          }
          await action.evaluate(element => {
            element.setAttribute('aria-disabled', 'true');
            element.setAttribute('data-astryx-press', 'on');
          });
          expect(await style()).toMatchObject({
            image: 'none',
            decoration: 'none',
          });
        } finally {
          await page.close();
        }
      },
    );

    it.each(['core first', 'lab first'])(
      'paints a coarse press only on the compositor layer (%s)',
      async order => {
        const page = await browser.newPage({
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        });
        try {
          expect(
            await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
          ).toBe(true);
          // Keep hover rules active too, as on a hover-capable coarse pointer.
          const hybridSheet = coreSheet.replaceAll(
            /\(hover\s*:\s*hover\)/g,
            '(pointer: coarse)',
          );
          const action = await mountAction(page, hybridSheet, order);
          await action.hover();
          expect(
            await action.evaluate(
              element => getComputedStyle(element).backgroundImage,
            ),
          ).toContain('rgb(235, 235, 235)');
          await page.mouse.down();
          expect(
            await action.evaluate(
              element => getComputedStyle(element).backgroundImage,
            ),
          ).toBe('none');
          await page.mouse.up();
          for (const state of ['on', 'fading']) {
            const paint = await action.evaluate((element, press) => {
              element.setAttribute('data-astryx-press', press);
              const host = getComputedStyle(element);
              const layer = getComputedStyle(element, '::before');
              return {
                image: host.backgroundImage,
                hostAnimation: host.animationName,
                layer: layer.content,
                layerColor: layer.backgroundColor,
                layerAnimation: layer.animationName,
                layerDuration: layer.animationDuration,
              };
            }, state);
            expect(paint).toMatchObject({
              image: 'none',
              hostAnimation: 'none',
              layer: '""',
              layerColor: 'rgb(215, 215, 215)',
              layerAnimation: state === 'on' ? 'none' : 'astryxRowPressRelease',
            });
            if (state === 'fading') expect(paint.layerDuration).toBe('0.2s');
          }
        } finally {
          await page.close();
        }
      },
    );
  },
);
