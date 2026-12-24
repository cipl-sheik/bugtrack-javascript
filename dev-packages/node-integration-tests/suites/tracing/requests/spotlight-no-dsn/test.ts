import { createTestServer } from '@bugtrack-internal/test-utils';
import { expect } from 'vitest';
import { createEsmAndCjsTests } from '../../../../utils/runner';

createEsmAndCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
  test('propagates the trace on outgoing requests with Spotlight and no DSN', async () => {
    expect.assertions(2);

    const [SERVER_URL, closeTestServer] = await createTestServer()
      .get('/price', headers => {
        expect(headers['bugtrack-trace']).toEqual(expect.stringMatching(/^[a-f\d]{32}-[a-f\d]{16}-1$/));
        expect(headers['baggage']).toEqual(expect.stringContaining('bugtrack-trace_id='));
      })
      .start();

    await createRunner()
      .withEnv({ SERVER_URL, BUGTRACK_SPOTLIGHT: `${SERVER_URL}/stream` })
      .ensureNoErrorOutput()
      .start()
      .completed();
    closeTestServer();
  });
});
