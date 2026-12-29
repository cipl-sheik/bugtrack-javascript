import type { ErrorInfo, ReactElement, ReactNode } from 'react';
import type { BrowserOptions } from '@bugtrack/react';

export * from '@bugtrack/react';

export interface BugTrackConfig extends Omit<BrowserOptions, 'dsn' | 'environment'> {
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
  /** Error messages or error classes that are not reported. */
  ignore?: Array<string | (new (...args: any[]) => Error)>;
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
  componentStack?: string;
  [key: string]: unknown;
}

export interface BugTrackErrorBoundaryProps {
  children?: ReactNode;
  fallback?: ReactElement | null | ((error: unknown) => ReactElement);
  getUser?: () => BugTrackUser | null | undefined;
  onError?: (error: unknown, info: Partial<ErrorInfo>) => void;
}

export const VERSION: string;

/**
 * Starts BugTrack error reporting. Call once at app startup, before rendering.
 *
 * Options fall back to env vars: `VITE_BUGTRACK_*` (Vite), `REACT_APP_BUGTRACK_*` (Create React App) or `BUGTRACK_*`.
 *
 * @example
 * init({ enabled: true, url: 'https://appradar.colanapps.in/api/v1/ingest', key: 'btk_...' });
 */
export function init(options?: BugTrackConfig): ReturnType<typeof import('@bugtrack/react').init>;

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in event handlers.
 */
export function report(error: unknown, context?: ReportContext): Promise<void>;

/**
 * Kept for 1.x compatibility. Uncaught errors and unhandled promise rejections are reported automatically after
 * `init()`.
 */
export function captureWindowErrors(): void;

/**
 * Error boundary that reports React render crashes to BugTrack and shows `fallback` instead of the crashed tree.
 *
 * @example
 * <BugTrackErrorBoundary fallback={<p>Something went wrong.</p>}>
 *   <App />
 * </BugTrackErrorBoundary>
 */
export function BugTrackErrorBoundary(props: BugTrackErrorBoundaryProps): ReactElement;
