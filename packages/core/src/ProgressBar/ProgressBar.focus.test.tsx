// Copyright (c) Meta Platforms, Inc. and affiliates.

import {expect, it} from 'vitest';
import {render, screen} from '@testing-library/react';
import {ProgressBar} from './ProgressBar';
import {focusOutlineFocusVisibleClassName} from '../utils/focusOutlineClasses';

it('keeps the shared focus classes on a labeled mark', () => {
  render(
    <ProgressBar
      label="Progress"
      value={50}
      marks={[{value: 30, label: 'Goal'}]}
    />,
  );
  const mark = screen.getByRole('img', {name: 'Goal'});
  for (const className of focusOutlineFocusVisibleClassName.split(/\s+/)) {
    expect(mark).toHaveClass(className);
  }
  expect(mark).toHaveAttribute('tabindex', '0');
});
