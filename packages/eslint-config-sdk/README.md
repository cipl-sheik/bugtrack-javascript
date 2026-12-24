<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# Official BugTrack SDK eslint config

[![npm version](https://img.shields.io/npm/v/@bugtrack/eslint-config-sdk.svg)](https://www.npmjs.com/package/@bugtrack/eslint-config-sdk)
[![npm dm](https://img.shields.io/npm/dm/@bugtrack/eslint-config-sdk.svg)](https://www.npmjs.com/package/@bugtrack/eslint-config-sdk)
[![npm dt](https://img.shields.io/npm/dt/@bugtrack/eslint-config-sdk.svg)](https://www.npmjs.com/package/@bugtrack/eslint-config-sdk)

Shared ESLint configuration used at BugTrack.

> [!NOTE]
> This package is an internal library published for use by BugTrack-owned JavaScript SDK packages and repositories. It is
> not part of the public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on
> it directly.

## Configuration

Use `@bugtrack` for base rules. Make sure to specify your tsconfig under `parserOptions.project` so that you can
correctly use the typescript rules. This configuration comes with

```json
{
  "extends": ["@bugtrack/sdk"],
  "overrides": [
    {
      "files": ["*.ts", "*.tsx", "*.d.ts"],
      "parserOptions": {
        "project": "./tsconfig.json"
      }
    }
  ]
}
```

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
