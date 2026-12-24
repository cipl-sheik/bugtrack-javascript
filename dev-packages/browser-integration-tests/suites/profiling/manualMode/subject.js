import * as BugTrack from '@bugtrack/browser';
import { browserProfilingIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [browserProfilingIntegration()],
  tracesSampleRate: 1,
  profileSessionSampleRate: 1,
  profileLifecycle: 'manual',
});

function largeSum(amount = 1000000) {
  let sum = 0;
  for (let i = 0; i < amount; i++) {
    sum += Math.sqrt(i) * Math.sin(i);
  }
}

function fibonacci(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci(n - 1) + fibonacci(n - 2);
}

function fibonacci1(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci1(n - 1) + fibonacci1(n - 2);
}

function fibonacci2(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci1(n - 1) + fibonacci1(n - 2);
}

function notProfiledFib(n) {
  if (n <= 1) {
    return n;
  }
  return fibonacci1(n - 1) + fibonacci1(n - 2);
}

// Adding setTimeout to ensure we cross the sampling interval to avoid flakes

BugTrack.uiProfiler.startProfiler();

fibonacci(40);
await new Promise(resolve => setTimeout(resolve, 25));

// Enough iterations that largeSum stays on-stack across several profiler ticks (10ms interval); otherwise sampling can miss it entirely.
largeSum(2_500_000);
await new Promise(resolve => setTimeout(resolve, 25));

BugTrack.uiProfiler.stopProfiler();

// ---

notProfiledFib(40);
await new Promise(resolve => setTimeout(resolve, 25));

// ---

BugTrack.uiProfiler.startProfiler();

fibonacci2(40);
await new Promise(resolve => setTimeout(resolve, 25));

BugTrack.uiProfiler.stopProfiler();

const client = BugTrack.getClient();
await client?.flush(8000);
