import * as BugTrack from '@bugtrack/browser';
import { browserProfilingIntegration, spanStreamingIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

const client = BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [spanStreamingIntegration(), browserProfilingIntegration()],
  tracesSampleRate: 1,
  profileSessionSampleRate: 1,
  profileLifecycle: 'trace',
});

function fibonacci(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci(n - 1) + fibonacci(n - 2);
}

await BugTrack.startSpanManual({ name: 'root-fibonacci', parentSpan: null }, async span => {
  fibonacci(40);

  BugTrack.startSpan({ name: 'child-span-1', parentSpan: span }, () => {
    fibonacci(20);
  });

  BugTrack.startSpan({ name: 'child-span-2', parentSpan: span }, () => {
    fibonacci(20);
  });

  await new Promise(resolve => setTimeout(resolve, 40));
  span.end();
});

await client?.flush(5000);
