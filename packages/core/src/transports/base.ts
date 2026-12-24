import { DEBUG_BUILD } from '../debug-build';
import type { EventDropReason } from '../types/clientreport';
import type { Envelope, EnvelopeItem, EnvelopeItemType } from '../types/envelope';
import type { Event } from '../types/event';
import type {
  BaseTransportOptions,
  Transport,
  TransportMakeRequestResponse,
  TransportRequestExecutor,
} from '../types/transport';
import { debug } from '../utils/debug-logger';
import { chunkEvents, envelopeToBugTrackPayloads } from '../utils/bugtrackIngest';
import {
  createEnvelope,
  envelopeContainsItemType,
  envelopeItemTypeToDataCategory,
  forEachEnvelopeItem,
} from '../utils/envelope';
import { makePromiseBuffer, type PromiseBuffer, BUGTRACK_BUFFER_FULL_ERROR } from '../utils/promisebuffer';
import { isRateLimited, type RateLimits, updateRateLimits } from '../utils/ratelimit';

export const DEFAULT_TRANSPORT_BUFFER_SIZE = 64;

/**
 * Creates an instance of a BugTrack `Transport`
 *
 * @param options
 * @param makeRequest
 */
export function createTransport(
  options: BaseTransportOptions,
  makeRequest: TransportRequestExecutor,
  buffer: PromiseBuffer<TransportMakeRequestResponse> = makePromiseBuffer(
    options.bufferSize || DEFAULT_TRANSPORT_BUFFER_SIZE,
  ),
): Transport {
  let rateLimits: Readonly<RateLimits> = {};
  const flush = (timeout?: number): PromiseLike<boolean> => buffer.drain(timeout);

  function recordItemLoss(reason: EventDropReason, [headers, payload]: EnvelopeItem, type: EnvelopeItemType): void {
    const dataCategory = envelopeItemTypeToDataCategory(type);
    if (type === 'transaction') {
      // The transaction itself counts as a span, too
      options.recordDroppedEvent(reason, 'span', ((payload as Event).spans?.length ?? 0) + 1);
    }
    options.recordDroppedEvent(reason, dataCategory, typeof headers.item_count === 'number' ? headers.item_count : 1);
  }

  function send(envelope: Envelope): PromiseLike<TransportMakeRequestResponse> {
    const filteredEnvelopeItems: EnvelopeItem[] = [];

    // Drop rate limited items from envelope
    forEachEnvelopeItem(envelope, (item, type) => {
      if (isRateLimited(rateLimits, envelopeItemTypeToDataCategory(type))) {
        // A client report for a dropped client report would create another one on every flush
        if (type !== 'client_report') {
          recordItemLoss('ratelimit_backoff', item, type);
        }
      } else {
        filteredEnvelopeItems.push(item);
      }
    });

    // Skip sending if envelope is empty after filtering out rate limited events
    if (filteredEnvelopeItems.length === 0) {
      return Promise.resolve({});
    }

    const filteredEnvelope: Envelope = createEnvelope(envelope[0], filteredEnvelopeItems as (typeof envelope)[1]);

    // Creates client report for each item in an envelope
    const recordEnvelopeLoss = (reason: EventDropReason): void => {
      // Don't record outcomes for client reports - we don't want to create a feedback loop if client reports themselves fail to send
      if (envelopeContainsItemType(filteredEnvelope, ['client_report'])) {
        DEBUG_BUILD && debug.warn(`Dropping client report. Will not send outcomes (reason: ${reason}).`);
        return;
      }
      forEachEnvelopeItem(filteredEnvelope, (item, type) => {
        recordItemLoss(reason, item, type);
      });
    };

    const requestTask = (): PromiseLike<TransportMakeRequestResponse> => {
      const payloads = envelopeToBugTrackPayloads(filteredEnvelope);
      const requests: Array<{ body: string; url?: string }> = [];

      for (const chunk of chunkEvents(payloads.events, 100)) {
        requests.push({ body: JSON.stringify({ events: chunk }) });
      }

      if (options.performanceUrl) {
        for (const transaction of payloads.transactions) {
          requests.push({ body: JSON.stringify(transaction), url: options.performanceUrl });
        }
      }

      if (requests.length === 0) {
        return Promise.resolve({ statusCode: 200 });
      }

      return requests
        .reduce<PromiseLike<TransportMakeRequestResponse>>(
          (prev, request) => prev.then(() => makeRequest(request)),
          Promise.resolve({}),
        )
        .then(
          response => {
            rateLimits = updateRateLimits(rateLimits, response);

            // Handle 413 Content Too Large
            // Loss of envelope content is expected so we record a send_error client report
            if (response.statusCode === 413) {
              DEBUG_BUILD &&
                debug.error(
                  'BugTrack responded with status code 413. Payload was discarded due to exceeding size limits.',
                );
              recordEnvelopeLoss('send_error');
              return response;
            }

            // We don't want to throw on NOK responses, but we want to at least log them
            if (
              DEBUG_BUILD &&
              response.statusCode !== undefined &&
              (response.statusCode < 200 || response.statusCode >= 300)
            ) {
              debug.warn(`BugTrack responded with status code ${response.statusCode} to sent event.`);
            }

            // Record HTTP error losses except 429
            if (response.statusCode !== undefined && response.statusCode >= 400 && response.statusCode !== 429) {
              recordEnvelopeLoss('send_error');
              return response;
            }

            return response;
          },
          error => {
            recordEnvelopeLoss('network_error');
            DEBUG_BUILD && debug.error('Encountered error running transport request:', error);
            throw error;
          },
        );
    };

    return buffer.add(requestTask).then(
      result => result,
      error => {
        if (error === BUGTRACK_BUFFER_FULL_ERROR) {
          DEBUG_BUILD && debug.error('Skipped sending event because buffer is full.');
          recordEnvelopeLoss('queue_overflow');
          return Promise.resolve({});
        } else {
          throw error;
        }
      },
    );
  }

  return {
    send,
    flush,
  };
}
