import {
  addNonEnumerableProperty,
  FUNCTION_SPAN_NAME_FALLBACK,
  getClient,
  hasSpanStreamingEnabled,
  startSpan,
} from '@bugtrack/core';
import { flushIfServerless } from '@bugtrack/core/server';
import {
  CODE_FUNCTION_NAME,
  HTTP_REQUEST_METHOD,
  HTTP_ROUTE,
  BUGTRACK_DESCRIPTION,
  BUGTRACK_OP,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { FUNCTION } from '@bugtrack/conventions/op';
import type { RequestEvent } from '@sveltejs/kit';
import { sendErrorToBugTrack } from './utils';

type PatchedServerRouteEvent = RequestEvent & { __bugtrack_wrapped__?: boolean };

/**
 * Wraps a server route handler for API or server routes registered in `+server.(js|js)` files.
 *
 * This function will automatically capture any errors that occur during the execution of the route handler
 * and it will start a span for the duration of your route handler.
 *
 * @example
 * ```js
 * import { wrapServerRouteWithBugTrack } from '@bugtrack/sveltekit';
 *
 * const get = async event => {
 *   return new Response(JSON.stringify({ message: 'hello world' }));
 * }
 *
 * export const GET = wrapServerRouteWithBugTrack(get);
 * ```
 *
 * @param originalRouteHandler your server route handler
 * @param httpMethod the HTTP method of your route handler
 *
 * @returns a wrapped version of your server route handler
 */
export function wrapServerRouteWithBugTrack<T extends RequestEvent>(
  originalRouteHandler: (request: T) => Promise<Response>,
): (requestEvent: T) => Promise<Response> {
  return new Proxy(originalRouteHandler, {
    apply: async (wrappingTarget, thisArg, args) => {
      const event = args[0] as PatchedServerRouteEvent;

      if (event.__bugtrack_wrapped__) {
        return wrappingTarget.apply(thisArg, args);
      }

      const routeId = event.route?.id ?? undefined;
      const httpMethod = event.request.method;
      const methodAndRoute = `${httpMethod} ${routeId || 'Server Route'}`;

      addNonEnumerableProperty(event, '__bugtrack_wrapped__', true);

      const client = getClient();
      const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);

      try {
        return await startSpan(
          {
            // With span streaming, span names have to be low cardinality, so we use the handler's
            // function name, which for `+server.js` routes is the HTTP method it is exported as.
            name: hasSpanStreaming ? httpMethod || FUNCTION_SPAN_NAME_FALLBACK : methodAndRoute,
            attributes: {
              [BUGTRACK_OP]: FUNCTION,
              [CODE_FUNCTION_NAME]: httpMethod,
              [BUGTRACK_ORIGIN]: 'auto.function.sveltekit',
              [HTTP_REQUEST_METHOD]: httpMethod,
              [HTTP_ROUTE]: routeId,
              // Relay infers the description from `code.function.name`, which would drop the route.
              ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: methodAndRoute }),
            },
            onlyIfParent: true,
          },
          () => wrappingTarget.apply(thisArg, args),
        );
      } catch (e) {
        sendErrorToBugTrack(e, 'server_route');
        throw e;
      } finally {
        await flushIfServerless();
      }
    },
  });
}
