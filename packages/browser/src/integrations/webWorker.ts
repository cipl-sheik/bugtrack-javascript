import type { DebugImage, Integration, IntegrationFn } from '@bugtrack/core';
import {
  addNonEnumerableProperty,
  captureEvent,
  debug,
  defineIntegration,
  getClient,
  getFetchErrorStack,
  getFetchErrorUrlHost,
  isError,
  isPlainObject,
  isPrimitive,
  normalize,
  setFetchErrorStack,
  setFetchErrorUrlHost,
} from '@bugtrack/core';
import { DEBUG_BUILD } from '../debug-build';
import { eventFromUnknownInput, extractMessage, extractType } from '../eventbuilder';
import { ignoreNextOnErrorMatching, WINDOW } from '../helpers';
import {
  _enhanceEventWithInitialFrame,
  _eventFromRejectionWithPrimitive,
  _getUnhandledRejectionError,
} from './globalhandlers';

export const INTEGRATION_NAME = 'WebWorker' as const;

const MAX_FORWARDED_ERRORS = 20;

interface WebWorkerMessage {
  _bugtrackMessage: boolean;
  _bugtrackDebugIds?: Record<string, string>;
  _bugtrackModuleMetadata?: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  _bugtrackWorkerError?: SerializedWorkerError;
  _bugtrackWasmImages?: Array<DebugImage>;
}

type WorkerErrorKind = 'error' | 'unhandledrejection';

interface SerializedWorkerError {
  reason: unknown;
  filename?: string;
  /** Absent on workers registered by an SDK version that only forwarded rejections. */
  kind?: WorkerErrorKind;
  /** Structured clone resets any name outside the built-in set to `Error`. */
  name?: string;
  /** The `ErrorEvent` message, matched against the copy that bubbles to `window.onerror`. */
  message?: string;
  /** Script the error was thrown in, which can differ from the worker script. */
  url?: string;
  lineno?: number;
  colno?: number;
  /** Set when `reason` is a plain `{ message, stack }` copy of an error that did not clone. */
  plainError?: boolean;
  /** Call-site stack of a fetch error without a stack. Structured clone drops it from `reason`. */
  fetchStack?: string;
  /** Host of a failed fetch with `enhanceFetchErrorMessages: 'report-only'`. Structured clone drops it from `reason`. */
  fetchUrlHost?: string;
}

interface WebWorkerIntegrationOptions {
  worker: Worker | Array<Worker>;
}

interface WebWorkerIntegration extends Integration {
  addWorker: (worker: Worker) => void;
}

/**
 * Use this integration to set up BugTrack with web workers.
 *
 * IMPORTANT: This integration must be added **before** you start listening to
 * any messages from the worker. Otherwise, your message handlers will receive
 * messages from the BugTrack SDK which you need to ignore.
 *
 * This integration only has an effect, if you call `BugTrack.registerWebWorker(self)`
 * from within the worker(s) you're adding to the integration.
 *
 * Given that you want to initialize the SDK as early as possible, you most likely
 * want to add this integration **after** initializing the SDK:
 *
 * @example:
 * ```ts filename={main.js}
 * import * as BugTrack from '@bugtrack/<your-sdk>';
 *
 * // some time earlier:
 * BugTrack.init(...)
 *
 * // 1. Initialize the worker
 * const worker = new Worker(new URL('./worker.ts', import.meta.url));
 *
 * // 2. Add the integration
 * const webWorkerIntegration = BugTrack.webWorkerIntegration({ worker });
 * BugTrack.addIntegration(webWorkerIntegration);
 *
 * // 3. Register message listeners on the worker
 * worker.addEventListener('message', event => {
 *  // ...
 * });
 * ```
 *
 * If you initialize multiple workers at the same time, you can also pass an array of workers
 * to the integration:
 *
 * ```ts filename={main.js}
 * const webWorkerIntegration = BugTrack.webWorkerIntegration({ worker: [worker1, worker2] });
 * BugTrack.addIntegration(webWorkerIntegration);
 * ```
 *
 * If you have any additional workers that you initialize at a later point,
 * you can add them to the integration as follows:
 *
 * ```ts filename={main.js}
 * const webWorkerIntegration = BugTrack.webWorkerIntegration({ worker: worker1 });
 * BugTrack.addIntegration(webWorkerIntegration);
 *
 * // sometime later:
 * webWorkerIntegration.addWorker(worker2);
 * ```
 *
 * Of course, you can also directly add the integration in BugTrack.init:
 * ```ts filename={main.js}
 * import * as BugTrack from '@bugtrack/<your-sdk>';
 *
 * // 1. Initialize the worker
 * const worker = new Worker(new URL('./worker.ts', import.meta.url));
 *
 * // 2. Initialize the SDK
 * BugTrack.init({
 *  integrations: [BugTrack.webWorkerIntegration({ worker })]
 * });
 *
 * // 3. Register message listeners on the worker
 * worker.addEventListener('message', event => {
 *  // ...
 * });
 * ```
 *
 * @param options {WebWorkerIntegrationOptions} Integration options:
 *   - `worker`: The worker instance.
 */
