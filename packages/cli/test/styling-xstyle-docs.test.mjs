// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {docs as basics} from '../assets/docs/tree/styling-basics.doc.mjs';
import {docs as css} from '../assets/docs/tree/css-and-tailwind.doc.mjs';

describe('xstyle documentation', () => {
  it('qualifies inline precedence in the per-instance value guidance', () => {
    const section = basics.sections.find(
      entry => entry.title === 'A Value the Props Do Not Cover',
    );
    const guidance = section.content.find(
      entry => entry.type === 'prose' && entry.text.includes('media query'),
    ).text;
    expect(guidance).toContain('normal inline declaration');
    expect(guidance).toContain('would override normal class declarations');
    expect(guidance).toContain('`!important` rules can take precedence');
  });

  it('describes the full override contract in styling-basics', () => {
    const text = JSON.stringify(basics);
    expect(text).toContain('string');
    expect(text).toContain('React.CSSProperties');
    expect(text).toContain('StyleXStyles');
    expect(text).toContain('list');
    expect(text).toContain('`style` takes priority');
    expect(text).toContain('A list, including a nested list, shaped like');
    expect(text).toContain('[compiled StyleX, inline object]');
    expect(text).toContain('[compiled StyleX, compiled StyleX, inline object]');
    expect(text).toContain('indistinguishable from a dynamic StyleX tuple');
    expect(text).toContain('uses legacy StyleX semantics');
    expect(text).not.toMatch(/mixed or nested lists containing StyleX/i);
    expect(text).not.toContain('avoid those combinations');
    expect(text).not.toContain('one release');
  });

  it('points from css-and-tailwind to the full override contract', () => {
    const guidance = css.sections
      .flatMap(section => section.content)
      .find(entry => entry.type === 'prose' && entry.text.includes('StyleXStyles'));
    expect(guidance?.text).toContain('{@link generic:styling-basics}');
    expect(JSON.stringify(css)).not.toContain('one release');
  });
});
