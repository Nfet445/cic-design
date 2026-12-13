// Copyright (c) Meta Platforms, Inc. and affiliates.

import * as stylex from '@stylexjs/stylex';
import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {Table} from './Table';
import {TableRow} from './TableRow';
import type {TableRowProps} from './TableRow';
import type {StyleXStyles} from '../theme/types';
import {TableCell} from './TableCell';
import {TableHeaderCell} from './TableHeaderCell';
import type {TablePlugin} from './types';
import {xstyleProps} from '../utils/xstyle';

const styles = stylex.create({
  width: (width: string | null | undefined) => ({minWidth: width}),
  foreground: {color: 'red'},
  background: {color: 'blue'},
  multi: (a: string | null | undefined, b: string | null | undefined) => ({
    minWidth: a,
    maxWidth: b,
  }),
  max: (a: string | null | undefined) => ({maxWidth: a}),
});
const runtimeProps = stylex.props;

type Item = {name: string};
const data: Item[] = [{name: 'Alice'}];
const columns = [{key: 'name', header: 'Name'}];

describe('Table plugin xstyle', () => {
  it('places the consumer table xstyle class after table classes', () => {
    render(
      <Table
        data={data}
        columns={columns}
        className="consumer-class"
        xstyle="consumer-xstyle"
      />,
    );
    const classes = screen.getByRole('table').className.split(/\s+/);
    expect(classes).toContain('astryx-table');
    expect(classes).toContain('consumer-class');
    expect(classes).toContain('consumer-xstyle');
    expect(classes.indexOf('consumer-xstyle')).toBeGreaterThan(
      classes.indexOf('consumer-class'),
    );
    expect(classes.indexOf('consumer-xstyle')).toBeGreaterThan(
      classes.indexOf('astryx-table'),
    );
  });
  it('keeps previously accepted row xstyle arrays assignable', () => {
    const legacy: StyleXStyles[] = [
      styles.width('123px'),
      [styles.foreground],
      42,
    ];
    const previous: Pick<TableRowProps, 'xstyle'> = {xstyle: legacy};
    expect(
      Array.isArray(previous.xstyle) && previous.xstyle.map(() => true),
    ).toEqual([true, true, true]);
    const inferred: React.ComponentProps<typeof TableRow> = {
      children: null,
      xstyle: legacy,
    };
    expect(
      Array.isArray(inferred.xstyle) && inferred.xstyle.map(() => true),
    ).toEqual([true, true, true]);
  });
  it('renders direct class and custom-property xstyles on public row and cell components', () => {
    render(
      <table>
        <thead>
          <TableRow xstyle="row-class">
            <TableHeaderCell xstyle="header-class">
              Class header
            </TableHeaderCell>
            <TableHeaderCell xstyle={{'--header-test': 'header-value'}}>
              Variable header
            </TableHeaderCell>
          </TableRow>
        </thead>
        <tbody>
          <TableRow xstyle={{'--row-test': 'row-value'}}>
            <TableCell xstyle="cell-class">Class cell</TableCell>
            <TableCell xstyle={{'--cell-test': 'cell-value'}}>
              Variable cell
            </TableCell>
          </TableRow>
        </tbody>
      </table>,
    );
    const rows = screen.getAllByRole('row');
    const headers = screen.getAllByRole('columnheader');
    const cells = screen.getAllByRole('cell');
    expect(rows[0]).toHaveClass('row-class');
    expect(rows[1].style.getPropertyValue('--row-test')).toBe('row-value');
    expect(headers[0]).toHaveClass('header-class');
    expect(headers[1].style.getPropertyValue('--header-test')).toBe(
      'header-value',
    );
    expect(cells[0]).toHaveClass('cell-class');
    expect(cells[1].style.getPropertyValue('--cell-test')).toBe('cell-value');
  });
  it('keeps class and inline object consumer xstyle on public row and cell components', () => {
    render(
      <table>
        <thead>
          <TableRow xstyle={['consumer-row']}>
            <TableHeaderCell xstyle={{color: 'blue'}}>Head</TableHeaderCell>
          </TableRow>
        </thead>
        <tbody>
          <TableRow xstyle={[{color: 'green'}]}>
            <TableCell xstyle={'consumer-cell'}>Class</TableCell>
            <TableCell xstyle={{color: 'red'}}>Inline</TableCell>
          </TableRow>
        </tbody>
      </table>,
    );
    expect(screen.getAllByRole('row')[0]).toHaveClass('consumer-row');
    expect(screen.getAllByRole('row')[1].style.color).toBe('green');
    expect(screen.getByRole('columnheader').style.color).toBe('blue');
    expect(screen.getAllByRole('cell')[0]).toHaveClass('consumer-cell');
    expect(screen.getAllByRole('cell')[1].style.color).toBe('red');
  });
  it('matches StyleX for compiled dynamic plugin lists', () => {
    const width = (v: string | null | undefined) => styles.width(v);
    const values = [
      width('123px'),
      width('456px'),
      width(undefined),
      width(null),
      styles.foreground,
      styles.background,
      [styles.foreground, width(undefined)],
      [width('123px'), styles.foreground],
      styles.multi('123px', '300px'),
      styles.multi(undefined, '222px'),
      styles.multi('123px', undefined),
      styles.max('234px'),
      styles.multi(null, null),
    ];
    for (const a of values) {
      for (const b of values) {
        for (const c of values) {
          const list = [a, b, c];
          expect(xstyleProps(list), JSON.stringify(list)).toEqual(
            runtimeProps(...list),
          );
        }
      }
    }
  });
  it('preserves nested legacy plugin style lists', () => {
    const compiled = styles.width('123px');
    const variable = Object.keys(runtimeProps(compiled).style ?? {})[0];
    const nested = [compiled, {[variable]: undefined}];
    const expected = runtimeProps(nested);
    const plugin: TablePlugin<Item> = {
      transformTable: props => ({...props, xstyle: [...props.xstyle, nested]}),
      transformScrollWrapper: props => ({
        ...props,
        xstyle: [...(props.xstyle ?? []), nested],
      }),
      transformHeaderRow: props => ({
        ...props,
        xstyle: [...props.xstyle, nested],
      }),
      transformBodyRow: props => ({
        ...props,
        xstyle: [...props.xstyle, nested],
      }),
      transformHeaderCell: props => ({
        ...props,
        xstyle: [...props.xstyle, nested],
      }),
      transformBodyCell: props => ({
        ...props,
        xstyle: [...props.xstyle, nested],
      }),
    };
    render(<Table data={data} columns={columns} plugins={{custom: plugin}} />);
    const expectedValue =
      expected.style?.[variable as keyof React.CSSProperties];
    const tableValue = screen
      .getByRole('table')
      .style.getPropertyValue(variable);
    const wrapperValue = screen
      .getByRole('group')
      .style.getPropertyValue(variable);
    expect({tableValue, wrapperValue}).toEqual({
      tableValue: expectedValue,
      wrapperValue: expectedValue,
    });
    for (const element of [
      ...screen.getAllByRole('row'),
      screen.getByRole('cell'),
      screen.getByRole('columnheader'),
    ]) {
      expect(element.style.getPropertyValue(variable)).toBe(expectedValue);
    }
  });
  it('keeps plugin and caller StyleX slots independent and preserves inline precedence', () => {
    const dynamic = styles.width('123px');
    const key = Object.keys(runtimeProps(dynamic).style ?? {})[0];
    const plugin: TablePlugin<Item> = {
      transformTable: props => ({
        ...props,
        xstyle: [...props.xstyle, styles.foreground, dynamic],
        htmlProps: {...props.htmlProps, style: {[key]: '200px'}},
      }),
    };
    render(
      <Table
        data={data}
        columns={columns}
        plugins={{custom: plugin}}
        xstyle={[styles.background, {[key]: '150px'}]}
        style={{[key]: '250px'}}
      />,
    );
    const table = screen.getByRole('table');
    const foreground = runtimeProps(styles.foreground).className!;
    const background = runtimeProps(styles.background).className!;
    expect(table).toHaveClass(foreground, background);
    expect(table.style.getPropertyValue(key)).toBe('250px');
  });
  it('preserves compiled plugin contributions in both slots', () => {
    const dynamic = styles.width('123px');
    const unset = styles.width(undefined);
    const values = [dynamic, [styles.foreground, unset], styles.background];
    const expected = runtimeProps(...values);
    const first: TablePlugin<Item> = {
      transformTable: props => ({...props, xstyle: [...props.xstyle, dynamic]}),
      transformScrollWrapper: props => ({
        ...props,
        xstyle: [...(props.xstyle ?? []), dynamic],
      }),
      transformBodyRow: props => ({
        ...props,
        xstyle: [...props.xstyle, dynamic],
      }),
      transformHeaderCell: props => ({
        ...props,
        xstyle: [...props.xstyle, dynamic],
      }),
      transformBodyCell: props => ({
        ...props,
        xstyle: [...props.xstyle, dynamic],
      }),
    };
    const second: TablePlugin<Item> = {
      transformTable: props => ({
        ...props,
        xstyle: [
          ...props.xstyle,
          [styles.foreground, unset],
          styles.background,
        ],
      }),
      transformScrollWrapper: props => ({
        ...props,
        xstyle: [
          ...(props.xstyle ?? []),
          [styles.foreground, unset],
          styles.background,
        ],
      }),
      transformBodyRow: props => ({
        ...props,
        xstyle: [
          ...props.xstyle,
          [styles.foreground, unset],
          styles.background,
        ],
      }),
      transformHeaderCell: props => ({
        ...props,
        xstyle: [
          ...props.xstyle,
          [styles.foreground, unset],
          styles.background,
        ],
      }),
      transformBodyCell: props => ({
        ...props,
        xstyle: [
          ...props.xstyle,
          [styles.foreground, unset],
          styles.background,
        ],
      }),
    };
    render(<Table data={data} columns={columns} plugins={{first, second}} />);
    const table = screen.getByRole('table');
    const wrapper = screen.getByRole('group');
    const row = screen.getAllByRole('row')[1];
    const cell = screen.getByRole('cell');
    const header = screen.getByRole('columnheader');
    const loser = (runtimeProps(styles.foreground).className ?? '')
      .split(' ')
      .find(cls => cls && !(expected.className ?? '').split(' ').includes(cls));
    expect(loser).toBeTruthy();
    for (const el of [table, wrapper, row, cell, header]) {
      expect(el.classList.contains(loser!)).toBe(false);
      for (const cls of (expected.className ?? '').split(' ').filter(Boolean)) {
        expect(el.classList.contains(cls)).toBe(true);
      }
      for (const [key, val] of Object.entries(expected.style ?? {})) {
        expect(el.style.getPropertyValue(key)).toBe(val);
      }
    }
  });
});
