import { expect } from 'vitest';
import { extractTraceparentData, parseBaggageHeader, TRACEPARENT_REGEXP } from '@bugtrack/core';

export function expectNoDuplicateBugTrackBaggageKeys(baggage: string | string[] | undefined): void {
  expect(baggage).toBeDefined();
  const baggageStr = Array.isArray(baggage) ? baggage.join(',') : (baggage as string);
  const bugtrackEntries = baggageStr.split(',').filter(entry => entry.trim().startsWith('bugtrack-'));
  const bugtrackKeyNames = bugtrackEntries.map(entry => entry.trim().split('=')[0]);
  const uniqueKeyNames = [...new Set(bugtrackKeyNames)];
  expect(bugtrackKeyNames).toEqual(uniqueKeyNames);
}

export function expectConsistentTraceId(headers: Record<string, string | string[] | undefined>): void {
  const bugtrackTrace = headers['bugtrack-trace'];
  expect(bugtrackTrace).toMatch(TRACEPARENT_REGEXP);

  const bugtrackTraceData = extractTraceparentData(bugtrackTrace as string)!;
  expect(bugtrackTraceData.traceId).toMatch(/^[a-f\d]{32}$/);

  const baggage = parseBaggageHeader(headers['baggage']);

  const baggageTraceId = baggage!['bugtrack-trace_id'];
  expect(baggageTraceId).toBeDefined();
  expect(baggageTraceId).toMatch(/^[a-f\d]{32}$/);

  expect(bugtrackTraceData.traceId).toEqual(baggageTraceId);
}

export function expectUserSetTraceId(headers: Record<string, string | string[] | undefined>): void {
  const xBugTrackTrace = extractTraceparentData(headers['x-tracedata-bugtrack-trace'] as string);
  const bugtrackTrace = extractTraceparentData(headers['bugtrack-trace'] as string);
  expect(xBugTrackTrace?.traceId).toBe(bugtrackTrace?.traceId);

  const xBaggage = parseBaggageHeader(headers['x-tracedata-baggage']);
  const baggage = parseBaggageHeader(headers['baggage']);
  expect(xBaggage).toEqual(baggage);
}
