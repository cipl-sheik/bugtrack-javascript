import type { EnvironmentProviders, Provider } from '@angular/core';
import type { BrowserOptions, ErrorHandlerOptions, init as baseInit } from '@bugtrack/angular';

export * from '@bugtrack/angular';

export interface BugTrackConfig extends Omit<BrowserOptions, 'dsn' | 'environment'> {
  /** Defaults to `BUGTRACK_ENABLED`, otherwise `false`. */
  enabled?: boolean;
  /** Ingest URL, such as `https://appradar.colanapps.in/api/v1/ingest`. Defaults to `BUGTRACK_URL`. */
  url?: string;
  /** Project token. Defaults to `BUGTRACK_KEY`. */
  key?: string;
  /** Use instead of `url` and `key`. Defaults to `BUGTRACK_DSN`. */
  dsn?: string;
  /** Defaults to `BUGTRACK_ENVIRONMENT`, otherwise `development` in dev builds and `production` otherwise. */
  environment?: string;
  /** Error messages or error classes that are not reported. */
  ignore?: Array<string | (new (...args: never[]) => Error)>;
  /** How long `report()` waits for the error to be sent. Defaults to `BUGTRACK_TIMEOUT_MS`, otherwise 3000. */
  timeoutMs?: number;
  /** HTTP response statuses that are reported. Defaults to `[401, 403, 404, 422, [500, 599]]`. */
  failedRequestStatusCodes?: Array<number | [number, number]>;
  /**
   * Request URLs whose HTTP errors are not reported. Defaults to `BUGTRACK_IGNORE_URLS` (comma-separated).
   * A 401 from `/auth/me` or `/auth/login` is never reported.
   */
  ignoreUrls?: Array<string | RegExp>;
}

export interface ProvideBugTrackOptions extends ErrorHandlerOptions {
  /** Names navigation spans after your routes. Needs the Angular router. Defaults to `true`. */
  traceRoutes?: boolean;
}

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
 * Starts BugTrack error reporting. Call it once in `main.ts`, before `bootstrapApplication()` or
 * `bootstrapModule()`, and add `provideBugTrack()` to your app's providers.
 *
 * Options fall back to `NG_APP_BUGTRACK_*` or `BUGTRACK_*` env vars when your builder provides them, such as
 * `@ngx-env/builder`.
 *
 * @example
 * init({ enabled: true, url: 'https://appradar.colanapps.in/api/v1/ingest', key: 'btk_...' });
 */
export function init(options?: BugTrackConfig): ReturnType<typeof baseInit>;

/**
 * Angular providers that report errors from your components and services to BugTrack and name navigation spans
 * after your routes. Add them to `providers` in `app.config.ts`, `bootstrapApplication()` or your root `NgModule`.
 *
 * @example
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideRouter(routes), provideHttpClient(), provideBugTrack()],
 * };
 */
export function provideBugTrack(options?: ProvideBugTrackOptions): Array<Provider | EnvironmentProviders>;

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in `catchError`.
 */
export function report(error: unknown, context?: ReportContext): Promise<void>;
