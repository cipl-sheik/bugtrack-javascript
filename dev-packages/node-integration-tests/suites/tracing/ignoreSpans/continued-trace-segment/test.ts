import { createTestServer } from '@bugtrack-internal/test-utils';
import { afterAll, describe, expect } from 'vitest';
import { supports } from '../../../../utils';
import { cleanupChildProcesses, createEsmAndCjsTests } from '../../../../utils/runner';

describe('ignoring a continued server segment', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  createEsmAndCjsTests(__dirname, 'server.mjs', 'instrument.mjs', (createRunner, test) => {
    const testPropagation = async (path: string): Promise<void> => {
      expect.assertions(3);

      const [SERVER_URL, closeTestServer] = await createTestServer()
        .get('/outgoing', headers => {
          const bugtrackTrace = headers['bugtrack-trace'];
          const baggage = headers['baggage'];

          expect(bugtrackTrace).toMatch(/12345678901234567890123456789012-[\da-f]{16}-0/);
          expect(baggage).toBe(
            'bugtrack-trace_id=12345678901234567890123456789012,bugtrack-sample_rate=1,bugtrack-sampled=false,bugtrack-public_key=public,bugtrack-sample_rand=0.5',
          );
        })
        .start();
      const runner = createRunner().withEnv({ SERVER_URL }).start();

      try {
        const response = await runner.makeRequest<{ status: string }>('get', path, {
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
    };

    test('propagates a negative sampling decision to outgoing fetch requests', () => testPropagation('/ignored'));
    // Bun before 1.4 does not instrument outgoing `node:http` requests.
    // See https://github.com/bugtrack/bugtrack-javascript/issues/23881
    test.runIf(supports({ bunMin: '1.4.0' }))(
      'propagates a negative sampling decision to outgoing node:http requests',
      () => testPropagation('/ignored-http'),
    );
  });
});
