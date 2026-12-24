import { afterAll, describe, expect, test } from 'vitest';
import { cleanupChildProcesses, createRunner } from '../../../utils/runner';
import { EXPECTED_SDK_NAME } from '../../../utils';

describe('logger public API', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  test('captures logs with custom scopes and parameters in different forms', async () => {
    const runner = createRunner(__dirname, 'subject.ts')
      .expect({
        log: logsContainer => {
          expect(logsContainer).toEqual({
            version: 2,
            items: [
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar1',
                  },
                  'bugtrack.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'bugtrack.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
                  },
                  'bugtrack.sdk.version': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'bugtrack.timestamp.sequence': {
                    type: 'integer',
                    value: expect.any(Number),
                  },
                  'server.address': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar2',
                  },
                  'bugtrack.message.parameter.0': {
                    type: 'integer',
                    value: 1,
                  },
                  'bugtrack.message.template': {
                    type: 'string',
                    value: 'test info with %d',
                  },
                  'bugtrack.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'bugtrack.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
                  },
                  'bugtrack.sdk.version': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'bugtrack.timestamp.sequence': {
                    type: 'integer',
                    value: expect.any(Number),
                  },
                  'server.address': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info with 1',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
              {
                attributes: {
                  foo: {
                    type: 'string',
                    value: 'bar3',
                  },
                  'bugtrack.message.parameter.0': {
                    type: 'integer',
                    value: 1,
                  },
                  'bugtrack.message.template': {
                    type: 'string',
                    value: 'test info with fmt %s',
                  },
                  'bugtrack.release': {
                    type: 'string',
                    value: '1.0',
                  },
                  'bugtrack.sdk.name': {
                    type: 'string',
                    value: EXPECTED_SDK_NAME,
                  },
                  'bugtrack.sdk.version': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'bugtrack.timestamp.sequence': {
                    type: 'integer',
                    value: expect.any(Number),
                  },
                  'server.address': {
                    type: 'string',
                    value: expect.any(String),
                  },
                  'user.name': {
                    type: 'string',
                    value: 'h4cktor',
                  },
                },
                body: 'test info with fmt 1',
                level: 'info',
                severity_number: 9,
                timestamp: expect.any(Number),
                trace_id: expect.stringMatching(/^[\da-f]{32}$/),
              },
            ],
          });
        },
      })
      .start();

    await runner.completed();
  });
});
