import { createTestServer } from '@bugtrack-internal/test-utils';
import { expect, test } from 'vitest';
import { createRunner } from '../../../utils/runner';
import { supports } from '../../../utils';

// Bun before 1.4 does not instrument outgoing `node:http` requests.
// See https://github.com/bugtrack/bugtrack-javascript/issues/23881
test.runIf(supports({ bunMin: '1.4.0' }))(
  'adds current transaction name to baggage when the txn name is high-quality',
  async () => {
    expect.assertions(5);

    let traceId: string | undefined;

    const [SERVER_URL, closeTestServer] = await createTestServer()
      .get('/api/v0', headers => {
        const baggageItems = getBaggageHeaderItems(headers);
        traceId = baggageItems.find(item => item.startsWith('bugtrack-trace_id='))?.split('=')[1] as string;

        expect(traceId).toMatch(/^[\da-f]{32}$/);

        expect(baggageItems).toEqual([
          'bugtrack-environment=production',
          'bugtrack-public_key=public',
          'bugtrack-release=1.0',
          expect.stringMatching(/bugtrack-sample_rand=0\.\d+/),
          'bugtrack-sample_rate=1',
          'bugtrack-sampled=true',
          `bugtrack-trace_id=${traceId}`,
        ]);
      })
      .get('/api/v1', headers => {
        expect(getBaggageHeaderItems(headers)).toEqual([
          'bugtrack-environment=production',
          'bugtrack-public_key=public',
          'bugtrack-release=1.0',
          expect.stringMatching(/bugtrack-sample_rand=0\.\d+/),
          'bugtrack-sample_rate=1',
          'bugtrack-sampled=true',
          `bugtrack-trace_id=${traceId}`,
          'bugtrack-transaction=updated-name-1',
        ]);
      })
      .get('/api/v2', headers => {
        expect(getBaggageHeaderItems(headers)).toEqual([
          'bugtrack-environment=production',
          'bugtrack-public_key=public',
          'bugtrack-release=1.0',
          expect.stringMatching(/bugtrack-sample_rand=0\.\d+/),
          'bugtrack-sample_rate=1',
          'bugtrack-sampled=true',
          `bugtrack-trace_id=${traceId}`,
          'bugtrack-transaction=updated-name-2',
        ]);
      })
      .start();

    await createRunner(__dirname, 'scenario-headers.ts')
      .withEnv({ SERVER_URL })
      .expect({
        span: {},
      })
      .start()
      .completed();
    closeTestServer();
  },
);

test('adds current transaction name to trace envelope header when the txn name is high-quality', async () => {
  expect.assertions(4);

  await createRunner(__dirname, 'scenario-events.ts')
    .expectHeader({
      event: {
        trace: {
          environment: 'production',
          public_key: 'public',
          release: '1.0',
          sample_rate: '1',
          sampled: 'true',
          trace_id: expect.stringMatching(/[a-f\d]{32}/),
          sample_rand: expect.any(String),
        },
      },
    })
    .expectHeader({
      event: {
        trace: {
          environment: 'production',
          public_key: 'public',
          release: '1.0',
          sample_rate: '1',
          sampled: 'true',
          trace_id: expect.stringMatching(/[a-f\d]{32}/),
          transaction: 'updated-name-1',
          sample_rand: expect.any(String),
        },
      },
    })
    .expectHeader({
      event: {
        trace: {
          environment: 'production',
          public_key: 'public',
          release: '1.0',
          sample_rate: '1',
          sampled: 'true',
          trace_id: expect.stringMatching(/[a-f\d]{32}/),
          transaction: 'updated-name-2',
          sample_rand: expect.any(String),
        },
      },
    })
    .expectHeader({
      span: {
        trace: {
          environment: 'production',
          public_key: 'public',
          release: '1.0',
          sample_rate: '1',
          sampled: 'true',
          trace_id: expect.stringMatching(/[a-f\d]{32}/),
          transaction: 'updated-name-2',
          sample_rand: expect.any(String),
        },
      },
    })
    .start()
    .completed();
});

function getBaggageHeaderItems(headers: Record<string, string | string[] | undefined>) {
  const baggage = headers['baggage'] as string;
  const baggageItems = baggage
    .split(',')
    .map(b => b.trim())
    .sort();
  return baggageItems;
}
