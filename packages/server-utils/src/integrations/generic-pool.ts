import * as diagnosticsChannel from '../utils/diagnosticsChannel';
import { BUGTRACK_OP, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';
import { DB } from '@bugtrack/conventions/op';
import type { IntegrationFn } from '@bugtrack/core';
import { defineIntegration, startInactiveSpan } from '@bugtrack/core';
import type { OrchestrionChannelContext } from '../orchestrion/types';
import { CHANNELS } from '../orchestrion/channels';
import { genericPoolModuleNames } from '../orchestrion/config/generic-pool';
import { invokeOrchestrionInstrumentation } from '../orchestrion/instrumentation';
import { bindTracingChannelToSpan } from '../tracing-channel';

// Same name as the OTel integration by design — when enabled, the OTel
// 'GenericPool' integration is omitted from the default set.
const INTEGRATION_NAME = 'GenericPool' as const;

const _genericPoolIntegration = (() => {
  return {
    name: INTEGRATION_NAME,
    setup(client) {
      invokeOrchestrionInstrumentation(client, genericPoolModuleNames, instrumentGenericPool, []);
    },
  };
}) satisfies IntegrationFn;

/**
 * Adds tracing for acquiring resources from a `generic-pool` pool (>=2.4.0 <4). Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export const genericPoolIntegration = /* @__PURE__ */ defineIntegration(_genericPoolIntegration);

function instrumentGenericPool(): void {
  bindTracingChannelToSpan(
    diagnosticsChannel.tracingChannel<OrchestrionChannelContext>(CHANNELS.GENERIC_POOL_ACQUIRE),
    () =>
      startInactiveSpan({
        name: 'generic-pool.acquire',
        attributes: {
          [BUGTRACK_OP]: DB,
          [BUGTRACK_ORIGIN]: 'auto.db.generic_pool',
        },
      }),
  );
}
