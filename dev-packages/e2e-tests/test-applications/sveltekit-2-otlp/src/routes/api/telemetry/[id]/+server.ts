import { trace } from '@opentelemetry/api';
import * as BugTrack from '@bugtrack/sveltekit';
import { json } from '@sveltejs/kit';

export const GET = ({ params }) => {
  const { id } = params;

  return trace.getTracer('sveltekit-2-otlp').startActiveSpan('telemetry-handler', span => {
    const { traceId, spanId } = span.spanContext();

    BugTrack.logger.info(`This is a log with id ${id}`);
    BugTrack.metrics.count('bugtrack.test.count', 1, { attributes: { id } });
    BugTrack.captureException(new Error(`This is an exception with id ${id}`));

    span.end();

    return json({ traceId, spanId });
  });
};
