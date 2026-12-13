// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file SelectableCard.test.tsx
 * @input Uses vitest, Testing Library, and SelectableCard
 * @output Component-specific callback, keyboard extension, and styling tests;
 *   shared checkbox semantics live under CheckboxInput/__tests__.
 * @position Local behavior coverage that remains after AST-021 migration.
 */

import * as stylex from '@stylexjs/stylex';
import {describe, it, expect, vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {SelectableCard} from './SelectableCard';
import {interactionOverlayPressedAlphaClassName} from '../utils/interactionOverlayClasses';
import {expectClassSet} from '../__tests__/classNameAssertions';

const runtimeStylexProps = stylex.props;

const legacyOverrides = stylex.create({
  root: {color: 'red'},
  width: (value: string | undefined) => ({minWidth: value}),
});

describe('SelectableCard', () => {
  it.each([false, true])(
    'keeps consumer xstyle and style precedence (disabled: %s)',
    isDisabled => {
      const {container, rerender} = render(
        <SelectableCard
          label="Card"
          isSelected={false}
          onChange={() => {}}
          isDisabled={isDisabled}
          width={100}
          xstyle={[
            'consumer-class',
            {'--astryx-card-width': '40px', color: 'red'},
          ]}
          style={{color: 'blue'}}>
          Content
        </SelectableCard>,
      );
      const card = container.firstElementChild as HTMLElement;
      expect(card.classList.contains('consumer-class')).toBe(true);
      expect(card.style.getPropertyValue('--astryx-card-width')).toBe('40px');
      expect(card.style.color).toBe('blue');
      rerender(
        <SelectableCard
          label="Card"
          isSelected={false}
          onChange={() => {}}
          isDisabled={isDisabled}
          width={100}
          xstyle={{'--astryx-card-width': undefined}}>
          Content
        </SelectableCard>,
      );
      expect(card.style.getPropertyValue('--astryx-card-width')).toBe('');
    },
  );

  it.each([false, true])(
    'preserves legacy dynamic tuples (disabled: %s)',
    isDisabled => {
      const dynamic = legacyOverrides.width('12rem');
      const empty = legacyOverrides.width(undefined);
      const expected = runtimeStylexProps(legacyOverrides.root, dynamic, empty);
      const {container} = render(
        <SelectableCard
          label="Card"
          isSelected={false}
          onChange={() => {}}
          isDisabled={isDisabled}
          xstyle={[legacyOverrides.root, dynamic, empty]}>
          Content
        </SelectableCard>,
      );
      const card = container.firstElementChild as HTMLElement;
      expect(expected.className).toBeTruthy();
      for (const className of (expected.className ?? '').split(' ')) {
        expect(card.classList.contains(className)).toBe(true);
      }
      expect(card.style.getPropertyValue('--x-minWidth')).toBe('12rem');
    },
  );

  it.each([false, true])(
    'clears the card width through xstyle (disabled: %s)',
    isDisabled => {
      const {container} = render(
        <SelectableCard
          label="Card"
          isSelected={false}
          onChange={() => {}}
          width={100}
          isDisabled={isDisabled}
          xstyle={{'--astryx-card-width': undefined}}>
          Content
        </SelectableCard>,
      );
      const card = container.firstElementChild as HTMLElement;
      expect(card.style.getPropertyValue('--astryx-card-width')).toBe('');
      const alpha = interactionOverlayPressedAlphaClassName.split(' ');
      expectClassSet(card, isDisabled ? {excludes: alpha} : {includes: alpha});
    },
  );

  it('renders children', () => {
    render(
      <SelectableCard label="Test" isSelected={false} onChange={() => {}}>
        <span>Card content</span>
      </SelectableCard>,
    );
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('calls onChange with true when card surface is clicked (unselected)', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={false} onChange={handleChange}>
        <span>Content</span>
      </SelectableCard>,
    );
    fireEvent.click(screen.getByText('Content'));
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('calls onChange with false when card surface is clicked (selected)', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={true} onChange={handleChange}>
        <span>Content</span>
      </SelectableCard>,
    );
    fireEvent.click(screen.getByText('Content'));
    expect(handleChange).toHaveBeenCalledWith(false);
  });

  it('calls onChange when checkbox itself is clicked', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={false} onChange={handleChange}>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Test'});
    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('does not call onChange when disabled card is clicked', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard
        label="Disabled"
        isSelected={false}
        onChange={handleChange}
        isDisabled>
        <span>Content</span>
      </SelectableCard>,
    );
    fireEvent.click(screen.getByText('Content'));
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('calls onChange with true when Enter is pressed on the checkbox (unselected)', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={false} onChange={handleChange}>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Test'});
    fireEvent.keyDown(checkbox, {key: 'Enter'});
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('calls onChange with false when Enter is pressed on the checkbox (selected)', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={true} onChange={handleChange}>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Test'});
    fireEvent.keyDown(checkbox, {key: 'Enter'});
    expect(handleChange).toHaveBeenCalledWith(false);
  });

  it('does not toggle on Enter when disabled', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard
        label="Disabled"
        isSelected={false}
        onChange={handleChange}
        isDisabled>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Disabled'});
    fireEvent.keyDown(checkbox, {key: 'Enter'});
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('does not toggle on Space when disabled', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard
        label="Disabled"
        isSelected={false}
        onChange={handleChange}
        isDisabled>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Disabled'});
    fireEvent.keyDown(checkbox, {key: ' '});
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('toggles exactly once on Space (native), not doubled by the Enter handler', () => {
    const handleChange = vi.fn();
    render(
      <SelectableCard label="Test" isSelected={false} onChange={handleChange}>
        Content
      </SelectableCard>,
    );
    const checkbox = screen.getByRole('checkbox', {name: 'Test'});
    // Space activates the native checkbox, firing a single change event.
    fireEvent.click(checkbox);
    fireEvent.keyDown(checkbox, {key: ' '});
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  describe('elevation', () => {
    const noop = () => {};

    it('forwards a distinct elevation class to the card for each level', () => {
      const classFor = (elevation: 'none' | 'low' | 'med' | 'high') => {
        const {container} = render(
          <SelectableCard
            label="Card"
            isSelected={false}
            onChange={noop}
            elevation={elevation}>
            Content
          </SelectableCard>,
        );
        return container.firstElementChild!.className;
      };
      const classes = new Set([
        classFor('none'),
        classFor('low'),
        classFor('med'),
        classFor('high'),
      ]);
      expect(classes.size).toBe(4);
    });

    it('still varies elevation while selected (ring composes with elevation)', () => {
      const selectedClassFor = (elevation: 'none' | 'med') => {
        const {container} = render(
          <SelectableCard
            label="Card"
            isSelected
            onChange={noop}
            elevation={elevation}>
            Content
          </SelectableCard>,
        );
        return container.firstElementChild!.className;
      };
      // A selected card at 'med' must differ from a selected card at 'none' —
      // proving the selection ring does not clobber the elevation shadow.
      expect(selectedClassFor('med')).not.toBe(selectedClassFor('none'));
    });
  });
});

describe('SelectableCard pressed state (touch)', () => {
  it('fades the touch press out on the card, whose overlay layer reads its strength', () => {
    const {container} = render(
      <SelectableCard label="Test" isSelected={false} onChange={() => {}}>
        Content
      </SelectableCard>,
    );
    const card = container.querySelector('[data-astryx-pressable]');
    if (card == null) {
      throw new Error('the card carries no pressable marker');
    }
    // The `::after` layer reads the press strength the shared overlay arm owns,
    // and carries the press as its own colour and image, spelled per state so
    // that neither a layered sheet nor a flat one can shadow it.
    expectClassSet(card, {
      includes: [
        ...interactionOverlayPressedAlphaClassName.split(' '),
        'after:bg-[var(--_press-overlay)]',
        '[&[data-astryx-press=on]]:after:[background-image:var(--_press-paint-image)]',
        '[&[data-astryx-press=fading]]:after:[background-image:var(--_press-paint-image)]',
        '[&[data-astryx-press=on]]:after:bg-transparent',
        '[&[data-astryx-press=fading]]:after:bg-transparent',
      ],
    });
  });
});
