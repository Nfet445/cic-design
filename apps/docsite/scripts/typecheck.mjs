#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Typechecks the docsite with a heap large enough for the whole app.
 * @input The docsite tsconfig.
 * @output `tsc --noEmit`'s exit status.
 * @position The package's `typecheck` script. The default V8 heap aborts this
 *   project (SIGABRT around 4 GB); the flag is passed through Node, so the
 *   script stays portable to cmd.exe.
 */

import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/bin/tsc');

const result = spawnSync(
  process.execPath,
  ['--max-old-space-size=8192', tsc, '--noEmit'],
  {stdio: 'inherit'},
);

process.exit(result.status ?? 1);
