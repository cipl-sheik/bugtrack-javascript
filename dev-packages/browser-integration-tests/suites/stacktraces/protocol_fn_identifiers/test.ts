import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../utils/helpers';

bugtrackTest(
  'should parse function identifiers that are protocol names correctly @firefox',
  async ({ getLocalTestUrl, page, runInChromium, runInFirefox, runInWebkit }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);
    const frames = eventData.exception?.values?.[0].stacktrace?.frames;

    expect(eventData).toBeDefined();
    expect(eventData.exception?.values).toBeDefined();
    expect(frames).toBeDefined();

    runInChromium(() => {
      expect(frames).toMatchObject([
        { function: '?' },
        { function: '?' },
        { function: 'blob' },
        { function: 'file' },
        { function: 'https' },
        { function: 'webpack' },
        { function: 'File.http' },
      ]);
    });

    runInFirefox(() => {
      expect(frames).toMatchObject([
        { function: '?' },
        { function: '?' },
        { function: 'blob' },
        { function: 'file' },
        { function: 'https' },
        { function: 'webpack' },
        { function: 'http' },
      ]);
    });

    runInWebkit(() => {
      expect(frames).toMatchObject([
        { function: 'global code' },
        { function: '?' },
        { function: 'blob' },
        { function: 'file' },
        { function: 'https' },
        { function: 'webpack' },
        { function: 'http' },
      ]);
    });
  },
);

bugtrackTest(
  'should not add any part of the function identifier to beginning of filename',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

    expect(eventData).toBeDefined();
    expect(eventData.exception?.values).toBeDefined();
    expect(eventData.exception?.values?.[0].stacktrace).toBeDefined();
    expect(eventData.exception?.values?.[0].stacktrace?.frames).toMatchObject(
      Array(7).fill({ filename: expect.stringMatching(/^http:\/?/) }),
    );
  },
);
