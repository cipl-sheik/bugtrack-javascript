import type {
  BaseTransportOptions,
  Envelope,
  Transport,
  TransportMakeRequestResponse,
  TransportRequest,
} from '@bugtrack/core';
import { createTransport, parseEnvelope } from '@bugtrack/core';

export interface TestTransportOptions extends BaseTransportOptions {
  callback: (envelope: Envelope) => void;
}

/**
 * Creates a Transport that uses the Fetch API to send events to BugTrack.
 */
export function makeTestTransport(callback: (envelope: Envelope) => void) {
  return (options: BaseTransportOptions): Transport => {
    async function doCallback(request: TransportRequest): Promise<TransportMakeRequestResponse> {
      await callback(parseEnvelope(request.body));

      return Promise.resolve({
        statusCode: 200,
      });
    }

    return createTransport(options, doCallback);
  };
}
