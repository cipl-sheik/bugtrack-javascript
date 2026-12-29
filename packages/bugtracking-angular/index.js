import * as ng from '@angular/core';
import { Router } from '@angular/router';
import * as BugTrack from '@bugtrack/angular';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/angular';

export const VERSION = '1.0.1';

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

// Angular has no env vars at run time. These only exist with a builder that adds them, such as `@ngx-env/builder`.
function readHostEnv(name) {
  try {
    const env = import.meta.env;
    if (env) {
      for (const candidate of [`NG_APP_${name}`, name]) {
        if (env[candidate] != null && env[candidate] !== '') {
          return env[candidate];
        }
      }
    }
  } catch {
    // `import.meta.env` only exists with such a builder.
  }

  if (typeof process !== 'undefined' && process.env) {
    for (const candidate of [`NG_APP_${name}`, name]) {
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
 * Starts BugTrack error reporting. Call it once in `main.ts`, before `bootstrapApplication()` or
 * `bootstrapModule()`, and add `provideBugTrack()` to your app's providers.
 *
 * Reports uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx responses, and traces
 * page loads and navigations. `environment` defaults to `development` in dev builds and `production` otherwise.
 * Any other `@bugtrack/angular` init option is passed through.
 *
 * @example
 * init({ enabled: true, url: 'https://appradar.colanapps.in/api/v1/ingest', key: 'btk_...' });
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
    environment: environment || readHostEnv('BUGTRACK_ENVIRONMENT') || (ng.isDevMode() ? 'development' : 'production'),
    ignoreErrors: [...(rest.ignoreErrors || []), ...ignoredMessages],
    beforeSend(event, hint) {
      if (ignoredClasses.some(ErrorClass => hint?.originalException instanceof ErrorClass)) {
        return null;
      }
      return userBeforeSend ? userBeforeSend(event, hint) : event;
    },
  });
}

function startRouteTracing() {
  if (ng.inject(Router, { optional: true })) {
    ng.inject(BugTrack.TraceService);
  }
}

/**
 * Angular providers that report errors from your components and services to BugTrack and name navigation spans
 * after your routes. Add them to `providers` in `app.config.ts`, `bootstrapApplication()` or your root `NgModule`.
 *
 * @example
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideRouter(routes), provideHttpClient(), provideBugTrack()],
 * };
 */
export function provideBugTrack(options = {}) {
  const { traceRoutes = true, ...errorHandlerOptions } = options;
  const providers = [{ provide: ng.ErrorHandler, useValue: BugTrack.createErrorHandler(errorHandlerOptions) }];
  if (traceRoutes) {
    providers.push(
      typeof ng.provideAppInitializer === 'function'
        ? ng.provideAppInitializer(startRouteTracing)
        : {
            provide: ng.APP_INITIALIZER,
            multi: true,
            useFactory: () => {
              startRouteTracing();
              return () => {};
            },
          },
    );
  }
  return providers;
}

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in `catchError`.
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
