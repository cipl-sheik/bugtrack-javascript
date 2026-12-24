import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../../utils/helpers';

bugtrackTest(
  'Event listener instrumentation should capture an error thrown in an event handler',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    expect(eventData.exception?.values).toHaveLength(1);
    expect(eventData.exception?.values?.[0]).toMatchObject({
      type: 'Error',
      value: 'event_listener_error',
      mechanism: {
        type: 'auto.browser.browserapierrors.addEventListener',
        handled: false,
        data: {
          handler: '<anonymous>',
          target: 'EventTarget',
        },
      },
      stacktrace: {
        frames: expect.any(Array),
      },
    });
  },
);