export const webWorkerIntegration = defineIntegration(({ worker }: WebWorkerIntegrationOptions) => ({
  name: INTEGRATION_NAME,
  setupOnce: () => {
    (Array.isArray(worker) ? worker : [worker]).forEach(w => listenForBugTrackMessages(w));
  },
  addWorker: (worker: Worker) => listenForBugTrackMessages(worker),
})) as IntegrationFn<WebWorkerIntegration>;

function listenForBugTrackMessages(worker: Worker): void {
  // Forwarded errors whose message-only copy has yet to bubble to the page.
  const forwardedErrors: Array<Pick<SerializedWorkerError, 'message' | 'url' | 'lineno' | 'colno'>> = [];

  // The bubbled copy fires `error` on the worker object and then `window.onerror` in the same task, after the
  // forward arrived. Skipping only copies of errors we actually received means a missing forward can at worst
  // cause a duplicate, never a lost error.
  worker.addEventListener('error', ({ message, filename, lineno, colno }) => {
    const index = forwardedErrors.findIndex(
      e => e.message === message && e.url === filename && e.lineno === lineno && e.colno === colno,
    );
    if (index !== -1) {
      // Earlier entries were cancelled inside the worker and will never bubble.
      forwardedErrors.splice(0, index + 1);
      ignoreNextOnErrorMatching({ msg: message, url: filename, line: lineno, column: colno });
    }
  });

  worker.addEventListener('message', event => {
    if (isBugTrackMessage(event.data)) {
      event.stopImmediatePropagation(); // other listeners should not receive this message

      // Handle debug IDs
      if (event.data._bugtrackDebugIds) {
        DEBUG_BUILD && debug.log('BugTrack debugId web worker message received', event.data);
        WINDOW._bugtrackDebugIds = {
          ...event.data._bugtrackDebugIds,
          // debugIds of the main thread have precedence over the worker's in case of a collision.
          ...WINDOW._bugtrackDebugIds,
        };
      }

      // Handle module metadata
      if (event.data._bugtrackModuleMetadata) {
        DEBUG_BUILD && debug.log('BugTrack module metadata web worker message received', event.data);
        // Merge worker's raw metadata into the global object
        // It will be parsed lazily when needed by getMetadataForUrl
        WINDOW._bugtrackModuleMetadata = {
          ...event.data._bugtrackModuleMetadata,
          // Module metadata of the main thread have precedence over the worker's in case of a collision.
          ...WINDOW._bugtrackModuleMetadata,
        };
      }

      // Handle WASM images from worker
      if (event.data._bugtrackWasmImages) {
        DEBUG_BUILD && debug.log('BugTrack WASM images web worker message received', event.data);
        const existingImages =
          (WINDOW as typeof WINDOW & { _bugtrackWasmImages?: Array<DebugImage> })._bugtrackWasmImages || [];
        const newImages = event.data._bugtrackWasmImages.filter(
          (newImg: unknown) =>
            isPlainObject(newImg) &&
            typeof newImg.code_file === 'string' &&
            !existingImages.some(existing => existing.code_file === newImg.code_file),
        );
        (WINDOW as typeof WINDOW & { _bugtrackWasmImages?: Array<DebugImage> })._bugtrackWasmImages = [
          ...existingImages,
          ...newImages,
        ];
      }

      // Handle errors and unhandled rejections forwarded from worker
      if (event.data._bugtrackWorkerError) {
        DEBUG_BUILD && debug.log('BugTrack worker error message received', event.data._bugtrackWorkerError);
        const { kind, message, url, lineno, colno } = event.data._bugtrackWorkerError;
        if (kind === 'error') {
          // Bounded because a worker that cancels its own errors never bubbles them.
          if (forwardedErrors.push({ message, url, lineno, colno }) > MAX_FORWARDED_ERRORS) {
            forwardedErrors.shift();
          }
        }
        handleForwardedWorkerError(event.data._bugtrackWorkerError);
      }
    }
  });
}

