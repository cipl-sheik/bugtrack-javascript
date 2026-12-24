import { createTransport, resolvedSyncPromise } from '@bugtrack/core';

export function makeSimpleTransport() {
  return createTransport({ recordDroppedEvent: () => undefined }, () => resolvedSyncPromise({}));
}
