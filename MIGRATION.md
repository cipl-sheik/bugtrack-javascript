# BugTrack JavaScript SDK Migration Docs

These docs walk through how to migrate our JavaScript SDKs through different major versions.

- Upgrading from [SDK 4.x to 5.x/6.x](./docs/migration/v4-to-v5_v6.md)
- Upgrading from [SDK 6.x to 7.x](./docs/migration/v6-to-v7.md)
- Upgrading from [SDK 7.x to 8.x](./docs/migration/v7-to-v8.md)
- Upgrading from [SDK 8.x to 9.x](./docs/migration/v8-to-v9.md)
- Upgrading from [SDK 9.x to 10.x](./docs/migration/v9-to-v10.md)
- Upgrading from [SDK 10.x to 11.x](#upgrading-from-10x-to-11x)

# Upgrading from 10.x to 11.x

Version 11 of the BugTrack JavaScript SDK primarily focuses on better OpenTelemetry interoperability, more flexible instrumentation, and better out-of-the-box defaults. The biggest changes are:

- **Better OpenTelemetry interoperability:** BugTrack no longer takes over your OpenTelemetry setup.
- **Better instrumentation:** It is now possible to instrument at run and build time, unlocking proper tracing on platform providers like Vercel and Netlify.
- **Broader runtime support:** Our integrations are now usable on Cloudflare, Bun and Deno.
- **Span streaming:** Streaming spans becomes the new default, bypassing size and span volume limits of legacy transactions.
- **Data collection:** `sendDefaultPii` is replaced by a more granular `dataCollection` option with more permissive defaults.
- **Node and TypeScript versions:** Node **20.19.0** is the new minimum and we raised the minimum TypeScript version.
- **Framework versions:** We raised the minimum version of various supported frameworks.

Since some of these changes are not caught by TypeScript or other tooling, we recommend reading through this entire guide before upgrading. For an early overview see [#22056 "What's coming in v11"](https://github.com/bugtrack/bugtrack-javascript/issues/22056).

Version 11 of the SDK is compatible with BugTrack self-hosted versions 26.4.2 or higher. Lower versions may continue to
work, but are not supported. For the best experience we recommend updating your self-hosted BugTrack to the latest
version.

## 1. Version Support Changes:

Version 11 of the BugTrack SDK has new compatibility ranges for runtimes and frameworks.

### General Runtime Support Changes

**Node.js:** The minimum supported Node.js version is now **20.19.0**. Node.js 18 is no longer supported.

**Deno:** The minimum supported Deno version is now **2.8.3**.

**Bun:** The minimum supported Bun version is now **1.3.14**.

**Browsers:** Support for **Safari 14** was dropped. BugTrack now requires Safari 15 or higher. For the rest of the browser support matrix, refer to the [BugTrack docs](https://docs.bugtrack.io/platforms/javascript/#browser-support).

### TypeScript Version Policy

The minimum required TypeScript version is increased to version `5.0.4`. We also no longer emit down-leveled types.

Older TypeScript versions _may_ continue to be compatible, but no guarantees apply.

### Framework and Library Support Changes

We raised the minimum supported versions of several frameworks and libraries:

- **Next.js:** dropped Next.js 13 (minimum is now 14).
- **React:** dropped React 16 (minimum is now 17).
- **Astro:** dropped Astro 3 (minimum is now 4).
- **React Router (framework mode):** minimum is now 7.15.
- **Fastify:** dropped Fastify 3.0 through 3.20 (minimum is now 3.21).
- **webpack (bundler plugin):** dropped webpack 5.0.x (minimum is now 5.1).

### AWS Lambda Layer Changes

A new AWS Lambda Layer for version 11 will be published as `BugTrackNodeServerlessSDKv11`.
The ARN will be published in the [BugTrack docs](https://docs.bugtrack.io/platforms/javascript/guides/aws-lambda/install/layer/) once available.

The layer is compatible with the `nodejs20.x`, `nodejs22.x` and `nodejs24.x` runtimes. Functions still on `nodejs18.x` need to move to a newer runtime before upgrading.

Updates and fixes for version 10 will be published as `BugTrackNodeServerlessSDKv10`.

## 2. Behaviour Changes

### Better OpenTelemetry interoperability

Affected SDKs: Server-side SDKs (`@bugtrack/node` and all dependents).

By default, v11 no longer sets up an OpenTelemetry tracer provider for **most** SDKs. SDKs now own the full span lifecycle, producing native BugTrack spans.

A new optional OpenTelemetry integration lets you connect BugTrack events such as Errors, Logs, Crons and Metrics to your OpenTelemetry traces, if you need to. See [Connecting BugTrack to your OpenTelemetry traces](#connecting-bugtrack-to-your-opentelemetry-traces).

Only `@bugtrack/nextjs` and `@bugtrack/sveltekit` still set up an OpenTelemetry compatible light tracer provider to capture spans the underlying frameworks emit.

This means you can run your own OpenTelemetry setup cleanly alongside BugTrack without having BugTrack spans leak into your pipeline anymore. Your OpenTelemetry setup will no longer be required to use BugTrack components for exporting, context management and trace propagation.

With this, we also heavily reduced our OpenTelemetry dependencies, with `@opentelemetry/api` being the only one remaining. These changes also mean `@bugtrack/node-core` no longer serves any purpose and was [merged back into `@bugtrack/node`](#bugtracknode-core-was-merged-back-into-bugtracknode).

If you only use the BugTrack SDK, day-to-day tracing remains **unchanged**.

#### Choosing an OpenTelemetry setup

There are three ways to run the BugTrack and OpenTelemetry SDKs together, and which one you want depends on who should own spans. This is controlled by the new `enableOpenTelemetrySetup` option, which replaces v10's `skipOpenTelemetrySetup` with inverted meaning (`skipOpenTelemetrySetup: true` becomes `enableOpenTelemetrySetup: false`). It defaults to `false` for most server SDKs (including `@bugtrack/node`, `@bugtrack/bun`, the serverless SDKs and `@bugtrack/cloudflare`) and `true` for `@bugtrack/nextjs` and `@bugtrack/sveltekit`.

##### 1. BugTrack only

The default, and what you most likely want. Tracing works out of the box:

```js
BugTrack.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
});
```

Spans are completely managed by the BugTrack SDK and there is no OpenTelemetry involved: spans created through `@opentelemetry/api` are ignored. If a library you depend on emits its own OpenTelemetry spans and you want those in BugTrack too, use setup 2.

##### 2. OpenTelemetry-compatible mode, everything goes to BugTrack

Set `enableOpenTelemetrySetup: true`:

```js
BugTrack.init({
  dsn: '__DSN__',
  tracesSampleRate: 1.0,
  enableOpenTelemetrySetup: true,
});
```

BugTrack registers a minimal OpenTelemetry-compatible tracer provider, context manager and propagator. Just enough OpenTelemetry to pick up spans created through `@opentelemetry/api`, which become native BugTrack spans.

Spans go to BugTrack. This is not a general OpenTelemetry pipeline: there is no exporter and no OTLP output. BugTrack also refuses to register its provider if you already registered one of your own, logging a warning instead. If you want a real OpenTelemetry pipeline, use setup 3.

`@bugtrack/cloudflare/request` does not support this option. That entry point exists for runtimes that cannot enable the `nodejs_compat` compatibility flag (e.g. Shopify Oxygen) and sets up a reduced client without the OpenTelemetry tracer. Use the main `@bugtrack/cloudflare` entry point if you need setup 2.

##### 3. Your own OpenTelemetry, BugTrack linked to it

Turn BugTrack tracing off, run your own OpenTelemetry setup, and add the BugTrack `openTelemetryIntegration()`. Leave `enableOpenTelemetrySetup` unset or set it to `false`:

```js
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import * as BugTrack from '@bugtrack/node';

const provider = new NodeTracerProvider({
  spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter(BugTrack.getOtlpTracesEndpoint('__DSN__')))],
});

provider.register();

BugTrack.init({
  dsn: '__DSN__',
  // no tracesSampleRate: OpenTelemetry owns spans, BugTrack owns errors and logs
  integrations: [BugTrack.openTelemetryIntegration()],
});
```

`enableOpenTelemetrySetup` already defaults to `false` on most server SDKs, so there is nothing to set. On `@bugtrack/nextjs` and `@bugtrack/sveltekit` it defaults to `true`, so you have to set it to `false` explicitly. Otherwise BugTrack registers its own tracer provider and you end up in setup 2 rather than this one.

Spans are completely managed by your OpenTelemetry setup and the two pipelines stay separate: BugTrack sends no spans, and no BugTrack span is exported to your OpenTelemetry pipeline. BugTrack captures errors and logs, and the BugTrack `openTelemetryIntegration()` attaches them to the active OpenTelemetry span so all your telemetry is connected in one trace. `getOtlpTracesEndpoint()` turns your DSN into the URL and auth headers for BugTrack's OTLP endpoint, so you can point your own exporter at BugTrack, at your own collector, or at both.

BugTrack does not touch your pipeline: no exporter, no span processor, no tracer provider, and outgoing trace propagation is left to your propagator. See [Connecting BugTrack to your OpenTelemetry traces](#connecting-bugtrack-to-your-opentelemetry-traces) for the details, including what changed if you used the v10 integration.

##### Turning BugTrack tracing off

This setup only works with BugTrack tracing off, so leave `tracesSampleRate` unset. BugTrack instruments many of the same libraries OpenTelemetry does (Express, Postgres, Redis, Prisma, Kafka and so on), so leaving tracing on gives you two spans for every operation, in two pipelines that never join up. With tracing off, BugTrack's instrumentation stays installed and keeps isolating requests, but emits no spans.

Note that this changed since v10, where setting `skipOpenTelemetrySetup: true` also turned BugTrack's HTTP and fetch spans off by default. BugTrack now emits those whenever tracing is enabled, regardless of `enableOpenTelemetrySetup`, so an app that relied on that has to unset `tracesSampleRate`.

##### Migrating custom OpenTelemetry setups

In v10, running your own OpenTelemetry setup meant registering BugTrack's own components into it: `BugTrackContextManager`, `BugTrackSampler` and `BugTrackSpanProcessor`. Those were removed, so there is no longer a way to route spans from your own provider into BugTrack as BugTrack spans. Export them over OTLP instead, as shown in setup 3.

#### Connecting BugTrack to your OpenTelemetry traces

`BugTrack.openTelemetryIntegration()` attaches everything BugTrack sends that carries trace information (errors, logs, metrics and crons) to the OpenTelemetry span that is active when it happens. It takes no options, and is available from every server-side SDK, so there is nothing extra to install or import. See [setup 3](#3-your-own-opentelemetry-bugtrack-linked-to-it) above for a complete example.

It does not set up a span exporter, span processor, or tracer provider. You keep full ownership of your OpenTelemetry pipeline, and outgoing request propagation is left to your OpenTelemetry propagator. To send your spans to BugTrack, point your own exporter at the URL and auth headers that `BugTrack.getOtlpTracesEndpoint()` derives from your DSN.

An active BugTrack span still takes precedence, so this only changes what happens when BugTrack has no span of its own, which is the usual setup when OpenTelemetry owns tracing.

If you used the v10 integration from `@bugtrack/node-core/light/otlp`, three things changed: it moved to the main export of every server SDK, it [no longer sets up an exporter for you and lost its options](#3-removed-apis), and it [was renamed to `openTelemetryIntegration()`](#otlpintegration-renamed-to-opentelemetryintegration). Configure your own exporter as shown in setup 3, pointing it at your collector's URL if you route through one.

### `sendDefaultPii` is replaced by `dataCollection`

Affected SDKs: All SDKs.

> **Heads up — this is a behavior change, not just a renamed option.**
> In v10, leaving `sendDefaultPii` unset behaved like `sendDefaultPii: false` (restrictive).
> In v11, leaving `dataCollection` unset collects the categories below **by default**.
> Review this before upgrading if you'd rather not collect HTTP request data, database queries, or GenAI inputs/outputs.

We've replaced `sendDefaultPii` with `dataCollection`, which controls each category of collected data individually. The default is now more permissive than in v10.

| Category              | v10 default (`sendDefaultPii` off) | v11 default          |
| --------------------- | ---------------------------------- | -------------------- |
| `userInfo`            | `false`                            | `true`               |
| `cookies`             | collected on servers               | `true`               |
| `httpHeaders`         | request + response, PII scrubbed   | request + response   |
| `httpBodies`          | not collected (size only)          | all request/response |
| `urlQueryParams`      | `true`                             | `true`               |
| `genAI`               | inputs + outputs not collected     | inputs + outputs     |
| `databaseQueryData`   | `false`                            | `true`               |
| `queues`              | not collected                      | `true`               |
| `graphQL`             | `document` collected               | `document` collected |
| `stackFrameVariables` | `true`                             | `true`               |
| `frameContextLines`   | `7`                                | `5`                  |

> BugTrack's built-in sensitive-data filtering still applies. Review your data-scrubbing config for categories that may contain sensitive values — especially request/response bodies.

#### If you previously set `sendDefaultPii: true`

The v11 default matches this, so just remove the option:

```js
// v10
BugTrack.init({ sendDefaultPii: true });

// v11 — same behavior is now the default
BugTrack.init({});
```

#### If you want to keep the v10 default behavior

Set the baseline explicitly. **Don't leave `dataCollection` unset** — that now enables broader collection.

```js
// v11 — preserves the v10 default
BugTrack.init({
  dataCollection: {
    userInfo: false,
    cookies: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    httpHeaders: {
      request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
      response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    },
    httpBodies: [],
    urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    graphQL: { document: true, variables: false },
    frameContextLines: 7,
  },
});
```

Each key-value field (`cookies`, `urlQueryParams`, `httpHeaders.request`, `httpHeaders.response`) accepts
`true`, `false`, `{ allow: string[] }`, or `{ deny: string[] }` for fine-grained control.

In the browser, v10 did not attach cookies by default. Set `cookies: false` there.

On Cloudflare, v10 attached cookies to request spans but not to errors. No single setting matches that: the snippet's value attaches them to both, and `cookies: false` removes them from both.

See the [`dataCollection` docs](https://docs.bugtrack.io/platforms/javascript/configuration/options/#dataCollection) for the full option list.

#### RequestData

The `requestDataIntegration`'s `include` options remain an integration-level override. An explicit `false`
prevents that category from being attached, while an explicit `true` enables it even when the corresponding
`dataCollection` category is disabled. For cookies, headers, and query parameters, any configured `allow` or
`deny` filtering continues to apply: When `include` enables a category which `dataCollection` disabled, the
default sensitive-value denylist is applied.

User IP address inference, which was previously gated on `sendDefaultPii`, is now controlled by
`dataCollection.userInfo`. An explicit `requestDataIntegration({ include: { ip: true } })` overrides
`dataCollection.userInfo: false` for data collected by that integration.

#### Astro client IP

`trackClientIp` no longer defaults to `false`. When you leave it unset, `handleRequest` now follows
`dataCollection.userInfo`, which defaults to `true`, so Astro apps that set neither option start
reporting `user.ip_address`. Set `dataCollection: { userInfo: false }` in your server `BugTrack.init()` to keep
the v10 behaviour. `trackClientIp: false` is not enough, and the option is
[deprecated](#trackclientip-is-deprecated-in-bugtrackastro).

#### Remix action form data

`captureActionFormDataKeys` is an integration-level override, so it no longer requires
`dataCollection.httpBodies` to also include `'incomingRequest'`:

```js
// v10 — both were required
BugTrack.init({
  captureActionFormDataKeys: { username: true },
  dataCollection: { httpBodies: ['incomingRequest'] },
});

// v11 — the option opts in on its own
BugTrack.init({
  captureActionFormDataKeys: { username: true },
});
```

If `captureActionFormDataKeys` is not set, all form fields are captured when
`dataCollection.httpBodies` includes `'incomingRequest'` (the v11 default). Values whose field name
looks sensitive (`password`, `token`, …) are replaced with `[Filtered]`, including explicitly
allowlisted ones.

The captured fields are now reported as `remix.action_form_data.<field>` span attributes on every
runtime. On Node, they were previously reported as `formData.<field>`; the Cloudflare and Hydrogen
paths already used the new name. Update any dashboards, alerts, or saved searches that query
`formData.*`.

### Channel-based instrumentation is the default

Affected SDKs: `@bugtrack/node` and all dependents.

The new channel-based instrumentations (using `orchestrion` instead of `import-in-the-middle`) are now the default. They were available opt-in in v10. This unlocks instrumenting at run and build time, which enables instrumentation at deployment targets like Vercel and Netlify, as well as using instrumentations on non-Node runtimes like Cloudflare, Bun and Deno. For most users this requires no changes.

#### `vercelAIIntegration` changes

One integration to call out specifically here is the `vercelAIIntegration`. This integration no longer works on Vercel Edge (as that does not support diagnostics channel), and we also removed the capabilities to enhance native OTEL spans emitted by the `ai` package - you can only capture these as-is and may loose some advanced agent monitoring capabilities. On the other hand, the integration will now work much better out of the box in many environments than it used to before.

### `setupKoaErrorHandler` is deprecated (Koa errors are captured automatically)

Affected SDKs: `@bugtrack/node` and all dependents that re-export it (e.g. `@bugtrack/aws-serverless`, `@bugtrack/google-cloud-serverless`, `@bugtrack/astro`, `@bugtrack/remix`, `@bugtrack/solidstart`, `@bugtrack/sveltekit`, `@bugtrack/bun`, `@bugtrack/elysia`).

The Koa error handler is now registered automatically when your app starts, so you no longer need to call `setupKoaErrorHandler`. The function is deprecated and will be removed in a future major version; you should no longer call it.

### `setupHapiErrorHandler` is deprecated (Hapi errors are captured automatically)

Affected SDKs: `@bugtrack/node` and all dependents that re-export it (e.g. `@bugtrack/aws-serverless`, `@bugtrack/google-cloud-serverless`, `@bugtrack/astro`, `@bugtrack/remix`, `@bugtrack/solidstart`, `@bugtrack/sveltekit`, `@bugtrack/bun`, `@bugtrack/elysia`).

The Hapi error handler is now registered automatically when your server starts, so you no longer need to call `setupHapiErrorHandler` yourself. The function is deprecated and will be removed in a future major version; you should no longer call it.

### Initializing via `--require` is no longer supported

Affected SDKs: `@bugtrack/node` and all dependents.

Node re-runs `--require` preloads on the internal module loader thread it spawns for `Module.register()` — which the SDK triggers itself when it installs its instrumentation hooks. A `--require`d instrument file therefore ran `BugTrack.init()` a second time, on a thread that never executes any of your code. The SDK now skips initialization on that thread and warns when it detects that it was loaded through `--require`.

Use [`--import`](https://nodejs.org/api/cli.html#--importmodule) instead. It is not re-run on the loader thread, and it works for CommonJS apps too — the instrument file's extension (`.cjs`, or `.js` in a package without `"type": "module"`) is what decides that it loads as CommonJS:

```bash
# Before
node --require ./instrument.js app.js

# After
node --import ./instrument.js app.js
```

### Span streaming is now the default

Affected SDKs: All SDKs.

Spans are now sent to BugTrack in small batches instead of being buffered until the root span completes.
This means spans are no longer bound by the 1000-span per transaction limit and their individual payload-size limits have been increased.

The new model comes with some changes to BugTrack hooks such as `beforeSendSpan` or options like `ignoreSpans` and requires manual migration.
The `beforeSendTransaction` and `ignoreTransactions` options will **no-op**.
Scope `tags` and `extra` are no longer applied to spans, since streamed spans only carry attributes.
If you cannot migrate to span streaming yet, you can opt into the previous transaction-based static model.

#### Scope `tags` and `extra` are not applied to spans

Streamed spans only carry attributes, so scope `tags` and `extra` (set via `BugTrack.setTag(s)`, `BugTrack.setExtra(s)` or the equivalent scope methods) are no longer applied to spans.
This affects every span, including the segment span that replaced the transaction.

Tags and extra still apply to errors, so you don't have to remove them.
Set attributes for everything that should also be searchable on spans (attributes additionally apply to logs and metrics):

```js
// Before: applied to the transaction
BugTrack.setTag('order_id', order.id);
BugTrack.setTags({ user_tier: user.tier });

// After: applied to spans, logs and metrics
BugTrack.setAttribute('order_id', order.id);
BugTrack.setAttributes({ user_tier: user.tier });
```

Attributes accept `string`, `number`, `boolean` and arrays of those, so numbers and booleans no longer have to be stringified.
Just like tags, they can be set on a specific scope:

```js
// Applied to all spans, logs and metrics of the application
BugTrack.getGlobalScope().setAttributes({ 'app.version': '2.1.0' });

// Applied to a single operation
BugTrack.withScope(scope => {
  scope.setAttribute('checkout.step', 'payment');
});
```

#### `beforeSendSpan` receives the streamed span format

Your `beforeSendSpan` callback now receives a `StreamedSpanJSON` object and is invoked as each span finishes, rather than for all spans of a transaction right before that transaction is sent. As in v10, it is invoked for the root span as well as for child spans.

The payload fields were renamed:

| Before (`SpanJSON`) | After (`StreamedSpanJSON`)     |
| ------------------- | ------------------------------ |
| `description`       | `name`                         |
| `data`              | `attributes`                   |
| `op`                | `attributes['bugtrack.op']`      |
| `timestamp`         | `end_timestamp`                |
| `status` (`string`) | `status` (`'ok'` or `'error'`) |

The `status` field, now only contains two statuses: `'ok'` and `'error'`.
Streamed spans always have a status (while status was optional on transaction-based spans).
Previously more fine-grained error statuses are now mapped to `'error'`.
Additional error information may be set via span attributes (e.g. `bugtrack.status.message`).

```js
// Before
BugTrack.init({
  beforeSendSpan: span => {
    if (span.op === 'db.query') {
      span.description = scrub(span.description);
      span.data['db.statement'] = scrub(span.data['db.statement']);
    }
    return span;
  },
});

// After
BugTrack.init({
  beforeSendSpan: span => {
    if (span.attributes['bugtrack.op'] === 'db.query') {
      span.name = scrub(span.name);
      span.attributes['db.query.text'] = scrub(span.attributes['db.query.text']);
    }
    return span;
  },
});
```

Returning `null` to drop a span was already disallowed in v9 and remains a no-op. Use `ignoreSpans` to filter spans.

If you cannot migrate the callback yet, opt out of span streaming and wrap `beforeSendSpan` with `BugTrack.withStaticSpan()`:

```js
BugTrack.init({
  traceLifecycle: 'static',
  beforeSendSpan: BugTrack.withStaticSpan(span => {
    span.description = scrub(span.description);
    return span;
  }),
});
```

A `beforeSendSpan` callback that does not match the configured `traceLifecycle` is **never invoked** — an unwrapped callback is ignored in `'static'` mode, and a `withStaticSpan`-wrapped callback is ignored in `'stream'` mode. Enable debug logging to surface a warning about the mismatch. Previously, an incompatible callback silently downgraded the SDK to the static lifecycle instead.

The `withStreamedSpan()` helper is now a no-op, since streamed payloads are the default. It is deprecated and will be removed in v12. You can remove the wrapper:

```js
// Before
beforeSendSpan: BugTrack.withStreamedSpan(span => span);

// After
beforeSendSpan: span => span;
```

The internal `isStreamedBeforeSendSpanCallback()` function from `@bugtrack/core` was removed.

#### Replacing `beforeSendTransaction`

`beforeSendTransaction` no-ops because no transaction events are produced.
For **scrubbing and data modification**, move the logic to `beforeSendSpan` and guard on `is_segment` to target what used to be the transaction
For **dropping** a transaction or child spans, use `ignoreSpans` (see below). The `beforeSendSpan` callback cannot drop spans.

```js
// Before
BugTrack.init({
  beforeSendTransaction: event => {
    if (event.transaction === 'GET /health') {
      return null;
    }
    event.transaction = scrubIds(event.transaction);
    return event;
  },
});

// After
BugTrack.init({
  ignoreSpans: ['GET /health'],
  beforeSendSpan: span => {
    if (span.is_segment) {
      span.name = scrubIds(span.name);
    }
    return span;
  },
});
```

Note that scope `tags` and `extra` [are not carried over to streamed spans](#scope-tags-and-extra-are-not-applied-to-spans). Use `BugTrack.setAttribute()` / `BugTrack.setAttributes()` instead.

#### Replacing `ignoreTransactions` with `ignoreSpans`

`ignoreTransactions` no-ops. Use `ignoreSpans` to match the segment span instead: when a segment span is ignored, all of its child spans are dropped with it, which is equivalent to dropping the whole transaction.

```js
// Before
BugTrack.init({
  ignoreTransactions: ['GET /health'],
});

// After
BugTrack.init({
  ignoreSpans: ['GET /health'],
});
```

`ignoreSpans` matches on the span `name` (formerly `description`). Because it applies to every span rather than just to root spans, consider narrowing the filter with the object form so that child spans sharing a name are not dropped as collateral:

```js
BugTrack.init({
  ignoreSpans: [{ name: 'GET /health', attributes: { 'bugtrack.op': 'http.server' } }],
});
```

`ignoreSpans` itself is unchanged in shape, but it now takes effect when a span **starts** rather than when the transaction is sent. Matched spans are never recorded at all, which means a matched non-segment span's children are re-parented to its parent instead of being dropped.

#### `ignoreStatusCodes` is deprecated

The `ignoreStatusCodes` option is deprecated on `httpIntegration` and `httpServerSpansIntegration` (Node and the SDKs built on it) as well as on `denoHttpIntegration` and `denoServeIntegration`. It will be removed in v12, without a direct replacement.

The filter runs on the finished transaction event, which is no longer supported span streaming. Child spans are sent as they end, before the response status code is known, so a request's spans can no longer be dropped once the status turns out to be uninteresting. The option therefore only has an effect with `traceLifecycle: 'static'`.

To keep specific requests out of BugTrack, decide before they are instrumented: Use `tracesSampler`, or ignore the request via `ignoreIncomingRequests`, which matches on the incoming request instead of on the response:

```js
BugTrack.init({
  integrations: [
    BugTrack.httpIntegration({
      ignoreIncomingRequests: urlPath => urlPath.startsWith('/admin'),
    }),
  ],
});
```

#### Opting out of span streaming

To keep the previous transaction-based model, set `traceLifecycle: 'static'`:

```js
BugTrack.init({
  traceLifecycle: 'static',

  // `beforeSendSpan` MUST be wrapped with BugTrack.withStaticSpan:
  beforeSendSpan: BugTrack.withStaticSpan(span => {
    span.description = scrub(span.description);
    return span;
  }),
});
```

In Node, Bun, Vercel Edge and Cloudflare you can also set the `BUGTRACK_TRACE_LIFECYCLE=static` environment variable instead. The static lifecycle only exists for backwards compatibility and is planned for removal in a future major version, so treat this as a temporary measure.

#### `BugTrack.spanToJSON` returns streamed span format

The `spanToJSON` helper previously returned a `SpanJSON` object. In v11, the return type was changed to `StreamedSpanJSON`, meaning the object shape is now the [same as in `beforeSendSpan`](#beforeSendSpan-receives-the-streamed-span-format).

If you're [opting out of span streaming](#opting-out-of-span-streaming), you can replace your `spanToJSON` calls with `spanToStaticSpanJSON`, which still returns the static `SpanJSON` object format.

The `spanToStreamedSpanJSON` helper, which returned this format in v10, was removed in favor of `spanToJSON`. Since the two are now equivalent, replace any calls to it:

```js
// Before (v10)
const spanJson = BugTrack.spanToStreamedSpanJSON(span);

// After (v11)
const spanJson = BugTrack.spanToJSON(span);
```

### The `enableLogs` option was removed

Affected SDKs: All SDKs.

The `enableLogs` option was removed. Logging now follows an opt-in-by-usage model similar to metrics: logs are captured whenever you call `BugTrack.logger.*` or add a logging integration (such as `consoleLoggingIntegration()` or the Pino integration). There is no longer an option to disable logging once you use a logging API or integration.

```js
// before
BugTrack.init({
  enableLogs: true,
});

// after: no option needed, logs are captured when you use a logging API or integration
BugTrack.init({});
```

### Browser sessions use `unhandled` instead of `crashed`

Affected SDKs: All SDKs running in the browser.

Browser sessions affected by an uncaught error are now recorded as `unhandled` rather than `crashed`. If you track crash-free session rates in Release Health or have alerts built on them, expect the crash-free rate to shift after upgrading.

### `page` is the default browser session lifecycle mode

Affected SDKs: All SDKs running in the browser.

The default `lifecycle` mode of `browserSessionIntegration` changed from `'route'` to `'page'`. In `'page'` mode a session is created once when the page loads and is **not** renewed on navigation. To restore the previous behaviour (a new session on load and on every navigation):

```js
BugTrack.init({
  integrations: [BugTrack.browserSessionIntegration({ lifecycle: 'route' })],
});
```

### Web vitals are reported per soft navigation

Affected SDKs: All SDKs running in the browser.

`webVitalsIntegration` (auto-registered by `browserTracingIntegration`) now reports its own set of LCP, CLS and INP for every soft navigation the browser detects through the [Soft Navigations API](https://developer.chrome.com/docs/web-platform/soft-navigations-experiment), attributed to the navigation span it belongs to.

This also changes how the initial page load is measured. Previously a page reported a single set of vitals that accumulated over the whole page lifetime. Now the page load's vitals are finalized at the first soft navigation, so **expect the values reported for page loads to drop** on apps that do client-side routing, most noticeably for CLS and INP. Aggregates such as p75s will shift after upgrading.

Reporting per soft navigation requires span streaming (`traceLifecycle: 'stream'`, the default) and is ignored in browsers without support for the Soft Navigations API (Chromium 151+). Navigations the browser does not detect as soft navigations (programmatic navigations, navigations that never paint) report no vitals at all, so coverage is lower than for page loads.

To keep the previous behaviour of one set of vitals for the whole page lifetime:

```js
BugTrack.init({
  integrations: [BugTrack.browserTracingIntegration({ webVitals: { softNavigations: false } })],
});
```

### CLS and LCP no longer report intermediate values

Affected SDKs: All SDKs running in the browser.

With soft navigation reporting enabled (the default, see above), the SDK no longer subscribes to every intermediate CLS and LCP update. `web-vitals` reports once per navigation, with the final value.

This is required for per-navigation values to be correct: `web-vitals` skips any report with a zero delta, including the forced report at a navigation boundary, so subscribing to all changes means the page load never receives its final value.

The visible effect is in Session Replay, which records `web-vital` breadcrumbs from the same instrumentation. Replays now contain one LCP and one CLS entry per navigation instead of one per intermediate update. Where soft navigation reporting is disabled or unsupported, the previous behaviour is unchanged.

### Back/forward-cache restores report their own web vitals

Affected SDKs: All SDKs running in the browser.

A page restored from the back/forward cache now reports its own LCP, CLS and INP, against the navigation span `browserTracingIntegration` starts for the restore and tagged `browser.navigation.type: bfcache`.

A restore is near-instant by construction, so these are a distinct population from page load vitals rather than more samples of the same thing. Read them through that attribute; pooling them with page loads will pull aggregates down. Set `webVitals: { bfcacheNavigations: false }` to leave restores unmeasured.

```js
BugTrack.init({
  integrations: [BugTrack.browserTracingIntegration({ webVitals: { bfcacheNavigations: false } })],
});
```

### Web vital spans no longer carry a report event

Affected SDKs: All SDKs running in the browser.

LCP and CLS spans no longer set `browser.web_vital.lcp.report_event` and `browser.web_vital.cls.report_event`. The attribute recorded whether the SDK finalized the page load's value on `pagehide` or at the first `navigation`. With per-navigation reporting (the default, see above) `web-vitals` decides when a value is final and the attribute was already never set, so it only remained for setups that turn per-navigation reporting off.

When the values are finalized is unchanged. If you have searches or dashboards keyed on the attribute, remove the filter.

### `DOMException.code` is no longer set as a tag

Affected SDKs: All SDKs running in the browser.

Events created from a `DOMException` no longer carry a `DOMException.code` tag. The `code` property is deprecated and has been replaced by `DOMException.name`, which is already available as the exception type. If you have searches or alert rules keyed on the tag, switch them to `error.type`.

### `attachStacktrace` defaults to `true`

Affected SDKs: All SDKs.

`attachStacktrace` now defaults to `true`. Events captured with `BugTrack.captureMessage`, and non-`Error` values passed to `BugTrack.captureException`, now attach a synthetic stack trace pointing to the call site. Pass `attachStacktrace: false` in `BugTrack.init` to restore the previous behavior.

Two consequences to be aware of when upgrading:

- **Issue grouping:** Grouping in BugTrack differs for events with and without stack traces, so you may see new issue groups after upgrading.
- **Release health:** Events with a stack trace are counted as errors, so a `captureMessage` call (including messages emitted by `captureConsoleIntegration`) now marks the current session as _errored_. This affects errored-session counts but does **not** mark sessions as crashed, so crash-free session rate is unaffected. If you use `captureMessage` for purely informational output, consider using BugTrack Logs instead, which is better suited and does not affect release health.

### Incoming HTTP span hooks moved to `onSpanCreated`

Affected SDKs: `@bugtrack/node` and dependents.

The deprecated `httpIntegration` / `httpServerSpansIntegration` hooks `instrumentation.requestHook`, `instrumentation.responseHook`, and `instrumentation.applyCustomAttributesOnSpan` no longer run for incoming request spans. Use `onSpanCreated` instead. For outgoing request spans, `httpIntegration` has `outgoingRequestHook`, `outgoingResponseHook`, and `outgoingRequestApplyCustomAttributes`.

In v10 these hooks ran for both directions, so which replacement you want depends on which spans your hook was mutating:

```js
// before
BugTrack.httpIntegration({
  instrumentation: {
    requestHook: (span, req) => {
      span.setAttribute('custom', true);
    },
  },
});

// after — incoming (server) spans
BugTrack.httpIntegration({
  onSpanCreated: (span, req, res) => {
    span.setAttribute('custom', true);
  },
});

// after — outgoing (client) spans
BugTrack.httpIntegration({
  outgoingRequestHook: (span, req) => {
    span.setAttribute('custom', true);
  },
});
```

### Deno `node:http` server requests are tracked as sessions

Affected SDKs: `@bugtrack/deno`.

`denoHttpIntegration` now creates [Sessions](https://docs.bugtrack.io/product/releases/health/#sessions) for incoming `node:http` requests, matching the other server SDKs. In v10 it disabled them unconditionally, so release health reported no session data for Deno servers. If you have a `release` configured, you will start seeing session aggregates for incoming requests. Pass `sessions: false` to restore the previous behavior:

```js
BugTrack.init({
  dsn: '__DSN__',
  integrations: [BugTrack.denoHttpIntegration({ sessions: false })],
});
```

`sessionFlushingDelayMS` is also configurable now, and defaults to `60000` (60s) as in the other SDKs.

### `propagateTrace` renamed to `tracePropagation`

Affected SDKs: `@bugtrack/core` and dependents.

The low-level HTTP instrumentation helpers exported from `@bugtrack/core` (`getHttpClientSubscriptions` and
`patchHttpModuleClient`) took a `propagateTrace` option, while the public `httpIntegration` and
`nativeNodeFetchIntegration` options were already named `tracePropagation`. The option is now called
`tracePropagation` at every layer, matching `tracePropagationTargets`:

```js
// before
patchHttpModuleClient(http, { propagateTrace: true });

// after
patchHttpModuleClient(http, { tracePropagation: true });
```

If you only configure `httpIntegration`, `nativeNodeFetchIntegration`, or `denoHttpIntegration`, nothing changes — those
options were already named `tracePropagation`.

This is unrelated to `propagateTraceparent` (whether the W3C `traceparent` header is sent alongside `bugtrack-trace`) and
`tracePropagationTargets` (which URLs receive trace headers). Both keep their names.

### Deno server transactions are dropped for some 3xx/4xx status codes

Affected SDKs: `@bugtrack/deno`.

`denoHttpIntegration` and `denoServeIntegration` now honor `ignoreStatusCodes`, using the same default list as
`httpIntegration` in the other server SDKs: incoming request transactions whose response status falls in
`[[401, 404], [301, 303], [305, 399]]` are dropped. Previously the option was declared but never read, so these
transactions were always kept.

Each integration owns the option for the requests it instruments — `denoHttpIntegration` for `node:http`,
`denoServeIntegration` for `Deno.serve` — so setting it on one does not affect the other. Pass your own list to change
which codes are dropped, or an empty array to keep everything:

```js
BugTrack.init({
  dsn: '__DSN__',
  integrations: [
    BugTrack.denoHttpIntegration({ ignoreStatusCodes: [] }),
    BugTrack.denoServeIntegration({ ignoreStatusCodes: [] }),
  ],
});
```

This filter runs on transaction events (`processEvent`), so it only takes effect when `traceLifecycle` is `'static'`.
The default `'stream'` lifecycle does not produce transaction events, and typical Deno apps are unaffected. Node's
`httpIntegration` has the same limitation. For that reason, [`ignoreStatusCodes` is deprecated](#ignorestatuscodes-is-deprecated)
and will be removed in v12.

Transactions that are kept now also carry the HTTP status in the top-level `response` context, as in the other server
SDKs.

`denoHttpIntegration` additionally accepts the outgoing request hooks `outgoingRequestHook`, `outgoingResponseHook` and
`outgoingRequestApplyCustomAttributes`, matching `httpIntegration`.

### `tracePropagationTargets` matching is now case-insensitive

Affected SDKs: All SDKs.

String and regular-expression matching for `tracePropagationTargets` is now case-insensitive. Previously a target had to
match the casing of the outgoing request URL exactly. In browsers this was especially surprising, because the URL is
normalized with `new URL()` before matching, which lower-cases the origin: a target written with the same casing as the
request, such as `'myApi.com'` or `/^myApi\.com/`, could therefore never match a request to `https://myApi.com`.

```js
BugTrack.init({
  // In a browser, neither of these matched a request to `https://myApi.com` in v10. In v11 both do.
  tracePropagationTargets: ['myApi.com', /^https:\/\/myApi\.com/],
});
```

If you relied on case-sensitive matching to distinguish between two targets, narrow the target so it no longer depends
on casing, or use `tracePropagationTargets` in combination with a more specific path.

As part of this, the `g` and `y` flags are ignored on `tracePropagationTargets` regular expressions. These flags made
matching stateful via `lastIndex`, so a target like `/myApi\.com/g` previously matched only every other request.

### `sendFeedback` rejects with an `Error`

Affected SDKs: All SDKs running in the browser.

`BugTrack.sendFeedback()` now rejects with an `Error` in all cases. Previously it rejected with a plain string when the request timed out, was rejected with a 403, or otherwise failed to send, while the synchronous validation paths (empty message, no client configured) already threw an `Error`. The message text itself is unchanged, and is still customizable through the `errorMessages` hint, so read it off `error.message`:

```js
try {
  await BugTrack.sendFeedback({ message: 'Hello' });
} catch (error) {
  // v10: a string on send failures, an Error on validation failures
  // v11: always an Error
  console.log(error.message);
}
```

### Span attribute changes

Affected SDKs: All SDKs.

If you reference these attributes in custom instrumentation, `beforeSendSpan`, dashboards, or alerts, update them to the new names.

#### HTTP attributes

Legacy HTTP span attributes were replaced by their current semantic-convention equivalents:

| v10 attribute                          | v11 attribute                     |
| -------------------------------------- | --------------------------------- |
| `http.host`                            | `server.address`                  |
| `http.flavor`                          | `network.protocol.version`        |
| `http.client_ip`                       | `client.address`                  |
| `http.method`                          | `http.request.method`             |
| `http.status_code`                     | `http.response.status_code`       |
| `http.status_text`                     | `http.response.status_text`       |
| `http.scheme`                          | `url.scheme`                      |
| `http.user_agent`                      | `user_agent.original`             |
| `http.request_content_length`          | `http.request.body.size`          |
| `http.response_content_length`         | `http.response.body.size`         |
| `http.decoded_response_content_length` | `http.response.body.decoded_size` |
| `http.response_transfer_size`          | `http.response.size`              |
| `http.target`                          | `url.path` + `url.query`          |
| `http.query`                           | `url.query`                       |
| `http.fragment`                        | `url.fragment`                    |
| `url.same_origin`                      | `http.request.same_origin`        |

`SanitizedRequestData` — the shape used for `http` breadcrumb data and `http.client` span data — now uses `http.request.method` instead of `http.method` as a key for the request method.

On server-side HTTP spans, the `content-length` header is now always reported as `http.request.body.size`/`http.response.body.size` instead of switching to `http.request_body_size_uncompressed` when the no encoding was present.

The `http.request.header.<key>`/`http.response.header.<key>` attributes now write the header name lowercased as previously but no longer replaces dashes (`-`) with underscores (`_`). For example, the SDK now sets `http.request.header.user-agent` rather than `http.request.header.user_agent`.

Furthermore, the values of `http.request.header.<key>`/`http.response.header.<key>` are now string arrays instead of single strings, as mandated by the semantic conventions. Headers that were sent multiple times previously had their values joined into one string with a semicolon (`;`); they now have one array entry per value. For example, the SDK now sets `http.request.header.accept-encoding` to `['gzip', 'deflate']` rather than `'gzip;deflate'`, and `http.request.header.user-agent` to `['Mozilla/5.0 ...']` rather than `'Mozilla/5.0 ...'`.

Cookies are no longer split into one attribute per cookie name (`http.request.header.cookie.<name>`/`http.request.header.set-cookie.<name>`). The SDK now sets a single `http.request.header.cookie`/`http.request.header.set-cookie` attribute that holds one `<name>=<value>` entry per cookie, in the order the cookies were sent. Sensitive cookie values are still replaced with `[Filtered]`, and `Set-Cookie` attributes such as `HttpOnly` are still dropped. For example, the SDK now sets `http.request.header.cookie` to `['session=[Filtered]', 'theme=dark']` rather than setting `http.request.header.cookie.session` to `'[Filtered]'` and `http.request.header.cookie.theme` to `'dark'`.

#### Network attributes

Network-related span attributes now use the current BugTrack semantic conventions, aligned across SDKs. If you query, transform, or alert on the legacy `net.*` fields, update those references:

| v10 attribute   | v11 attribute           |
| --------------- | ----------------------- |
| `net.host.name` | `server.address`        |
| `net.host.ip`   | `network.local.address` |
| `net.host.port` | `network.local.port`    |
| `net.peer.name` | `server.address`        |
| `net.peer.ip`   | `network.peer.address`  |
| `net.peer.port` | `network.peer.port`     |
| `net.transport` | `network.transport`     |

On database and messaging client spans, `net.peer.name` and `net.peer.port` were replaced by `server.address` and `server.port`.

Transport values also change from `ip_tcp` and `ip_udp` to `tcp` and `udp`. HTTP instrumentation reports the application protocol as `network.protocol.name: "http"` and reports its version separately in `network.protocol.version`.

Attribute availability remains runtime-dependent. For example, browser and Worker APIs do not expose socket peer details, so those spans only include the network information their runtime provides. Client IP address collection remains controlled by `dataCollection.userInfo` where the runtime exposes it.

#### Messaging and database attributes

- Legacy messaging (`messaging.*`) span attributes on the AMQP instrumentation were replaced by their current semantic-convention equivalents: `messaging.destination.name`, `messaging.rabbitmq.destination.routing_key`, `messaging.message.id`, `messaging.message.conversation_id`, `messaging.operation.name`, `network.protocol.name`, `network.protocol.version`, and `url.full`. `messaging.destination_kind` is no longer emitted.
- The database span attributes `db.system`, `db.name`, `db.operation`, `db.statement` and `db.mongodb.collection` were renamed to `db.system.name`, `db.namespace`, `db.operation.name`, `db.query.text` and `db.collection.name`.
- Mongoose spans report `db.system.name: 'mongodb'` instead of `'mongoose'`. Mongoose is an ODM, not a database system.
- SQL query spans carry a new `db.query.summary` attribute holding the [summary](https://opentelemetry.io/docs/specs/semconv/database/database-spans/#generating-a-summary-of-the-query) of the sanitized statement (`SELECT "User"`). It is set in both trace lifecycles, so it is available whether or not the span is [named after it](#span-name-changes).
- The Redis and ioredis instrumentations no longer emit `db.connection_string`. The connection is described by `server.address` and `server.port` instead.

#### GenAI attributes

- The gen_ai cache token attributes `gen_ai.usage.cache_creation_input_tokens` and `gen_ai.usage.cache_read_input_tokens` were renamed to `gen_ai.usage.cache_creation.input_tokens` and `gen_ai.usage.cache_read.input_tokens`.
- The `gen_ai.system` span attribute was renamed to `gen_ai.provider.name` across all AI integrations.
- The `gen_ai.request.available_tools` span attribute was renamed to `gen_ai.tool.definitions` across all AI integrations.
- The `gen_ai.tool.input` span attribute was renamed to `gen_ai.tool.call.arguments` across all AI integrations.
- The `gen_ai.tool.output` span attribute was renamed to `gen_ai.tool.call.result` across all AI integrations.
- The Vercel AI token attributes `gen_ai.usage.input_tokens.cached`, `gen_ai.usage.input_tokens.cache_write`, and `gen_ai.usage.output_tokens.reasoning` were renamed to `gen_ai.usage.cache_read.input_tokens`, `gen_ai.usage.cache_creation.input_tokens`, and `gen_ai.usage.reasoning.output_tokens`.
- The deprecated `gen_ai.tool.type` span attribute is no longer set on tool spans.
- The `ai.pipeline.name` and `ai.streaming` span attributes on Vercel AI spans were renamed to `gen_ai.pipeline.name` and `gen_ai.response.streaming`.
- The `langchain.chain.name` span attribute on LangChain chain spans was renamed to `gen_ai.pipeline.name`. The attribute is omitted when the chain is unnamed, rather than writing `unknown_chain`.
- The `gen_ai.prompt` span attribute is no longer set by the Anthropic integration. The legacy Completions API's `prompt` is now reported as a user message on `gen_ai.input.messages`, like every other request shape.

#### Other attributes

- The `code.filepath` and `code.function` span attributes on `ui.long_animation_frame` spans were renamed to `code.file.path` and `code.function.name`.
- The `fs_error` span attribute on `file` spans was replaced by `error.type`. The value changed from the full error message to just the syscall's error code instead (`ENOENT`).
- The Cloudflare-specific `bugtrack.cloudflare_tracer` span attribute is no longer set. `@bugtrack/cloudflare` now creates spans through the shared `BugTrackTracerProvider`, so spans emitted via `@opentelemetry/api` no longer carry a marker distinguishing them from other BugTrack spans.
- The `url.path.params.<key>` attribute was removed from the TanStack Router (library) integration. The replacement is `url.path.parameter.<key>` and holds the same values.
- The `navigation.route.id` attribute set by the Vue Router instrumentation was renamed to `router.navigation.route.id`. It holds the same value (the matched route's name). The attribute moved to the `router.*` namespace to separate client-side router navigations from browser navigations.
- The `faas.execution` and `faas.id` attributes on `function.aws` spans in `@bugtrack/aws-serverless` were renamed to `faas.invocation_id` and `cloud.resource_id`. They hold the same values (the Lambda request ID and the invoked function ARN). Lambda `Invoke` spans created by `awsIntegration` also report the response's request ID on `faas.invocation_id` instead of `faas.execution`.
- The deprecated `koa.name` attribute is no longer set on Koa `router` and `middleware` spans. Router spans carry the route on `http.route` and middleware spans the handler name on `code.function.name`, both of which were already set alongside it.

#### Attribute constants

Span attributes now use the shared `@bugtrack/conventions` package under the hood.
The deprecated `semanticAttributes` re-export was removed. Import span attribute constants from `@bugtrack/core` directly.
`SEMANTIC_ATTRIBUTE_BUGTRACK_SOURCE` (`bugtrack.source`) was removed. Use the `bugtrack.segment.name.source` attribute instead and make sure to only set it on segment/root spans.
`bugtrack.segment.name.source` is only set on the root span. Setting it on a child span is a no-op: `setAttribute` ignores it, and a value passed in a child span's initial attributes is dropped when the span is linked to its parent.

### Span operation (`op`) changes

Affected SDKs: All SDKs.

Span ops are now aligned to a smaller, framework-neutral, convention-backed set. The detail that used to live in the op (framework, library, method name, trigger, or lifecycle phase) is preserved in span attributes such as `code.function.name`, `bugtrack.origin`, `db.system.name`, `db.operation.name`, `faas.trigger`, and framework-specific attributes.

These changes are not caught by TypeScript. If you filter, group, or alert on span ops — in dashboards, dynamic sampling rules, `ignoreSpans`, or `beforeSendSpan` — update them to the new ops below.

**Backend HTTP, handlers, middleware & routers:**

| Area                                                                 | Before                                                                                                                                                                                                                     | After         |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Request handlers (Express, Koa, Connect, Fastify, Elysia, NestJS, …) | `request_handler.<library>`, `handler.nestjs`                                                                                                                                                                              | `handler`     |
| Hono `app.request()` in-process dispatch                             | `hono.request`                                                                                                                                                                                                             | `http.server` |
| Web-server middleware                                                | `middleware.express`, `middleware.koa`, `middleware.hono`, `middleware.elysia`, `middleware.nestjs`, `middleware.nuxt`, `middleware.nitro`, `middleware.tanstackstart`, `hook.fastify`, `http.server.middleware` (Next.js) | `middleware`  |
| Backend router layers                                                | `router.express`, `router.koa`, `router.hapi`                                                                                                                                                                              | `router`      |
| Hapi server extensions                                               | `server.ext.hapi`                                                                                                                                                                                                          | `middleware`  |
| NestJS setup & lifecycle handlers                                    | `app_creation.nestjs`, `request_context.nestjs`, `event.nestjs`                                                                                                                                                            | `function`    |

**Framework functions:**

| Area                                                                                                      | Before                                                                                                                                                                                              | After      |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Loaders, actions & server functions (Next.js, Remix, React Router, SvelteKit, SolidStart, TanStack Start) | `function.nextjs`, `function.sveltekit.load`, `function.react_router.loader`, `function.remix.document_request`, `loader.remix`, `action.remix`, `function.server_action`, `function.tanstackstart` | `function` |

**Frontend & UI:**

| Area                                     | Before                                                                                                                               | After                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Frontend routing                         | `ui.angular.routing`, `ui.sveltekit.routing`, `ui.ember.transition`                                                                  | `router`                                                   |
| React, Vue & Svelte component lifecycles | `ui.react.mount`/`render`/`update`, `ui.svelte.init`/`update`, Vue `render`/`update`/`mount`/`create`/`activate`/`unmount`/`destroy` | `ui.mount`, `ui.render`, `ui.update`, `ui.unmount`         |
| Angular tracing decorators               | `ui.angular.init` (`TraceDirective`/`TraceClass`), `ui.angular.<method>` (`TraceMethod`)                                             | `ui.mount`, `function`                                     |
| Ember route hooks, runloop & components  | `ui.ember.route.<hook>`, `ui.ember.runloop.<queue>`, `ui.ember.component.render`/`definition`/`init`                                 | `function`, `ui.task`, `ui.render`/`ui.resolve`/`ui.mount` |
| Browser paint entries                    | `paint`                                                                                                                              | `browser.paint`                                            |

**Databases, cache & messaging:**

| Area                                  | Before                                                                                                                                              | After                                             |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Redis commands / connect              | `db.redis`, `db.redis.connect`                                                                                                                      | `db.query`, `db`                                  |
| Nuxt & Nitro storage (unstorage)      | `cache.has_item`, `cache.get_item`, `cache.get_items`, `cache.get_keys`, `cache.set_item`, `cache.set_items`, `cache.remove_item`, `cache.clear`, … | `cache.get`, `cache.put`, `cache.remove`          |
| Kafka, AMQP & OTel-inferred messaging | `message`, `message.produce`, `message.consume`                                                                                                     | `queue.publish`, `queue.receive`, `queue.process` |
| AWS SQS & SNS messaging commands      | `rpc`                                                                                                                                               | `queue.publish`, `queue.receive`                  |

**RPC & Gen AI:**

| Area                                                     | Before                                      | After                                    |
| -------------------------------------------------------- | ------------------------------------------- | ---------------------------------------- |
| tRPC                                                     | `rpc.server`                                | `rpc`                                    |
| GCP gRPC calls                                           | `grpc.<service>`                            | `grpc`                                   |
| AWS Bedrock inference                                    | `rpc`                                       | `gen_ai.chat`, `gen_ai.generate_content` |
| Gen AI fallbacks & model metadata (Vercel AI, LangGraph) | `gen_ai.unknown`, `ai.run`, `gen_ai.models` | `function`                               |

**FaaS, serverless & HTTP clients:**

| Area                                           | Before                                                                | After                                      |
| ---------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------ |
| AWS Lambda functions                           | `function.aws.lambda`                                                 | `function.aws`                             |
| GCP functions                                  | `function.gcp.http`, `function.gcp.event`, `function.gcp.cloud_event` | `function.gcp`                             |
| Firebase functions                             | `http.request`                                                        | `function.gcp`                             |
| Cloudflare cron, email & workflow steps        | `faas.cron`, `faas.email`, `function.step.do`                         | `function`                                 |
| OTel-inferred FaaS spans (from `faas.trigger`) | arbitrary trigger strings used verbatim                               | `http.server`, `queue.process`, `function` |
| GCP HTTP client                                | `http.client.<service>`                                               | `http.client`                              |
| Prefetch HTTP requests                         | `http.client.prefetch`, `http.server.prefetch`                        | `http.client`, `http.server`               |

**Casing normalized to snake_case:** Some `browser.*` and `ui.*` ops used inconsistent casing and are now aligned to snake_case:

| Before                          | After                              |
| ------------------------------- | ---------------------------------- |
| `ui.long-task`                  | `ui.long_task`                     |
| `ui.long-animation-frame`       | `ui.long_animation_frame`          |
| `browser.unloadEvent`           | `browser.unload_event`             |
| `browser.domContentLoadedEvent` | `browser.dom_content_loaded_event` |
| `browser.loadEvent`             | `browser.load_event`               |
| `browser.TLS/SSL`               | `browser.tls_ssl`                  |
| `browser.DNS`                   | `browser.dns`                      |

### LangGraph no longer emits `create_agent` spans

Affected SDKs: All server-side SDKs.

The LangGraph instrumentation no longer emits `gen_ai.create_agent` spans when a graph is compiled. `gen_ai.invoke_agent` and `gen_ai.execute_tool` spans are unaffected. If you reference `create_agent` spans in dashboards or alerts, update them accordingly.

### Express: errors are captured automatically

Affected SDKs: All server-side SDKs that support Express.

`expressIntegration()` now captures errors thrown from your route handlers automatically, so calling `setupExpressErrorHandler(app)` is no longer necessary — the call can be removed. It is deprecated and will be removed in the next major version. To customize which errors are captured, pass `shouldHandleError` to `expressIntegration()` (by default, 5xx errors and errors without a resolvable status are captured, while 3xx/4xx errors are not).

If you prefer to capture errors yourself, set `expressIntegration({ shouldHandleError: false })` to opt out of automatic capture entirely, and call `BugTrack.captureException` from your own error-handling middleware.

The `expressErrorHandler` and `patchExpressModule` exports are deprecated for the same reason and will be removed in the next major version. The export of `expressErrorHandler` and `setupExpressErrorHandler` is moved from `@bugtrack/core` to `@bugtrack/server-utils`.

The `setupExpressErrorHandler` and `expressErrorHandler` no longer accept a `shouldHandleError` option, and the `ExpressHandlerOptions` type was removed. Set the callback on `expressIntegration()` instead:

```diff
 BugTrack.init({
-  integrations: [BugTrack.expressIntegration()],
+  integrations: [
+    BugTrack.expressIntegration({
+      shouldHandleError(error) {
+        return Number(error.statusCode ?? 500) >= 400;
+      },
+    }),
+  ],
 });

-BugTrack.setupExpressErrorHandler(app, {
-  shouldHandleError(error) {
-    return (error.statusCode ?? 500) >= 400;
-  },
-});
```

`setupExpressErrorHandler(app)` keeps working for the time being. It captures 5xx errors and errors without a status, and cannot be filtered in the error handler.

### `onUnhandledRejectionIntegration`: no warning before `Error` rejections in `strict` mode

Affected SDKs: `@bugtrack/node` and all dependents.

In `strict` mode, `onUnhandledRejectionIntegration` printed the warning `This error originated either by throwing inside of an async function without a catch block, or by rejecting a promise which was not handled with .catch(). The promise rejected with the reason:` in front of every unhandled rejection. It is now printed only when the rejection reason has no stack trace, which matches Node.js. A rejection with an `Error` reason prints the error alone.

The process still exits with code `1` and the reason is still written to `stderr` in both cases. If you match on that warning text in log processing or in tests, update it.

### Span name changes

Affected SDKs: All SDKs.

With [span streaming](#span-streaming-is-now-the-default) enabled (the default), span names are now **low cardinality**, following the [BugTrack span name conventions](https://conventions.bugtrack.dev/names/).

If you [opt out of span streaming](#opting-out-of-span-streaming), span names remain unchanged.

Two things hold throughout this section:

- Names that were already low cardinality mostly did not change, and are identical in both trace lifecycles (for example, a parameterized route in a pageload span like `/users/:id/details`).
- Every attribute named below is set in **both** trace lifecycles, so whatever a name no longer carries stays available on an attribute either way.

The following span names were adjusted:

| Span op                                                                                       | Before                                                                                                    | Example                                                                        | After                                                                                                                                                                               | Example                                                |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `pageload`                                                                                    | The parameterized route, or the raw URL path if the SDK couldn't resolve one                              | `/users/:id`, `/users/123`                                                     | The parameterized route, or `Pageload` if the SDK has none                                                                                                                          | `/users/:id`, `Pageload`                               |
| `navigation`, `navigation.redirect`                                                           | The parameterized route, or the raw URL path if the SDK couldn't resolve one                              | `/users/:id`, `/users/123`                                                     | The parameterized route, or `Navigation` if the SDK has none                                                                                                                        | `/users/:id`, `Navigation`                             |
| `resource.*`                                                                                  | The resource URL, relative to the page origin for same-origin resources                                   | `/assets/app.js`                                                               | The resource domain, or `Resource` if the SDK has none                                                                                                                              | `cdn.example.com`, `Resource`                          |
| `browser.*` (navigation timing)                                                               | The document URL                                                                                          | `https://example.com/users/123?ref=x`                                          | A static name per timing phase. The URL stays on `url.full`                                                                                                                         | `DNS lookup`, `Request`, `Load event`                  |
| `http.server`                                                                                 | The request method and route, or the raw URL path if the SDK couldn't resolve one                         | `GET /users/:id`, `GET /users/123`                                             | The request method and route when one is known, otherwise just the method                                                                                                           | `GET /users/:id`, `GET`                                |
| `http.client`, `http.client.stream`                                                           | The request method and sanitized URL                                                                      | `GET https://api.example.com/users/123`                                        | The request method and the domain, or just the method if there is no domain                                                                                                         | `GET api.example.com`, `GET`                           |
| `router`                                                                                      | Framework-specific, sometimes containing the raw URL                                                      | `/users/123`, `SvelteKit Route Change`                                         | The span's `http.route`, or `Router` if the SDK has none                                                                                                                            | `/users/:id`, `Router`                                 |
| `handler`                                                                                     | Framework-specific, often carrying the request method                                                     | `GET /users/:id`, `route-handler`, `getUser`                                   | The span's `http.route`, or `Request handler` if the SDK has none                                                                                                                   | `/users/:id`, `Request handler`                        |
| `function`                                                                                    | Integration-specific, sometimes the segment span's name                                                   | `serverAction/updateUser`, `LOADER routes/users.$id`                           | The span's `code.function.name`. The previous name is kept as the span description                                                                                                  | `updateUser`, `loader`                                 |
| `function` (Angular `TraceMethod`)                                                            | The decorator's `name` option in angle brackets                                                           | `<getUser>`, `<unnamed>`                                                       | The decorator's `name` option, or `Function execution` if it has none                                                                                                               | `Login.ngOnInit`, `getUsers`, `Function execution`     |
| `function` (SvelteKit)                                                                        | The route the wrapped function ran for, or the raw URL path if the SDK couldn't resolve one               | `/users/[id]`, `/users/123`, `GET /api/users/[id]`                             | The name of the wrapped function                                                                                                                                                    | `load`, `GET`                                          |
| `function` (Ember route hooks)                                                                | The full route name                                                                                       | `slow-loading-route.index`                                                     | The hook the span wraps, matching its `code.function.name`. The route moves to `bugtrack.description`                                                                                 | `beforeModel`, `model`, `setupController`              |
| `function` (React Router route hooks)                                                         | The route the hook ran for, the raw URL path if React Router matched no pattern, or the fetcher key       | `/users/:id`, `/users/123`, `Fetcher fetcher-1`                                | The hook the span wraps, matching its `code.function.name`. The previous name moves to `bugtrack.description`                                                                         | `loader`, `action`, `clientLoader`, `fetcher`          |
| `function` (NestJS `@OnEvent` handlers)                                                       | The event the handler listens to, prefixed with `event `                                                  | `event user.created`                                                           | The event the handler listens to, which is also its `code.function.name`                                                                                                            | `user.created`                                         |
| `function` (TanStack Start server functions)                                                  | The request method and the server function's request path, or its name once the middleware resolves it    | `GET /_serverFn/abc123`, `GET /_serverFn/testLog`                              | The server function's name, or `serverFn` until the global function middleware resolves it                                                                                          | `testLog`, `serverFn`                                  |
| `function.gcp`                                                                                | The request method and path for HTTP functions, otherwise the trigger's event or trigger type             | `POST /users`, `google.pubsub.topic.publish`, `firebase.function.http.request` | The function name, or `Serverless function execution` if the SDK cannot resolve one                                                                                                 | `myFunction`, `Serverless function execution`          |
| `function.aws`                                                                                | The Lambda function name                                                                                  | `my-function`                                                                  | Unchanged, except that the SDK now falls back to `Serverless function execution` if it cannot resolve the function name                                                             | `my-function`, `Serverless function execution`         |
| `graphql`                                                                                     | The graphql phase and, for operations, the operation name                                                 | `query GetUser`, `graphql.parse`, `graphql.resolve user.0.name`                | The operation type, or the processing type where there is none                                                                                                                      | `GraphQL query`, `GraphQL parse`, `GraphQL resolve`    |
| `gen_ai.chat`, `gen_ai.embeddings`, `gen_ai.generate_content`                                 | `{operation} {model}`, or `{operation} unknown` if the model is missing                                   | `chat gpt-4`, `chat unknown`                                                   | `{operation} {model}`, or `{operation}` if the model is missing                                                                                                                     | `chat gpt-4`, `chat`                                   |
| `gen_ai.invoke_agent`                                                                         | The LangChain chain name, prefixed with `chain` rather than the operation                                 | `chain format_prompt`, `chain unknown_chain`                                   | `{operation} {name}`, where the name is the span's `gen_ai.agent.name`, `gen_ai.pipeline.name` or `gen_ai.function_id`, in that order, or `{operation}` if the span carries none    | `invoke_agent format_prompt`, `invoke_agent`           |
| `mcp.server`                                                                                  | The method and its target, including the resource URI                                                     | `resources/read file:///docs/api.md`, `tools/call get-weather`                 | The method alone for resource methods. Tool and prompt names are unchanged                                                                                                          | `resources/read`, `tools/call get-weather`             |
| `mcp.notification.client_to_server`, `mcp.notification.server_to_client`                      | The notification method name                                                                              | `notifications/tools/list_changed`                                             | The notification method name, or `MCP notification` if the message carries none                                                                                                     | `notifications/tools/list_changed`, `MCP notification` |
| `queue.publish`                                                                               | Integration-specific                                                                                      | `publish my-exchange`, `send my-topic`                                         | The messaging operation type and the destination, or just the operation type when the destination has no name                                                                       | `send my-exchange`, `send`                             |
| `queue.process`                                                                               | Integration-specific, sometimes containing per-message data                                               | `my-queue process`, `order.created.12345 process`                              | The messaging operation type and the destination, or just the operation type when the destination has no name                                                                       | `process my-queue`, `process`                          |
| `queue.receive`                                                                               | The kafkajs operation name                                                                                | `poll my-topic`                                                                | The messaging operation type and the destination                                                                                                                                    | `receive my-topic`                                     |
| `cache.*`                                                                                     | The cache key(s), or for dataloader the operation and loader name                                         | `user:123`, `dataloader.load usersLoader`                                      | The cache operation                                                                                                                                                                 | `cache.get`, `cache.put`, `cache.remove`               |
| `ui.mount`, `ui.render`, `ui.update`, `ui.unmount`                                            | The component name in angle brackets, sometimes with a framework prefix                                   | `<UserList>`, `Vue <Root>`, `Application Render`, `init`                       | The unwrapped component name, or the op's fallback (`Component mount`/`render`/`update`/`unmount`) if the SDK has none                                                              | `UserList`, `Root`, `Component mount`                  |
| `ui.task`                                                                                     | A static label for the work                                                                               | `runloop`                                                                      | `UI task`                                                                                                                                                                           | `UI task`                                              |
| `ui.action.click`                                                                             | The pageload or navigation span's name, including `Pageload`/`Navigation` fallbacks                       | `/users/:id`, `Pageload`                                                       | The span's `router.navigation.route.id`, `url.template` or `http.route`, or `Click` if the SDK has none                                                                             | `UserProfile`, `/users/:id`, `Click`                   |
| `ui.interaction.click`, `ui.interaction.hover`, `ui.interaction.drag`, `ui.interaction.press` | The element's DOM path                                                                                    | `body > button.submit`                                                         | The annotated component name, or `Click`/`Hover`/`Drag`/`Key press`                                                                                                                 | `SubmitButton`, `Click`                                |
| `ui.webvital.lcp`                                                                             | The LCP element's DOM path, or `Largest contentful paint`                                                 | `body > img#hero`                                                              | The annotated component name, or `Largest contentful paint`                                                                                                                         | `HeroImage`, `Largest contentful paint`                |
| `ui.webvital.cls`                                                                             | The first layout-shift source's DOM path, or `Layout shift`                                               | `body > div.banner`                                                            | The annotated component name, or `Layout shift`                                                                                                                                     | `Banner`, `Layout shift`                               |
| `db`, `db.query` (SQL)                                                                        | The statement the driver ran                                                                              | `SELECT * FROM "User" WHERE id = $1`                                           | A summary of it, or, where there is no statement, the next template the driver can fill: the operation and table, the namespace, the database system, and `Database operation` last | `SELECT "User"`, `postgresql`                          |
| `db` (mongodb)                                                                                | The serialized command, or `mongodb.<operation>` where there is none                                      | `mongodb.find`                                                                 | The operation and the collection, the database namespace when there is no collection, or `mongodb` when the SDK has neither                                                         | `find users`, `mongodb`                                |
| `db` (mongoose)                                                                               | `mongoose.<Model>.<operation>`                                                                            | `mongoose.BlogPost.findOne`                                                    | The operation and the collection, the database namespace when there is no collection, or `mongodb` when the SDK has neither                                                         | `findOne blogposts`                                    |
| `db` (supabase)                                                                               | The query builder call and the table, or `auth <method>` for auth calls                                   | `select(...) from(users)`, `auth signInWithPassword`                           | The operation and the table, or the dotted auth method                                                                                                                              | `select users`, `auth.signInWithPassword`              |
| `db.query` (redis, ioredis)                                                                   | The serialized command, with its arguments redacted, or `redis-<command>` on the diagnostics-channel path | `set test-key [1 other arguments]`, `redis-SET`                                | The operation and the connection, the operation and the redis function for `FCALL`/`FCALL_RO`, or `redis` when the SDK knows neither                                                | `SET localhost:6379`, `fcall my_func`, `redis`         |

#### Browser navigation timing spans

The spans for the phases of a document load were all named after the document URL, which put the raw
URL on ten spans of every pageload. None of these ops has an attribute template in the conventions, so
each phase now gets a static name:

| Span op                            | Name                     |
| ---------------------------------- | ------------------------ |
| `browser.cache`                    | `Cache lookup`           |
| `browser.dns`                      | `DNS lookup`             |
| `browser.connect`                  | `Connect`                |
| `browser.tls_ssl`                  | `TLS handshake`          |
| `browser.redirect`                 | `Redirect`               |
| `browser.request`                  | `Request`                |
| `browser.response`                 | `Response`               |
| `browser.unload_event`             | `Unload event`           |
| `browser.dom_content_loaded_event` | `DOMContentLoaded event` |
| `browser.load_event`               | `Load event`             |

These spans now carry the document URL on `url.full` in both trace lifecycles, subject to the
`dataCollection.urlQueryParams` option. Match on that attribute in `ignoreSpans` and `tracesSampler`
rules that used to match these names.

#### Serverless function spans

`function.gcp` spans are named after the function, which the SDK reads from the `FUNCTION_TARGET` or
`K_SERVICE` environment variable. This covers `@bugtrack/google-cloud-serverless` and the firebase
functions integration in `@bugtrack/node`.

Whatever the name no longer carries stays on the span as an attribute:

- `faas.name` — the function name the span is named after.
- `gcp.function.context.*` — the fields of the trigger event, including the event type the span used to be named after.
- `http.request.method` and `url.path` — for HTTP-triggered functions, the method and path the span used to be named after.

`function.aws` spans in `@bugtrack/aws-serverless` were already named after the Lambda function, so
their names are unchanged. The only new behaviour is the fallback: if neither the invocation context
nor the `AWS_LAMBDA_FUNCTION_NAME` environment variable yields a function name, the span is named
`Serverless function execution` instead of carrying an empty name. These spans continue to carry the
function name on `faas.name`, the request URL on `url.full`, and the invocation details on
`aws.lambda.*` and `aws.cloudwatch.logs.*`. Their `bugtrack.segment.name.source` is now `component`
rather than `custom`, matching the other FaaS spans: the name comes from the function, not from the
user. This applies in both trace lifecycles.

#### SvelteKit function spans

The spans around `wrapLoadWithBugTrack`, `wrapServerLoadWithBugTrack` and `wrapServerRouteWithBugTrack` are
named after the function they wrap (`load`, or the HTTP method a `+server.js` route handler is exported
as) rather than after the route it ran for. The route stays on `http.route` (`url.template` for the
client-side universal load span) and the request path on `url.path`, so `ignoreSpans` and `tracesSampler`
rules that matched these names have to match those attributes instead.

Their span description is unchanged: each span carries a `bugtrack.description` attribute holding the
name it had before. The same applies to the spans SvelteKit's own tracing emits (`sveltekit.load`,
`sveltekit.resolve`, `sveltekit.form_action`, ...), which the SDK marks as `function` spans.

#### Filtering and sampling

When span streaming is enabled (i.e. by default) `ignoreSpans` is evaluated when a span **starts**, at which point a span might not yet have its final name:

- An unresolved pageload or navigation span might be named `Pageload`/`Navigation` and may receive its resolved route name later, so filters matching a URL path no longer apply to it.
- Browser `resource.*` names now only hold the domain the resource was loaded from, not the entire URL.
- A database query span is named after its summary from the start, so filters matching a full SQL statement no longer apply.

Match on attributes instead, for example:

```js
BugTrack.init({
  // Before
  ignoreSpans: ['/health', 'SELECT * FROM health_check'],

  // After
  ignoreSpans: [
    { attributes: { 'bugtrack.op': 'pageload', 'url.path': '/health' } },
    { attributes: { 'db.query.text': 'SELECT * FROM health_check' } },
  ],
});
```

The same applies to `tracesSampler`, which also runs prior to span start. A web framework like Express matches the route
_after_ that point, so an `http.server` span is named `GET` when your rule is evaluated and not `GET /health`.
Name-based rules stop matching **silently**: no error, no warning, just unexpected quota
usage. No route attribute is set at that point either, so match on `url.path`:

```js
BugTrack.init({
  // Before
  tracesSampler: ({ name, inheritOrSampleWith }) => inheritOrSampleWith(name === 'GET /health' ? 0 : 1),

  // After
  tracesSampler: ({ attributes, inheritOrSampleWith }) =>
    inheritOrSampleWith(attributes?.['url.path'] === '/health' ? 0 : 1),
});
```

#### HTTP spans

`http.server` requests that resolve to a route are **unchanged**, because those names were already low cardinality. Only requests the SDK cannot parameterize are affected.

Outgoing requests never resolve to a route, so **every** `http.client` name changes: the path, query and fragment are dropped and only the domain is kept. The full URL remains available on `url.full`, and outgoing request spans now also carry a `url.domain` attribute. A request with no domain to fall back on, such as a data URL or a relative URL that the SDK cannot resolve against a page origin, is named after the HTTP method alone.

#### Routing and request handler spans

Only the Express, Koa and Hapi integrations resolve a route template for `router` spans.

The Express, Fastify, Hapi and Elysia integrations resolve a route template for `handler` spans.

NestJS has no route template when the span starts, so its request handler spans are named `Request handler`.

The handler function name stays on an attribute: `nestjs.callback` for NestJS, and `code.function.name` for Elysia, which now sets it on its handler spans. Elysia request handler spans also carry `http.route` now.

#### GraphQL spans

The graphql operation name and the resolver field path are no longer part of a span name. They remain available on the `graphql.operation.name` and `graphql.field.path` attributes.
Every graphql span now carries a `graphql.processing.type` attribute (`parse`, `validate`, `execute` or `resolve`).

`useOperationNameForRootSpan` no longer renames the enclosing root span (`GET /graphql` stays `GET /graphql`, instead of becoming `GET /graphql (query GetUser)`).
The operations are still recorded on that span's `bugtrack.graphql.operation` attribute, as long as the option stays enabled (the default). Disabling it skips both, as before.

Because the URL path is gone from `http.client` names, `graphqlClientIntegration` no longer appends the operation to the outgoing request span name (`POST https://api.example.com/graphql (query GetUser)` becomes `POST api.example.com`). Outgoing GraphQL request spans now carry the operation on the `graphql.operation.name` and `graphql.operation.type` attributes instead, and it also stays on the request breadcrumb's `graphql.operation` data.

#### AI spans

LangChain agent spans now lead with the operation, like LangGraph and Vercel AI ones: `chain format_prompt` becomes `invoke_agent format_prompt`, and a chain the SDK cannot name becomes `invoke_agent` rather than `chain unknown_chain`.
The chain name remains available on `gen_ai.pipeline.name`. LangGraph agent names and Vercel AI `functionId`s are unchanged.

#### MCP spans

URIs are no longer part of an `mcp.server` span name. The URI remains available on the `mcp.resource.uri` attribute.

#### Messaging spans

Messaging span names now read `<operation type> <destination>` in every integration. The amqplib, kafkajs and NestJS BullMQ span names change: `my-queue process` became `process my-queue`, amqplib's `publish` became `send`, and the kafkajs batch span's `poll` became `receive`. The operation name is recorded on the `messaging.operation.name` attribute.

An amqplib span's destination is the exchange it uses, or the routing key when it uses the default exchange. RabbitMQ binds every queue to the default exchange under a key equal to the queue's own name, so `sendToQueue` spans are named after their queue (`send my-queue`) instead of dropping the destination. `messaging.destination.name` reports the same value, and the routing key remains on `messaging.rabbitmq.destination.routing_key` in full.

AWS SQS `SendMessage`, `SendMessageBatch` and `ReceiveMessage`, and SNS `Publish`, are messaging spans (e.g. `queue.publish`) rather than `rpc` ones now. Every other command on those clients, such as `DeleteMessage`, stays `rpc`. Their names follow the messaging conventions too, so the operation comes first (`my-queue receive` becomes `receive my-queue`, `my-topic send` becomes `send my-topic`). A streamed SNS `Publish` to a platform endpoint is named `send`, because the endpoint ARN it used to carry ends in a per-device id (`endpoint/GCM/myapp/<uuid> send`). The full ARN remains on `messaging.destination.name`.

Because a name built from an operation type has to be able to say which operation it means, the NestJS BullMQ, AWS SNS and AWS SQS `SendMessage` spans now carry the `messaging.operation.type` attribute they name themselves after. The other messaging integrations already set it.

#### Cache spans

Cache keys are no longer part of a cache span name. They remain available on the `cache.key` attribute, and every cache span now also carries a `cache.operation` attribute (`get`, `put`, `remove`), which is the value the name is built from. This affects the redis/ioredis cache spans (with `cachePrefixes` set on the redis integration), the Nuxt and Nitro storage spans, and the dataloader spans.

A Redis command whose key matches `cachePrefixes` now starts as a `cache.*` span instead of being converted from a `db.query` span at response time. `ignoreSpans` is evaluated at span start, so filters can match these spans by their cache op and name. A failed cache command reports as a cache span too, where it previously stayed a `db.query` span.
For the Redis cache integration, the `maxCacheKeyLength` option no longer has an effect if span streaming is enabled, as it only affected the span name based on the cache key.

A dataloader span no longer carries the loader's `name` either (`dataloader.load usersLoader` becomes `cache.get`). The loader `name` is reported on the `db.collection.name` attribute instead.

#### UI spans

Component spans from the React profiler, Vue mixins, Svelte `trackComponent`, Angular `TraceDirective`/`TraceClass`, and Ember's initial load drop the angle brackets (and Vue's `Vue ` prefix) from the name. Vue's `Application Render` becomes `Root`, while Ember's `init` becomes `Component mount`. Where no component name is known, the fallback follows the op: `Component mount`, `Component update`, `Component render`, or `Component unmount`. Ember runloop spans become `UI task`. The original name is on `bugtrack.description` so `ignoreSpans` and `beforeSendSpan` rules that matched `<UserList>` or `Vue <Root>` have to match that attribute, or the unwrapped name.

Click idle spans (`ui.action.click`) are no longer named after the pageload/navigation span, so they no longer inherit `Pageload` or `Navigation`. They take `router.navigation.route.id`, `url.template` or `http.route` from that route span, in that order, or fall back to `Click`. The route span's `router.navigation.route.id`, `url.template`, `http.route`, `url.path` and `url.full` are copied onto the click span, so the route it happened on is still queryable. Event Timing and INP `ui.interaction.*` spans are named after `ui.component_name` when the element is annotated, otherwise `Click`/`Hover`/`Drag`/`Key press`. The DOM path they used to use as a name is on `browser.web_vital.inp.target`, which is also what the description is derived from. Spotlight's built-in `ignoreSpans` filter matches that attribute. `browser.web_vital.inp.target` and `ui.component_name` are set in both trace lifecycles, so static-mode users get them too.

LCP and CLS spans follow the same pattern: a component name when one is annotated, otherwise `Largest contentful paint` / `Layout shift`. Their DOM paths stay on `browser.web_vital.lcp.element` and `browser.web_vital.cls.source.1`, the first of the layout shift's sources. Long task and long animation frame names are unchanged (`Main UI thread blocked`).

#### Database spans

The `pg`, `postgres.js`, `mysql`, `mysql2`, `knex`, `tedious`, Prisma, Nitro `db0` and Cloudflare D1 instrumentations all name their query spans the same way. SQL query spans are named after the summary of the statement rather than the statement itself. A statement that touches no table (`SELECT NOW()`) summarizes to the bare operation (`SELECT`). The full, sanitized statement remains available on `db.query.text`, and the summary on the new [`db.query.summary` attribute](#messaging-and-database-attributes).

Supabase query spans drop the builder call from the name (`select(...) from(users)` becomes `select users`); the query modifiers stay on the `db.query` attribute. Supabase auth spans are named after the method they call (`auth signInWithPassword` becomes `auth.signInWithPassword`, `auth (admin) createUser` becomes `auth.admin.createUser`). An auth call has neither a table nor a namespace to build a name from.

A mongoose span's name is built from `db.collection.name`, so it holds the collection (`blogposts`) rather than previously the model (`BlogPost`). The related [`db.system.name` change](#messaging-and-database-attributes) from `mongoose` to `mongodb` applies here too.

Redis has no statement to summarize so redis and ioredis `db.query` spans are named after the operation and the connection instead of the command that was sent. The command and its arguments remain available on `db.query.text`.

Connect and pool spans keep their names: `pg.connect`, `pg-pool.connect`, `mysql2.connect`, `redis-connect` and `generic-pool.acquire` remain unchanged.

### AI integrations no longer trace non-inference operations

Affected SDKs: All server-side SDKs.

AI integrations now only trace model invocations, tool calls, and agent invocations. Spans are no longer emitted for operations that don't run model inference, such as:

- Anthropic `messages.countTokens`, `models.retrieve`, and `models.get`.
- LangGraph `gen_ai.create_agent` on graph compilation (`gen_ai.invoke_agent` and `gen_ai.execute_tool` spans are unaffected).

If you reference these spans in dashboards or alerts, update them accordingly.

### Fastify: `setupFastifyErrorHandler` is deprecated

Affected SDKs: All server-side SDKs.

`fastifyIntegration` is now a single, channel-based plugin that instruments Fastify v3.21 through v5, including error capture. Calling `setupFastifyErrorHandler(app)` is no longer required — errors are captured automatically once the integration is added. `setupFastifyErrorHandler` is therefore deprecated and will be removed in the next major.

Because the integration owns error capture, `setupFastifyErrorHandler` no longer accepts a `shouldHandleError` option. Set it on `fastifyIntegration` instead — it applies to every supported Fastify version:

```diff
 BugTrack.init({
-  integrations: [BugTrack.fastifyIntegration()],
+  integrations: [
+    BugTrack.fastifyIntegration({
+      shouldHandleError(_error, _request, reply) {
+        return reply.statusCode >= 500;
+      },
+    }),
+  ],
 });

-BugTrack.setupFastifyErrorHandler(app, {
-  shouldHandleError(_error, _request, reply) {
-    return reply.statusCode >= 500;
-  },
-});
```

### `@bugtrack/nextjs`

**Tracing removed from generated templates:** Tracing was removed from the generated Pages Router API handler, Edge API handler, and Middleware wrapper templates. Route handlers and middleware are still instrumented automatically, so no action is required for most users.

**`tunnelRoute` requests now run through your middleware:** Webpack builds no longer skip your middleware for tunnel route requests. If your middleware blocks unauthenticated requests globally, exclude the tunnel route in its `matcher`, which requires a fixed string `tunnelRoute` instead of `true`.

**Unified `reactComponentAnnotation` option:** React component annotation is now configured through a single top-level `reactComponentAnnotation` option that applies to both webpack and Turbopack builds:

```js
export default withBugTrackConfig(nextConfig, {
  reactComponentAnnotation: {
    enabled: true,
    ignoredComponents: ['MyComponent'],
  },
});
```

The two bundler-specific options it replaces are deprecated but still work, and will be removed in v12:

- `webpack.reactComponentAnnotation`
- `_experimental.turbopackReactComponentAnnotation`

If both a bundler-specific option and the top-level one are set, the bundler-specific one wins for that bundler.

Note that v10.30.0 deprecated a top-level `reactComponentAnnotation` in favour of `webpack.reactComponentAnnotation`, and v11 removed it. This reinstates the top-level option with broader meaning: it now drives Turbopack builds as well, which the old one never did. If you moved to `webpack.reactComponentAnnotation` for v10, moving back to the top level is the forward path.

On Turbopack, component annotation requires Next.js 16+. The SDK now warns at build time if annotation is enabled on an older Next.js version, where it previously did nothing silently.

**Default `environment` on Vercel no longer has a `vercel-` prefix:** On Vercel, the SDK now defaults `environment` to the value of `VERCEL_TARGET_ENV` (`production`, `preview`, or a custom environment name) instead of `vercel-production` / `vercel-preview`. Update alert rules, dashboards and saved searches that reference the old names, or keep them by setting `environment` explicitly.

**Vercel AI no longer supported on Edge runtime:** We now rely on diagnostics channels for our Vercel AI instrumentation, which does not work on the Edge runtime. Because of this, monitoring of the `ai` package is no longer supported on Edge. Note that Edge is deprecated.

### Cloudflare: `nodejs_compat` compatibility flag is now required

Affected SDKs: `@bugtrack/cloudflare`.

The SDK now requires the `nodejs_compat` compatibility flag instead of `nodejs_als`. Update your `wrangler.toml` (or `wrangler.jsonc`):

```diff
- compatibility_flags = ["nodejs_als"]
+ compatibility_flags = ["nodejs_compat"]
```

### Cloudflare: `wrapRequestHandler` moved to `@bugtrack/cloudflare/request`

Affected SDKs: `@bugtrack/cloudflare`.

`wrapRequestHandler` is no longer available from the main `@bugtrack/cloudflare` entry point. Import it from the dedicated subpath instead:

```diff
- import { wrapRequestHandler } from '@bugtrack/cloudflare';
+ import { wrapRequestHandler } from '@bugtrack/cloudflare/request';
```

### Cloudflare: the Vite plugin auto-instruments your Worker by default

Affected SDKs: `@bugtrack/cloudflare`.

`bugtrackCloudflareVitePlugin()` now wraps your Worker entry — and any Durable Object, Workflow or WorkerEntrypoint class listed in your wrangler config — at build time. Entries you already wrapped yourself are left untouched, so no action is required for most users. Opt out with the new top-level `autoInstrumentation` option:

```js
bugtrackCloudflareVitePlugin({ autoInstrumentation: false });
```

The experimental opt-in this replaces was removed:

```diff
- bugtrackCloudflareVitePlugin({ _experimental: { autoInstrumentation: true } });
+ bugtrackCloudflareVitePlugin();
```

### Cloudflare: rate limiter bindings no longer emit spans

Affected SDKs: `@bugtrack/cloudflare`.

Calls to rate limiter bindings (`env.MY_RATE_LIMITER.limit()`) no longer create a span. The removed span had the op `rpc`, the origin `auto.faas.cloudflare.rate_limit`, and the attribute `rpc.service: cloudflare.rate_limit`. Remove any dashboard, alert, or `ignoreSpans` entry that references it.

### `@bugtrack/nuxt`: the server config is bundled, `--import` is no longer needed

The SDK now bundles `bugtrack.server.config.ts` into the Nitro server build, where it initializes itself when the server starts. Instrumentation happens at build time, so preloading the config file is no longer necessary.

Remove the `--import` flag from your production start command:

```bash
# before
node --import ./.output/server/bugtrack.server.config.mjs .output/server/index.mjs

# after
node .output/server/index.mjs
```

Old start commands keep working: the SDK still emits a file at the old path, but it only prints a reminder that the flag can be removed. If you preload a file that calls `BugTrack.init` yourself, that init wins and the bundled one is skipped.

The same applies in development. Remove the `NODE_OPTIONS` preload:

```bash
# before
NODE_OPTIONS='--import ./.nuxt/dev/bugtrack.server.config.mjs' nuxt dev

# after
nuxt dev
```

Since no preload is needed anymore, the `autoInjectServerBugTrack` option (`'top-level-import'` and `'experimental_dynamic-import'`) and `experimental_entrypointWrappedFunctions` are deprecated. Remove them from your `bugtrack` module options as the default behavior replaces both. They will be deleted in the next major version.

### `@bugtrack/ember` is now a v2 addon with manual setup

Affected SDKs: `@bugtrack/ember`.

`@bugtrack/ember` is now a [v2 (Embroider) addon](https://rfcs.emberjs.com/id/0507-embroider-v2-package-format/), so it builds cleanly under Embroider and Vite in addition to classic builds. Because v2 addons cannot auto-configure the host app, BugTrack is no longer wired up from `config/environment.js` and no longer registers its own initializer. You now call `BugTrack.init()` yourself and opt into performance instrumentation explicitly. A full walkthrough lives in [`packages/ember/UPGRADE.md`](./packages/ember/UPGRADE.md).

**1. Initialize BugTrack in `app/app.ts` instead of `config/environment.js`.** Remove the `'@bugtrack/ember'` block from `config/environment.js` and call `init()` before your `Application` class:

```ts
// config/environment.js
ENV.bugtrackDsn = process.env.E2E_TEST_DSN;
```

```typescript
// app/app.ts
import Application from '@ember/application';
import Resolver from 'ember-resolver';
import loadInitializers from 'ember-load-initializers';
import config from 'my-app/config/environment';
import * as BugTrack from '@bugtrack/ember';

BugTrack.init({
  dsn: config.bugtrackDsn,
  tracesSampleRate: 1.0,
  // all @bugtrack/browser options are supported
});

export default class App extends Application {
  modulePrefix = config.modulePrefix;
  podModulePrefix = config.podModulePrefix;
  Resolver = Resolver;
}

loadInitializers(App, config.modulePrefix);
```

The former `@bugtrack/ember` config keys map onto arguments you now pass directly: `bugtrack` options become `BugTrack.init()` options, and the `disable*` performance flags move to `instrumentAppInstancePerformance()` (see below). `disablePerformance` no longer exists as a single switch — omit the instance-initializer entirely to disable performance instrumentation.

**2. Opt into performance instrumentation with an instance-initializer.** Automatic performance instrumentation is gone; add it yourself:

```typescript
// app/instance-initializers/bugtrack-performance.ts
import type ApplicationInstance from '@ember/application/instance';
import { instrumentAppInstancePerformance } from '@bugtrack/ember';

export function initialize(appInstance: ApplicationInstance): void {
  instrumentAppInstancePerformance(appInstance, {
    // former config/environment flags live here now, e.g.:
    // disableRunloopPerformance: false,
    // disableInstrumentComponents: false,
  });
}

export default { initialize };
```

FastBoot is detected automatically, so client-side instrumentation is skipped during server rendering with no extra configuration.

**3. `instrumentRoutePerformance` is unchanged.** Wrapping individual routes works exactly as before:

```typescript
// app/routes/posts.ts
import Route from '@ember/routing/route';
import { instrumentRoutePerformance } from '@bugtrack/ember';

class PostsRoute extends Route {
  async model() {
    return this.store.findAll('post');
  }
}

export default instrumentRoutePerformance(PostsRoute);
```

### React Router: Vite plugin moved to `@bugtrack/react-router/vite`

Affected SDKs: `@bugtrack/react-router`.

`bugtrackReactRouter`, `bugtrackOnBuildEnd`, `makeConfigInjectorPlugin` and the `BugTrackReactRouterBuildOptions` type are no longer available from the main `@bugtrack/react-router` entry point. Import them from the dedicated subpath instead:

```diff
// vite.config.ts
- import { bugtrackReactRouter } from '@bugtrack/react-router';
+ import { bugtrackReactRouter } from '@bugtrack/react-router/vite';
```

```diff
// react-router.config.ts
- import { bugtrackOnBuildEnd } from '@bugtrack/react-router';
+ import { bugtrackOnBuildEnd } from '@bugtrack/react-router/vite';
```

### Remix: Vite plugin moved to `@bugtrack/remix/vite`

Affected SDKs: `@bugtrack/remix`.

`bugtrackRemixVitePlugin` is no longer available from the main `@bugtrack/remix` entry point. Import it from the dedicated subpath instead:

```diff
// vite.config.ts
- import { bugtrackRemixVitePlugin } from '@bugtrack/remix';
+ import { bugtrackRemixVitePlugin } from '@bugtrack/remix/vite';
```

The plugin now also applies the build-time instrumentation transform. If you added `bugtrackOrchestrionPlugin()` from `@bugtrack/server-utils/orchestrion/vite` to your Vite config manually, remove it. Opt out with `bugtrackRemixVitePlugin({ buildTimeInstrumentation: false })`.

It also injects debug IDs and uploads source maps once you pass `org`, `project` and `authToken` — opt out with `bugtrackRemixVitePlugin({ sourcemaps: { injectDebugIds: false } })`.

### React: Simpler React Router setup via `@bugtrack/react/react-router`

Affected SDKs: `@bugtrack/react`.

`@bugtrack/react` gained a new `@bugtrack/react/react-router` entry point that pulls the required React Router hooks (`useLocation`, `useNavigationType`, `matchRoutes`, `createRoutesFromChildren`) from `react-router` for you, so you no longer have to thread them through `reactRouterBrowserTracingIntegration` yourself:

```diff
- import * as BugTrack from '@bugtrack/react';
- import { useEffect } from 'react';
- import { createRoutesFromChildren, matchRoutes, useLocation, useNavigationType } from 'react-router';
+ import * as BugTrack from '@bugtrack/react';
+ import { reactRouterBrowserTracingIntegration } from '@bugtrack/react/react-router';

  BugTrack.init({
    integrations: [
-     BugTrack.reactRouterBrowserTracingIntegration({
-       useEffect,
-       useLocation,
-       useNavigationType,
-       createRoutesFromChildren,
-       matchRoutes,
-     }),
+     reactRouterBrowserTracingIntegration(),
    ],
  });
```

The `wrapReactRouterRouting`, `wrapUseRoutes`, `wrapCreateBrowserRouter` and `wrapCreateMemoryRouter` helpers are re-exported from `@bugtrack/react/react-router` as well.

This entry requires `react-router` to be resolvable — it is declared as an optional peer dependency and supports React Router v6, v7 and v8. If you are on React Router v6 with only `react-router-dom` installed, either add `react-router` as a dependency or keep importing `reactRouterBrowserTracingIntegration` from `@bugtrack/react` and pass the hooks explicitly.

The existing `@bugtrack/react` API is unchanged and keeps working; passing the hooks there is now optional too (`useEffect` in particular is no longer used and can be omitted).

Additionally — for **every** `@bugtrack/react` routing setup, not just the new entry — the order in which you add the browser tracing integration and wrap your routes no longer matters.

## 3. Removed APIs

### `@bugtrack/core` / All SDKs

- `@bugtrack/core` now exports only isomorphic code. Browser-only exports live on `@bugtrack/core/browser` and server-only exports on `@bugtrack/core/server`, and neither subpath re-exports the shared surface any more. This keeps server-only code (HTTP instrumentation, ANR, postgres and sql helpers) out of browser bundles. Most of these APIs are also re-exported by the platform SDKs (`@bugtrack/node`, `@bugtrack/browser`, ...), which is unchanged, so this only affects code importing straight from `@bugtrack/core`. TypeScript reports it as `has no exported member`.

```js
// before
import { loadModule, trpcMiddleware } from '@bugtrack/core';
import type { BrowserClientReplayOptions } from '@bugtrack/core';

// after
import { loadModule, trpcMiddleware } from '@bugtrack/core/server';
import type { BrowserClientReplayOptions } from '@bugtrack/core/browser';
```

- The internal, deprecated `addAutoIpAddressToUser` export was removed.
- `Scope.clear()` was removed. To reset scope state, re-initialize the SDK or run your code in a fresh scope via `withScope`/`withIsolationScope`.
- The deprecated positional `spanOrigin` argument of `instrumentFetchRequest` was removed. Pass an options object (e.g. `{ spanOrigin }`) as the last argument instead.
- The `createSpanEnvelope` function and the `SpanEnvelope` / `SpanItem` types were removed. They existed only to send standalone (v1) spans as their own segment envelope, which the SDK no longer does. Standalone spans are gone; spans are sent either on their transaction or, with span streaming, as streamed spans (`StreamedSpanEnvelope`).
- The `disableInstrumentationWarnings` option and the `MissingInstrumentationContext` type were removed. Now that instrumentation is channel-based, the SDK can no longer detect the "you imported a framework before `BugTrack.init()`" case, so the warning it gated and the context it attached no longer exist.
- The deprecated `sendDefaultPii` option was removed. Use [`dataCollection`](#senddefaultpii-is-replaced-by-datacollection) instead.
- The `_experiments.enableMetrics` and top-level `enableMetrics` options were removed. Metrics are now captured whenever you use a metric API (`BugTrack.metrics.*`), so you can simply omit the option. The `_experiments.beforeSendMetric` callback moved to the top-level `beforeSendMetric` option.

```js
// before
BugTrack.init({
  _experiments: {
    enableMetrics: true,
    beforeSendMetric: metric => {
      return metric;
    },
  },
});

// after
BugTrack.init({
  beforeSendMetric: metric => {
    return metric;
  },
});
```

- The `_experiments.enableLogs` and top-level `enableLogs` options were removed. Logs are now captured whenever you use a logging API (`BugTrack.logger.*`) or add a logging integration, so you can simply omit the option.

```js
// before
BugTrack.init({
  _experiments: {
    enableLogs: true,
  },
});

// after: no option needed
BugTrack.init({});
```

- The deprecated `trackFetchStreamPerformance` option of `browserTracingIntegration` was removed. To track the duration of streamed fetch response bodies, add `fetchStreamPerformanceIntegration()` to your `integrations` array instead.

```js
// before
BugTrack.init({
  integrations: [BugTrack.browserTracingIntegration({ trackFetchStreamPerformance: true })],
});

// after
BugTrack.init({
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.fetchStreamPerformanceIntegration()],
});
```

### `@bugtrack/browser`

- The `console` option was removed from `breadcrumbsIntegration` in `@bugtrack/browser` and `@bugtrack/deno`. Console breadcrumbs now come from the default `consoleIntegration`: filter out the `Console` integration to disable them, or add `consoleIntegration()` if you set `defaultIntegrations: false`.
- The experimental `_experiments.enableStandaloneClsSpans` and `_experiments.enableStandaloneLcpSpans` options were removed from both `browserTracingIntegration` and `webVitalsIntegration`. CLS and LCP are no longer configurable: they are recorded as measurements on the pageload span, unless span streaming is enabled (`traceLifecycle: 'stream'`), in which case they are sent as dedicated spans.
- INP is now always sent as a web vital span (streamed when span streaming is enabled, standalone otherwise) that carries its value as a `browser.web_vital.inp.value` attribute. Previously, with span streaming disabled, INP was sent as a standalone span that carried its value as a span measurement.

- `browserTracingIntegration` no longer captures spans created by `performance.mark()` and `performance.measure()` by default. Add `userTimingIntegration()` to continue capturing them. The `ignorePerformanceApiSpans` option moved to the new integration as `ignore`.

```js
// before
BugTrack.init({
  integrations: [
    BugTrack.browserTracingIntegration({
      ignorePerformanceApiSpans: ['third-party-mark'],
    }),
  ],
});

// after
BugTrack.init({
  integrations: [
    BugTrack.browserTracingIntegration(),
    BugTrack.userTimingIntegration({
      ignore: ['third-party-mark'],
    }),
  ],
});
```

- The experimental `_experiments.enableInteractions` option was removed from `browserTracingIntegration`. Interaction spans (`ui.action.click` and `ui.interaction.click`) now live in the standalone `interactionsIntegration`. Since this was the only experimental option, `browserTracingIntegration` no longer accepts an `_experiments` object at all.

```js
// before
BugTrack.init({
  integrations: [
    BugTrack.browserTracingIntegration({
      _experiments: { enableInteractions: true },
    }),
  ],
});

// after
BugTrack.init({
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.interactionsIntegration()],
});
```

The `idleTimeout`, `finalTimeout` and `childSpanTimeout` options of interaction spans are no longer inherited from `browserTracingIntegration` and are configured on `interactionsIntegration` instead, using the same defaults as before.

### `@bugtrack/node` / Server-side SDKs

- `BugTrackContextManager` is no longer exported. It is no longer needed now that BugTrack does not set up OpenTelemetry by default.
- The `OpenTelemetryServerRuntimeOptions` type was removed. Its only remaining option, `enableOpenTelemetrySetup`, is part of the SDK-specific options types (e.g. `NodeOptions`).
- The deprecated `honoIntegration` was removed. Use the [`@bugtrack/hono`](https://www.npmjs.com/package/@bugtrack/hono) SDK to instrument Hono.
- The `connect` instrumentation was removed.
- The deprecated `prismaInstrumentation` option was removed. It was no longer used, as Prisma works out of the box.
- The `registerEsmLoaderHooks` option was removed. All instrumentation is now channel-based (via `@bugtrack/server-utils`), so the SDK no longer registers `import-in-the-middle` ESM loader hooks and the option no longer had any effect.
- The deprecated `BugTrackHttpInstrumentation` and `BugTrackNodeFetchInstrumentation` exports were removed. Use `instrumentHttpOutgoingRequests()` and the `nativeNodeFetchIntegration` respectively.
- The `generateInstrumentOnce` export was removed (from `@bugtrack/node` and the framework SDKs that re-exported it). It wrapped OpenTelemetry's `registerInstrumentations` and is no longer needed now that instrumentation is channel-based.
- The `@bugtrack/node/init` and `@bugtrack/node/preload` entry points were removed. Create your own instrument file that calls `BugTrack.init()` and preload it with `node --import ./instrument.mjs app.js` instead.
- The `preloadOpenTelemetry()` function was removed. All instrumentation is now channel-based via `orchestrion` and is set up when the instrumented module loads, so preloading is no longer needed.
- The `@bugtrack/node/loader` entry point was removed. Use `node --import @bugtrack/node/import` instead.
- (Astro) The `@bugtrack/astro/loader` entry point was removed. Use `node --import @bugtrack/astro/import` instead.
- (AWS Lambda) The `@bugtrack/aws-serverless/loader` entry point was removed. Use `node --import @bugtrack/aws-serverless/import` instead.
- (Google Cloud) The `@bugtrack/google-cloud-serverless/loader` entry point was removed. Use `node --import @bugtrack/google-cloud-serverless/import` instead.
- (Next.js) The `@bugtrack/nextjs/loader` entry point was removed. Use `node --import @bugtrack/nextjs/import` instead.
- (Remix) The `@bugtrack/remix/loader` entry point was removed. Use `node --import @bugtrack/remix/import` instead.
- (TanStack Start) The `@bugtrack/tanstackstart-react/loader` entry point was removed. Use `node --import @bugtrack/tanstackstart-react/import` instead.
- (Fastify) The deprecated `setShouldHandleError` method was removed, along with the `shouldHandleError` option on `setupFastifyErrorHandler`. Configure it on `fastifyIntegration` instead. See [Fastify: `setupFastifyErrorHandler` is deprecated](#fastify-setupfastifyerrorhandler-is-deprecated).
- (AWS Lambda) The deprecated `disableAwsContextPropagation` option was removed. It no longer had any effect.
- (AWS Lambda) The deprecated `startTrace` option was removed. It no longer had any effect; to disable tracing, set `tracesSampleRate` to `0`.
- (AWS Lambda) The deprecated `tryPatchHandler` function was removed. It was no longer used.
- (Express) The deprecated `patchExpressModule(options)` signature was removed. Use `patchExpressModule(moduleExports, getOptions)` instead.
- (Express) The `shouldHandleError` option was removed from `setupExpressErrorHandler` and `expressErrorHandler`, along with the `ExpressHandlerOptions` type. Configure it on `expressIntegration()` instead. See [Express: errors are captured automatically](#express-errors-are-captured-automatically).
- (Express) `ExpressIntegrationOptions` is no longer exported from `@bugtrack/core`. Import it from `@bugtrack/node` instead — that version is the one `expressIntegration()` accepts, and it carries `shouldHandleError`.
- (Fastify) The deprecated `instrumentFastify` and `handleFastifyError` exports were removed. `fastifyIntegration` now instruments Fastify (v3.21–v5) and captures errors on its own, so neither export is needed. See [Fastify: `setupFastifyErrorHandler` is deprecated](#fastify-setupfastifyerrorhandler-is-deprecated).
- The `@bugtrack/node-core/light/otlp` entry point was removed, along with its optional `@opentelemetry/exporter-trace-otlp-http` peer dependency. `openTelemetryIntegration` is now exported directly from every server-side SDK, so `BugTrack.openTelemetryIntegration()` needs no extra import or install.
- The `setupOtlpTracesExporter` and `collectorUrl` options were removed, and the integration no longer sets up a span exporter, span processor, or tracer provider. Configure your own exporter and point it at `BugTrack.getOtlpTracesEndpoint(dsn)`, or at your collector's URL if you route through one. See [Connecting BugTrack to your OpenTelemetry traces](#connecting-bugtrack-to-your-opentelemetry-traces).
- The deprecated `httpServerSpansIntegration` `instrumentation.{requestHook,responseHook,applyCustomAttributesOnSpan}` option was removed. Use `onSpanCreated` instead. `httpServerSpansIntegration` only covers incoming requests; the outgoing hooks (`outgoingRequestHook`, `outgoingResponseHook`, `outgoingRequestApplyCustomAttributes`) are on `httpIntegration`.

#### `httpIntegration` options were consolidated

`httpIntegration` option names now match `httpServerIntegration` / `httpServerSpansIntegration` and the other server SDKs. The deprecated `instrumentation` hooks were removed.

| Removed option                                | Replacement                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `trackIncomingRequestsAsSessions`             | `sessions`                                                                      |
| `maxIncomingRequestBodySize`                  | `maxRequestBodySize`                                                            |
| `ignoreIncomingRequestBody`                   | `ignoreRequestBody`                                                             |
| `dropSpansForIncomingRequestStatusCodes`      | `ignoreStatusCodes`                                                             |
| `incomingRequestSpanHook`                     | `onSpanCreated`                                                                 |
| `instrumentation.requestHook`                 | `onSpanCreated` (incoming) or `outgoingRequestHook` (outgoing)                  |
| `instrumentation.responseHook`                | `onSpanCreated` (incoming) or `outgoingResponseHook` (outgoing)                 |
| `instrumentation.applyCustomAttributesOnSpan` | `onSpanCreated` (incoming) or `outgoingRequestApplyCustomAttributes` (outgoing) |

```js
// before
BugTrack.httpIntegration({
  trackIncomingRequestsAsSessions: false,
  maxIncomingRequestBodySize: 'small',
  ignoreIncomingRequestBody: url => url.includes('/health'),
  dropSpansForIncomingRequestStatusCodes: [404],
  incomingRequestSpanHook: (span, req, res) => {
    span.setAttribute('custom', true);
  },
  instrumentation: {
    responseHook: () => {
      void flushIfServerless();
    },
  },
});

// after
BugTrack.httpIntegration({
  sessions: false,
  maxRequestBodySize: 'small',
  ignoreRequestBody: url => url.includes('/health'),
  ignoreStatusCodes: [404],
  onSpanCreated: (span, req, res) => {
    span.setAttribute('custom', true);
  },
  outgoingResponseHook: () => {
    void flushIfServerless();
  },
});
```

Note that `ignoreStatusCodes` is itself [deprecated](#ignorestatuscodes-is-deprecated) and will be removed in v12.

### `@bugtrack/cloudflare`

- The `@bugtrack/cloudflare/nodejs_compat` subpath export was removed. Since `nodejs_compat` is now required for all users, the main `@bugtrack/cloudflare` entry point includes everything that was previously only available via the subpath.

```diff
- import * as BugTrack from '@bugtrack/cloudflare/nodejs_compat';
+ import * as BugTrack from '@bugtrack/cloudflare';
```

- The deprecated `instrumentD1WithBugTrack` export was removed. `withBugTrack()` automatically instruments all D1 bindings via `env`.

```diff
  import * as BugTrack from '@bugtrack/cloudflare';

  export default withBugTrack(
    (env) => ({ dsn: env.BUGTRACK_DSN }),
    {
      async fetch(request, env, ctx) {
-       const db = BugTrack.instrumentD1WithBugTrack(env.DB);
-       const result = await db.prepare('SELECT * FROM users').all();
+       const result = await env.DB.prepare('SELECT * FROM users').all();
      },
    },
  );
```

- The `enableRpcTracePropagation` option was removed. Trace context is no longer appended to every RPC call on `env`. List the bindings you call in `rpcTracePropagationBindings` instead. Strings match a binding name exactly, regular expressions match by pattern, and both match case-insensitively. The option covers RPC method calls only, because they carry the trace context as a trailing argument that a non-BugTrack receiver would see as a real argument. `stub.fetch()` and service binding `fetch()` carry it in HTTP headers, so they propagate regardless of this option. Receivers no longer take the option at all: an instrumented Durable Object or WorkerEntrypoint reads the trace context whenever a caller sends it.

```diff
  export default BugTrack.withBugTrack(
    (env) => ({
      dsn: env.BUGTRACK_DSN,
-     enableRpcTracePropagation: true,
+     rpcTracePropagationBindings: ['ORDERS', /^SVC_/],
    }),
    handler,
  );
```

`rpcTracePropagationBindings` follows the matching rules `tracePropagationTargets` has in v11: casing does not matter on either side, and the `g` and `y` flags are ignored on regular expressions, because they made matching stateful via `lastIndex`. The one difference is that a string target has to equal the whole binding name, so `'DB'` does not cover a binding named `MY_DB`.

- The `instrumentPrototypeMethods` option of `instrumentDurableObjectWithBugTrack` was removed. A Durable Object's prototype methods are now wrapped unconditionally, so every RPC method is instrumented and there is no longer an option to turn this on. Delete the option from your config.

```diff
  export const MyDO = BugTrack.instrumentDurableObjectWithBugTrack(
    (env) => ({
      dsn: env.BUGTRACK_DSN,
-     instrumentPrototypeMethods: true,
    }),
    MyDOBase,
  );
```

- The `honoIntegration` was removed. Use the dedicated [`@bugtrack/hono`](https://www.npmjs.com/package/@bugtrack/hono) package instead, which provides a middleware that handles error capturing automatically.

```diff
- import * as BugTrack from '@bugtrack/cloudflare';
+ import { bugtrack } from '@bugtrack/hono/cloudflare';

  const app = new Hono();
+ app.use(bugtrack());
```

### `@bugtrack/opentelemetry`

- `getTraceContextForScope` was removed. Scope-to-trace-context resolution now goes through the shared core implementation.
- The `@opentelemetry/core` peer dependency was removed; its APIs are now vendored internally.
- `getBugTrackResource` was removed.
- OpenTelemetry resources are no longer collected, and `contexts.otel.resource` was dropped from events. As a result, the `OTEL_SERVICE_NAME` and `OTEL_RESOURCE_ATTRIBUTES` environment variables are no longer read by the SDK.

### AI integrations

- The `enableTruncation` and `streamGenAiSpans` flags were removed. The new default is no truncation and to always stream gen AI spans.
- The internal `bugtrack.sdk_meta.gen_ai.input.messages.original_length` span attribute was removed.
- (Vercel AI) The internal JSON-stringify workaround for array span attributes was removed.
- AI integrations are no longer available in the browser SDK. They remain available in the server-side SDKs.
- The AI instrumentation code moved out of `@bugtrack/core` into `@bugtrack/server-utils`. If you imported any AI helper **directly from `@bugtrack/core`**, import it from `@bugtrack/server-utils` instead (or keep importing it from your platform SDK, e.g. `@bugtrack/node`, if it re-exported that helper before — platform SDK availability is unchanged from v10). Affected helpers: `instrumentOpenAiClient`, `instrumentAnthropicAiClient`, `instrumentGoogleGenAIClient`, `instrumentWorkersAiClient`, `createLangChainCallbackHandler`, `instrumentLangChainEmbeddings`, `instrumentStateGraph`, `instrumentStateGraphCompile`, `instrumentCreateReactAgent`.
- The `addVercelAiProcessors` helper was removed. It was an internal building block for setting up Vercel AI span processing by hand; `vercelAIIntegration()` now wires this up on its own, so add that integration instead of calling `addVercelAiProcessors` directly.
- (Vercel Edge) `vercelAIIntegration` was removed from `@bugtrack/vercel-edge`; Vercel AI is not instrumented on the Edge runtime. `@bugtrack/nextjs` keeps the export on its Edge build as a no-op (so `import { vercelAIIntegration }` from `@bugtrack/nextjs` still resolves in edge-compiled instrumentation files), with the real instrumentation running only in the Node runtime.
- (Cloudflare & Deno) `vercelAIIntegration` no longer post-processes the OpenTelemetry spans emitted by the `ai` SDK. Instrumentation now goes solely through the channel-based instrumentation, the same as the other server SDKs.
- The following low-level AI exports are no longer part of the public API (they were provider-instrumentation internals exported from `@bugtrack/core`):
  - Attribute/stream/util helpers: `extractOpenAiRequestAttributes`, `addOpenAiRequestAttributes`, `addOpenAiResponseAttributes`, `extractOpenAiRequestParameters`, `instrumentOpenAiStream`, `extractAnthropicRequestAttributes`, `addAnthropicRequestAttributes`, `addAnthropicResponseAttributes`, `instrumentAsyncIterableStream`, `instrumentMessageStream`, `extractGoogleGenAIRequestAttributes`, `addGoogleGenAIRequestAttributes`, `addGoogleGenAIResponseAttributes`, `instrumentGoogleGenAIStream`, `getProviderMetadataAttributes`, `getTruncatedJsonString`, `shouldEnableTruncation`, `resolveAIRecordingOptions`, `wrapToolsWithSpans`, `extractLLMFromParams`, `extractAgentNameFromParams`, `instrumentCompiledGraphInvoke`.
  - Integration-name constants: `OPENAI_INTEGRATION_NAME`, `ANTHROPIC_AI_INTEGRATION_NAME`, `GOOGLE_GENAI_INTEGRATION_NAME`, `LANGCHAIN_INTEGRATION_NAME`, `LANGGRAPH_INTEGRATION_NAME`.
  - Types: `OpenAiClient`, `OpenAiOptions`, `InstrumentedMethod`, `AnthropicAiClient`, `AnthropicAiOptions`, `AnthropicAiResponse`, `AnthropicAiInstrumentedMethod`, `GoogleGenAIClient`, `GoogleGenAIChat`, `GoogleGenAIOptions`, `GoogleGenAIResponse`, `GoogleGenAIInstrumentedMethod`, `GoogleGenAIIstrumentedMethod`, `WorkersAiClient`, `WorkersAiOptions`, `LangChainOptions`, `LangChainIntegration`, `LangGraphOptions`, `LangGraphIntegration`, `CompiledGraph`.

### `@bugtrack/react-router`

`@bugtrack/react-router` is now out of beta. With this, the SDK fully relies on React Router's instrumentation API for
tracing loaders and actions.

- The deprecated server wrappers `wrapServerLoader` and `wrapServerAction` were removed. Loaders and
  actions are instrumented automatically via the instrumentation API - export
  `instrumentations = [BugTrack.createBugTrackServerInstrumentation()]` from your `entry.server.tsx`
  instead of wrapping them individually.
- The deprecated `bugtrackHandleRequest` export was removed. Use `wrapBugTrackHandleRequest` instead.

The deprecated `sourceMapsUploadOptions` option was removed from `bugtrackReactRouter()`. Move its fields to the root level of the `bugtrackConfig` passed to `bugtrackReactRouter()`. Note that `enabled: false` becomes `sourcemaps: { injectDebugIds: false }`.

### Browser and Node profiling

The legacy per-transaction profiling sampling options were removed. Configure session-based profiling with `profileSessionSampleRate` and choose a `profileLifecycle`:

- Use `profileLifecycle: 'trace'` to start and stop profiling automatically with active traces.
- Use `profileLifecycle: 'manual'` to control profiling explicitly through the profiler start and stop methods.

### `@bugtrack/profiling-node`

- The `prune-profiler-binaries` script was removed.

### `@bugtrack/nextjs`

`withBugTrackConfig` and the `BugTrackBuildOptions` type moved to the `@bugtrack/nextjs/config` entry point and are no
longer exported from `@bugtrack/nextjs`:

```js
// next.config.mjs

// before
import { withBugTrackConfig } from '@bugtrack/nextjs';

// after
import { withBugTrackConfig } from '@bugtrack/nextjs/config';
```

The no-op `withBugTrackConfig` passthroughs that the client and edge builds exported were removed along with it.

The following top-level options in `withBugTrackConfig` / the `bugtrack` config were removed. They were deprecated in
10.30.0, when most of them moved under the `webpack` option; use the replacement listed below instead:

| Removed option                          | Replacement                                                             |
| --------------------------------------- | ----------------------------------------------------------------------- |
| `autoInstrumentServerFunctions`         | `webpack.autoInstrumentServerFunctions`                                 |
| `autoInstrumentMiddleware`              | `webpack.autoInstrumentMiddleware`                                      |
| `autoInstrumentAppDirectory`            | `webpack.autoInstrumentAppDirectory`                                    |
| `automaticVercelMonitors`               | `webpack.automaticVercelMonitors`                                       |
| `excludeServerRoutes`                   | `webpack.excludeServerRoutes`                                           |
| `reactComponentAnnotation`              | `webpack.reactComponentAnnotation`                                      |
| `unstable_bugtrackWebpackPluginOptions`   | Removed entirely, see [below](#removed-unstable-bundler-plugin-options) |
| `disableBugTrackWebpackConfig`            | `webpack.disableBugTrackConfig`                                           |
| `disableLogger`                         | `webpack.treeshake.removeDebugLogging`                                  |
| `disableManifestInjection`              | `routeManifestInjection: false`                                         |
| `_experimental.turbopackApplicationKey` | `applicationKey` (works for both webpack and Turbopack builds)          |

**Vercel AI no longer supported on Edge runtime:** We now rely on diagnostics channels for our Vercel AI instrumentation, which does not work on the Edge runtime. Because of this, monitoring of the `ai` package is no longer supported on Edge. Note that Edge is deprecated.

### Meta-framework build options

The deprecated `sourceMapsUploadOptions` and other deprecated Vite/build plugin options were removed from `@bugtrack/astro`, `@bugtrack/nuxt` and `@bugtrack/sveltekit`. Use the top-level equivalents (e.g. `sourcemaps`, `release`, `authToken`, `org`, `project`, `telemetry`) instead.

### Bundler plugins: Vercel deploys use the plain Vercel environment name

Deploys that the bundler plugins create automatically on Vercel now use the value of `VERCEL_TARGET_ENV` (`production`, `preview`, or a custom environment name) as their environment instead of `vercel-production` / `vercel-preview`. This matches the new default runtime `environment` of `@bugtrack/nextjs`, and the `production` default of all other SDKs. If your events use a different environment, set `release.deploy.env` to the same value, or set `release.deploy` to `false` to opt out.

### Bundler plugins: `@bugtrack/bundler-plugins/webpack5` was removed

The `@bugtrack/bundler-plugins/webpack5` entry point was removed. It exported the same `bugtrackWebpackPlugin` as `@bugtrack/bundler-plugins/webpack`, minus a fallback that only mattered on webpack 4 and 5.0.x. The webpack plugin now requires webpack 5.1 or newer (the first version that exposes `compiler.webpack`), so there is nothing left to distinguish the two entry points.

```js
// before
import { bugtrackWebpackPlugin } from '@bugtrack/bundler-plugins/webpack5';

// after
import { bugtrackWebpackPlugin } from '@bugtrack/bundler-plugins/webpack';
```

### Removed `unstable_` bundler plugin options

The `unstable_bugtrack*PluginOptions` escape hatch was removed from every SDK. It existed because the BugTrack
bundler plugins shipped on a separate release cadence from the SDK; they now live in the SDK monorepo and
move in lockstep, so every supported plugin option is reachable as a first-class build option.

| SDK                    | Removed option                                                         |
| ---------------------- | ---------------------------------------------------------------------- |
| `@bugtrack/astro`        | `unstable_bugtrackVitePluginOptions`                                     |
| `@bugtrack/nextjs`       | `unstable_bugtrackWebpackPluginOptions` (top-level and inside `webpack`) |
| `@bugtrack/nuxt`         | `unstable_bugtrackBundlerPluginOptions`                                  |
| `@bugtrack/react-router` | `unstable_bugtrackVitePluginOptions`                                     |
| `@bugtrack/solidstart`   | `unstable_bugtrackVitePluginOptions`                                     |
| `@bugtrack/sveltekit`    | `unstable_bugtrackVitePluginOptions`                                     |

Set the option you need directly on the BugTrack build options instead. Most real-world usage of this escape
hatch was to set `applicationKey`, which has a top-level equivalent in every SDK:

```js
// before
unstable_bugtrackWebpackPluginOptions: {
  applicationKey: 'my-app',
},

// after
applicationKey: 'my-app',
```

Passing a removed option logs a build-time warning naming it, because meta-framework build configs are
often plain JavaScript (for example `next.config.js`) where TypeScript cannot catch it.

`moduleMetadata` and `sourcemaps.resolveSourceMap` were promoted to first-class build options as part of
this change — they were previously only reachable through the escape hatch. `reactComponentAnnotation`
remains available on the React-based SDKs (`@bugtrack/nextjs`, `@bugtrack/react-router`,
`@bugtrack/tanstackstart-react`).

The following bundler plugin options have no first-class equivalent and are no longer reachable:
`release.uploadLegacySourcemaps`, `_experiments`, and the whole-plugin `disable` flag (use
`sourcemaps: { injectDebugIds: false }` instead).

### `@bugtrack/nuxt`

Removed support for the `public/instrument.server.[ext]` file. Move the file to the root of your project, next to `nuxt.config.ts`, and rename it to `bugtrack.server.config.[ext]`. Its contents do not change.

```
// before
public/instrument.server.ts

// after
bugtrack.server.config.ts
```

After the rename, the SDK bundles the file into the Nitro server build and initializes itself at server startup. See ["the server config is bundled"](#bugtracknuxt-the-server-config-is-bundled---import-is-no-longer-needed) above: the `--import` preload is no longer needed.

The deprecated `sourceMapsUploadOptions` module option was removed. Move its fields to the root level of the `bugtrack` module options. Note that `url` was renamed to `bugtrackUrl`, and `enabled: false` becomes `sourcemaps: { injectDebugIds: false }`. To also turn off the release steps, as `enabled: false` did, see [the deprecated source map options](#sourcemapsdisable-deletesourcemapsafterupload-and-filestodeleteafterupload-are-deprecated).

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@bugtrack/nuxt/module'],
  bugtrack: {
    // before
    sourceMapsUploadOptions: {
      org: 'my-org',
      project: 'my-project',
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
      url: 'https://my-bugtrack.example.com',
      sourcemaps: {
        assets: ['./dist/**/*'],
      },
    },

    // after
    org: 'my-org',
    project: 'my-project',
    authToken: process.env.BUGTRACK_AUTH_TOKEN,
    bugtrackUrl: 'https://my-bugtrack.example.com',
    sourcemaps: {
      assets: ['./dist/**/*'],
    },
  },
});
```

### `@bugtrack/sveltekit`

The deprecated `sourceMapsUploadOptions` option was removed from `bugtrackSvelteKit()`. Move its fields to the root level of the `bugtrackSvelteKit()` options. Note that `url` was renamed to `bugtrackUrl`.

```ts
// vite.config.ts
export default defineConfig({
  plugins: [
    bugtrackSvelteKit({
      // before
      sourceMapsUploadOptions: {
        org: 'my-org',
        project: 'my-project',
        authToken: process.env.BUGTRACK_AUTH_TOKEN,
        url: 'https://my-bugtrack.example.com',
        sourcemaps: {
          assets: ['./build/**/*'],
        },
      },

      // after
      org: 'my-org',
      project: 'my-project',
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
      bugtrackUrl: 'https://my-bugtrack.example.com',
      sourcemaps: {
        assets: ['./build/**/*'],
      },
    }),
    sveltekit(),
  ],
});
```

### `@bugtrack/server-utils`

- The following exports were removed from `@bugtrack/server-utils`. They were only reachable by importing from `@bugtrack/server-utils` directly (no user-facing SDK re-exported them) and were effectively internal; the underlying functionality is unchanged and still used within the SDK.
  - `instrumentPrisma`: Prisma is instrumented via `prismaIntegration` and works out of the box, so manual instrumentation is no longer exposed.
  - `defaultDbStatementSerializer`: the default Redis command statement serializer helper.
  - Types: `PrismaInstrumentationConfig`, `PrismaOptions`, `RedisDiagnosticChannelsOptions`, `BugTrackTracingChannel`, `TracingChannelLifeCycleOptions`, `TracingChannelBindingHandle`.

### `@bugtrack/astro`

The deprecated `sourceMapsUploadOptions` option was removed from `bugtrackAstro()`. Move its fields to the top level of the `bugtrackAstro()` options. Note that `assets` moved into `sourcemaps`, `filesToDeleteAfterUpload` is replaced by `sourcemaps.delete`, and `enabled: false` becomes `sourcemaps: { injectDebugIds: false }`. To also turn off the release steps, as `enabled: false` did, see [the deprecated source map options](#sourcemapsdisable-deletesourcemapsafterupload-and-filestodeleteafterupload-are-deprecated).

```js
// astro.config.mjs
export default defineConfig({
  integrations: [
    bugtrack({
      // before
      sourceMapsUploadOptions: {
        org: 'my-org',
        project: 'my-project',
        authToken: process.env.BUGTRACK_AUTH_TOKEN,
        assets: ['./dist/**/*'],
      },

      // after
      org: 'my-org',
      project: 'my-project',
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
      sourcemaps: {
        assets: ['./dist/**/*'],
      },
    }),
  ],
});
```

Runtime SDK options (`dsn`, `environment`, `release` as a string, `sampleRate`, `tracesSampleRate`, `replaysSessionSampleRate`, `replaysOnErrorSampleRate`) can no longer be passed to `bugtrackAstro()`. Configure them in `bugtrack.client.config.ts` / `bugtrack.server.config.ts` instead. `release` and `debug` on `bugtrackAstro()` are now build-time options (`release` for source map uploads, `debug` for build-time logging). If no config files exist, the generated default init snippets still pick them up (`release.name` as the runtime `release`, `debug` for SDK debug logging). The generated client snippet now always includes the `Replay` integration with default sample rates — to customize or remove it (previously done by setting both replay sample rates to `0`), create a `bugtrack.client.config.ts`.

```ts
// astro.config.mjs — before
import { defineConfig } from 'astro/config';
import bugtrack from '@bugtrack/astro';

export default defineConfig({
  integrations: [
    bugtrack({
      // runtime SDK options on the integration
      dsn: 'https://example@bugtrack.io/123',
      release: '1.0.0',
      environment: 'production',
      tracesSampleRate: 0.5,
    }),
  ],
});
```

```ts
// astro.config.mjs — after (build-time options only)
import { defineConfig } from 'astro/config';
import bugtrack from '@bugtrack/astro';

export default defineConfig({
  integrations: [
    bugtrack({
      org: 'my-org',
      project: 'my-project',
      authToken: process.env.BUGTRACK_AUTH_TOKEN,
      release: { name: '1.0.0' },
      debug: true,
    }),
  ],
});
```

```ts
// bugtrack.client.config.ts — after (runtime SDK options)
import * as BugTrack from '@bugtrack/astro';

BugTrack.init({
  dsn: 'https://example@bugtrack.io/123',
  release: '1.0.0',
  environment: 'production',
  tracesSampleRate: 0.5,
});
```

### `@bugtrack/solidstart`

The `sourceMapsUploadOptions` build option was removed. Move its fields to the top level, matching every
other meta-framework SDK. Note that `enabled: false` becomes `sourcemaps: { injectDebugIds: false }`,
and `filesToDeleteAfterUpload` is replaced by `sourcemaps.delete`. To also turn off the release steps, as
`enabled: false` did, see [the deprecated source map options](#sourcemapsdisable-deletesourcemapsafterupload-and-filestodeleteafterupload-are-deprecated).

This only affects SolidStart 1 setups using `withBugTrack()` / `bugtrackSolidStartVite()`. SolidStart 2's
`bugtrackSolidStart()` already took its options at the top level.

```ts
// app.config.ts
export default defineConfig(
  withBugTrack(
    {},
    {
      // before
      sourceMapsUploadOptions: {
        enabled: true,
        telemetry: false,
        filesToDeleteAfterUpload: ['./dist/**/*.map'],
      },

      // after
      telemetry: false,
      sourcemaps: {
        delete: true,
      },
    },
  ),
);
```

The SolidStart build options now also accept `applicationKey`, `bugtrackUrl`, `headers`, `silent`,
`errorHandler`, `release` and `moduleMetadata`, which previously had no top-level equivalent.

## 4. Package Removals

### `@bugtrack/types` is no longer published

Import all types from `@bugtrack/core` instead. `@bugtrack/types` has only re-exported from `@bugtrack/core`
since v8 and has been deprecated since then.

```js
// before
import type { Event } from '@bugtrack/types';

// after
import type { Event } from '@bugtrack/core';
```

### `@bugtrack/node-core` was merged back into `@bugtrack/node`

With the reduced OpenTelemetry footprint in v11, `@bugtrack/node-core` no longer serves a purpose and was removed. Import everything from `@bugtrack/node` instead.

```js
// before
import { init } from '@bugtrack/node-core';

// after
import { init } from '@bugtrack/node';
```

### `@bugtrack/tanstackstart` was removed

The utility `@bugtrack/tanstackstart` package was removed. Use the `@bugtrack/tanstackstart-react` package for your setup.

### Metrics moved out of the base CDN bundle

Affected SDKs: `@bugtrack/browser` (CDN bundles).

Metrics are no longer included in the base CDN bundle. Metrics are now shipped only in the dedicated `*.logs.metrics` CDN bundles. If you use metrics via the CDN, switch to a `*.logs.metrics` bundle. On the other bundles, `BugTrack.metrics.*` is a no-op shim that warns in debug builds.

## 5. Renames

### `InboundFilters` integration renamed to `EventFilters`

Affected SDKs: All SDKs.

The `InboundFilters` integration was renamed to `EventFilters`, and `inboundFiltersIntegration` to
`eventFiltersIntegration`. The old `inboundFiltersIntegration` export (deprecated in v10) was removed.

```js
// before
import { inboundFiltersIntegration } from '@bugtrack/browser';

// after
import { eventFiltersIntegration } from '@bugtrack/browser';
```

All SDKs now also set up `eventFiltersIntegration` instead of `inboundFiltersIntegration` as a default
integration, so the integration reports itself as `EventFilters` (e.g. in the `sdk.integrations` payload of
events). If you disable the integration by its previous name, update the reference:

```js
// before
BugTrack.init({
  integrations: integrations => integrations.filter(integration => integration.name !== 'InboundFilters'),
});

// after
BugTrack.init({
  integrations: integrations => integrations.filter(integration => integration.name !== 'EventFilters'),
});
```

The same applies when looking the integration up by name, e.g. via `client.getIntegrationByName('InboundFilters')`.

### `instrumentLangGraph` renamed to `instrumentStateGraph`

Affected SDKs: SDKs with LangGraph instrumentation.

`instrumentLangGraph` only instruments the `StateGraph` class, so it was renamed to
`instrumentStateGraph` to avoid confusion with the separate ReactAgent instrumentation.

```js
// before
import { instrumentLangGraph } from '@bugtrack/node';

// after
import { instrumentStateGraph } from '@bugtrack/node';
```

### `childProcess` integration split into `childProcess` and `workerThreads`

Affected SDKs: `@bugtrack/node` and dependents.

The `childProcessIntegration` was split into a `childProcessIntegration` (for `child_process`) and a separate `workerThreadsIntegration` (for `worker_threads`).

Both integrations are enabled by default, so no change is needed to keep the previous behavior.

The deprecated `captureWorkerErrors` option was removed. Worker thread errors are always captured as events now. To opt out, remove `workerThreadsIntegration` instead:

```js
// before
BugTrack.init({
  integrations: [BugTrack.childProcessIntegration({ captureWorkerErrors: false })],
});

// after
BugTrack.init({
  integrations: integrations => integrations.filter(integration => integration.name !== 'WorkerThreads'),
});
```

Note that `captureWorkerErrors: false` used to downgrade worker thread errors to a `worker_thread` breadcrumb. That breadcrumb is gone, so removing the integration drops worker thread errors entirely.

The `includeChildProcessArgs` option stays on `childProcessIntegration`. Disabling `childProcessIntegration` no longer disables worker thread error capture, since that now lives in `workerThreadsIntegration`.

The mechanism type of worker thread errors changed from `auto.child_process.worker_thread` to `auto.node.worker_threads`. Adjust any alerts or filters that match on it.

### Deno default integrations renamed to match the other SDKs

Affected SDKs: `@bugtrack/deno`.

Several default integrations were renamed to match the names used by the other SDKs. The old `deno*Integration` exports are kept as deprecated aliases. If you relied on the old names (for example, to disable an integration), update them:

- `DenoAmqplib` => `Amqplib`
- `DenoKoa` => `Koa`
- `DenoMongodb` => `Mongodb`
- `DenoMongoose` => `Mongoose`
- `DenoMysql` => `Mysql`
- `DenoPostgres` => `Postgres`

### `denoHttpIntegration` incoming span hooks renamed

Affected SDKs: `@bugtrack/deno`.

The incoming-span hooks on `denoHttpIntegration` were renamed to match `httpIntegration` in the other server SDKs. Their arguments are typed as `HttpIncomingMessage` / `HttpServerResponse` now, instead of `unknown`.

| Removed option          | Replacement     |
| ----------------------- | --------------- |
| `onIncomingSpanCreated` | `onSpanCreated` |
| `onIncomingSpanEnd`     | `onSpanEnd`     |

```js
// before
BugTrack.denoHttpIntegration({
  onIncomingSpanCreated: (span, req, res) => {
    span.setAttribute('custom', true);
  },
});

// after
BugTrack.denoHttpIntegration({
  onSpanCreated: (span, req, res) => {
    span.setAttribute('custom', true);
  },
});
```

### `otlpIntegration` renamed to `openTelemetryIntegration`

Affected SDKs: Server-side SDKs (`@bugtrack/node` and all dependents).

The old name was misleading: the integration sends nothing over OTLP. It sets up no exporter, no span processor and no tracer provider, and only connects what BugTrack sends to your OpenTelemetry traces.

```js
// before
BugTrack.init({
  integrations: [BugTrack.otlpIntegration()],
});

// after
BugTrack.init({
  integrations: [BugTrack.openTelemetryIntegration()],
});
```

`getOtlpTracesEndpoint()` keeps its name. That helper really is about OTLP: it derives the URL and auth headers of BugTrack's OTLP traces endpoint from your DSN.

The integration also reports itself as `OpenTelemetry` rather than `OtlpIntegration`, which matters if you reference it by name:

```js
// before
BugTrack.init({
  integrations: integrations => integrations.filter(integration => integration.name !== 'OtlpIntegration'),
});

// after
BugTrack.init({
  integrations: integrations => integrations.filter(integration => integration.name !== 'OpenTelemetry'),
});
```

The same applies when looking the integration up by name, e.g. via `client.getIntegrationByName('OtlpIntegration')`.

### `bugtrackSvelteKit` moved to the `@bugtrack/sveltekit/vite` subpath export

Affected SDKs: `@bugtrack/sveltekit`.

The `bugtrackSvelteKit` Vite plugin is no longer re-exported from the main `@bugtrack/sveltekit` entry. Import it from `@bugtrack/sveltekit/vite` in your `vite.config.ts` instead:

```ts
// vite.config.ts

// before
import { bugtrackSvelteKit } from '@bugtrack/sveltekit';

// after
import { bugtrackSvelteKit } from '@bugtrack/sveltekit/vite';
```

The main entry re-exported the build plugin statically, which pulled the whole build-time module graph (`@bugtrack/vite-plugin`, and through it `@babel/core`) into the server runtime graph whenever the SDK was imported in server code. Serverless bundlers that trace by reachability (e.g. `@vercel/nft`) then copied all of it into the function. Moving the plugin behind its own subpath keeps it off the runtime entry so it is never reachable from server code.

- Several public types that used `any` now use `unknown` — including `StackFrame`, `SamplingContext`,
  `BugTrackError`, and `User`. You may need to narrow types explicitly where you previously relied on
  `any`.
- (Cloudflare) The `env` types and the generics on `withBugTrack` and `instrumentDurableObjectWithBugTrack` were reworked for better type safety. If you were not passing explicit generic type parameters, no changes are needed.

```diff
- export default withBugTrack<Env>(
+ export default withBugTrack(
    (env) => ({ dsn: env.BUGTRACK_DSN }),
    {
      async fetch(request, env, ctx) {
        // env is correctly typed based on the handler
      },
    } satisfies ExportedHandler<Env>,
  );
```

```diff
- export const MyDO = BugTrack.instrumentDurableObjectWithBugTrack<Env, MyDOBase, typeof MyDOBase>(
+ export const MyDO = BugTrack.instrumentDurableObjectWithBugTrack(
    (env) => ({ dsn: env.BUGTRACK_DSN }),
    MyDOBase,
  );
```

## 6. Type Changes

- Several public types that used `any` now use `unknown` — including `StackFrame`, `SamplingContext`,
  `BugTrackError`, and `User`. You may need to narrow types explicitly where you previously relied on
  `any`.
- Attribute typing and serialization were unified across the SDK.
- The `attributes` field on the `ScopeData` type is now required. `Scope.getScopeData()` always returned it, so this only affects code that constructs `ScopeData` objects manually — add `attributes: {}` there.
- The `attributes` field on the `SamplingContext` passed to `tracesSampler` is now required (previously optional); it is always provided by the SDK, so this only affects code that narrows or constructs `SamplingContext` objects by hand.
- The `endTimestamp` property was removed from the `BugTrackSpanArguments` interface. It was never part of
  `StartSpanOptions`, so it could only be passed by ignoring TypeScript, in which case the span ended itself
  during construction. Call `span.end(timestamp)` instead.
- `BrowserOptions` now supports the `TransportOptions` generic.
- (Cloudflare) The `env` types and the generics on `withBugTrack` and `instrumentDurableObjectWithBugTrack` were reworked for better type safety. If you were not passing explicit generic type parameters, no changes are needed.

```diff
- export default withBugTrack<Env>(
+ export default withBugTrack(
    (env) => ({ dsn: env.BUGTRACK_DSN }),
    {
      async fetch(request, env, ctx) {
        // env is correctly typed based on the handler
      },
    } satisfies ExportedHandler<Env>,
  );
```

```diff
- export const MyDO = BugTrack.instrumentDurableObjectWithBugTrack<Env, MyDOBase, typeof MyDOBase>(
+ export const MyDO = BugTrack.instrumentDurableObjectWithBugTrack(
    (env) => ({ dsn: env.BUGTRACK_DSN }),
    MyDOBase,
  );
```

## 7. Deprecations in 11.x

### `sourcemaps.disable`, `deleteSourcemapsAfterUpload` and `filesToDeleteAfterUpload` are deprecated

Affected SDKs: the bundler plugins and all SDKs with build-time options.

Three source map build options are deprecated. They still work, log a warning at build time, and will be removed in v12:

| Deprecated option                                    | Replacement                                                |
| ---------------------------------------------------- | ---------------------------------------------------------- |
| `sourcemaps: { disable: 'disable-upload' }`          | `sourcemaps: { upload: false }`                            |
| `sourcemaps: { disable: true }`                      | `sourcemaps: { injectDebugIds: false }`                    |
| `sourcemaps.deleteSourcemapsAfterUpload`             | `sourcemaps.delete`                                        |
| `sourcemaps.filesToDeleteAfterUpload`                | `sourcemaps.delete`, or a script that runs after the build |
| `deleteSourcemapsAfterUpload` (Gatsby plugin option) | `sourcemaps.delete`                                        |

The [bundler plugin options](https://docs.bugtrack.io/platforms/javascript/sourcemaps/uploading/bundler-plugin-options/#source-maps-options) in the docs describe what `upload`, `injectDebugIds` and `delete` do.

In `@bugtrack/astro`, `@bugtrack/nuxt` and `@bugtrack/solidstart`, `sourcemaps.disable: true` also leaves out the BugTrack plugin, so no release is injected or created. In `@bugtrack/nitro`, it skips the release creation. The new options keep these release steps. To turn them off too, set:

```js
sourcemaps: { injectDebugIds: false },
release: { inject: false, create: false, finalize: false, setCommits: false, deploy: false },
```

### Build-time auto-instrumentation options are replaced by `autoInstrument`

Affected SDKs: `@bugtrack/nextjs`, `@bugtrack/tanstackstart-react`, `@bugtrack/cloudflare` and `@bugtrack/astro`.

These options still work and will be removed in v12:

| Deprecated option                                 | Replacement                                  |
| ------------------------------------------------- | -------------------------------------------- |
| `webpack.autoInstrumentServerFunctions` (Next.js) | `autoInstrument: { serverFunctions: false }` |
| `webpack.autoInstrumentMiddleware` (Next.js)      | `autoInstrument: { middleware: false }`      |
| `webpack.autoInstrumentAppDirectory` (Next.js)    | `autoInstrument: { appDirectory: false }`    |
| `autoInstrumentMiddleware` (TanStack Start)       | `autoInstrument: { middleware: false }`      |
| `autoInstrumentation` (Cloudflare Vite plugin)    | `autoInstrument: { worker: false }`          |
| `autoInstrumentation.requestHandler` (Astro)      | `autoInstrument: { requestHandler: false }`  |

`autoInstrument: false` turns off every target. When you set `autoInstrument`, the SDK ignores the deprecated options and logs a warning for each one that is also set.

In `@bugtrack/nextjs`, `webpack.autoInstrumentServerFunctions: false` also turns off the middleware wrapping. `autoInstrument: { serverFunctions: false }` does not. To keep the middleware unwrapped, set `autoInstrument: { serverFunctions: false, middleware: false }`.

### `trackClientIp` is deprecated in `@bugtrack/astro`

Affected SDKs: `@bugtrack/astro`.

The `trackClientIp` option of `handleRequest` still works and will be removed in v12. Use `dataCollection.userInfo` in your server `BugTrack.init()` instead:

```js
// before
export const onRequest = BugTrack.handleRequest({ trackClientIp: false });

// after
BugTrack.init({
  dataCollection: { userInfo: false },
});
```

`trackClientIp` only controls whether the middleware sets the client IP address with `setUser`. With `trackClientIp: false`, the SDK can still collect the IP address in other places. `dataCollection.userInfo` covers those too, and it also controls the other `user.*` fields that the SDK fills in automatically.

## No Version Support Timeline

Version support timelines are stressful for everybody using the SDK, so we won't be defining one.
Instead, we will be applying bug fixes and features to older versions as long as there is demand.

Additionally, we hold ourselves accountable to any security issues, meaning that if any vulnerabilities are found, we will in almost all cases backport them.

Note, that it is decided on a case-per-case basis, what gets backported or not.
If you need a fix or feature in a previous version of the SDK, please reach out via a GitHub Issue.
