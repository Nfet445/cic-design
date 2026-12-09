// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file xstyleContract.test.tsx
 * @input Consumer styling props on a public component
 * @output The classes and inline styles rendered on its root
 * @position Guards the public styling override contract
 */

import * as stylex from '@stylexjs/stylex';
import {render, screen} from '@testing-library/react';
import type React from 'react';
import {describe, expect, it} from 'vitest';
import {Avatar} from '../Avatar/Avatar';
import {Button} from '../Button/Button';
import {Card} from '../Card/Card';
import {ComplexSelector} from '../ComplexSelector/ComplexSelector';
import {ContextMenu} from '../ContextMenu/ContextMenu';
import {Icon} from '../Icon/Icon';
import {ToggleButtonGroup} from '../ToggleButton/ToggleButtonGroup';
import {BaseTypeahead} from '../Typeahead/BaseTypeahead';
import {VisuallyHidden} from '../VisuallyHidden/VisuallyHidden';

const overrides = stylex.create({
  root: {color: 'red'},
  width: (value: string | undefined) => ({minWidth: value}),
});

describe('xstyle consumer contract', () => {
  it('keeps the consumer class after component classes', () => {
    render(
      <Button
        label="Save"
        xstyle="consumer-override"
        className="consumer-class"
      />,
    );
    const classes = screen.getByRole('button').className.split(' ');
    expect(classes.indexOf('consumer-override')).toBeGreaterThan(0);
    expect(classes).toContain('consumer-class');
  });

  it('merges an xstyle object before the style prop', () => {
    render(
      <Button
        label="Save"
        xstyle={{color: 'red', backgroundColor: 'blue'}}
        style={{color: 'green'}}
      />,
    );
    const button = screen.getByRole('button');
    expect(button.style.color).toBe('green');
    expect(button.style.backgroundColor).toBe('blue');
  });

  it('applies CSS custom properties from xstyle without a cast', () => {
    render(
      <Button
        label="Save"
        xstyle={['consumer-override', {'--x': 'red', color: 'red'}]}
        style={{color: 'green'}}
      />,
    );
    const button = screen.getByRole('button');
    const classes = button.className.split(' ');
    expect(classes.indexOf('consumer-override')).toBeGreaterThan(0);
    expect(button.style.getPropertyValue('--x')).toBe('red');
    expect(button.style.color).toBe('green');
  });

  it('clears an earlier CSS custom property when a later xstyle entry sets undefined', () => {
    render(
      <Button label="Save" xstyle={[{'--x': 'red'}, {'--x': undefined}]} />,
    );
    const button = screen.getByRole('button');
    expect(button.style.getPropertyValue('--x')).toBe('');
  });

  it('preserves a compiled dynamic variable when the next tuple passes undefined', () => {
    render(
      <Button
        label="Save"
        xstyle={[overrides.width('12rem'), overrides.width(undefined)]}
      />,
    );
    expect(
      screen.getByRole('button').style.getPropertyValue('--x-minWidth'),
    ).toBe('12rem');
  });

  it('clears a dynamic variable with an explicit inline list after a StyleX sheet', () => {
    const width = overrides.width('12rem');
    const clear = {'--x-minWidth': undefined};
    const {rerender} = render(
      <Button label="Save" xstyle={[width, [overrides.root, clear]]} />,
    );
    const button = screen.getByRole('button');
    expect(button.style.getPropertyValue('--x-minWidth')).toBe('12rem');

    rerender(
      <Button label="Save" xstyle={[width, [overrides.root, [clear]]]} />,
    );
    expect(button.style.getPropertyValue('--x-minWidth')).toBe('');
  });

  it('typechecks CSS custom properties across real JSX component props', () => {
    const trimObj = {trim: () => ''};
    const invalidStyle = {hasOwnProperty: 0};
    const invalidCustomStyle = {...invalidStyle, '--x': 'red'};
    const css: React.CSSProperties = {color: 'red'};
    const checkJsx = () => (
      <>
        <Button label="Save" xstyle={{'--x': 'red'}} />
        <Button label="Save" xstyle={[css, {'--x': 'red'}]} />
        <Avatar name="Ada" xstyle={{'--avatar-size': '32px'}} />
        <Card xstyle={{'--card-pad': '1rem'}}>Body</Card>
        <Icon icon={() => null} xstyle={{'--icon-size': '16px'}} />
        <VisuallyHidden xstyle={{'--vh': '1'}}>Hidden</VisuallyHidden>
        <ToggleButtonGroup
          label="Align"
          value={null}
          onChange={() => {}}
          xstyle={{'--gap': '4px'}}>
          {null}
        </ToggleButtonGroup>
        <ComplexSelector
          label="Pick"
          value=""
          contentXstyle={{'--menu-w': '12rem'}}>
          {() => null}
        </ComplexSelector>
        <ContextMenu items={[]} triggerXstyle={{'--trigger-bg': 'red'}}>
          <span>Trigger</span>
        </ContextMenu>
        <BaseTypeahead
          searchSource={{search: () => [], bootstrap: () => []}}
          value={null}
          onChange={() => {}}
          inputXStyle={{'--input-w': '10rem'}}
        />
        {/* @ts-expect-error unknown CSS property */}
        <Button label="Save" xstyle={{colr: 'red'}} />
        {/* @ts-expect-error unknown CSS property alongside custom property */}
        <Button label="Save" xstyle={{'--x': 'red', colr: 'blue'}} />
        {/* @ts-expect-error invalid custom property value */}
        <Button label="Save" xstyle={{'--x': true}} />
        {/* @ts-expect-error array/string length property */}
        <Button label="Save" xstyle={{length: 1}} />
        {/* @ts-expect-error numeric index key */}
        <Button label="Save" xstyle={{0: 'red'}} />
        {/* @ts-expect-error undefined numeric index key */}
        <Button label="Save" xstyle={{0: undefined}} />
        {/* @ts-expect-error non-fresh string method */}
        <Button label="Save" xstyle={trimObj} />
        {/* @ts-expect-error React DOM calls hasOwnProperty as a method */}
        <Button label="Save" xstyle={invalidStyle} />
        {/* @ts-expect-error CSS custom properties do not make the method valid */}
        <Button label="Save" xstyle={invalidCustomStyle} />
        {/* @ts-expect-error list members must also have a callable method */}
        <Button label="Save" xstyle={[invalidCustomStyle]} />
      </>
    );
    expect(typeof checkJsx).toBe('function');
  });
});
