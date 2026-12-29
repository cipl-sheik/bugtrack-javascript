import type { BrowserOptions, VueIntegrationOptions, browserTracingIntegration, init as baseInit } from '@bugtrack/vue';

export * from '@bugtrack/vue';

type VueRouter = NonNullable<NonNullable<Parameters<typeof browserTracingIntegration>[0]>['router']>;

export interface BugTrackConfig extends Omit<BrowserOptions, 'dsn' | 'environment'>, VueIntegrationOptions {
  /** Defaults to `BUGTRACK_ENABLED`, otherwise `false`. */
  enabled?: boolean;
  /** Ingest URL, such as `https://appradar.colanapps.in/api/v1/ingest`. Defaults to `BUGTRACK_URL`. */
  url?: string;
  /** Project token. Defaults to `BUGTRACK_KEY`. */
  key?: string;
  /** Use instead of `url` and `key`. Defaults to `BUGTRACK_DSN`. */
  dsn?: string;
  /** Defaults to `BUGTRACK_ENVIRONMENT`, otherwise `production`. */
  environment?: string;
  /** Your Vue Router instance. Navigation spans are then named after your routes. */
  router?: VueRouter;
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
 * Starts BugTrack error reporting. Call it once before `app.mount()`, or use the `BugTrack` plugin instead.
 *
 * Options fall back to env vars: `VITE_BUGTRACK_*` (Vite), `VUE_APP_BUGTRACK_*` (Vue CLI) or `BUGTRACK_*`.
 *
 * @example
 * const app = createApp(App);
 * init({ app, router, enabled: true, url: 'https://appradar.colanapps.in/api/v1/ingest', key: 'btk_...' });
 * app.use(router).mount('#app');
 */
export function init(options?: BugTrackConfig): ReturnType<typeof baseInit>;

/**
 * Vue plugin that starts BugTrack and reports errors from your components. Install it right before `mount()` so
 * it picks up your router. Takes the same options as `init()`.
 *
 * @example
 * createApp(App).use(router).use(BugTrack).mount('#app');
 */
export declare const BugTrackPlugin: {
  install(app: unknown, options?: BugTrackConfig): void;
};

export default BugTrackPlugin;

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in event handlers.
 */
export function report(error: unknown, context?: ReportContext): Promise<void>;
