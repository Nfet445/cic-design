// Copyright (c) Meta Platforms, Inc. and affiliates.
/** Compile-only coverage for the released interface-extension surface. */
import type {ComponentProps} from 'react';
import type {TableProps} from './Table';
import type {TableRow, TableRowProps} from './TableRow';
import type {TableCellProps} from './TableCell';
import type {TableHeaderCellProps} from './TableHeaderCell';

function legacyRowConsumers(
  props: TableRowProps,
  inferred: ComponentProps<typeof TableRow>,
) {
  // @ts-expect-error A class or object does not have the array map API.
  props.xstyle?.map(value => value);
  // @ts-expect-error Inferred component props expose the same union.
  inferred.xstyle?.map(value => value);
  if (Array.isArray(props.xstyle)) {
    props.xstyle.map(value => value);
  }
  if (Array.isArray(inferred.xstyle)) {
    inferred.xstyle.map(value => value);
  }
}
void legacyRowConsumers;

const rowClass: TableRowProps = {children: null, xstyle: 'consumer'};
const rowVariable: TableRowProps = {
  children: null,
  xstyle: {'--table-test': '1'},
};
const cellClass: TableCellProps = {xstyle: 'consumer'};
const cellVariable: TableCellProps = {xstyle: {'--table-test': '1'}};
const headerClass: TableHeaderCellProps = {xstyle: 'consumer'};
const headerVariable: TableHeaderCellProps = {xstyle: {'--table-test': '1'}};
void [
  rowClass,
  rowVariable,
  cellClass,
  cellVariable,
  headerClass,
  headerVariable,
];
interface Item extends Record<string, unknown> {
  id: string;
  name: string;
}
export interface ExtendedTableProps extends TableProps<Item> {
  testExtension?: string;
}
export const extendedProps: ExtendedTableProps = {
  data: [{id: 'a', name: 'A'}],
  idKey: 'id',
  testExtension: 'kept',
};
