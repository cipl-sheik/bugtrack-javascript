<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# BugTrack Server Runtime Injection

[![npm version](https://img.shields.io/npm/v/@bugtrack/server-runtime-injection.svg)](https://www.npmjs.com/package/@bugtrack/server-runtime-injection)

Runtime instrumentation for BugTrack’s JavaScript server SDKs.

> [!NOTE]
> This package is an internal library published for use by BugTrack-owned JavaScript SDK packages. It is not part of the
> public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on it directly.

> **Important:** this package must be kept **external** (not bundled) when bundling a server. Its
> runtime hook loads a transformer that self-references its own on-disk `node_modules` location;
> bundling it strips the transformer and breaks that self-reference. When you bundle your server,
> either keep `@bugtrack/server-runtime-injection` external, or rely on the build-time instrumentation
> from the BugTrack bundler plugins instead.

## Documentation

- [JavaScript SDK documentation](https://docs.bugtrack.io/platforms/javascript/)

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
