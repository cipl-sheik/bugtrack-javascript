import { createElement } from 'react';
import * as BugTrack from '@bugtrack/react';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/react';

export const VERSION = '2.2.2';

const DEFAULT_FAILED_REQUEST_STATUS_CODES = [401, 403, 404, 422, [500, 599]];

// A 401 from these is the normal "not logged in" or "wrong password" answer, not a bug.
const EXPECTED_UNAUTHORIZED_PATHS = /\/auth\/(me|login)\/?$/;

function requestPath(url) {
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return String(url || '');
  }
}

// Runs before `Dedupe`: otherwise a dropped 401 would still count as the "previous event", and Dedupe would then drop
// the next real 401 from a different URL, because all HTTP errors with the same status share a message and stack.
function httpErrorFilterIntegration(ignoreUrls) {
  return {
    name: 'BugTrackHttpErrorFilter',
    processEvent(event) {
      const url = event.request?.url;
      const status = event.contexts?.response?.status_code;
      if (!url || status === undefined) {
        return event;
      }
      const path = requestPath(url);
      if (status === 401 && EXPECTED_UNAUTHORIZED_PATHS.test(path)) {
        return null;
      }
      if (ignoreUrls.some(pattern => (typeof pattern === 'string' ? url.includes(pattern) : pattern.test(url)))) {
        return null;
      }
      event.fingerprint ??= ['http-client-error', String(status), event.request.method || 'GET', path];
      return event;
    },
  };
}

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
 * or `BUGTRACK_*`, for `ENABLED`, `URL`, `KEY`, `DSN`, `ENVIRONMENT`, `TIMEOUT_MS`, `TRACES_SAMPLE_RATE` and
 * `IGNORE_URLS` (comma-separated).
 * Reports uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx responses, and traces
 * page loads and navigations. Any other `@bugtrack/react` init option is passed through.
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
    ignoreUrls = (readHostEnv('BUGTRACK_IGNORE_URLS') || '')
      .split(',')
      .map(entry => entry.trim())
      .filter(Boolean),
    ...rest
  } = options;

  if (!(enabled ?? envBool(readHostEnv('BUGTRACK_ENABLED'), false))) {
    return undefined;
  }

  const existingClient = BugTrack.getClient();
  if (existingClient) {
    return existingClient;
  }

  const userIntegrations = rest.integrations;
  const integrations = sdkDefaults => {
    const withPackageDefaults = [
      ...sdkDefaults.filter(integration => integration.name !== 'Dedupe'),
      BugTrack.browserTracingIntegration(),
      BugTrack.httpClientIntegration({ failedRequestStatusCodes }),
      httpErrorFilterIntegration(ignoreUrls),
      BugTrack.dedupeIntegration(),
    ];
    if (typeof userIntegrations === 'function') {
      return userIntegrations(withPackageDefaults);
    }
    if (Array.isArray(userIntegrations)) {
      return [
        ...withPackageDefaults.filter(
          integration => !userIntegrations.some(userIntegration => userIntegration.name === integration.name),
        ),
        ...userIntegrations,
      ];
    }
    return withPackageDefaults;
  };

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
