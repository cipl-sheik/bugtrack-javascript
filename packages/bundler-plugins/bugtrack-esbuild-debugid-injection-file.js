try {
  let globalObject =
    'undefined' != typeof window
      ? window
      : 'undefined' != typeof global
        ? global
        : 'undefined' != typeof globalThis
          ? global
          : 'undefined' != typeof self
            ? self
            : {};

  let stack = new globalObject.Error().stack;

  if (stack) {
    globalObject._bugtrackDebugIds = globalObject._bugtrackDebugIds || {};
    globalObject._bugtrackDebugIds[stack] = '__BUGTRACK_DEBUG_ID__';
    globalObject._bugtrackDebugIdIdentifier = 'bugtrack-dbid-__BUGTRACK_DEBUG_ID__';
  }
} catch {}
