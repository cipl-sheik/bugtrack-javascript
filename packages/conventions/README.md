<p align="center">
  <a href="https://bugtrack.io/?utm_source=github&utm_medium=logo" target="_blank">
    <picture>
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-white.png" media="(prefers-color-scheme: dark)" />
      <source srcset="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-black.png" media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
      <img src="https://bugtrack-brand.storage.googleapis.com/bugtrack-logo-black.png" alt="BugTrack" width="280">
    </picture>
  </a>
</p>

<h1>BugTrack Conventions</h1>

<h4>The BugTrack Conventions are a set of semantic conventions for naming and describing events in BugTrack.</h4>

[![npm version](https://img.shields.io/npm/v/@bugtrack/conventions.svg)](https://www.npmjs.com/package/@bugtrack/conventions)
[![npm dm](https://img.shields.io/npm/dm/@bugtrack/conventions.svg)](https://www.npmjs.com/package/@bugtrack/conventions)
[![npm dt](https://img.shields.io/npm/dt/@bugtrack/conventions.svg)](https://www.npmjs.com/package/@bugtrack/conventions)
[![Discord Chat](https://img.shields.io/discord/621778831602221064.svg)](https://discord.gg/bugtrack)

![GitHub Actions](https://github.com/bugtrack/bugtrack-conventions/actions/workflows/build.yml/badge.svg)
[![Codecov](https://codecov.io/gh/bugtrack/bugtrack-conventions/graph/badge.svg?token=fQNlGihNOf)](https://codecov.io/gh/bugtrack/bugtrack-conventions)

The package exports:

- `attributes`: contains constants for all attribute names and their types, as defined in the BugTrack semantic conventions
- `attributes.ATTRIBUTE_METADATA`: provides metadata about attributes, such as their type, scrubbing definition, deprecation info, and lookup keys
- `@bugtrack/conventions/attributes/search`: contains constants and metadata for the names exposed in BugTrack search
- `attributes.Attributes`: represents a bag of typed attributes
- `op`: contains constants for span operations used in BugTrack
- `@bugtrack/conventions/name`: contains the span name templates of each span operation, and `getSpanName` to build a span's name from its attributes
- `@bugtrack/conventions/description`: contains the span description templates of each span operation, and `getSpanDescription` to build a span's description from its attributes

## Span Names and Descriptions

`getSpanName` and `getSpanDescription` build a span's name or description the same way Relay does. They use the first template for the span's op whose attributes are all set, and return `undefined` for ops without templates:

```ts
import { getSpanName } from '@bugtrack/conventions/name';

getSpanName('http.server', { 'http.request.method': 'GET', 'http.route': '/users/:id' });
// 'GET /users/:id'

getSpanName('db', {});
// 'Database operation'
```

## Attribute Key Chains

An attribute's value may be readable under several keys: its own, the names BugTrack search exposes it as, and the deprecated attributes it replaces. `ATTRIBUTE_METADATA[key].keys` lists all of them, most preferred first:

```ts
import { ATTRIBUTE_METADATA, HTTP_METHOD } from '@bugtrack/conventions/attributes';

ATTRIBUTE_METADATA[HTTP_METHOD].keys;
// ['http.request.method', 'http.method', 'http.request_method', 'method']
```

The order within a chain is:

1. the attribute heading the chain, followed by the names it is exposed as in BugTrack search
2. its non-deprecated aliases, each followed by their own search names
3. the deprecated attributes it replaces, in alphabetical order, each followed by their own search names

Deprecated attributes are only added to a chain if their status is `normalize` or `backfill`.
If an attribute is deprecated with another status or status `null`, it's own `keys` array will not contain any
replacing attribute. Therefore, there's **no guarantee** for a stable attribute in a key chain.
