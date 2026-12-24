import type { SqlStorage } from '@cloudflare/workers-types';
/**
 * Instruments the Durable Object SqlStorage `exec` method with BugTrack spans.
 *
 * @param sql - The SqlStorage instance to instrument
 * @returns An instrumented SqlStorage instance
 */
export declare function instrumentSqlStorage(sql: SqlStorage): SqlStorage;
//# sourceMappingURL=instrumentSqlStorage.d.ts.map