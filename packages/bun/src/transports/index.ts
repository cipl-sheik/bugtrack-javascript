import type { BaseTransportOptions, Transport, TransportMakeRequestResponse, TransportRequest } from '@bugtrack/core';
import { createTransport, suppressTracing } from '@bugtrack/core';

/**
 * Creates a Transport that uses the Fetch API to send events to BugTrack.
 */
export function makeFetchTransport(options: BaseTransportOptions): Transport {
  function makeRequest(request: TransportRequest): PromiseLike<TransportMakeRequestResponse> {
    const requestOptions: RequestInit = {
      body: request.body as BodyInit,
      method: 'POST',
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
