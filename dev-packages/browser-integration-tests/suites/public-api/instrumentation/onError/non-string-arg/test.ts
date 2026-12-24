import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest, runScriptInSandbox } from '../../../../../utils/helpers';

bugtrackTest(
  'should catch onerror calls with non-string first argument gracefully',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const errorEventPromise = getFirstBugTrackEnvelopeRequest<Event>(page);

    await runScriptInSandbox(page, {
      content: `
        throw {
          type: 'Error',
          otherKey: 'otherValue',
        };
      `,
    });

    const eventData = await errorEventPromise;

    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'Object captured as exception with keys: otherKey, type',
      mechanism: {
        type: 'auto.browser.global_handlers.onerror',
        handled: false,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
