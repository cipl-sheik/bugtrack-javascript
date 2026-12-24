import { VERSION } from '@angular/core';
import type { BrowserOptions } from '@bugtrack/browser';
import {
  breadcrumbsIntegration,
  browserSessionIntegration,
  cultureContextIntegration,
  globalHandlersIntegration,
  httpContextIntegration,
  init as browserInit,
  linkedErrorsIntegration,
  setContext,
} from '@bugtrack/browser';
import type { Client, Integration } from '@bugtrack/core';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  consoleIntegration,
  conversationIdIntegration,
  debug,
  dedupeIntegration,
  eventFiltersIntegration,
  functionToStringIntegration,
} from '@bugtrack/core';
import { IS_DEBUG_BUILD } from './flags';

/**
 * Get the default integrations for the Angular SDK.
 */
export function getDefaultIntegrations(_options: BrowserOptions = {}): Integration[] {
  // Don't include the BrowserApiErrors integration as it interferes with the Angular SDK's `ErrorHandler`:
  // BrowserApiErrors would catch certain errors before they reach the `ErrorHandler` and
  // thus provide a lower fidelity error than what `BugTrackErrorHandler`
  // (see errorhandler.ts) would provide.
  //
  // see:
  //  - https://github.com/bugtrack/bugtrack-javascript/issues/5417#issuecomment-1453407097
  //  - https://github.com/bugtrack/bugtrack-javascript/issues/2744
  return [
    eventFiltersIntegration(),
    functionToStringIntegration(),
    conversationIdIntegration(),
    breadcrumbsIntegration(),
    consoleIntegration(),
    globalHandlersIntegration(),
    linkedErrorsIntegration(),
    dedupeIntegration(),
    httpContextIntegration(),
    cultureContextIntegration(),
    browserSessionIntegration(),
  ];
}

/**
 * Inits the Angular SDK
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'angular');

  checkAndSetAngularVersion();
  return browserInit(opts);
}

function checkAndSetAngularVersion(): void {
  const ANGULAR_MINIMUM_VERSION = 14;

  const angularVersion = VERSION?.major && parseInt(VERSION.major, 10);

  if (angularVersion) {
    if (angularVersion < ANGULAR_MINIMUM_VERSION) {
      IS_DEBUG_BUILD &&
        debug.warn(
          `This BugTrack SDK does not officially support Angular ${angularVersion}.`,
          `This SDK only supports Angular ${ANGULAR_MINIMUM_VERSION} and above.`,
          "If you're using lower Angular versions, check the Angular Version Compatibility table in our docs: https://docs.bugtrack.io/platforms/javascript/guides/angular/#angular-version-compatibility.",
          'Otherwise, please consider upgrading your Angular version.',
        );
    }
    setContext('angular', { version: angularVersion });
  }
}