function handleForwardedWorkerError(workerError: SerializedWorkerError): void {
  const { reason, kind, name, filename, url, lineno, colno, plainError, fetchStack, fetchUrlHost } = workerError;
  // Older workers only ever forwarded rejections and send no `kind`.
  const isUnhandledRejection = kind !== 'error';

  const error = plainError && isPlainObject(reason) ? errorFromPlain(reason) : reason;

  if (name && isError(error) && error.name !== name) {
    addNonEnumerableProperty(error, 'name', name);
  }

  if (fetchStack && isError(error)) {
    setFetchErrorStack(error, fetchStack);
  }

  // A plain copy's message already includes the host
  if (fetchUrlHost && !plainError && isError(error)) {
    setFetchErrorUrlHost(error, fetchUrlHost);
  }

  const client = getClient();
  if (!client) {
    return;
  }

  const { stackParser, attachStacktrace } = client.getOptions();

  // Follow same pattern as globalHandlers for each source.
  // A thrown primitive is not a rejection, so the rejection-specific wording must not apply to it.
  const event =
    isUnhandledRejection && isPrimitive(error)
      ? _eventFromRejectionWithPrimitive(error)
      : eventFromUnknownInput(stackParser, error, undefined, attachStacktrace, isUnhandledRejection);

  if (!isUnhandledRejection) {
    // An ErrorEvent reports an unknown script as an empty string.
    _enhanceEventWithInitialFrame(event, url || filename, lineno, colno);
  }

  event.level = 'error';

  // Add worker-specific context
  if (filename) {
    event.contexts = {
      ...event.contexts,
      worker: {
        filename,
      },
    };
  }

  captureEvent(event, {
    originalException: error,
    mechanism: {
      handled: false,
      type: isUnhandledRejection ? 'auto.browser.web_worker.onunhandledrejection' : 'auto.browser.web_worker.onerror',
    },
  });

  DEBUG_BUILD && debug.log(`Captured worker ${isUnhandledRejection ? 'unhandled rejection' : 'error'}`, error);
}

/**
 * Minimal interface for DedicatedWorkerGlobalScope, only requiring the postMessage method.
 * (which is the only thing we need from the worker's global object)
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/DedicatedWorkerGlobalScope
 *
 * We can't use the actual type because it breaks everyone who doesn't have {"lib": ["WebWorker"]}
 * but uses {"skipLibCheck": true} in their tsconfig.json.
 */
interface MinimalDedicatedWorkerGlobalScope {
  postMessage: (message: unknown) => void;
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  location?: { href?: string };
}

