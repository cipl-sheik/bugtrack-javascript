import type { init as baseInit } from '@bugtrack/nextjs';

export * from '@bugtrack/nextjs';

type NextInitOptions = NonNullable<Parameters<typeof baseInit>[0]>;
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type BugTrackConfig = DistributiveOmit<NextInitOptions, 'dsn' | 'environment'> & {
  /** Defaults to `NEXT_PUBLIC_BUGTRACK_ENABLED` (and `BUGTRACK_ENABLED` on the server), otherwise `false`. */
  enabled?: boolean;
  /**
   * Ingest URL, such as `https://appradar.colanapps.in/api/v1/ingest`. Defaults to `NEXT_PUBLIC_BUGTRACK_URL` (and
   * `BUGTRACK_URL` on the server).
   */
  url?: string;
  /** Project token. Defaults to `NEXT_PUBLIC_BUGTRACK_KEY` (and `BUGTRACK_KEY` on the server). */
  key?: string;
  /** Use instead of `url` and `key`. Defaults to `NEXT_PUBLIC_BUGTRACK_DSN` (and `BUGTRACK_DSN` on the server). */
  dsn?: string;
  /** Defaults to `NEXT_PUBLIC_BUGTRACK_ENVIRONMENT` (and `BUGTRACK_ENVIRONMENT` on the server), otherwise `NODE_ENV`. */
  environment?: string;
  /** Error messages or error classes that are not reported. */
  ignore?: Array<string | (new (...args: never[]) => Error)>;
  /** How long `report()` waits for the error to be sent. Defaults to `NEXT_PUBLIC_BUGTRACK_TIMEOUT_MS`, otherwise 3000. */
  timeoutMs?: number;
  /** Browser only: HTTP response statuses that are reported. Defaults to `[401, 403, 404, 422, [500, 599]]`. */
  failedRequestStatusCodes?: Array<number | [number, number]>;
  /**
   * Browser only: request URLs whose HTTP errors are not reported. Defaults to `NEXT_PUBLIC_BUGTRACK_IGNORE_URLS`
   * (comma-separated). A 401 from `/auth/me` or `/auth/login` is never reported.
   */
  ignoreUrls?: Array<string | RegExp>;
};

export interface BugTrackUser {
  id?: string | number;
  _id?: string | number;
  email?: string;
}

export interface ReportContext {
  user?: BugTrackUser | null;
  [key: string]: unknown;
}

export const VERSION: string;

/**
 * Starts BugTrack error reporting. Call it once in `instrumentation-client.ts` for the browser and once in
 * `register()` of `instrumentation.ts` for the server and edge runtime.
 *
 * Options fall back to `NEXT_PUBLIC_BUGTRACK_*` env vars, and on the server also to `BUGTRACK_*`.
 *
 * @example
 * init({ enabled: true, url: 'https://appradar.colanapps.in/api/v1/ingest', key: 'btk_...' });
 */
export function init(options?: BugTrackConfig): ReturnType<typeof baseInit>;

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in route handlers, server actions or `error.tsx`.
 */
export function report(error: unknown, context?: ReportContext): Promise<void>;
