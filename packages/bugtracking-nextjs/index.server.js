import * as BugTrack from '@bugtrack/nextjs';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/nextjs';

export const VERSION = '1.0.2';

let timeoutMs = 3000;

// Full names written out, because the edge runtime only gets the env vars that Next.js finds in the code.
function readEnv() {
  try {
    return {
      ENABLED: process.env.BUGTRACK_ENABLED || process.env.NEXT_PUBLIC_BUGTRACK_ENABLED,
      URL: process.env.BUGTRACK_URL || process.env.NEXT_PUBLIC_BUGTRACK_URL,
      KEY: process.env.BUGTRACK_KEY || process.env.NEXT_PUBLIC_BUGTRACK_KEY,
      DSN: process.env.BUGTRACK_DSN || process.env.NEXT_PUBLIC_BUGTRACK_DSN,
      ENVIRONMENT: process.env.BUGTRACK_ENVIRONMENT || process.env.NEXT_PUBLIC_BUGTRACK_ENVIRONMENT,
      TIMEOUT_MS: process.env.BUGTRACK_TIMEOUT_MS || process.env.NEXT_PUBLIC_BUGTRACK_TIMEOUT_MS,
      TRACES_SAMPLE_RATE:
        process.env.BUGTRACK_TRACES_SAMPLE_RATE || process.env.NEXT_PUBLIC_BUGTRACK_TRACES_SAMPLE_RATE,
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
 * Starts BugTrack error reporting on the server and in the edge runtime. Call it once in `register()` of
 * `instrumentation.ts`.
 *
 * Options fall back to `BUGTRACK_*` env vars, then to `NEXT_PUBLIC_BUGTRACK_*`, for `ENABLED`, `URL`, `KEY`, `DSN`,
 * `ENVIRONMENT`, `TIMEOUT_MS` and `TRACES_SAMPLE_RATE`. Any other `@bugtrack/nextjs` init option is passed through.
 */
export function init(options = {}) {
  const env = readEnv();
  const { enabled, url, key, dsn, environment, ignore, timeoutMs: timeout, ...rest } = options;

  if (!(enabled ?? envBool(env.ENABLED, false))) {
    return undefined;
  }

  const existingClient = BugTrack.getClient();
  if (existingClient) {
    return existingClient;
  }

  const parsedSampleRate = Number.parseFloat(String(env.TRACES_SAMPLE_RATE ?? ''));

  const parsedTimeout = Number.parseInt(String(timeout ?? env.TIMEOUT_MS ?? ''), 10);
  timeoutMs = Number.isFinite(parsedTimeout) ? parsedTimeout : 3000;

  const ignoredMessages = (ignore || []).filter(entry => typeof entry === 'string');
  const ignoredClasses = (ignore || []).filter(entry => typeof entry === 'function');
  const userBeforeSend = rest.beforeSend;
  const resolvedEnvironment = environment || env.ENVIRONMENT;

  return BugTrack.init({
    // The injection hook resolves `@bugtrack/server-runtime-injection` from the app root, where this package's
    // bundled copy can't be found. It would only warn on every server start.
    enableRuntimeChannelInjection: false,
    ...rest,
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
 * Use it for errors you catch yourself, such as in route handlers and server actions.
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
