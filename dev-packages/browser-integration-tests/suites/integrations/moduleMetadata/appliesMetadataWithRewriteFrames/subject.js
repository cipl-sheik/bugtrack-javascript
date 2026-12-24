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
    foo: 'baz',
  },
);

setTimeout(() => {
  throw new Error('I am a module metadata Error');
}, 0);
