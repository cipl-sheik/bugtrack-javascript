import { expect } from '@playwright/test';
import type { ProfileChunkEnvelope } from '@bugtrack/core';
import { bugtrackTest } from '../../../utils/fixtures';
import {
  getMultipleBugTrackEnvelopeRequests,
  properFullEnvelopeRequestParser,
  shouldSkipTracingTest,
} from '../../../utils/helpers';
import { validateProfile, validateProfilePayloadMetadata } from '../test-utils';

// Remove the flag once Chromium ships `js-profiling-mode` by default
bugtrackTest.use({
  launchOptions: { args: ['--enable-blink-features=DocumentPolicyJSProfilingMode'] },
});

// Skip at file level, before the browser starts: other browsers do not accept Chromium arguments
bugtrackTest.skip(({ browserName }) => browserName !== 'chromium');
bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest('sends a valid chunk before and after a chunk rotation in lazy mode', async ({ page, getLocalTestUrl }) => {
  // Profiling and the chunk flush are slow under CI load
  bugtrackTest.slow();

  const url = await getLocalTestUrl({
    testDir: __dirname,
    responseHeaders: { 'Document-Policy': 'js-profiling-mode=lazy' },
  });
  const chunksPromise = getMultipleBugTrackEnvelopeRequests<ProfileChunkEnvelope>(
    page,
    2,
    { envelopeType: 'profile_chunk', timeout: 20_000 },
    properFullEnvelopeRequestParser,
  );

  await page.clock.install();
  await page.goto(url);
  await page.evaluate('BugTrack.uiProfiler.startProfiler(); doWork();');
  await page.clock.fastForward(30_000);
  await page.evaluate('doWork(); BugTrack.uiProfiler.stopProfiler();');

  const chunks = (await chunksPromise).map(envelope => envelope[1][0][1]);
  expect(chunks).toHaveLength(2);
  expect(chunks[1].profiler_id).toBe(chunks[0].profiler_id);
  for (const chunk of chunks) {
    validateProfilePayloadMetadata(chunk);
    validateProfile(chunk.profile, { expectedFunctionNames: ['fibonacci'] });
  }
});
