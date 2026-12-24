import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { shouldSkipMetricsTest } from '../../../../utils/helpers';

// Only run this for npm package exports and CDN bundles with metrics
bugtrackTest.skip(shouldSkipMetricsTest());

bugtrackTest(
  'should emit afterCaptureMetric event with processed metric from beforeSendMetric',
  async ({ getLocalTestUrl, page }) => {
    const url = await getLocalTestUrl({ testDir: __dirname });
    await page.goto(url);

    await page.waitForFunction(() => {
      return (window as any).capturedMetrics.length >= 2;
    });

    const capturedMetrics = await page.evaluate(() => {
      return (window as any).capturedMetrics;
    });

    expect(capturedMetrics).toHaveLength(2);

    // Verify the counter metric was modified by beforeSendMetric
    expect(capturedMetrics[0]).toMatchObject({
      name: 'test.counter',
      type: 'counter',
      value: 1,
      attributes: {
        endpoint: '/api/test',
        modified: 'by-beforeSendMetric',
        'bugtrack.release': '1.0.0',
        'bugtrack.environment': 'test',
        'bugtrack.sdk.name': 'bugtrack.javascript.browser',
      },
    });

    // Verify the 'original' attribute was removed by beforeSendMetric
    expect(capturedMetrics[0].attributes.original).toBeUndefined();

    // Verify the gauge metric was not modified (no beforeSendMetric processing)
    expect(capturedMetrics[1]).toMatchObject({
      name: 'test.gauge',
      type: 'gauge',
      unit: 'millisecond',
      value: 42,
      attributes: {
        server: 'test-1',
        'bugtrack.release': '1.0.0',
        'bugtrack.environment': 'test',
        'bugtrack.sdk.name': 'bugtrack.javascript.browser',
      },
    });

    expect(capturedMetrics[0].attributes['bugtrack.sdk.version']).toBeDefined();
    expect(capturedMetrics[1].attributes['bugtrack.sdk.version']).toBeDefined();
  },
);
