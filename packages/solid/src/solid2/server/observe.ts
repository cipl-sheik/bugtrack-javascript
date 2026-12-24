import {
  CODE_FUNCTION_NAME,
  HTTP_REQUEST_METHOD,
  HTTP_ROUTE,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  URL_PATH_PARAMETER_KEY_BASE,
} from '@bugtrack/conventions/attributes';
import { FUNCTION, HTTP_SERVER } from '@bugtrack/conventions/op';
import {
  _INTERNAL_performanceTimeToSeconds as performanceTimeToSeconds,
  defineIntegration,
  getActiveSpan,
  getDefaultIsolationScope,
  getIsolationScope,
  getRootSpan,
  SPAN_STATUS_ERROR,
  spanToJSON,
  // The rule counts all of `@bugtrack/solid` as browser code, but this module only runs on the server.
  // oxlint-disable-next-line sdk/no-unguarded-span-apis
  startInactiveSpan,
  updateSpanName,
} from '@bugtrack/core';
import type { InvocationEvent, RenderEvent } from '@solidjs/web';
import { OBSERVE } from 'solid-js';

const INTEGRATION_NAME = 'SolidServerObserve';

/** A span for a server function execution, under the span of the request or render that ran it. */
function recordInvocationSpan({ id, at, durationMs, outcome }: InvocationEvent): void {
  // Record times are `performance.now()` values. Without a usable time origin, the span cannot be placed.
  const startTime = performanceTimeToSeconds(at);
  const endTime = performanceTimeToSeconds(at + durationMs, at);
  if (startTime === undefined || endTime === undefined) {
    return;
  }

  const span = startInactiveSpan({
    name: id,
    startTime,
    onlyIfParent: true,
    attributes: {
      [BUGTRACK_OP]: FUNCTION,
      [BUGTRACK_ORIGIN]: 'auto.function.solid.server_function',
      [CODE_FUNCTION_NAME]: id,
    },
  });
  if (outcome === 'error') {
    span.setStatus({ code: SPAN_STATUS_ERROR, message: 'internal_error' });
  }
  span.end(endTime);
}

/**
 * Names the `http.server` span after the route the router declared for the render, e.g. `GET /user/:id`, unless it
 * is named after a route already (by `withBugTrackRouterRouting`).
 */
function nameRequestAfterRenderRoute({ route }: RenderEvent): void {
  const activeSpan = getActiveSpan();
  // Without a matching route, the router reports the raw path as `name` and no `params`.
  if (!route?.name || !route.params || !activeSpan) {
    return;
  }

  const rootSpan = getRootSpan(activeSpan);
  const { attributes } = spanToJSON(rootSpan);
  if (
    attributes?.[BUGTRACK_OP] !== HTTP_SERVER ||
    attributes[BUGTRACK_SEGMENT_NAME_SOURCE] === 'route' ||
    !rootSpan.isRecording()
  ) {
    return;
  }

  const method = attributes[HTTP_REQUEST_METHOD];
  const name = `${typeof method === 'string' ? method : 'GET'} ${route.name}`;
  updateSpanName(rootSpan, name);
  rootSpan.setAttributes({
    [HTTP_ROUTE]: route.name,
    [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
  });
  for (const [key, value] of Object.entries(route.params ?? {})) {
    if (typeof value === 'string') {
      rootSpan.setAttribute(`${URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
    }
  }

  // Outside a request, the isolation scope is shared by the whole process.
  const isolationScope = getIsolationScope();
  if (isolationScope !== getDefaultIsolationScope()) {
    isolationScope.setTransactionName(name);
  }
}

/**
 * Traces Solid server function executions and names request spans after the rendered route, with any router. Only
 * works with Solid's observe and dev builds.
 */
export const solidServerObserveIntegration = defineIntegration(() => {
  return {
    name: INTEGRATION_NAME,
    setup() {
      // Solid keeps one entry per listener function, so a client set up per request on Workers adds no duplicates.
      OBSERVE?.records.subscribe('invocation', recordInvocationSpan);
      OBSERVE?.records.subscribe('render', nameRequestAfterRenderRoute);
    },
  };
});
