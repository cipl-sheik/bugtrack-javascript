import type { BrowserOptions } from '@bugtrack/browser';
import type { Client, Integration } from '@bugtrack/core';
/**
 * Get the default integrations for the Angular SDK.
 */
export declare function getDefaultIntegrations(_options?: BrowserOptions): Integration[];
/**
 * Inits the Angular SDK
 */
export declare function init(options: BrowserOptions): Client | undefined;
