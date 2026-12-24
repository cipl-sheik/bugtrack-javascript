import { EventEmitter } from 'node:events';
import type { Span } from '@bugtrack/core';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

const boundEmitter = new EventEmitter();
const unboundEmitter = new EventEmitter();

let parentSpan: Span;

BugTrack.startSpanManual({ name: 'parent' }, span => {
  parentSpan = span;

  // Bind the current (parent) scope to the emitter. Listeners registered afterwards should run
  // with the parent span active, even when they fire in a different async context.
  BugTrack.bindScopeToEmitter(boundEmitter);

  boundEmitter.on('data', () => {
    BugTrack.startSpan({ name: 'child-bound' }, () => undefined);
  });

  // The unbound emitter is the control: its listener should NOT see the parent span.
  unboundEmitter.on('data', () => {
    BugTrack.startSpan({ name: 'child-unbound' }, () => undefined);
  });
});

// Emit from a fresh async context (a timer scheduled at the top level), where the parent span is
// no longer active. Only the bound emitter should re-enter the parent scope.
setTimeout(() => {
  unboundEmitter.emit('data');
  boundEmitter.emit('data');
  parentSpan.end();
}, 10);
