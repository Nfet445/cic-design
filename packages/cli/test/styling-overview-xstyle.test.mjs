// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {docs} from '../assets/docs/styling-overview.doc.mjs';

describe('styling overview xstyle guidance', () => {
  it('describes the supported override values without a removal deadline', () => {
    const section = docs.sections.find(section => section.id === 'choose');
    const prose = section.content
      .filter(block => block.type === 'prose')
      .map(block => block.text)
      .join(' ');

    expect(prose).toMatch(/`xstyle`[^.]*class string/i);
    expect(prose).toMatch(/`xstyle`[^.]*style object/i);
    expect(prose).toMatch(/`xstyle`[^.]*list of these values/i);
    expect(prose).toMatch(/StyleX[^.]*still supported/i);
    expect(prose).not.toMatch(/one release/i);
    expect(prose).not.toMatch(/only form that follows a theme change/i);
    expect(prose).not.toMatch(/never an inline declaration/i);
  });
});