interface RegisterWebWorkerOptions {
  self: MinimalDedicatedWorkerGlobalScope & {
    _bugtrackDebugIds?: Record<string, string>;
    _bugtrackModuleMetadata?: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
}

/**
 * Use this function to register the worker with the BugTrack SDK.
 *
 * This function will:
 * - Send debug IDs to the parent thread
 * - Send module metadata to the parent thread (for thirdPartyErrorFilterIntegration)
 * - Set up handlers for uncaught errors and unhandled rejections in the worker
 * - Forward both to the parent thread for capture
 *
 * Note: uncaught errors do bubble to the parent, but the propagated `ErrorEvent` carries
 * no `error` object, so globalHandlers can only build an event from the message string.
 * Forwarding them here preserves the real stack, which matters most for wasm frames.
 *
 * @example
 * ```ts filename={worker.js}
 * import * as BugTrack from '@bugtrack/<your-sdk>';
 *
 * // Do this as early as possible in your worker.
 * BugTrack.registerWebWorker({ self });
 *
 * // continue setting up your worker
 * self.postMessage(...)
 * ```
 * @param options {RegisterWebWorkerOptions} Integration options:
 *   - `self`: The worker instance you're calling this function from (self).
 */
export function registerWebWorker({ self }: RegisterWebWorkerOptions): void {
  // Mirrors globalHandlersIntegration. The worker has no client of its own, so without this
  // V8's default of 10 truncates stacks before this code forwards them.
  Error.stackTraceLimit = 50;

  // Send debug IDs and raw module metadata to parent thread
  // The metadata will be parsed lazily on the main thread when needed
  self.postMessage({
    _bugtrackMessage: true,
    _bugtrackDebugIds: self._bugtrackDebugIds ?? undefined,
    _bugtrackModuleMetadata: self._bugtrackModuleMetadata ?? undefined,
  });

  const forward = (serializedError: Omit<SerializedWorkerError, 'filename' | 'name'>): void => {
    const { reason } = serializedError;

    DEBUG_BUILD && debug.log(`[BugTrack Worker] Forwarding ${serializedError.kind} to parent`, serializedError);

    postSerializedWorkerError(self, {
      ...serializedError,
      filename: self.location?.href,
      name: isError(reason) ? extractType(reason) : undefined,
      fetchStack: isError(reason) ? getFetchErrorStack(reason) : undefined,
      fetchUrlHost: getFetchErrorUrlHost(reason),
    });
  };

  // Uncaught errors bubble to the parent, but the propagated ErrorEvent
  // carries no error object. Forwarding the object keeps the real stack.
  self.addEventListener('error', (event: unknown) => {
    const { error, message, filename, lineno, colno } = event as {
      error?: unknown;
      message?: string;
      filename?: string;
      lineno?: number;
      colno?: number;
    };

    forward({ kind: 'error', reason: error ?? message, message, url: filename, lineno, colno });
  });

  // Unhandled rejections do not bubble to the parent thread at all.
  self.addEventListener('unhandledrejection', (event: unknown) => {
    forward({ kind: 'unhandledrejection', reason: _getUnhandledRejectionError(event) });
  });

  DEBUG_BUILD && debug.log('[BugTrack Worker] Registered worker with error and unhandled rejection handling');
}

/**
 * `postMessage` structured-clones the reason. A `DataCloneError` must never
 * escape the worker's own error handler, so the forward is retried with
 * plain data that clones in every browser, including ones that cannot clone
 * `Error` at all.
 */
function postSerializedWorkerError(
  self: MinimalDedicatedWorkerGlobalScope,
  serializedError: SerializedWorkerError,
): void {
  try {
    self.postMessage({
      _bugtrackMessage: true,
      _bugtrackWorkerError: serializedError,
    });
    return;
  } catch {
    // Not cloneable, fall through and send plain data instead.
  }

  const { reason } = serializedError;
  const plainError = isError(reason);
  const plainReason = plainError ? { message: extractMessage(reason), stack: reason.stack } : normalize(reason);

  try {
    self.postMessage({
      _bugtrackMessage: true,
      _bugtrackWorkerError: { ...serializedError, reason: plainReason, plainError },
    });
  } catch {
    // Dropping the forward is better than throwing out of the worker's error handler.
  }
}

function errorFromPlain(plain: Record<string, unknown>): Error {
  const error = new Error(String(plain.message));
  error.stack = typeof plain.stack === 'string' ? plain.stack : undefined;
  return error;
}

function isBugTrackMessage(eventData: unknown): eventData is WebWorkerMessage {
  if (!isPlainObject(eventData) || eventData._bugtrackMessage !== true) {
    return false;
  }

  // Must have at least one of: debug IDs, module metadata, worker error, or WASM images
  const hasDebugIds = '_bugtrackDebugIds' in eventData;
  const hasModuleMetadata = '_bugtrackModuleMetadata' in eventData;
  const hasWorkerError = '_bugtrackWorkerError' in eventData;
  const hasWasmImages = '_bugtrackWasmImages' in eventData;

  if (!hasDebugIds && !hasModuleMetadata && !hasWorkerError && !hasWasmImages) {
    return false;
  }

  // Validate debug IDs if present
  if (hasDebugIds && !(isPlainObject(eventData._bugtrackDebugIds) || eventData._bugtrackDebugIds === undefined)) {
    return false;
  }

  // Validate module metadata if present
  if (
    hasModuleMetadata &&
    !(isPlainObject(eventData._bugtrackModuleMetadata) || eventData._bugtrackModuleMetadata === undefined)
  ) {
    return false;
  }

  // Validate worker error if present
  if (hasWorkerError && !isPlainObject(eventData._bugtrackWorkerError)) {
    return false;
  }

  // Validate WASM images if present
  if (
    hasWasmImages &&
    (!Array.isArray(eventData._bugtrackWasmImages) ||
      !eventData._bugtrackWasmImages.every(
        (img: unknown) => isPlainObject(img) && typeof (img as { code_file?: unknown }).code_file === 'string',
      ))
  ) {
    return false;
  }

  return true;
}
