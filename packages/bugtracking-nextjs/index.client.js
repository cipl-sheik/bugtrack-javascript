import * as BugTrack from '@bugtrack/nextjs';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/nextjs';

export const VERSION = '1.0.2';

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

// Next.js only inlines `process.env.NEXT_PUBLIC_*` into browser code when the full name is written out.
function readEnv() {
  try {
    return {
      ENABLED: process.env.NEXT_PUBLIC_BUGTRACK_ENABLED,
      URL: process.env.NEXT_PUBLIC_BUGTRACK_URL,
      KEY: process.env.NEXT_PUBLIC_BUGTRACK_KEY,
      DSN: process.env.NEXT_PUBLIC_BUGTRACK_DSN,
      ENVIRONMENT: process.env.NEXT_PUBLIC_BUGTRACK_ENVIRONMENT,
      TIMEOUT_MS: process.env.NEXT_PUBLIC_BUGTRACK_TIMEOUT_MS,
      TRACES_SAMPLE_RATE: process.env.NEXT_PUBLIC_BUGTRACK_TRACES_SAMPLE_RATE,
      IGNORE_URLS: process.env.NEXT_PUBLIC_BUGTRACK_IGNORE_URLS,
    };
  } catch {
    return {};
  }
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
 * Starts BugTrack error reporting in the browser. Call it once in `instrumentation-client.ts`.
 *
 * Options fall back to `NEXT_PUBLIC_BUGTRACK_*` env vars, for `ENABLED`, `URL`, `KEY`, `DSN`, `ENVIRONMENT`,
 * `TIMEOUT_MS`, `TRACES_SAMPLE_RATE` and `IGNORE_URLS` (comma-separated).
 * Reports uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx responses, and traces
 * page loads and navigations. Any other `@bugtrack/nextjs` init option is passed through.
 */
export function init(options = {}) {
  const env = readEnv();
  const {
    enabled,
    url,
    key,
    dsn,
    environment,
    ignore,
    timeoutMs: timeout,
    failedRequestStatusCodes = DEFAULT_FAILED_REQUEST_STATUS_CODES,
    ignoreUrls = (env.IGNORE_URLS || '')
      .split(',')
      .map(entry => entry.trim())
      .filter(Boolean),
    ...rest
  } = options;

  if (!(enabled ?? envBool(env.ENABLED, false))) {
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

  const parsedSampleRate = Number.parseFloat(String(env.TRACES_SAMPLE_RATE ?? ''));

  const parsedTimeout = Number.parseInt(String(timeout ?? env.TIMEOUT_MS ?? ''), 10);
  timeoutMs = Number.isFinite(parsedTimeout) ? parsedTimeout : 3000;

  const ignoredMessages = (ignore || []).filter(entry => typeof entry === 'string');
  const ignoredClasses = (ignore || []).filter(entry => typeof entry === 'function');
  const userBeforeSend = rest.beforeSend;
  const resolvedEnvironment = environment || env.ENVIRONMENT;

  return BugTrack.init({
    ...rest,
    integrations,
    tracesSampleRate: rest.tracesSampleRate ?? (Number.isFinite(parsedSampleRate) ? parsedSampleRate : 1.0),
    dsn: dsn || env.DSN || dsnFromBugTrackUrlAndKey(url || env.URL, key || env.KEY),
    ...(resolvedEnvironment && { environment: resolvedEnvironment }),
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
 * Use it for errors you catch yourself, such as in event handlers or `error.tsx`.
 */
export async function report(error, context = {}) {
  const { user, ...extra } = context;

  BugTrack.withScope(scope => {
    const bugTrackUser = toUser(user);
    if (bugTrackUser) {
      scope.setUser(bugTrackUser);
    }
    if (Object.keys(extra).length) {
      scope.setExtras(extra);
    }
    BugTrack.captureException(error);
  });

  await BugTrack.flush(timeoutMs);
}
