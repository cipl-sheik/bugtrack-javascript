// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
export * from '@bugtrack/node';

export { init } from './sdk';
export { wrapBugTrackHandleRequest } from './wrapBugTrackHandleRequest';
export { createBugTrackHandleRequest, type BugTrackHandleRequestOptions } from './createBugTrackHandleRequest';
export type { BugTrackWebStreamHandleRequestOptions } from './handleRequestTypes';
export { createBugTrackHandleError, type BugTrackHandleErrorOptions } from './createBugTrackHandleError';
export { getMetaTagTransformer } from './getMetaTagTransformer';
export { setTunnelBasePath } from './tunnelRoute';
// Prefixed because only the code `bugtrackReactRouter()` injects imports it.
export { injectClientRelease as _INTERNAL_injectClientRelease } from './clientRelease';

// React Router instrumentation API support
export {
  createBugTrackServerInstrumentation,
  isInstrumentationApiUsed,
  type CreateBugTrackServerInstrumentationOptions,
} from './createServerInstrumentation';
