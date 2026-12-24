import { expect, test } from '@playwright/test';

test.skip(process.env.TEST_ENV !== 'prod-import-hook-nitro', 'Only runs with `--import @bugtrack/nitro/import`');

test('`@bugtrack/nitro/import` sets up channel injection without `BugTrack.init()`', async ({ request }) => {
  const response = await request.get('/api/test-import-hook');

  expect(await response.json()).toEqual({ runtimeInjection: true });
});
