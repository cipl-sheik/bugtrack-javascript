import type { Envelope } from '../types/envelope';
import type { Event } from '../types/event';
import type { StackFrame } from '../types/stackframe';

export interface BugTrackIngestEvent {
  event_id: string;
  level?: string;
  environment?: string;
  platform?: string;
  framework?: string;
  release?: string;
  culprit?: string;
  timestamp?: string;
  transaction?: string;
  trace_id?: string;
  server_name?: string;
  exception: {
    type: string;
    message: string;
    file?: string;
    line?: number;
    function?: string;
    column?: number;
  };
  stacktrace?: Array<Record<string, unknown>>;
  breadcrumbs?: unknown;
  request?: unknown;
  response?: unknown;
  user?: unknown;
  runtime?: unknown;
  tags?: unknown;
  extra?: unknown;
  sdk?: { name?: string; version?: string };
}

export interface BugTrackPerfTransaction {
  trace_id: string;
  transaction_id: string;
  transaction_name: string;
  operation?: string;
  duration_ms?: number;
  status?: string;
  environment?: string;
  release?: string;
  http_method?: string;
  http_status_code?: number;
  measurements?: unknown;
  tags?: unknown;
  started_at?: string;
  ended_at?: string;
  spans?: Array<Record<string, unknown>>;
}

export interface BugTrackPayloads {
  events: BugTrackIngestEvent[];
  transactions: BugTrackPerfTransaction[];
}

/** Converts a 32-char SDK event id into a dashed UUID accepted by BugTrack ingest. */
export function toBugTrackUuid(id: string | undefined): string {
  const raw = (id || '').replace(/-/g, '').toLowerCase();
  if (/^[0-9a-f]{32}$/.test(raw)) {
    return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
  }
  if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return id.toLowerCase();
  }
  return randomUuid();
}

function randomUuid(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function isoFromUnixSeconds(value: number | undefined): string | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return undefined;
  }
  return new Date(value * 1000).toISOString();
}

function durationMs(start: number | undefined, end: number | undefined): number | undefined {
  if (typeof start !== 'number' || typeof end !== 'number') {
    return undefined;
  }
  return Math.max(0, Math.round((end - start) * 1000));
}

function mapFrames(frames: StackFrame[] | undefined): Array<Record<string, unknown>> | undefined {
  if (!frames?.length) {
    return undefined;
  }
  // BugTrack stores crash-site-first stacks, matching the existing Node SDK.
  return [...frames].reverse().map(frame => ({
    filename: frame.filename || frame.abs_path || '',
    function: frame.function || '',
    module: frame.module || '',
    lineno: frame.lineno || 0,
    colno: frame.colno || 0,
    abs_path: frame.abs_path || '',
    context_line: frame.context_line || '',
    pre_context: frame.pre_context,
    post_context: frame.post_context,
    in_app: frame.in_app,
  }));
}

function eventMessage(event: Event): string {
  return (
    event.message ||
    event.logentry?.message ||
    event.exception?.values?.[event.exception.values.length - 1]?.value ||
    event.transaction ||
    'Error'
  );
}

/** Maps a captured error or message event onto POST /api/v1/ingest. */
export function eventToBugTrackIngest(event: Event): BugTrackIngestEvent {
  const values = event.exception?.values;
  const primary = values?.length ? values[values.length - 1] : undefined;
  const frames = primary?.stacktrace?.frames || event.threads?.values?.[0]?.stacktrace?.frames;
  const top = frames?.length ? frames[frames.length - 1] : undefined;
  const trace = event.contexts?.trace;

  const payload: BugTrackIngestEvent = {
    event_id: toBugTrackUuid(event.event_id),
    level: event.level || 'error',
    environment: event.environment,
    platform: event.platform || 'javascript',
    release: event.release,
    culprit: event.transaction || top?.function || '',
    timestamp: isoFromUnixSeconds(event.timestamp) || new Date().toISOString(),
    transaction: event.transaction,
    trace_id: typeof trace?.trace_id === 'string' ? trace.trace_id : undefined,
    server_name: event.server_name,
    exception: {
      type: primary?.type || (event.level === 'info' ? 'Message' : 'Error'),
      message: primary?.value || eventMessage(event),
      file: top?.filename || top?.abs_path,
      line: top?.lineno,
      function: top?.function,
      column: top?.colno,
    },
    stacktrace: mapFrames(frames),
    breadcrumbs: event.breadcrumbs,
    request: event.request,
    response: event.contexts?.response,
    user: event.user,
    runtime: event.contexts?.runtime || event.contexts?.os,
    tags: event.tags,
    extra: event.extra || event.contexts,
    sdk: event.sdk ? { name: event.sdk.name, version: event.sdk.version } : undefined,
  };

  return payload;
}

/** Maps a performance transaction onto POST /api/v1/performance/transactions. */
export function eventToBugTrackTransaction(event: Event): BugTrackPerfTransaction | undefined {
  const trace = event.contexts?.trace;
  const traceId = typeof trace?.trace_id === 'string' ? trace.trace_id : '';
  const transactionId = typeof trace?.span_id === 'string' ? trace.span_id : event.event_id || '';
  const name = event.transaction || '';
  if (!traceId || !transactionId || !name) {
    return undefined;
  }

  const started = isoFromUnixSeconds(event.start_timestamp) || isoFromUnixSeconds(event.timestamp);
  const ended = isoFromUnixSeconds(event.timestamp);
  const request = event.request;
  const statusCode =
    typeof event.contexts?.response?.status_code === 'number' ? event.contexts.response.status_code : undefined;

  return {
    trace_id: traceId.slice(0, 64),
    transaction_id: transactionId.replace(/-/g, '').slice(0, 64),
    transaction_name: name.slice(0, 255),
    operation: typeof trace?.op === 'string' ? trace.op : undefined,
    duration_ms: durationMs(event.start_timestamp, event.timestamp),
    status: typeof trace?.status === 'string' ? trace.status : 'ok',
    environment: event.environment,
    release: event.release,
    http_method: request?.method,
    http_status_code: statusCode,
    measurements: event.measurements,
    tags: event.tags,
    started_at: started,
    ended_at: ended,
    spans: event.spans?.slice(0, 200).map(span => ({
      span_id: String(span.span_id || '').slice(0, 64),
      parent_span_id: span.parent_span_id,
      operation: span.op || 'span',
      description: span.description || '',
      duration_ms: durationMs(span.start_timestamp, span.timestamp),
      status: span.status || 'ok',
      data: span.data,
      started_at: isoFromUnixSeconds(span.start_timestamp),
      ended_at: isoFromUnixSeconds(span.timestamp),
    })),
  };
}

/** Extracts BugTrack ingest payloads from an SDK envelope. */
export function envelopeToBugTrackPayloads(envelope: Envelope): BugTrackPayloads {
  const events: BugTrackIngestEvent[] = [];
  const transactions: BugTrackPerfTransaction[] = [];

  for (const item of envelope[1]) {
    const type = item[0]?.type;
    const payload = item[1];
    if (!payload || typeof payload !== 'object') {
      continue;
    }

    if (type === 'event' || type === undefined) {
      events.push(eventToBugTrackIngest(payload as Event));
    } else if (type === 'transaction') {
      const tx = eventToBugTrackTransaction(payload as Event);
      if (tx) {
        transactions.push(tx);
      }
    }
  }

  return { events, transactions };
}

export function chunkEvents<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
