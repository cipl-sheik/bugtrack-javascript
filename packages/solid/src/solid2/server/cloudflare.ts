import type { CloudflareOptions } from '@bugtrack/cloudflare';
import { addServerTimingTraceHeader, defineCloudflareOptions as defineCloudflareOptionsBase } from '@bugtrack/cloudflare';
import type { Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, defineIntegration } from '@bugtrack/core';
import { solidServerErrorsIntegration } from './errors';
import { solidServerObserveIntegration } from './observe';
import { solidServerTracePropagationIntegration } from './tracePropagation';

// Sends the trace to the browser on every document response, so the pageload continues it, as `init` does on Node.
const serverTimingTraceHeaderIntegration = defineIntegration((): Integration => ({
  name: 'SolidServerTimingTraceHeader' as const,
  setup: addServerTimingTraceHeader,
}));

/**
 * Defines the BugTrack options for a Solid 2 app on Cloudflare Workers, like `defineCloudflareOptions` of
 * `@bugtrack/cloudflare`, and adds Solid's server integrations to the default integrations.
 *
 * @example
 * ```ts
 * // instrument.server.ts
 * import { defineCloudflareOptions } from '@bugtrack/solid/solid2/cloudflare';
 *
 * export default defineCloudflareOptions(env => ({
 *   dsn: env.BUGTRACK_DSN,
 *   tracesSampleRate: 1.0,
 * }));
 * ```
 */
export const defineCloudflareOptions: typeof defineCloudflareOptionsBase = (
  optionsOrCallback: CloudflareOptions | ((env: unknown) => CloudflareOptions | undefined),
) => {
  const getOptions = defineCloudflareOptionsBase(optionsOrCallback as CloudflareOptions);

  return (env: unknown): CloudflareOptions | undefined => {
    const options = getOptions(env);
    if (!options) {
      return undefined;
    }

    // Captured before the Solid integrations are added, so they are not reported as the user's.
    const opts: CloudflareOptions = { ..._INTERNAL_captureOptionsSetByUser(options) };
    // Added through `integrations` rather than a prebuilt `defaultIntegrations` list: the Cloudflare SDK builds its
    // defaults at `init`, after wrappers such as `instrumentWorkflowWithBugTrack` changed the options they depend on.
    if (opts.defaultIntegrations === undefined) {
      const userIntegrations = opts.integrations;
      opts.integrations = defaults => {
        const withSolid = [
          ...defaults,
          solidServerErrorsIntegration(),
          solidServerTracePropagationIntegration(),
          solidServerObserveIntegration(),
          serverTimingTraceHeaderIntegration(),
        ];
        return typeof userIntegrations === 'function'
          ? userIntegrations(withSolid)
          : [...withSolid, ...(userIntegrations ?? [])];
      };
    }

    applySdkMetadata(opts, 'solid', ['solid', 'cloudflare']);

    return opts;
  };
};
