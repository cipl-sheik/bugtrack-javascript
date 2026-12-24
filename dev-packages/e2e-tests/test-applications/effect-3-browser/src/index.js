// @ts-check
import * as BugTrack from '@bugtrack/effect';
import * as Logger from 'effect/Logger';
import * as Layer from 'effect/Layer';
import * as ManagedRuntime from 'effect/ManagedRuntime';
import * as LogLevel from 'effect/LogLevel';
import * as Effect from 'effect/Effect';
import * as Metric from 'effect/Metric';

const LogLevelLayer = Logger.minimumLogLevel(LogLevel.Debug);
const AppLayer = Layer.mergeAll(
  BugTrack.layer({
    dsn: process.env.E2E_TEST_DSN,
    integrations: [BugTrack.browserTracingIntegration(), BugTrack.interactionsIntegration()],
    tracesSampleRate: 1.0,
    release: 'e2e-test',
    environment: 'qa',
    tunnel: 'http://localhost:3031',
  }),
  BugTrack.layerTracer,
  BugTrack.layerLogger,
  BugTrack.layerMetrics,
  LogLevelLayer,
);

const ordersPlaced = Metric.counter('orders_placed').pipe(Metric.tagged('shop', 'e2e'));
const queueDepth = Metric.gauge('queue_depth');

// ManagedRuntime keeps the layer scope open, so the `BugTrack.layerMetrics` fiber keeps running
const runtime = ManagedRuntime.make(AppLayer);

// Builds the layer at page load, so BugTrack is initialized before the first click
Effect.runSync(runtime.runtimeEffect);

const runEffect = fn => runtime.runPromise(fn());

document.getElementById('exception-button')?.addEventListener('click', () => {
  throw new Error('I am an error!');
});

document.getElementById('effect-span-button')?.addEventListener('click', async () => {
  await runEffect(() =>
    Effect.gen(function* () {
      yield* Effect.sleep('50 millis');
      yield* Effect.sleep('25 millis').pipe(Effect.withSpan('nested-span'));
    }).pipe(Effect.withSpan('custom-effect-span', { kind: 'internal' })),
  );
  const el = document.getElementById('effect-span-result');
  if (el) el.textContent = 'Span sent!';
});

document.getElementById('log-button')?.addEventListener('click', async () => {
  await runEffect(() =>
    Effect.gen(function* () {
      yield* Effect.logDebug('Debug log from Effect');
      yield* Effect.logInfo('Info log from Effect');
      yield* Effect.logWarning('Warning log from Effect');
      yield* Effect.logError('Error log from Effect');
    }),
  );
  const el = document.getElementById('log-result');
  if (el) el.textContent = 'Logs sent!';
});

document.getElementById('log-context-button')?.addEventListener('click', async () => {
  await runEffect(() =>
    Effect.logInfo('Log with context').pipe(
      Effect.annotateLogs('userId', '12345'),
      Effect.annotateLogs('action', 'test'),
    ),
  );
  const el = document.getElementById('log-context-result');
  if (el) el.textContent = 'Log with context sent!';
});

document.getElementById('metrics-button')?.addEventListener('click', async () => {
  await runEffect(() =>
    Effect.gen(function* () {
      yield* Metric.update(ordersPlaced, 1);
      yield* Metric.update(queueDepth, 7);
    }),
  );
  const el = document.getElementById('metrics-result');
  if (el) el.textContent = 'Metrics updated!';
});

document.getElementById('navigation-link')?.addEventListener('click', () => {
  document.getElementById('navigation-target')?.scrollIntoView({ behavior: 'smooth' });
});
