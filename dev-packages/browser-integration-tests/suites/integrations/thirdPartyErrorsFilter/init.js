import * as BugTrack from '@bugtrack/browser';
// eslint-disable-next-line import/no-duplicates
import { thirdPartyErrorFilterIntegration } from '@bugtrack/browser';
// eslint-disable-next-line import/no-duplicates
import { captureConsoleIntegration } from '@bugtrack/browser';

// This is the code the bundler plugin would inject to mark the init bundle as a first party module:
var _bugtrackModuleMetadataGlobal =
  typeof window !== 'undefined'
    ? window
    : typeof global !== 'undefined'
      ? global
      : typeof self !== 'undefined'
        ? self
        : {};

_bugtrackModuleMetadataGlobal._bugtrackModuleMetadata = _bugtrackModuleMetadataGlobal._bugtrackModuleMetadata || {};

_bugtrackModuleMetadataGlobal._bugtrackModuleMetadata[new Error().stack] = Object.assign(
  {},
  _bugtrackModuleMetadataGlobal._bugtrackModuleMetadata[new Error().stack],
  {
    '_bugtrackBundlerPluginAppKey:my-app': true,
  },
);

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    thirdPartyErrorFilterIntegration({ behaviour: 'apply-tag-if-contains-third-party-frames', filterKeys: ['my-app'] }),
    captureConsoleIntegration({ levels: ['error'], handled: false }),
  ],
  attachStacktrace: true,
});
