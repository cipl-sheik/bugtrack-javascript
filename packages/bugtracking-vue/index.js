import * as BugTrack from '@bugtrack/vue';
import { dsnFromBugTrackUrlAndKey } from '@bugtrack/core';

export * from '@bugtrack/vue';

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
    for (const candidate of [`VUE_APP_${name}`, name]) {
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
 * Starts BugTrack error reporting. Call it once before `app.mount()`, or use the `BugTrack` plugin instead.
 *
 * Options fall back to env vars: `VITE_BUGTRACK_*` (Vite), `VUE_APP_BUGTRACK_*` (Vue CLI) or `BUGTRACK_*`, for
 * `ENABLED`, `URL`, `KEY`, `DSN`, `ENVIRONMENT`, `TIMEOUT_MS`, `TRACES_SAMPLE_RATE` and `IGNORE_URLS` (comma-separated).
 * Reports Vue component errors, uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx
 * responses, and traces page loads and navigations. Any other `@bugtrack/vue` init option is passed through.
 *
 * @example
 * const app = createApp(App);
 * init({ app, router });
 * app.use(router).mount('#app');
 */
export function init(options = {}) {
  const {
    enabled,
    url,
    key,
    dsn,
    environment,
    ignore,
    router,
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

  // Without an app, the Vue integration only warns. The `BugTrack` plugin adds it once it gets the app.
  const hasVueApp = Boolean(rest.app || rest.Vue);
  const userIntegrations = rest.integrations;
  const integrations = sdkDefaults => {
    const withPackageDefaults = [
      ...sdkDefaults.filter(integration => integration.name !== 'Dedupe' && (hasVueApp || integration.name !== 'Vue')),
      BugTrack.browserTracingIntegration(router ? { router } : {}),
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
 * Vue plugin that starts BugTrack and reports errors from your components. Install it right before `mount()` so
 * it picks up your router. Takes the same options as `init()`.
 *
 * @example
 * createApp(App).use(router).use(BugTrack).mount('#app');
 */
export const BugTrackPlugin = {
  install(app, options = {}) {
    // A Vue 2 constructor is a function, a Vue 3 app is an object.
    const vueTarget = typeof app === 'function' ? { Vue: app } : { app };
    const client = BugTrack.getClient();
    if (!client) {
      init({ router: app.config?.globalProperties?.$router, ...options, ...vueTarget });
      return;
    }
    if (!client.getIntegrationByName('Vue')) {
      client.addIntegration(BugTrack.vueIntegration(vueTarget));
    }
  },
};

export default BugTrackPlugin;

/**
 * Reports an error to BugTrack and waits until it is sent (or `timeoutMs` passes).
 * Use it for errors you catch yourself, such as in event handlers.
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
