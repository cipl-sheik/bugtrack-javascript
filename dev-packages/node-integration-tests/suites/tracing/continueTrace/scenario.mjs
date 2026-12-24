import * as BugTrack from '@bugtrack/node';

// The incoming trace headers are injected per-runner via `.withEnv()`. Missing env vars become
// `undefined`, which exercises the "no incoming bugtrack-trace" variant.
const bugtrackTrace = process.env.INCOMING_BUGTRACK_TRACE || undefined;
const baggage = process.env.INCOMING_BAGGAGE || undefined;

BugTrack.continueTrace({ bugtrackTrace, baggage }, () => {
  BugTrack.startSpan({ name: 'continued-root-span' }, () => {
    // Read here, not in `beforeSend`: on Bun, `beforeSend` does not run in the span's async context.
    BugTrack.getCurrentScope().setContext('traceData', { ...BugTrack.getTraceData() });
    // Capture while the root span is active so the error carries its trace context.
    BugTrack.captureException(new Error('continued-trace-error'));
  });
});
