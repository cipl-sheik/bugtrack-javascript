import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, debug, getClient } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
import { getDefaultIntegrations as getDefaultNodeIntegrations, init as initNodeSdk } from '@bugtrack/node';
import { instrumentTunnelServers } from '@bugtrack/server-utils';

/**
 * Initializes the server side of the TanStack Start React SDK
 */
export function init(options: NodeOptions): NodeClient | undefined {
  // TanStack Start prerenders by running the server at build time.
  if (process.env.TSS_PRERENDERING === 'true') {
    debug.log('Detected a TanStack Start prerender build. Skipping BugTrack server initialization.');
    return undefined;
  }

  // The Nitro server build also runs `instrument.server` when it starts, so a `node --import` preload of it or an
  // import of it in the server entry initializes the SDK a second time. The first init wins.
  const activeClient = getClient<NodeClient>();
  if (activeClient) {
    consoleSandbox(() => {
      console.log(
        '[BugTrack] The BugTrack server SDK is already initialized, skipping a second initialization. With Nitro, the server build loads `instrument.server` when the server starts, so a `node --import` preload of it or an import of it in the server entry is no longer needed and can be removed.',
      );
    });
    return activeClient;
  }

  const bugtrackOptions: NodeOptions = {
    defaultIntegrations: [...getDefaultNodeIntegrations(options)],
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(bugtrackOptions, 'tanstackstart-react', ['tanstackstart-react', 'node']);

  bugtrackOptions.ignoreSpans = [
    ...(bugtrackOptions.ignoreSpans || []),
    /\/node_modules\//,
    /\/@id\//,
    /\/@react-refresh/,
    /\/@vite\//,
  ];

  const client = initNodeSdk(bugtrackOptions);
  // `tunnelRoute` enables the tunnel when the server entry loads, after this preload, so the servers must be ready to
  // answer it already.
  instrumentTunnelServers();

  return client;
}
