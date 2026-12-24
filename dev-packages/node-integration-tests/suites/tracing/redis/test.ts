import {
  DB_OPERATION_NAME,
  DB_QUERY_TEXT,
  DB_SYSTEM_NAME,
  ERROR_TYPE,
  BUGTRACK_ENVIRONMENT,
  BUGTRACK_IS_LOCALHOST,
  BUGTRACK_KIND,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
  BUGTRACK_RELEASE,
  BUGTRACK_SDK_NAME,
  BUGTRACK_SDK_VERSION,
  BUGTRACK_SEGMENT_ID,
  BUGTRACK_SEGMENT_NAME,
  BUGTRACK_STATUS_MESSAGE,
  BUGTRACK_TRACE_LIFECYCLE,
  SERVER_ADDRESS,
  SERVER_PORT,
} from '@bugtrack/conventions/attributes';
import { DB_QUERY } from '@bugtrack/conventions/op';
import { afterAll, expect } from 'vitest';
import { EXPECTED_SDK_NAME } from '../../../utils';
import { cleanupChildProcesses, createEsmAndCjsTests, describeWithDockerCompose } from '../../../utils/runner';

describeWithDockerCompose('redis auto instrumentation', { workingDirectory: [__dirname] }, () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  // Under orchestrion, ioredis <5.11 is instrumented by the diagnostics-channel
  // subscriber instead of the OTel monkey-patch, so the span origin differs. All
  // other attributes are identical.
  const origin = 'auto.db.redis';
  const redisSpanOp = DB_QUERY;
  const COMMON_ATTRIBUTES = {
    [BUGTRACK_IS_LOCALHOST]: { type: 'boolean', value: false },
    [DB_SYSTEM_NAME]: { type: 'string', value: 'redis' },
    [SERVER_ADDRESS]: { type: 'string', value: 'localhost' },
    [SERVER_PORT]: { type: 'integer', value: 6380 },
    [BUGTRACK_KIND]: { type: 'string', value: 'client' },
    [BUGTRACK_ENVIRONMENT]: { type: 'string', value: 'production' },
    [BUGTRACK_OP]: { type: 'string', value: redisSpanOp },
    [BUGTRACK_ORIGIN]: { type: 'string', value: origin },
    [BUGTRACK_RELEASE]: { type: 'string', value: '1.0' },
    [BUGTRACK_SDK_NAME]: { type: 'string', value: EXPECTED_SDK_NAME },
    [BUGTRACK_SDK_VERSION]: { type: 'string', value: expect.any(String) },
    [BUGTRACK_SEGMENT_ID]: { type: 'string', value: expect.stringMatching(/^[\da-f]{16}$/) },
    [BUGTRACK_SEGMENT_NAME]: { type: 'string', value: 'Test Span' },
    [BUGTRACK_TRACE_LIFECYCLE]: { type: 'string', value: 'stream' },
  };

  function expectedDbSpan({
    operation,
    statement,
    status = 'ok',
    errorMessage,
  }: {
    operation: string;
    statement: string;
    status?: string;
    errorMessage?: string;
  }): unknown {
    return {
      attributes: {
        ...COMMON_ATTRIBUTES,
        [DB_OPERATION_NAME]: { type: 'string', value: operation },
        [DB_QUERY_TEXT]: { type: 'string', value: statement },
        ...(errorMessage
          ? {
              [ERROR_TYPE]: { type: 'string', value: 'ReplyError' },
              [BUGTRACK_STATUS_MESSAGE]: { type: 'string', value: errorMessage },
            }
          : {}),
      },
      name: `${operation} localhost:6380`,
      end_timestamp: expect.any(Number),
      is_segment: false,
      parent_span_id: expect.stringMatching(/^[\da-f]{16}$/),
      span_id: expect.stringMatching(/^[\da-f]{16}$/),
      start_timestamp: expect.any(Number),
      status,
      trace_id: expect.stringMatching(/^[\da-f]{32}$/),
    };
  }

  createEsmAndCjsTests(__dirname, 'scenario-ioredis.mjs', 'instrument.mjs', (createTestRunner, test) => {
    test('should auto-instrument `ioredis` package when using redis.set() and redis.get()', async () => {
      await createTestRunner()
        .expect({
          span: container => {
            const segmentSpan = container.items.find(item => item.is_segment);
            expect(segmentSpan?.name).toBe('Test Span');

            const dbSpans = container.items.filter(item => item.attributes[BUGTRACK_OP]?.value === redisSpanOp);

            expect(dbSpans).toEqual([
              expectedDbSpan({ operation: 'set', statement: 'set test-key [1 other arguments]' }),
              expectedDbSpan({ operation: 'get', statement: 'get test-key' }),
              // a failing command produces a span with an error status
              expectedDbSpan({
                operation: 'incr',
                statement: 'incr test-key',
                status: 'error',
                errorMessage: 'ERR value is not an integer or out of range',
              }),
            ]);
          },
        })
        .start()
        .completed();
    });
  });
});
