import { createTestServer } from '@bugtrack-internal/test-utils';
import { expect, it } from 'vitest';
import { createRunner } from '../../../../runner';
import { getSpanOp, getSpansFromEnvelope } from '../../../../spanUtils';

it('preserves a positive sampling decision when the outgoing fetch span is ignored', async ({ signal }) => {
  let outgoingBugTrackTrace: string | string[] | undefined;

  const [serverUrl, closeTestServer] = await createTestServer()
    .get('/outgoing', headers => {
      outgoingBugTrackTrace = headers['bugtrack-trace'];
      expect(headers['baggage']).toBe(
        'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
      );
    })
    .start();

  const runner = createRunner(__dirname)
    .withServerUrl(serverUrl)
    .expect(envelope => {
      const spans = getSpansFromEnvelope(envelope);
      const serverSpan = spans.find(span => getSpanOp(span) === 'http.server');

      expect(serverSpan?.is_segment).toBe(true);
      expect(serverSpan?.trace_id).toBe('12345678901234567890123456789012');
      expect(outgoingBugTrackTrace).toBe(`12345678901234567890123456789012-${serverSpan?.span_id}-1`);
      expect(spans.some(span => getSpanOp(span) === 'http.client')).toBe(false);
    })
    .start(signal);

  try {
    const response = await runner.makeRequest<{ status: string }>('get', '/', {
      headers: {
        'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-1',
        baggage:
          'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
      },
    });

    expect(response?.status).toBe('ok');
    await runner.completed();
  } finally {
    closeTestServer();
  }
});
