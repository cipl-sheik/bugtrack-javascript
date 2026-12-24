import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { shouldSkipTracingTest } from '../../../../../utils/helpers';

bugtrackTest.skip(shouldSkipTracingTest());

bugtrackTest(
  'should attach tracing headers to requests whose casing differs from tracePropagationTargets',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });

    const [, stringTargetRequest, regexTargetRequest, noMatchRequest] = await Promise.all([
      page.goto(url),
      page.waitForRequest('http://bugtrack-test-site.example/string/0'),
      page.waitForRequest('http://bugtrack-test-site.example/REGEX/1'),
      page.waitForRequest('http://bugtrack-test-site.example/no-match/2'),
    ]);

    expect(stringTargetRequest.headers()).toMatchObject({
      'bugtrack-trace': expect.any(String),
      baggage: expect.any(String),
    });

    expect(regexTargetRequest.headers()).toMatchObject({
      'bugtrack-trace': expect.any(String),
      baggage: expect.any(String),
    });

    const noMatchHeaders = noMatchRequest.headers();
    expect(noMatchHeaders['bugtrack-trace']).toBeUndefined();
    expect(noMatchHeaders['baggage']).toBeUndefined();
  },
);
