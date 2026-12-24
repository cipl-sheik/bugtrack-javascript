import { createContextKey } from '@opentelemetry/api';

export const BUGTRACK_TRACE_HEADER = 'bugtrack-trace';
export const BUGTRACK_BAGGAGE_HEADER = 'baggage';

export const BUGTRACK_TRACE_STATE_DSC = 'bugtrack.dsc';
export const BUGTRACK_TRACE_STATE_SAMPLED_NOT_RECORDING = 'bugtrack.sampled_not_recording';

export const BUGTRACK_SCOPES_CONTEXT_KEY = /* @__PURE__ */ createContextKey('bugtrack_scopes');

export const BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey('bugtrack_fork_isolation_scope');

export const BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey('bugtrack_fork_set_scope');

export const BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY = /* @__PURE__ */ createContextKey(
  'bugtrack_fork_set_isolation_scope',
);
