import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest, shouldSkipTracingTest } from '../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'static tracing compatibility: should attach measurement to transaction',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    const event = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    expect(event.measurements?.['metric.foo'].value).toBe(42);
    expect(event.measurements?.['metric.bar'].value).toBe(1337);
    expect(event.measurements?.['metric.baz'].value).toBe(1);

    expect(event.measurements?.['metric.foo'].unit).toBe('ms');
    expect(event.measurements?.['metric.bar'].unit).toBe('nanoseconds');
    expect(event.measurements?.['metric.baz'].unit).toBe('');
  },
);
