import { diag, DiagLogLevel, propagation, trace } from '@opentelemetry/api';
import { debug, getClient } from '@bugtrack/core';
import { DEBUG_BUILD } from '../../src/debug-build';
import { BugTrackPropagator } from '../../src/propagator';
import { registerPrepareSpanScope } from '../../src/prepareSpanScope';
import type { TestClient } from './TestClient';
import { BugTrackTracerProvider } from '../../src/tracerProvider';

/**
 * Initialize OpenTelemetry for Node.
 */
export function initOtel(): void {
  const client = getClient<TestClient>();

  if (!client) {
    DEBUG_BUILD &&
      debug.warn(
        'No client available, skipping OpenTelemetry setup. This probably means that `BugTrack.init()` was not called before `initOtel()`.',
      );
    return;
  }

  registerPrepareSpanScope(client);

  if (client.getOptions().debug) {
    // Disable diag, to ensure this works even if called multiple times
    diag.disable();
    diag.setLogger(
      {
        error: debug.error,
        warn: debug.warn,
        info: debug.log,
        debug: debug.log,
        verbose: debug.log,
      },
      DiagLogLevel.DEBUG,
    );
  }

  const provider = new BugTrackTracerProvider();

  trace.setGlobalTracerProvider(provider);
  propagation.setGlobalPropagator(new BugTrackPropagator());
}
