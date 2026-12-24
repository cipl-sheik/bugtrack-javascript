'use strict';

const sdk = require('@bugtrack/node');
const { dsnFromBugTrackUrlAndKey } = require('@bugtrack/core');

const VERSION = '1.1.0';

const DEFAULTS = {
  enabled: false,
  url: '',
  key: '',
  dsn: '',
  environment: process.env.NODE_ENV || 'production',
  ignore: [],
  connectTimeoutMs: 2000,
  timeoutMs: 3000,
  rootPath: process.cwd(),
};

let state = { ...DEFAULTS };
let sdkReady = false;

function envBool(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function envInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function resolveDsn(options) {
  if (options.dsn) {
    return String(options.dsn);
  }
  if (process.env.BUGTRACK_DSN) {
    return process.env.BUGTRACK_DSN;
  }
  const url = options.url || process.env.BUGTRACK_URL || '';
  const key = options.key || process.env.BUGTRACK_KEY || process.env.BUG_TRCAK_KEY || '';
  return dsnFromBugTrackUrlAndKey(url, key) || '';
}

function init(options = {}) {
  const dsn = resolveDsn(options);
  const enabledDefault =
    options.enabled !== undefined
      ? Boolean(options.enabled)
      : envBool(process.env.BUGTRACK_ENABLED, Boolean(options.dsn || process.env.BUGTRACK_DSN));

  state = {
    ...DEFAULTS,
    enabled: enabledDefault,
    url: process.env.BUGTRACK_URL || DEFAULTS.url,
    key: process.env.BUGTRACK_KEY || process.env.BUG_TRCAK_KEY || DEFAULTS.key,
    dsn,
    environment: process.env.BUGTRACK_ENVIRONMENT || process.env.NODE_ENV || DEFAULTS.environment,
    connectTimeoutMs: envInt(process.env.BUGTRACK_CONNECT_TIMEOUT_MS, DEFAULTS.connectTimeoutMs),
    timeoutMs: envInt(process.env.BUGTRACK_TIMEOUT_MS, DEFAULTS.timeoutMs),
    ...options,
    dsn: options.dsn || dsn,
    ignore: Array.isArray(options.ignore) ? options.ignore : DEFAULTS.ignore,
  };

  if (state.enabled && state.dsn) {
    sdk.init({
      dsn: state.dsn,
      environment: state.environment,
    });
    sdkReady = true;
  }

  return getConfig();
}

function getConfig() {
  return { ...state, ignore: [...state.ignore] };
}

function setConfig(patch = {}) {
  state = {
    ...state,
    ...patch,
    ignore: Array.isArray(patch.ignore) ? patch.ignore : state.ignore,
  };
  return getConfig();
}

function isIgnored(error) {
  if (!(error instanceof Error)) {
    return false;
  }
  for (const ignored of state.ignore) {
    if (typeof ignored === 'function' && error instanceof ignored) {
      return true;
    }
    if (typeof ignored === 'string' && error.name === ignored) {
      return true;
    }
  }
  const status = error.status || error.statusCode;
  return typeof status === 'number' && status < 500;
}

async function report(error, context = {}) {
  if (!state.enabled || !sdkReady || isIgnored(error)) {
    return;
  }

  const err = error instanceof Error ? error : new Error(typeof error === 'string' ? error : JSON.stringify(error));

  sdk.withScope(scope => {
    if (context.user) {
      scope.setUser(context.user);
    }
    if (context.req) {
      scope.setSDKProcessingMetadata({ request: context.req });
    }
    sdk.captureException(err);
  });

  await sdk.flush(state.timeoutMs);
}

function errorHandler(options = {}) {
  return function bugtrackErrorHandler(err, req, res, next) {
    const user = typeof options.getUser === 'function' ? options.getUser(req) : req.user || null;
    Promise.resolve(report(err, { req, user })).catch(() => {});
    next(err);
  };
}

function requestHandler() {
  return function bugtrackRequestHandler(req, res, next) {
    req.bugtrack = {
      report(error, extra = {}) {
        return report(error, { req, user: req.user || null, ...extra });
      },
    };
    next();
  };
}

function captureProcessErrors() {
  if (sdkReady) {
    return;
  }

  process.on('uncaughtException', error => {
    Promise.resolve(report(error)).catch(() => {});
  });

  process.on('unhandledRejection', reason => {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    Promise.resolve(report(error)).catch(() => {});
  });
}

module.exports = {
  ...sdk,
  init,
  getConfig,
  setConfig,
  report,
  errorHandler,
  requestHandler,
  captureProcessErrors,
  VERSION,
};
