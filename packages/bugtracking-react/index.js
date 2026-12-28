import { createElement } from 'react';
import * as BugTrack from '@bugtrack/react';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/react';

export const VERSION = '2.1.0';

const DEFAULT_FAILED_REQUEST_STATUS_CODES = [401, 403, 404, [500, 599]];

let timeoutMs = 3000;

function readHostEnv(name) {
  try {
    const env = import.meta.env;
    if (env) {
      for (const candidate of [`VITE_${name}`, name]) {
        if (env[candidate] != null && env[candidate] !== '') {
          return env[candidate];
        }
      }
    }
  } catch {
    // `import.meta.env` only exists in Vite builds.
  }

  if (typeof process !== 'undefined' && process.env) {
    for (const candidate of [`REACT_APP_${name}`, name]) {
      if (process.env[candidate] != null && process.env[candidate] !== '') {
        return process.env[candidate];
      }
    }
  }

  return undefined;
}

function envBool(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function toUser(user) {
  if (!user) {
    return undefined;
  }
  const id = user.id ?? user._id;
  return {
    ...(id != null && { id: String(id) }),
    ...(user.email && { email: user.email }),
  };
}

/**
 * Starts BugTrack error reporting. Call once at app startup, before rendering.
 *
 * Options fall back to env vars: `VITE_BUGTRACK_*` (Vite), `REACT_APP_BUGTRACK_*` (Create React App)
 * or `BUGTRACK_*`, for `ENABLED`, `URL`, `KEY`, `DSN`, `ENVIRONMENT`, `TIMEOUT_MS` and `TRACES_SAMPLE_RATE`.
 * Reports uncaught errors, unhandled promise rejections and HTTP 401, 403, 404 and 5xx responses, and traces page loads
 * and navigations. Any other `@bugtrack/react` init option is passed through.
 */
export function init(options = {}) {
  const {
    enabled,
    url,
    key,
    dsn,
    environment,
    ignore,
    timeoutMs: timeout,
    failedRequestStatusCodes = DEFAULT_FAILED_REQUEST_STATUS_CODES,
    ...rest
  } = options;

  if (!(enabled ?? envBool(readHostEnv('BUGTRACK_ENABLED'), false))) {
    return undefined;
  }

  const existingClient = BugTrack.getClient();
  if (existingClient) {
    return existingClient;
  }

  const defaultIntegrations = [
    BugTrack.browserTracingIntegration(),
    BugTrack.httpClientIntegration({ failedRequestStatusCodes }),
  ];
  const userIntegrations = rest.integrations;
  const integrations = Array.isArray(userIntegrations)
    ? [
        ...defaultIntegrations.filter(
          integration => !userIntegrations.some(userIntegration => userIntegration.name === integration.name),
        ),
        ...userIntegrations,
      ]
    : typeof userIntegrations === 'function'
      ? defaults => userIntegrations([...defaults, ...defaultIntegrations])
      : defaultIntegrations;

  const parsedSampleRate = Number.parseFloat(String(readHostEnv('BUGTRACK_TRACES_SAMPLE_RATE') ?? ''));

  const parsedTimeout = Number.parseInt(String(timeout ?? readHostEnv('BUGTRACK_TIMEOUT_MS') ?? ''), 10);
  timeoutMs = Number.isFinite(parsedTimeout) ? parsedTimeout : 3000;

  const ignoredMessages = (ignore || []).filter(entry => typeof entry === 'string');
  const ignoredClasses = (ignore || []).filter(entry => typeof entry === 'function');
  const userBeforeSend = rest.beforeSend;

  return BugTrack.init({
    ...rest,
    integrations,
    tracesSampleRate: rest.tracesSampleRate ?? (Number.isFinite(parsedSampleRate) ? parsedSampleRate : 1.0),
    dsn:
      dsn ||
      readHostEnv('BUGTRACK_DSN') ||
      dsnFromBugTrackUrlAndKey(url || readHostEnv('BUGTRACK_URL'), key || readHostEnv('BUGTRACK_KEY')),
    environment: environment || readHostEnv('BUGTRACK_ENVIRONMENT') || 'production',
    ignoreErrors: [...(rest.ignoreErrors || []), ...ignoredMessages],
    beforeSend(event, hint) {
      if (ignoredClasses.some(ErrorClass => hint?.originalException instanceof ErrorClass)) {
        return null;
      }
      return userBeforeSend ? userBeforeSend(event, hint) : event;
    },
  });
}

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in event handlers.
 */
export async function report(error, context = {}) {
  const { user, componentStack, ...extra } = context;

  BugTrack.withScope(scope => {
    const bugTrackUser = toUser(user);
    if (bugTrackUser) {
      scope.setUser(bugTrackUser);
    }
    if (componentStack) {
      scope.setContext('react', { componentStack });
    }
    if (Object.keys(extra).length) {
      scope.setExtras(extra);
    }
    BugTrack.captureException(error);
  });

  await BugTrack.flush(timeoutMs);
}

/**
 * Kept for 1.x compatibility. Uncaught errors and unhandled promise rejections are reported automatically after
 * `init()`.
 */
export function captureWindowErrors() {}

/**
 * Error boundary that reports React render crashes to BugTrack and shows `fallback` instead of the crashed tree.
 *
 * @example
 * <BugTrackErrorBoundary fallback={<p>Something went wrong.</p>}>
 *   <App />
 * </BugTrackErrorBoundary>
 */
export function BugTrackErrorBoundary({ children, fallback, getUser, onError }) {
  return createElement(
    BugTrack.ErrorBoundary,
    {
      fallback: typeof fallback === 'function' ? ({ error }) => fallback(error) : (fallback ?? null),
      beforeCapture: getUser
        ? scope => {
            const bugTrackUser = toUser(getUser());
            if (bugTrackUser) {
              scope.setUser(bugTrackUser);
            }
          }
        : undefined,
      onError: onError ? (error, componentStack) => onError(error, { componentStack }) : undefined,
    },
    children,
  );
}
