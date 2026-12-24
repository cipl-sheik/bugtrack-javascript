import { trace } from '@opentelemetry/api';
import * as BugTrack from '@bugtrack/nextjs';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return trace.getTracer('nextjs-16-otlp').startActiveSpan('telemetry-handler', span => {
    const { traceId, spanId } = span.spanContext();

    BugTrack.logger.info(`This is a log with id ${id}`);
    BugTrack.metrics.count('bugtrack.test.count', 1, { attributes: { id } });
    BugTrack.captureException(new Error(`This is an exception with id ${id}`));

    span.end();

    return Response.json({ traceId, spanId });
  });
}
