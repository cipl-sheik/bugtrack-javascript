import { SpanKind, trace } from '@opentelemetry/api';
import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.withBugTrack(
  (env: Env) => ({
    dsn: env.BUGTRACK_DSN,
    tracesSampleRate: 1.0,
    // Deliberately left unset — the global tracer provider stays OTel's noop, so the spans below
    // must not reach BugTrack.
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

      return new Response('ok');
    },
  } satisfies ExportedHandler<Env>,
);
