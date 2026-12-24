import { createTestServer } from '@bugtrack-internal/test-utils';
import { expect, it } from 'vitest';
import { createRunner } from '../../../../runner';

it('propagates a negative sampling decision when the continued server segment is ignored', async ({ signal }) => {
  expect.assertions(3);

  const [serverUrl, closeTestServer] = await createTestServer()
    .get('/outgoing', headers => {
      expect(headers['bugtrack-trace']).toMatch(/^12345678901234567890123456789012-[\da-f]{16}-0$/);
      expect(headers['baggage']).toBe(
        'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=false,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
      );
    })
    .start();

  const runner = createRunner(__dirname).withServerUrl(serverUrl).start(signal);

  try {
    const response = await runner.makeRequest<{ status: string }>('get', '/', {
      headers: {
        'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-1',
        baggage:
          'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=true,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
      },
    });

    expect(response?.status).toBe('ok');
  } finally {
    closeTestServer();
  }
});
