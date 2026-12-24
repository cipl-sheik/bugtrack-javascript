import { type TracePropagationTargets } from '@bugtrack/core';
import type { CloudflareOptions } from '../client';
/**
 * Builds the per-binding predicate that decides whether a binding takes part in trace propagation.
 */
export declare function createBindingPropagationResolver(bindings: TracePropagationTargets | undefined): (bindingName: string) => boolean;
/**
 * Builds the per-binding predicate that decides whether a binding takes part in RPC trace
 * propagation.
 *
 * Callers only. Receivers continue an incoming trace whenever one arrives, so they have nothing to
 * match against.
 */
export declare function createRpcPropagationResolver(options: CloudflareOptions | undefined): (bindingName: string) => boolean;
//# sourceMappingURL=bindingPropagation.d.ts.map