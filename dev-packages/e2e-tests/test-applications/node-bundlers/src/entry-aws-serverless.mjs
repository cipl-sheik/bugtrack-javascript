// Bundled entrypoint, run directly with `node` (no `--import` runtime hook). `BugTrack.init` runs
// first so the instrumentation's channel subscriber is ready, then the workload is imported and run.
// Same as `entry.mjs`, but with the SDK imported from `@bugtrack/aws-serverless`, which is how a Lambda
// project that bundles with esbuild (CDK, SAM, Serverless Framework) would use it.
import { writeFileSync } from 'node:fs';
import * as BugTrack from '@bugtrack/aws-serverless';

async function main() {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    tracesSampleRate: 1,
    // `@bugtrack/aws-serverless` leaves the performance integrations out by default, so the one
    // that subscribes to the graphql channel has to be added for the spans to show up.
    integrations: [BugTrack.graphqlIntegration()],
    // Isolate the build-time path: with the runtime hook off, the bundler plugin is the only possible
    // injector, so a `plain` (no-plugin) build is a true negative.
    enableRuntimeChannelInjection: false,
    // Hermetic — never hit the network.
    transport: () => ({ send: () => Promise.resolve({}), flush: () => Promise.resolve(true) }),
  });

  const spans = [];
  BugTrack.getClient()?.on('spanEnd', span => {
    const json = BugTrack.spanToJSON(span);
    spans.push({ name: json.name, origin: json.attributes?.['bugtrack.origin'] });
  });

  const { runWorkload } = await import('./app.mjs');

  let result;
  await BugTrack.startSpan({ name: 'workload' }, async () => {
    result = await runWorkload();
  });

  await BugTrack.flush(2000);

  const resultFile = process.env.BUGTRACK_E2E_RESULT_FILE;
  if (!resultFile) {
    throw new Error('BUGTRACK_E2E_RESULT_FILE is required (assertBundlerInstrumentation sets it).');
  }
  writeFileSync(resultFile, JSON.stringify({ result, spans }));
  process.exit(0);
}

void main();
