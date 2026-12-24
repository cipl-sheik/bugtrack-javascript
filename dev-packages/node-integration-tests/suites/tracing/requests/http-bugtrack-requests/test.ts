import { BUGTRACK_OP, URL_FULL } from '@bugtrack/conventions/attributes';
import { HTTP_CLIENT } from '@bugtrack/conventions/op';
import { createTestServer } from '@bugtrack-internal/test-utils';
import { describe, expect } from 'vitest';
import { createEsmAndCjsTests } from '../../../../utils/runner';
import { supports } from '../../../../utils';

// Bun before 1.4 does not instrument outgoing `node:http` requests.
// See https://github.com/bugtrack/bugtrack-javascript/issues/23881
describe.runIf(supports({ bunMin: '1.4.0' }))('outgoing http requests to BugTrack', () => {
  createEsmAndCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    test('does not create spans for requests to BugTrack', async () => {
      const [SERVER_URL, closeTestServer] = await createTestServer().start();

      await createRunner()
        .withEnv({ SERVER_URL })
        .expect({
          span: container => {
            const requestSpans = container.items.filter(span => span.attributes[BUGTRACK_OP]?.value === HTTP_CLIENT);
            expect(requestSpans.map(span => span.attributes[URL_FULL]?.value)).toEqual([`${SERVER_URL}/api/v0`]);
          },
        })
        .start()
        .completed();
      closeTestServer();
    });
  });
});
