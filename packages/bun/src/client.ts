import type { ServerRuntimeClientOptions } from '@bugtrack/core/server';
import { ServerRuntimeClient } from '@bugtrack/core/server';
import { applySdkMetadata } from '@bugtrack/core';
import * as os from 'os';
import type { BunClientOptions } from './types';

/**
 * @deprecated This client is no longer used in v9.
 */
export class BunClient extends ServerRuntimeClient<BunClientOptions> {
  /**
   * Creates a new Bun SDK instance.
   * @param options Configuration options for this SDK.
   */
  public constructor(options: BunClientOptions) {
    applySdkMetadata(options, 'bun');

    const clientOptions: ServerRuntimeClientOptions = {
      ...options,
      platform: 'javascript',
      runtime: { name: 'bun', version: Bun.version },
      serverName: options.serverName || global.process.env.BUGTRACK_NAME || os.hostname(),
    };

    super(clientOptions);
  }
}
