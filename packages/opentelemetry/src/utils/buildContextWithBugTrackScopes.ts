import type { Context } from '@opentelemetry/api';
import type { Scope } from '@bugtrack/core';
import { getCurrentScope, getIsolationScope } from '@bugtrack/core';
import {
  BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY,
  BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY,
  BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY,
} from '../constants';
import { getContextFromScope, getScopesFromContext, setContextOnScope, setScopesOnContext } from './contextData';

/**
 * Merge BugTrack scopes into an OpenTelemetry {@link Context} and apply trace-context adjustments
 * used by BugTrack OpenTelemetry context manager(s).
 *
 * @param context - Context passed into `ContextManager.with`.
 * @param activeContext - Context that was active before entering `with` (e.g. `this.active()`), used
 *   to restore the parent span when the incoming span is marked ignored for children.
 * @returns A new context ready for `super.with` / `AsyncLocalStorage.run`.
 */
export function buildContextWithBugTrackScopes(context: Context): Context {
  const currentScopes = getScopesFromContext(context);
  const currentScope = currentScopes?.scope || getCurrentScope();
  const currentIsolationScope = currentScopes?.isolationScope || getIsolationScope();

  const shouldForkIsolationScope = context.getValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY) === true;
  const scope = context.getValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY) as Scope | undefined;
  const isolationScope = context.getValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY) as Scope | undefined;

  const newCurrentScope = scope || currentScope.clone();
  const newIsolationScope =
    isolationScope || (shouldForkIsolationScope ? currentIsolationScope.clone() : currentIsolationScope);
  const scopes = { scope: newCurrentScope, isolationScope: newIsolationScope };

  const ctx1 = setScopesOnContext(context, scopes);

  const ctx2 = ctx1
    .deleteValue(BUGTRACK_FORK_ISOLATION_SCOPE_CONTEXT_KEY)
    .deleteValue(BUGTRACK_FORK_SET_SCOPE_CONTEXT_KEY)
    .deleteValue(BUGTRACK_FORK_SET_ISOLATION_SCOPE_CONTEXT_KEY);

  // `withSetScope` derives `context` from the scope's linked context when that link is still alive,
  // so it carries the same active span. Overwriting the link with the short-lived `ctx2` would make
  // `getActiveSpan(scope)` lose the span once `ctx2` is garbage collected.
  if (!scope || !getContextFromScope(scope)) {
    setContextOnScope(newCurrentScope, ctx2);
  }

  return ctx2;
}
