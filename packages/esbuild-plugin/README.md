<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# BugTrack esbuild Plugin

A esbuild plugin that uploads source maps to BugTrack and injects release and Debug ID information into your bundles.

This package re-exports `@bugtrack/bundler-plugins/esbuild`.

## Installation

```bash
npm install @bugtrack/esbuild-plugin --save-dev
```

## Usage

```js
// build.js
import * as esbuild from 'esbuild';
import { bugtrackEsbuildPlugin } from '@bugtrack/esbuild-plugin';

await esbuild.build({
  sourcemap: true,
  plugins: [
    bugtrackEsbuildPlugin({
      org: process.env.BUGTRACK_ORG,
      project: process.env.BUGTRACK_PROJECT,
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
    }),
  ],
});
```

## Documentation

- [Uploading source maps](https://docs.bugtrack.io/platforms/javascript/sourcemaps/uploading/)

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
