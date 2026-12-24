import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests, runScriptInSandbox } from '../../../../../utils/helpers';

bugtrackTest(
  'should NOT catch an exception already caught [but rethrown] via BugTrack.captureException',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const errorEventsPromise = getMultipleBugTrackEnvelopeRequests<Event>(page, 2);

    await runScriptInSandbox(page, {
      content: `
      try {
        try {
          foo();
        } catch (e) {
          BugTrack.captureException(e);
          throw e; // intentionally re-throw
        }
      } catch (e) {
        // simulate an uncaught error without generating a Script error
        window.dispatchEvent(
          new ErrorEvent('error', { message: 'error', filename: 'file.js', lineno: 1, colno: 1, error: e }),
        );
      }

      BugTrack.captureException(new Error('error 2'));
    `,
    });

    const events = await errorEventsPromise;

    expect(events[0].exception?.values).toHaveLength(1);
    expect(events[0].exception?.values?.[0]).toMatchObject({
      type: 'ReferenceError',
      // this exact error message varies between browsers, but they should all reference 'foo'
      value: expect.stringContaining('foo'),
      mechanism: {
        type: 'generic',
        handled: true,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });

    // This is not a refernece error, but another generic error
    expect(events[1].exception?.values).toHaveLength(1);
    expect(events[1].exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'error 2',
      mechanism: {
        type: 'generic',
        handled: true,
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
