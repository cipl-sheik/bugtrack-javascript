import { describe, expect, it } from 'vitest';
import type { Event } from '../../../src/types/event';
import { eventToBugTrackTransaction } from '../../../src/utils/bugtrackIngest';

describe('eventToBugTrackTransaction', () => {
  const base = {
    type: 'transaction',
    transaction: 'GET /orders/:id',
    start_timestamp: 1767052800,
    timestamp: 1767052800.25,
    contexts: { trace: { trace_id: '0af7651916cd43dd8448eb211c80319c', span_id: 'b7ad6b7169203331', op: 'http.server' } },
  } as unknown as Event;

  it('sends "span" as the operation of a span that has no op', () => {
    const tx = eventToBugTrackTransaction({
      ...base,
      spans: [
        { span_id: '00f067aa0ba902b7', start_timestamp: 1767052800, timestamp: 1767052800.1 },
        { span_id: '53995c3f42cd8ad8', op: 'db', start_timestamp: 1767052800.1, timestamp: 1767052800.2 },
      ],
    } as unknown as Event);

    expect(tx?.spans?.map(span => span.operation)).toEqual(['span', 'db']);
  });

  it('returns nothing when the transaction has no name', () => {
    expect(eventToBugTrackTransaction({ ...base, transaction: undefined } as unknown as Event)).toBeUndefined();
  });
});
