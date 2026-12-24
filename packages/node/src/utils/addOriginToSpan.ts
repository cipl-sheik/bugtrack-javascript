import { BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import type { Span } from '@opentelemetry/api';
import type { SpanOrigin } from '@bugtrack/core';

/** Adds an origin to an OTEL Span. */
export function addOriginToSpan(span: Span, origin: SpanOrigin): void {
  span.setAttribute(BUGTRACK_ORIGIN, origin);
}
