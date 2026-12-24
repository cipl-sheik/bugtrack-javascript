import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// `TRACES_SAMPLE_RATE` is set per-runner via `.withEnv()`. When it is not set at all, we deliberately
// leave `tracesSampleRate` unset so the SDK runs in "Tracing without Performance" (TwP) mode.
const tracesSampleRate = process.env.TRACES_SAMPLE_RATE;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  ...(tracesSampleRate !== undefined ? { tracesSampleRate: Number(tracesSampleRate) } : {}),
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
});
