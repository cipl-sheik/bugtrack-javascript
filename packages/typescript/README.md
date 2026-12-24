<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-wordmark-dark-280x84.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

# BugTrack TypeScript Configuration

[![npm version](https://img.shields.io/npm/v/@bugtrack/typescript.svg)](https://www.npmjs.com/package/@bugtrack/typescript)
[![npm dm](https://img.shields.io/npm/dm/@bugtrack/typescript.svg)](https://www.npmjs.com/package/@bugtrack/typescript)
[![npm dt](https://img.shields.io/npm/dt/@bugtrack/typescript.svg)](https://www.npmjs.com/package/@bugtrack/typescript)

Shared typescript configuration used at BugTrack.

> [!NOTE]
> This package is an internal library published for use by BugTrack-owned JavaScript SDK packages and repositories. It is
> not part of the public API contract and may change in any release. Do not rely on SemVer compatibility if you depend on
> it directly.

## Installation

```sh
# With Yarn:
yarn add --dev @bugtrack/typescript

# With NPM:
npm install --save-dev @bugtrack/typescript
```

## Usage

Add the following config files to your project's root directory:

**tsconfig.json**:

```json
{
  "extends": "./node_modules/@bugtrack/typescript/tsconfig.json",
  "compilerOptions": {
    "baseUrl": ".",
    "rootDir": "src",
    "outDir": "dist"
  }
}
```

For an example of how to use this package in a monorepo, check out this package's own parent repo,
https://github.com/bugtrack/bugtrack-javascript.

## Support

- [Report a bug](https://github.com/bugtrack/bugtrack-javascript/issues/new/choose)
- [Contributing](https://github.com/bugtrack/bugtrack-javascript/blob/develop/CONTRIBUTING.md)
