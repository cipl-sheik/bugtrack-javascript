import { BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import { NAVIGATION, PAGELOAD, UI_ACTION_CLICK } from '@bugtrack/conventions/op';
import type { Span } from '@bugtrack/core';
import { getMainCarrier, BugTrackSpan, setCurrentClient, spanToJSON } from '@bugtrack/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resourcesIntegration } from '../../src/performance/resources';
import { WINDOW } from '../../src/types';
import { getDefaultClientOptions, TestClient } from '../utils/TestClient';

describe('resourcesIntegration', () => {
  let client: TestClient;
  let endedSpans: Span[];

  beforeEach(() => {
    getMainCarrier().__BUGTRACK__ = undefined;
    client = new TestClient(getDefaultClientOptions({ tracesSampleRate: 1, integrations: [resourcesIntegration()] }));
    setCurrentClient(client);
    client.init();

    endedSpans = [];
    client.on('spanEnd', span => void endedSpans.push(span));

    vi.stubGlobal('addEventListener', vi.fn());
    vi.stubGlobal('location', { origin: 'https://example.com' });
    vi.spyOn(WINDOW.performance, 'getEntries').mockReturnValue([
      {
        entryType: 'resource',
        name: 'https://example.com/app.js',
        initiatorType: 'script',
        startTime: 100,
        duration: 50,
        responseEnd: 150,
        toJSON: () => ({}),
      } as PerformanceResourceTiming,
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['adds resource spans to pageload spans', PAGELOAD, 1],
    ['adds resource spans to navigation spans', NAVIGATION, 1],
    ['skips interaction idle spans', UI_ACTION_CLICK, 0],
  ])('%s', (_name, op, count) => {
    const span = new BugTrackSpan({ op, name: '/', sampled: true, startTimestamp: 1 });

    client.emit('beforeIdleSpanEnd', span);

    expect(
      endedSpans.map(s => spanToJSON(s).attributes?.[BUGTRACK_OP]).filter(o => o === 'resource.script'),
    ).toHaveLength(count);
  });

  it('does not add resource spans for bot user agents', () => {
    vi.spyOn(WINDOW.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (compatible; Googlebot/2.1)');
    const botClient = new TestClient(getDefaultClientOptions({ tracesSampleRate: 1 }));
    resourcesIntegration().setup?.(botClient);

    botClient.emit('beforeIdleSpanEnd', new BugTrackSpan({ op: PAGELOAD, name: '/', sampled: true, startTimestamp: 1 }));

    expect(endedSpans).toHaveLength(0);
  });
});
