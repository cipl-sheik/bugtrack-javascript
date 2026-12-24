import type { SpanAttributes } from '@bugtrack/core';
export interface PgConnectionParams {
    database?: string;
    host?: string;
    port?: number;
    user?: string;
    connectionString?: string;
}
export interface PgQuerySpanOptions {
    origin: string;
    connectionString?: boolean;
}
/**
 * Query spans for a channel carrying `pg` `Client.prototype.query` calls, from `pg` itself or from
 * a copy bundled into another driver (`@neondatabase/serverless`). Only this call can return a
 * streamable `Submittable` result, so it's the only one that defers span-ending to the emitter.
 */
export declare function bindPgQueryChannel(channelName: string, options: PgQuerySpanOptions): void;
/** The `db.*`/`server.*` attributes for a pg-style set of connection parameters. */
export declare function getConnectionAttributes(params: PgConnectionParams): SpanAttributes;
/**
 * Adds tracing for queries made with node-postgres (`pg` >=8.0.3 <9), including connections from `pg-pool`. Requires
 * the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const postgresIntegration: (options?: {
    ignoreConnectSpans?: boolean;
} | undefined) => import("@bugtrack/core").Integration & {
    name: "Postgres";
};
//# sourceMappingURL=pg.d.ts.map