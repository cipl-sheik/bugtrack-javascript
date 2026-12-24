import { SpanKind, trace } from '@opentelemetry/api';
import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    enableOpenTelemetrySetup: true,
  }),
  {
    async fetch() {
      const tracer = trace.getTracer('integration-test-tracer');

      const inactive = tracer.startSpan('otel inactive', { attributes: { 'test.attribute': 'inactive' } });
      inactive.end();

      await tracer.startActiveSpan(
        'otel parent',
        { kind: SpanKind.CLIENT, attributes: { 'test.attribute': 'parent' } },
        async otelParent => {
          await BugTrack.startSpan({ name: 'bugtrack child' }, async () => {
            const otelGrandchild = tracer.startSpan('otel grandchild', {
              attributes: { 'test.attribute': 'grandchild' },
            });
            otelGrandchild.end();
          });

          otelParent.end();
        },
      );

      // Neither span may attach to the finished `otel parent` once `startActiveSpan` has returned.
      const otelAfter = tracer.startSpan('otel after active', { attributes: { 'test.attribute': 'after' } });
      otelAfter.end();
      await BugTrack.startSpan({ name: 'bugtrack after active' }, async () => {});

      return new Response('ok');
    },
  } satisfies ExportedHandler<Env>,
);
