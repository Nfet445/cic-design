// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatMessageList.focusRing.test.tsx
 * @input Uses ChatMessageList, Tooltip, HoverCard
 * @output Tests that the chat log and the text-only Tooltip and HoverCard
 *   trigger spans draw the shared focus ring
 * @position Colocated test; the ring's geometry is checked in a real browser
 *
 * jsdom does not match `:focus-visible`, so these pin the composition: each
 * tab stop carries the atomic classes the ring compiles to.
 */

import {describe, it, expect} from 'vitest';
import {render, screen} from '@testing-library/react';
import {focusOutlineFocusVisibleClassName} from '../utils/focusOutlineClasses';
import {expectClassSet} from '../__tests__/classNameAssertions';
import {chatFocusRingInsetClassName} from './chatClasses';
import {ChatMessageList} from './ChatMessageList';
import {ChatLayout} from './ChatLayout';
import {Tooltip} from '../Tooltip';
import {HoverCard} from '../HoverCard';

// Debug class names name their source file; only the atoms matter.
const atoms = (className: string | undefined) =>
  (className ?? '').split(' ').filter(c => c !== '' && !c.includes('__'));

function expectAtoms(el: Element, expected: string[]) {
  const classes = el.className.split(' ');
  for (const c of expected) {
    expect(classes).toContain(c);
  }
}

describe('Astryx-made tab stops draw the shared focus ring', () => {
  it('the chat log, inset inside the area that scrolls it', () => {
    render(
      <ChatMessageList>
        <p>Hello</p>
      </ChatMessageList>,
    );
    expectAtoms(
      screen.getByRole('log'),
      focusOutlineFocusVisibleClassName.split(' '),
    );
    // The inset is a Tailwind class, so it is asserted by name rather than
    // compiled from a StyleX map here.
    expectClassSet(screen.getByRole('log'), {
      includes: [chatFocusRingInsetClassName],
    });
  });

  it('the composer dock keeps the shared focus offset', () => {
    render(
      <ChatLayout composer={<div>Compose here</div>} scrollButton={null}>
        <p>Hello</p>
      </ChatLayout>,
    );
    const dock = screen.getByText('Compose here').parentElement!.parentElement!;
    expectAtoms(dock, focusOutlineFocusVisibleClassName.split(' '));
    expect(dock.classList.contains(chatFocusRingInsetClassName)).toBe(false);
  });

  it('the text-only Tooltip trigger', () => {
    render(<Tooltip content="More about it">plain text</Tooltip>);
    expectAtoms(
      screen.getByText('plain text'),
      focusOutlineFocusVisibleClassName.split(' '),
    );
  });

  it('the text-only HoverCard trigger', () => {
    render(<HoverCard content={<p>Card</p>}>plain text</HoverCard>);
    expectAtoms(
      screen.getByText('plain text'),
      focusOutlineFocusVisibleClassName.split(' '),
    );
  });
});
