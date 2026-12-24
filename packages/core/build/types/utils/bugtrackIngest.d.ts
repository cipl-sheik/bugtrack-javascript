import type { Envelope } from '../types/envelope';
import type { Event } from '../types/event';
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
    sdk?: {
        name?: string;
        version?: string;
    };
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
export declare function toBugTrackUuid(id: string | undefined): string;
/** Maps a captured error or message event onto POST /api/v1/ingest. */
export declare function eventToBugTrackIngest(event: Event): BugTrackIngestEvent;
/** Maps a performance transaction onto POST /api/v1/performance/transactions. */
export declare function eventToBugTrackTransaction(event: Event): BugTrackPerfTransaction | undefined;
/** Extracts BugTrack ingest payloads from an SDK envelope. */
export declare function envelopeToBugTrackPayloads(envelope: Envelope): BugTrackPayloads;
export declare function chunkEvents<T>(items: T[], size: number): T[][];
//# sourceMappingURL=bugtrackIngest.d.ts.map