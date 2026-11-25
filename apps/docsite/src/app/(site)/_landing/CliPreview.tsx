// Copyright (c) Meta Platforms, Inc. and affiliates.

'use client';

import * as stylex from '@stylexjs/stylex';
import {Send} from 'lucide-react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Text} from '@astryxdesign/core/Text';

const styles = stylex.create({
  root: {
    width: '100%',
    maxWidth: 360,
    marginInline: 'auto',
    // Decorative preview — never interactive.
    pointerEvents: 'none',
  },
  helper: {
    paddingInlineStart: 'var(--spacing-3)',
  },
  pill: {
    width: '100%',
    backgroundColor: 'var(--color-background-surface)',
    borderRadius: 'var(--radius-full)',
    boxShadow: 'var(--shadow-low)',
    paddingBlock: 'var(--spacing-2)',
    paddingInlineStart: 'var(--spacing-5)',
    paddingInlineEnd: 'var(--spacing-2)',
  },
  message: {
    minWidth: 0,
    flex: 1,
  },
  sendButton: {
    borderRadius: 'var(--radius-full)',
    flexShrink: 0,
    backgroundColor: 'var(--color-background-inverted)',
    color: 'var(--color-background-surface)',
  },
});

export function CliPreview() {
  return (
    <VStack gap={3} align="stretch" {...stylex.props(styles.root)} inert>
      <Text
        type="supporting"
        color="secondary"
        {...stylex.props(styles.helper)}>
        How can i help you today?
      </Text>

      <HStack
        gap={2}
        vAlign="center"
        hAlign="between"
        {...stylex.props(styles.pill)}>
        <Text
          type="body"
          color="primary"
          maxLines={1}
          {...stylex.props(styles.message)}>
          Can you create me a table page
        </Text>
        <IconButton
          label="Send message"
          icon={<Send size={16} />}
          size="md"
          {...stylex.props(styles.sendButton)}
        />
      </HStack>
    </VStack>
  );
}
