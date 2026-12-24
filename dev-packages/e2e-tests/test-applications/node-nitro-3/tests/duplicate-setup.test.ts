import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The other tests check that the app with both setups captures each error and span once.
test.skip(process.env.E2E_BUGTRACK_SETUP !== 'both', 'Needs `bugtrackNitro()` and `bugtrackVitePlugin` in one build');

test('warns once that BugTrack is set up twice, and that `bugtrackVitePlugin` sets it up', () => {
  // Written by `with-mock-bugtrack-sourcemaps-server` in `pnpm build:vite-both`.
  const buildOutput = ['.tmp_build_stdout', '.tmp_build_stderr'].map(file => readFileSync(file, 'utf8')).join('\n');

  expect(buildOutput.match(/BugTrack is set up more than once in this Nitro app/g)).toHaveLength(1);
  expect(buildOutput).toContain(
    'Only `bugtrackVitePlugin` sets it up, with its own options; this instance does nothing. Remove `bugtrackNitro()` from `modules` in your Nitro config.',
  );
});
