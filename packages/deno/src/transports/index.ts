import type { BaseTransportOptions, Transport, TransportMakeRequestResponse, TransportRequest } from '@bugtrack/core';
import { consoleSandbox, createTransport, debug, suppressTracing } from '@bugtrack/core';

/**
 * Creates a Transport that uses the Fetch API to send events to BugTrack.
 */
export function makeFetchTransport(options: BaseTransportOptions): Transport {
  const url = new URL(options.url);

  Deno.permissions
    .query({ name: 'net', host: url.host })
    .then(({ state }) => {
      if (state !== 'granted') {
        consoleSandbox(() => {
          console.warn(`BugTrack SDK requires 'net' permission to send events.
    Run with '--allow-net=${url.host}' to grant the required permissions.`);
        });
      }
    })
    .catch(() => {
      debug.warn('Failed to read the "net" permission.');
    });

  function makeRequest(request: TransportRequest): PromiseLike<TransportMakeRequestResponse> {
    const requestOptions: RequestInit = {
      body: request.body as BodyInit,
      method: 'POST',
      referrerPolicy: 'strict-origin',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    try {
      return suppressTracing(() => {
        return fetch(request.url || options.url, requestOptions).then(response => {
          return {
            statusCode: response.status,
            headers: {
              'x-bugtrack-rate-limits': response.headers.get('X-BugTrack-Rate-Limits'),
              'retry-after': response.headers.get('Retry-After'),
            },
          };
        });
      });
    } catch (e) {
      return Promise.reject(e);
    }
  }

  return createTransport(options, makeRequest);
}
