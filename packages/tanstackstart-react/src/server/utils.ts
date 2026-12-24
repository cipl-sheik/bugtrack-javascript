import { BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { MIDDLEWARE } from '@bugtrack/conventions/op';
import type { StartSpanOptions } from '@bugtrack/core';

/**
 * Returns span options for TanStack Start middleware spans.
 */
export function getMiddlewareSpanOptions(name: string): StartSpanOptions {
  return {
    name,
    attributes: {
      [BUGTRACK_ORIGIN]: 'auto.middleware.tanstackstart',
      [BUGTRACK_OP]: MIDDLEWARE,
    },
  };
}
