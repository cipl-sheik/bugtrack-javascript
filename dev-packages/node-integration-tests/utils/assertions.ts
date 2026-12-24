import type {
  ClientReport,
  Envelope,
  Event,
  SerializedCheckIn,
  SerializedLogContainer,
  SerializedMetricContainer,
  SerializedSession,
  SerializedStreamedSpanContainer,
  SessionAggregates,
  TransactionEvent,
} from '@bugtrack/core';
import { SDK_VERSION } from '@bugtrack/core';
import { expect } from 'vitest';
import { EXPECTED_SDK_NAME } from './index';

/**
 * Matches a loopback IP address. For `localhost`, Node reports `::1`, Deno reports `127.0.0.1` or
 * `::ffff:127.0.0.1`.
 */
export const LOOPBACK_ADDRESS = expect.stringMatching(/^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/);

export type DeepPartial<T> = T extends object
  ? {
      [P in keyof T]?: DeepPartial<T[P]>;
    }
  : T;

/**
 * Asserts against a BugTrack Event ignoring non-deterministic properties
 *
 * @param {Record<string, unknown>} actual
 * @param {Record<string, unknown>} expected
 */
export const assertBugTrackEvent = (actual: Event, expected: Record<string, unknown>): void => {
  expect(actual).toMatchObject({
    event_id: expect.any(String),
    ...expected,
  });
};

/**
 * Asserts against a BugTrack Transaction ignoring non-deterministic properties
 *
 * @param {Record<string, unknown>} actual
 * @param {Record<string, unknown>} expected
 */
export const assertBugTrackTransaction = (actual: TransactionEvent, expected: Record<string, unknown>): void => {
  expect(actual).toMatchObject({
    event_id: expect.any(String),
    timestamp: expect.anything(),
    start_timestamp: expect.anything(),
    spans: expect.any(Array),
    type: 'transaction',
    ...expected,
  });
};

export function assertBugTrackSession(actual: SerializedSession, expected: Partial<SerializedSession>): void {
  expect(actual).toMatchObject({
    sid: expect.any(String),
    ...expected,
  });
}

export function assertBugTrackSessions(actual: SessionAggregates, expected: Partial<SessionAggregates>): void {
  expect(actual).toMatchObject({
    ...expected,
  });
}

export function assertBugTrackCheckIn(actual: SerializedCheckIn, expected: Partial<SerializedCheckIn>): void {
  expect(actual).toMatchObject({
    check_in_id: expect.any(String),
    ...expected,
  });
}

export function assertBugTrackClientReport(actual: ClientReport, expected: Partial<ClientReport>): void {
  expect(actual).toMatchObject({
    ...expected,
  });
}

export function assertBugTrackLogContainer(
  actual: SerializedLogContainer,
  expected: Partial<SerializedLogContainer>,
): void {
  expect(actual).toMatchObject({
    ...expected,
  });
}

export function assertBugTrackMetricContainer(
  actual: SerializedMetricContainer,
  expected: Partial<SerializedMetricContainer>,
): void {
  expect(actual).toMatchObject({
    ...expected,
  });
}

export function assertBugTrackSpanContainer(
  actual: SerializedStreamedSpanContainer,
  expected: DeepPartial<SerializedStreamedSpanContainer>,
): void {
  expect(actual).toMatchObject({
    items: expect.any(Array),
    ...expected,
  });
}

export function assertEnvelopeHeader(actual: Envelope[0], expected: Partial<Envelope[0]>): void {
  expect(actual).toEqual({
    event_id: expect.any(String),
    sent_at: expect.any(String),
    sdk: {
      name: EXPECTED_SDK_NAME,
      version: SDK_VERSION,
    },
    ...expected,
  });
}

export function assertSpanEnvelopeHeader(actual: Envelope[0], expected: Partial<Envelope[0]>): void {
  expect(actual).toEqual({
    sent_at: expect.any(String),
    sdk: {
      name: EXPECTED_SDK_NAME,
      version: SDK_VERSION,
    },
    ...expected,
  });
}
