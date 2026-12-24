import { describe, expect, test } from 'vitest';
import { getAwsTraceData } from '../src/utils';

const mockContext = {
  clientContext: {
    custom: {
      'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-1',
      baggage: 'bugtrack-environment=production',
    },
  },
};
const mockEvent = {
  headers: {
    'bugtrack-trace': '12345678901234567890123456789012-1234567890123456-2',
    baggage: 'bugtrack-environment=staging',
  },
};

describe('getTraceData', () => {
  test('gets bugtrack trace data from the context', () => {
    // @ts-expect-error, a partial context object is fine here
    const traceData = getAwsTraceData({}, mockContext);

    expect(traceData['bugtrack-trace']).toEqual('12345678901234567890123456789012-1234567890123456-1');
    expect(traceData.baggage).toEqual('bugtrack-environment=production');
  });

  test('gets bugtrack trace data from the context even if event has data', () => {
    // @ts-expect-error, a partial context object is fine here
    const traceData = getAwsTraceData(mockEvent, mockContext);

    expect(traceData['bugtrack-trace']).toEqual('12345678901234567890123456789012-1234567890123456-1');
    expect(traceData.baggage).toEqual('bugtrack-environment=production');
  });

  test('gets bugtrack trace data from the event if no context is passed', () => {
    const traceData = getAwsTraceData(mockEvent);

    expect(traceData['bugtrack-trace']).toEqual('12345678901234567890123456789012-1234567890123456-2');
    expect(traceData.baggage).toEqual('bugtrack-environment=staging');
  });

  test('gets bugtrack trace data from the event if the context bugtrack trace is undefined', () => {
    const traceData = getAwsTraceData(mockEvent, {
      // @ts-expect-error, a partial context object is fine here
      clientContext: { custom: { 'bugtrack-trace': undefined, baggage: '' } },
    });

    expect(traceData['bugtrack-trace']).toEqual('12345678901234567890123456789012-1234567890123456-2');
    expect(traceData.baggage).toEqual('bugtrack-environment=staging');
  });
});
