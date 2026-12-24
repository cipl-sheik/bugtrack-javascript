import { GLOBAL_OBJ } from '@bugtrack/core';

const BUGTRACK_SERVER_INSTRUMENTATION_FLAG = '__bugtrackReactRouterServerInstrumentationUsed';

type GlobalObjWithFlag = typeof GLOBAL_OBJ & {
  [BUGTRACK_SERVER_INSTRUMENTATION_FLAG]?: boolean;
};

/**
 * Mark that the React Router instrumentation API is being used on the server.
 * @internal
 */
export function markInstrumentationApiUsed(): void {
  (GLOBAL_OBJ as GlobalObjWithFlag)[BUGTRACK_SERVER_INSTRUMENTATION_FLAG] = true;
}

/**
 * Check if React Router's instrumentation API is being used on the server.
 */
export function isInstrumentationApiUsed(): boolean {
  return !!(GLOBAL_OBJ as GlobalObjWithFlag)[BUGTRACK_SERVER_INSTRUMENTATION_FLAG];
}
