import { extractTraceparentData, parseBaggageHeader, TRACEPARENT_REGEXP } from '@bugtrack/core';
import { afterAll, describe, expect } from 'vitest';
import { cleanupChildProcesses, createCjsTests } from '../../../utils/runner';

const LIFECYCLES = ['stream', 'static'] as const;

type TestAPIResponse = { test_data: { host: string; 'bugtrack-trace': string; baggage: string } };

describe('express bugtrack-trace', () => {
  afterAll(() => {
    cleanupChildProcesses();
  });

  createCjsTests(__dirname, 'scenario.mjs', 'instrument.mjs', (createRunner, test) => {
    describe('baggage header assignment', () => {
      test('Should overwrite baggage if the incoming request already has BugTrack baggage data but no bugtrack-trace', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv',
          },
        });

        expect(response).toBeDefined();
        expect(response).not.toMatchObject({
          test_data: {
            host: 'somewhere.not.bugtrack',
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv',
          },
        });
      });

      test('Should propagate bugtrack trace baggage data from an incoming to an outgoing request.', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv,dogs=great,bugtrack-sample_rand=0.42',
          },
        });

        expect(response).toBeDefined();
        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.bugtrack',
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv,bugtrack-sample_rand=0.42',
          },
        });
      });

      test('Should not propagate baggage data from an incoming to an outgoing request if bugtrack-trace is faulty.', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'bugtrack-trace': '',
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv,dogs=great',
          },
        });

        expect(response).toBeDefined();
        expect(response).not.toMatchObject({
          test_data: {
            host: 'somewhere.not.bugtrack',
            baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv',
          },
        });
      });

      test.each(LIFECYCLES)(
        'Should populate and propagate bugtrack baggage if bugtrack-trace header is present in incoming request but no baggage header (traceLifecycle: %s)',
        async lifecycle => {
          const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

          const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
            headers: {
              'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
            },
          });

          expect(response?.test_data.host).toBe('somewhere.not.bugtrack');
          expect(response?.test_data['bugtrack-trace']).toMatch(/^12312012123120121231201212312012-[a-f0-9]{16}-1$/);
          expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
            'bugtrack-environment': 'prod',
            'bugtrack-release': '1.0',
            'bugtrack-public_key': 'public',
            'bugtrack-trace_id': '12312012123120121231201212312012',
            'bugtrack-sample_rand': expect.stringMatching(/^0\.\d+$/),
            'bugtrack-sample_rate': '1',
            'bugtrack-sampled': 'true',
            'bugtrack-transaction': 'GET /test/express',
          });
        },
      );

      test.each(LIFECYCLES)(
        'Should populate bugtrack baggage and ignore original 3rd party baggage entries if bugtrack-trace header is present (traceLifecycle: %s)',
        async lifecycle => {
          const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

          const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
            headers: {
              'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
              baggage: 'foo=bar',
            },
          });

          expect(response?.test_data.host).toBe('somewhere.not.bugtrack');
          expect(response?.test_data['bugtrack-trace']).toMatch(/^12312012123120121231201212312012-[a-f0-9]{16}-1$/);
          expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
            'bugtrack-environment': 'prod',
            'bugtrack-release': '1.0',
            'bugtrack-public_key': 'public',
            'bugtrack-trace_id': '12312012123120121231201212312012',
            'bugtrack-sample_rand': expect.stringMatching(/^0\.\d+$/),
            'bugtrack-sample_rate': '1',
            'bugtrack-sampled': 'true',
            'bugtrack-transaction': 'GET /test/express',
          });
        },
      );

      test('Should populate and propagate bugtrack baggage if bugtrack-trace header does not exist', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

        expect(response).toBeDefined();

        const parsedBaggage = parseBaggageHeader(response?.test_data.baggage);

        expect(response?.test_data.host).toBe('somewhere.not.bugtrack');
        expect(parsedBaggage).toStrictEqual({
          'bugtrack-environment': 'prod',
          'bugtrack-release': '1.0',
          'bugtrack-public_key': 'public',
          // TraceId changes, hence we only expect that the string contains the traceid key
          'bugtrack-trace_id': expect.stringMatching(/\S*/),
          'bugtrack-sample_rand': expect.stringMatching(/\S*/),
          'bugtrack-sample_rate': '1',
          'bugtrack-sampled': 'true',
          'bugtrack-transaction': 'GET /test/express',
        });
      });

      test('Should populate BugTrack and ignore 3rd party content if bugtrack-trace header does not exist', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            baggage: 'foo=bar,bar=baz',
          },
        });

        expect(response).toBeDefined();
        expect(response?.test_data.host).toBe('somewhere.not.bugtrack');

        const parsedBaggage = parseBaggageHeader(response?.test_data.baggage);
        expect(parsedBaggage).toStrictEqual({
          'bugtrack-environment': 'prod',
          'bugtrack-release': '1.0',
          'bugtrack-public_key': 'public',
          // TraceId changes, hence we only expect that the string contains the traceid key
          'bugtrack-trace_id': expect.stringMatching(/\S*/),
          'bugtrack-sample_rand': expect.stringMatching(/\S*/),
          'bugtrack-sample_rate': '1',
          'bugtrack-sampled': 'true',
          'bugtrack-transaction': 'GET /test/express',
        });
      });
    });

    test('should attach a baggage header to an outgoing request.', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-replace-trace-id');

      expect(response).toBeDefined();

      const baggage = response?.test_data.baggage?.split(',');

      [
        'bugtrack-environment=prod',
        'bugtrack-public_key=public',
        'bugtrack-release=1.0',
        'bugtrack-sample_rate=1',
        'bugtrack-sampled=true',
        'bugtrack-trace_id=__BUGTRACK_TRACE_ID__',
        'bugtrack-transaction=GET%20%2Ftest%2Fexpress-replace-trace-id',
        expect.stringMatching(/bugtrack-sample_rand=0\.\d+/),
      ].forEach(item => {
        expect(baggage).toContainEqual(item);
      });

      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.bugtrack',
        },
      });
    });

    test('should merge `baggage` header of a third party vendor with the BugTrack DSC baggage items', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-third-party-baggage', {
        headers: {
          'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
          baggage: 'bugtrack-release=2.0.0,bugtrack-environment=myEnv,bugtrack-sample_rand=0.42',
        },
      });

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.bugtrack',
          baggage:
            'other=vendor,foo=bar,third=party,bugtrack-release=2.0.0,bugtrack-environment=myEnv,bugtrack-sample_rand=0.42',
        },
      });
    });

    describe('third party baggage with bugtrack entries', () => {
      test('should ignore bugtrack-values in `baggage` header of a third party vendor and overwrite them with incoming DSC', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>(
          'get',
          '/test/express-third-party-baggage-with-bugtrack',
          {
            headers: {
              'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
              baggage: 'bugtrack-release=2.1.0,bugtrack-environment=myEnv',
            },
          },
        );

        expect(response).toBeDefined();

        const baggage = response?.test_data.baggage?.split(',').sort();

        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.bugtrack',
          },
        });

        expect(baggage).toEqual([
          'foo=bar',
          'last=item',
          'other=vendor',
          'bugtrack-environment=myEnv',
          'bugtrack-release=2.1.0',
          expect.stringMatching(/bugtrack-sample_rand=\d+/),
          'third=party',
        ]);
      });

      test('should ignore bugtrack-values in `baggage` header of a third party vendor and overwrite them with new DSC', async () => {
        const runner = createRunner().start();

        const response = await runner.makeRequest<TestAPIResponse>(
          'get',
          '/test/express-third-party-baggage-with-bugtrack',
        );

        expect(response).toBeDefined();

        const baggage = response?.test_data.baggage?.split(',').sort();
        const bugtrackTraceHeader = response?.test_data['bugtrack-trace'];

        const bugtrackTrace = extractTraceparentData(bugtrackTraceHeader);

        expect(bugtrackTrace?.traceId).toMatch(/^[0-9a-f]{32}$/);

        expect(response).toMatchObject({
          test_data: {
            host: 'somewhere.not.bugtrack',
          },
        });

        expect(baggage).toEqual([
          'foo=bar',
          'last=item',
          'other=vendor',
          'bugtrack-environment=prod',
          'bugtrack-public_key=public',
          'bugtrack-release=1.0',
          expect.stringMatching(/bugtrack-sample_rand=\d+/),
          'bugtrack-sample_rate=1',
          'bugtrack-sampled=true',
          `bugtrack-trace_id=${bugtrackTrace?.traceId}`,
          'bugtrack-transaction=GET%20%2Ftest%2Fexpress-third-party-baggage-with-bugtrack',
          'third=party',
        ]);
      });
    });

    test('should preserve baggage property values with equal signs (W3C spec compliance)', async () => {
      const runner = createRunner().start();

      // W3C spec example: https://www.w3.org/TR/baggage/#example
      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express-property-values', {
        headers: {
          'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-1',
          baggage: 'key1=value1;property1;property2,key2=value2,key3=value3; propertyKey=propertyValue',
        },
      });

      expect(response).toBeDefined();

      // The baggage should be parsed and re-serialized, preserving property values with = signs
      const baggageItems = response?.test_data.baggage?.split(',').map(item => decodeURIComponent(item.trim()));

      expect(baggageItems).toContain('key1=value1;property1;property2');
      expect(baggageItems).toContain('key2=value2');
      expect(baggageItems).toContain('key3=value3; propertyKey=propertyValue');
    });

    test('Includes transaction in baggage if the transaction name is parameterized', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.bugtrack',
          baggage: expect.stringContaining('bugtrack-transaction=GET%20%2Ftest%2Fexpress'),
        },
      });
    });

    test.each(LIFECYCLES)(
      'Should assign `bugtrack-trace` header which sets parent trace id of an outgoing request. (traceLifecycle: %s)',
      async lifecycle => {
        const runner = createRunner().withEnv({ TRACE_LIFECYCLE: lifecycle }).start();

        const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express', {
          headers: {
            'bugtrack-trace': '12312012123120121231201212312012-1121201211212012-0',
          },
        });

        expect(response?.test_data.host).toBe('somewhere.not.bugtrack');
        expect(response?.test_data['bugtrack-trace']).toMatch(/^12312012123120121231201212312012-[a-f0-9]{16}-0$/);
        expect(TRACEPARENT_REGEXP.test(response?.test_data['bugtrack-trace'] || '')).toBe(true);
        expect(parseBaggageHeader(response?.test_data.baggage)).toStrictEqual({
          'bugtrack-environment': 'prod',
          'bugtrack-release': '1.0',
          'bugtrack-public_key': 'public',
          'bugtrack-trace_id': '12312012123120121231201212312012',
          'bugtrack-sample_rand': expect.stringMatching(/^0\.\d+$/),
          'bugtrack-sample_rate': '0',
          'bugtrack-sampled': 'false',
          'bugtrack-transaction': 'GET /test/express',
        });
      },
    );

    test('should attach a `bugtrack-trace` header to an outgoing request.', async () => {
      const runner = createRunner().start();

      const response = await runner.makeRequest<TestAPIResponse>('get', '/test/express');

      expect(response).toBeDefined();
      expect(response).toMatchObject({
        test_data: {
          host: 'somewhere.not.bugtrack',
          'bugtrack-trace': expect.any(String),
        },
      });

      expect(TRACEPARENT_REGEXP.test(response?.test_data['bugtrack-trace'] || '')).toBe(true);
    });
  });
});
