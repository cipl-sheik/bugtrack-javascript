import type { DynamicSamplingContext } from '@bugtrack/core';
import { dynamicSamplingContextToBugTrackBaggageHeader } from '@bugtrack/core';
import { BUGTRACK_TRACE_STATE_DSC, BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING } from '../constants';
import { TraceState } from './TraceState';

/**
 * Generate a TraceState for the given data.
 */
export function makeTraceState({
  dsc,
  sampled,
}: {
  dsc?: Partial<DynamicSamplingContext>;
  sampled?: boolean;
}): TraceState {
  // We store the DSC as OTEL trace state on the span context
  const dscString = dsc ? dynamicSamplingContextToBugTrackBaggageHeader(dsc) : undefined;

  const traceStateBase = new TraceState();

  const traceStateWithDsc = dscString ? traceStateBase.set(BUGTRACK_TRACE_STATE_DSC, dscString) : traceStateBase;

  // We also specifically want to store if this is sampled to be not recording,
  // or unsampled (=could be either sampled or not)
  return sampled === false ? traceStateWithDsc.set(BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING, '1') : traceStateWithDsc;
}
