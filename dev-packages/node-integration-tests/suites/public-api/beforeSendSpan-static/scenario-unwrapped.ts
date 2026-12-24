import type { SpanJSON } from '@bugtrack/core';
import type { NodeOptions } from '@bugtrack/node';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// Simulates a callback that was not migrated to `withStaticSpan`. The cast stands in for the
// JavaScript users who don't get a type error here.
const unmigratedBeforeSendSpan = ((span: SpanJSON) => {
  span.description = 'thisShouldNotBeApplied';
  return span;
}) as unknown as NodeOptions['beforeSendSpan'];

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  traceLifecycle: 'static',
  beforeSendSpan: unmigratedBeforeSendSpan,
});

BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {
  BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});
