// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

/**
 * @file TableRow.tsx
 * @input React, StyleX, TableContext, tableRowClasses
 * @output Exports TableRow component, TableRowProps
 * @position Sub-component; used inside a Table section (TableHeader /
 *   TableBody / TableFooter) in children mode
 *
 * SYNC: When modified, update:
 * - /packages/core/src/Table/Table.doc.mjs
 * - /packages/core/src/Table/index.ts
 * - /packages/cli/assets/templates/blocks/components/Table/ (showcase blocks)
 */

import {use, type ReactNode} from 'react';
import type {BaseProps} from '../BaseProps';
import type {StyleXStyles} from '../theme/types';
import {glidingDividerRowClassName} from './glidingDivider';
import {tableRowClassName} from './tableRowClasses';
import {TableContext} from './TableContext';
import {mergeProps} from '../utils';
import {
  legacyXstyleProps,
  xstyleProps,
  type AstryxXStyle,
} from '../utils/xstyle';
import {tw} from '../utils/tw';
import {themeProps} from '../utils/themeProps';

/** Props for TableRow — thin `<tr>` wrapper */
export interface TableRowProps extends BaseProps<HTMLTableRowElement> {
  /** Ref forwarded to the root element */
  ref?: React.Ref<HTMLTableRowElement>;
  children: ReactNode;
  /**
   * Styles for layout customization (margins, positioning, sizing).
   */
  xstyle?: AstryxXStyle;
  /**
   * Whether this row is the header row. Header rows skip the striped/hover
   * row styling (which is only meant for body rows).
   */
  isHeaderRow?: boolean;
}

/**
 * TableRow — a `<tr>` wrapper for children/streaming mode.
 *
 * When used inside `<Table>`, inherits styling from the table context
 * (striped, hover, divider overrides). When used standalone, renders a plain `<tr>`.
 *
 * Rows go inside a section — `<TableBody>`, `<TableHeader>`, or
 * `<TableFooter>`. `<table>` cannot contain a `<tr>` directly: the HTML parser
 * inserts an implied `<tbody>` when it parses server-rendered markup and React
 * does not when it renders on the client, so the two trees mismatch on
 * hydration. Children mode passes children straight through, so the section is
 * the caller's to supply — the data-driven `data={...}` mode renders it for
 * you.
 *
 * @example
 * ```
 * <Table>
 *   <TableBody>
 *     <TableRow>
 *       <TableCell>Alice</TableCell>
 *       <TableCell>30</TableCell>
 *     </TableRow>
 *   </TableBody>
 * </Table>
 * ```
 */
type InternalTableRowProps = TableRowProps & {
  pluginXstyle?: StyleXStyles[];
};

export function TableRow(props: TableRowProps) {
  return InternalTableRow(props);
}

export function InternalTableRow({
  children,
  xstyle,
  pluginXstyle,
  ref,
  isHeaderRow = false,
  className: incomingClassName,
  style: incomingStyle,
  ...props
}: InternalTableRowProps) {
  const ctx = use(TableContext);
  const pluginProps = legacyXstyleProps(...(pluginXstyle ?? []));
  const consumerProps = xstyleProps(xstyle);

  if (!ctx) {
    return (
      <tr
        ref={ref}
        {...props}
        {...mergeProps(
          themeProps('table-row'),
          pluginProps,
          tw(consumerProps.className, incomingClassName),
          {...consumerProps.style, ...incomingStyle},
        )}>
        {children}
      </tr>
    );
  }

  // Striped + hover styling is for body rows only — the header row must not
  // pick up the hover highlight (or striping) even when hasHover/isStriped.
  const logicalIndex = (props as Record<string, unknown>)[
    'data-table-logical-index'
  ];
  // A body that renders its rows in order states each row's parity as a
  // logical index. One that keeps only a slice in the DOM does not, and the
  // stripe then comes from the row's place among its siblings.
  const hasKnownPosition = logicalIndex != null;
  const rowClassName = !isHeaderRow
    ? tableRowClassName({
        hasHover: ctx.hasHover,
        hasKnownPosition,
        isStriped: hasKnownPosition
          ? ctx.isStriped && Number(logicalIndex) % 2 === 1
          : ctx.isStriped,
      })
    : undefined;

  // A glide moves the row, and its divider with it; the class follows the
  // attribute the glide sets.
  const carriesGlide =
    (ctx?.dividers === 'rows' || ctx?.dividers === 'grid') ?? false;

  return (
    <tr
      ref={ref}
      {...props}
      {...mergeProps(
        mergeProps(themeProps('table-row'), {
          className: tw(
            rowClassName,
            carriesGlide && glidingDividerRowClassName,
          ),
        }),
        pluginProps,
        tw(consumerProps.className, incomingClassName),
        {...consumerProps.style, ...incomingStyle},
      )}>
      {children}
    </tr>
  );
}

TableRow.displayName = 'TableRow';
