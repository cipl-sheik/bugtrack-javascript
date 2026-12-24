import type { Integration } from '@bugtrack/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@bugtrack/core';
import type { NodeClient, NodeOptions } from '@bugtrack/node';
import { getDefaultIntegrations as getDefaultNodeIntegrations, init as nodeInit } from '@bugtrack/node';
import { nestIntegration } from './integrations/nest';

/**
 * Initializes the NestJS SDK
 */
export function init(options: NodeOptions | undefined = {}): NodeClient | undefined {
  const opts: NodeOptions = {
    defaultIntegrations: getDefaultIntegrations(options),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'nestjs', ['nestjs', 'node']);

  return nodeInit(opts);
}

/** Get the default integrations for the NestJS SDK. */
export function getDefaultIntegrations(options: NodeOptions): Integration[] | undefined {
  return [nestIntegration(), ...getDefaultNodeIntegrations(options)];
}
