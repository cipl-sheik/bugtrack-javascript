// Simulate what the bundler plugin would inject to mark this JS file as first-party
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

async function runWasm() {
  function crash() {
    throw new Error('WASM triggered error');
  }

  const { instance } = await WebAssembly.instantiateStreaming(fetch('https://localhost:5887/simple.wasm'), {
    env: {
      external_func: crash,
    },
  });

  instance.exports.internal_func();
}

runWasm();
