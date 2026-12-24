import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import type { ProfileChunkEnvelope } from '@bugtrack/core';
import { bugtrackTest } from '../../../utils/fixtures';
import {
  getMultipleBugTrackEnvelopeRequests,
  properFullEnvelopeRequestParser,
  shouldSkipTracingTest,
} from '../../../utils/helpers';
import { waitForStreamedSpans } from '../../../utils/spanUtils';
import { validateProfile } from '../test-utils';

bugtrackTest.skip(({ browserName }) => browserName !== 'chromium');
bugtrackTest.skip(shouldSkipTracingTest());

async function setTabHidden(page: Page, hidden: boolean): Promise<void> {
  await page.evaluate(isHidden => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

bugtrackTest(
  'stops recording at the chunk timer in a hidden tab and continues when the tab is visible again',
  async ({ page, getLocalTestUrl }) => {
    // Profiling and the chunk flush are slow under CI load
    bugtrackTest.slow();

    const url = await getLocalTestUrl({ testDir: __dirname, responseHeaders: { 'Document-Policy': 'js-profiling' } });
    const chunksPromise = getMultipleBugTrackEnvelopeRequests<ProfileChunkEnvelope>(
      page,
      2,
      { envelopeType: 'profile_chunk', timeout: 20_000 },
      properFullEnvelopeRequestParser,
    );

    await page.clock.install();
    await page.goto(url);
    await page.evaluate('BugTrack.uiProfiler.startProfiler(); doWork();');
    await setTabHidden(page, true);
    await page.clock.fastForward(30_000);
    const instanceCountWhileHidden = await page.evaluate('window.profilerInstanceCount');
    await setTabHidden(page, false);
    await page.evaluate('doWork(); BugTrack.uiProfiler.stopProfiler();');

    const chunks = (await chunksPromise).map(envelope => envelope[1][0][1]);
    expect(instanceCountWhileHidden).toBe(1);
    expect(chunks).toHaveLength(2);
    expect(chunks[1].profiler_id).toBe(chunks[0].profiler_id);
    for (const chunk of chunks) {
      validateProfile(chunk.profile, { expectedFunctionNames: ['fibonacci'] });
    }
  },
);

bugtrackTest('marks spans as profiled only while the tab is recorded', async ({ page, getLocalTestUrl }) => {
  const url = await getLocalTestUrl({ testDir: __dirname, responseHeaders: { 'Document-Policy': 'js-profiling' } });
  const pausedSpanPromise = waitForStreamedSpans(page, spans => spans.some(span => span.name === 'paused'));
  const resumedSpanPromise = waitForStreamedSpans(page, spans => spans.some(span => span.name === 'resumed'));

  await page.clock.install();
  await page.goto(url);
  await page.evaluate('BugTrack.uiProfiler.startProfiler();');
  await setTabHidden(page, true);
  await page.clock.fastForward(30_000);
  await page.evaluate("BugTrack.startSpan({ name: 'paused' }, () => {});");
  await setTabHidden(page, false);
  await page.evaluate("BugTrack.startSpan({ name: 'resumed' }, () => {});");

  const pausedSpan = (await pausedSpanPromise).find(span => span.name === 'paused');
  const resumedSpan = (await resumedSpanPromise).find(span => span.name === 'resumed');
  expect(pausedSpan?.attributes['bugtrack.profiler_id']).toBeUndefined();
  expect(pausedSpan?.attributes['thread.id']).toBeUndefined();
  expect(resumedSpan?.attributes['bugtrack.profiler_id']?.value).toMatch(/^[a-f\d]{32}$/);
  expect(resumedSpan?.attributes['thread.id']).toEqual({ type: 'string', value: '0' });
});
