import * as BugTrack from '@bugtrack/browser';
import { addLcpInstrumentationHandler } from '@bugtrack/browser-utils';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
});

// Registered in the bundle of the SDK, so the handlers share its LCP observer. A second bundle gets
// a copy of the instrumentation with an observer of its own, whose view of the LCP candidates can
// differ from the SDK's (e.g. a different first-hidden time), which made this test flaky.
addLcpInstrumentationHandler(({ metric }) => {
  const entry = metric.entries[metric.entries.length - 1];
  window._LCP = entry.size;
});

addLcpInstrumentationHandler(({ metric }) => {
  const entry = metric.entries[metric.entries.length - 1];
  window._LCP2 = entry.size;
});

window.ADD_HANDLER = () => {
  addLcpInstrumentationHandler(({ metric }) => {
    const entry = metric.entries[metric.entries.length - 1];
    window._LCP3 = entry.size;
  });
};
