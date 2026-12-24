<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# BugTrack Vite Plugin

A Vite plugin that uploads source maps to BugTrack and injects release and Debug ID information into your bundles.

This package re-exports `@bugtrack/bundler-plugins/vite`.

## Installation

```bash
npm install @bugtrack/vite-plugin --save-dev
```

## Usage

```js
// vite.config.js
import { defineConfig } from 'vite';
import { bugtrackVitePlugin } from '@bugtrack/vite-plugin';

export default defineConfig({
  build: {
    sourcemap: true,
  },
  plugins: [
    bugtrackVitePlugin({
      org: process.env.BUGTRACK_ORG,
      project: process.env.BUGTRACK_PROJECT,
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
    }),
  ],
});
```

## Plugin API

The plugin named `bugtrack-vite-plugin` exposes an `api` for other Vite plugins. `api.skipEnvironment(predicate)` turns
off debug ID injection and the source map upload in the Vite environments that `predicate` matches, such as an
environment whose output another environment bundles again. Call it before Vite resolves the plugins of each
environment, at the latest in a `configResolved` hook:

```js
const myPlugin = {
  name: 'my-plugin',
  configResolved(config) {
    for (const plugin of config.plugins) {
      if (plugin.name === 'bugtrack-vite-plugin') {
        plugin.api?.skipEnvironment(environment => environment.name === 'intermediate');
      }
    }
  },
};
```

## Documentation

- [Uploading source maps](https://docs.bugtrack.io/platforms/javascript/sourcemaps/uploading/)

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
