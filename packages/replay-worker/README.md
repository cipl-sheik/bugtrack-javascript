<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# BugTrack Session Replay Worker

Compression worker for BugTrack Session Replay.

By extracting this into a dedicated (private, internal) package, we can streamline the build of replay.

> [!NOTE]
> This is a private package used internally by BugTrack’s JavaScript SDKs. It is not part of the public API contract
> and may change at any time.

## Example Worker

You can find an example worker for if you want to self-host the compression worker in [/examples](./examples/).

This is generated from the actual source via `pnpm run build:examples`, which should be run manually whenever replay-worker
is updated.

## Documentation

- [Session Replay documentation](https://docs.bugtrack.io/platforms/javascript/session-replay/)

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
