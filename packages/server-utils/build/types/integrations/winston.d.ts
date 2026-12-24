import type { LogSeverityLevel } from '@bugtrack/core';
/**
 * Options for the BugTrack Winston transport.
 */
interface WinstonTransportOptions {
    /**
     * Use this option to filter which levels should be captured. By default, all levels are captured.
     *
     * @example
     * ```ts
     * const BugTrackWinstonTransport = BugTrack.createBugTrackWinstonTransport(Transport, {
     *   // Only capture error and warn logs
     *   levels: ['error', 'warn'],
     * });
     * ```
     */
    levels?: Array<LogSeverityLevel>;
    /**
     * Use this option to map custom levels to BugTrack log severity levels.
     *
     * @example
     * ```ts
     * const BugTrackWinstonTransport = BugTrack.createBugTrackWinstonTransport(Transport, {
     *   customLevelMap: {
     *     myCustomLevel: 'info',
     *     customError: 'error',
     *   },
     * });
     * ```
     */
    customLevelMap?: Record<string, LogSeverityLevel>;
}
/**
 * Creates a new BugTrack Winston transport that fowards logs to BugTrack.
 *
 * Supports Winston 3.x.x.
 *
 * @param TransportClass - The Winston transport class to extend.
 * @returns The extended transport class.
 *
 * @example
 * ```ts
 * const winston = require('winston');
 * const Transport = require('winston-transport');
 *
 * const BugTrackWinstonTransport = BugTrack.createBugTrackWinstonTransport(Transport);
 *
 * const logger = winston.createLogger({
 *   transports: [new BugTrackWinstonTransport()],
 * });
 * ```
 */
export declare function createBugTrackWinstonTransport<TransportStreamInstance extends object>(TransportClass: new (options?: any) => TransportStreamInstance, bugtrackWinstonOptions?: WinstonTransportOptions): typeof TransportClass;
export {};
//# sourceMappingURL=winston.d.ts.map