import { spanToJSON, timestampInSeconds } from '@bugtrack/core';
import type { Span } from '@bugtrack/core';
import { GEN_AI_RESPONSE_TIME_TO_FIRST_CHUNK } from '@bugtrack/conventions/attributes';

/**
 * Sets `gen_ai.response.time_to_first_chunk` on a streamed span, in seconds from the span start.
 * Call it for each received chunk. Only the first call per span records a value.
 */
export function recordTimeToFirstChunk(span: Span): void {
  const { attributes, start_timestamp } = spanToJSON(span);
  if (attributes[GEN_AI_RESPONSE_TIME_TO_FIRST_CHUNK] === undefined) {
    span.setAttribute(GEN_AI_RESPONSE_TIME_TO_FIRST_CHUNK, timestampInSeconds() - start_timestamp);
  }
}
