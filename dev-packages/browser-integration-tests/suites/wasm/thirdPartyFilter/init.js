import * as BugTrack from '@bugtrack/browser';
import { thirdPartyErrorFilterIntegration } from '@bugtrack/browser';
import { wasmIntegration } from '@bugtrack/wasm';

// Simulate what the bundler plugin would inject to mark JS code as first-party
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
    '_bugtrackBundlerPluginAppKey:wasm-test-app': true,
  },
);

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    wasmIntegration({ applicationKey: 'wasm-test-app' }),
    thirdPartyErrorFilterIntegration({
      behaviour: 'apply-tag-if-contains-third-party-frames',
      filterKeys: ['wasm-test-app'],
    }),
  ],
});
