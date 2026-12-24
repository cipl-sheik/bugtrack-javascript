import { HTTP_CLIENT } from '@bugtrack/conventions/op';
import { BUGTRACK_OP, BUGTRACK_ORIGIN, URL_FULL } from '@bugtrack/conventions/attributes';
import { afterAll, describe, expect } from 'vitest';
import { EXPECTED_FETCH_SPAN_ORIGIN } from '../../../../utils';
import { cleanupChildProcesses, createCjsTests } from '../../../../utils/runner';

describe('outgoing fetch spans - error', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  createCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    test('captures an errored span for a failed outgoing fetch request', async () => {
      await createRunner()
        .expect({
          span: container => {
            expect(container.items.find(span => span.is_segment)?.name).toBe('test_transaction');
            expect(container.items.filter(span => !span.is_segment)).toEqual(
              expect.arrayContaining([
                expect.objectContaining({
                  name: 'GET localhost',
                  status: 'error',
                  attributes: expect.objectContaining({
                    [URL_FULL]: { type: 'string', value: expect.stringMatching(/http:\/\/localhost:\d+\//) },
                    [BUGTRACK_OP]: { type: 'string', value: HTTP_CLIENT },
                    [BUGTRACK_ORIGIN]: { type: 'string', value: EXPECTED_FETCH_SPAN_ORIGIN },
                  }),
                }),
              ]),
            );
          },
        })
        .start()
        .completed();
    });
  });
});
