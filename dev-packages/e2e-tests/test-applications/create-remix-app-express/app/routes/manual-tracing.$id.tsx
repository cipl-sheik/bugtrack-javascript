import { useEffect } from 'react';
import * as BugTrack from '@bugtrack/remix';

export default function ManualTracing() {
  useEffect(() => {
    const span = BugTrack.startInactiveSpan({
      name: 'test_transaction_1',
      forceTransaction: true,
    });
    span.end();
  }, []);

  return <div />;
}
