# BugTrack Next.js package

Report Next.js exceptions to BugTrack (AppRadar), the same ingest model as the Node (`@ciplnew/bugtracking`), React
(`@ciplnew/bugtracking-react`) and Laravel packages. Covers the browser, the Node.js server and the edge runtime, with
the App Router and the Pages Router. Works with Next.js 14, 15 and 16 (webpack and Turbopack).

Dashboard: https://appradar.colanapps.in/login

## Install

Run these two commands in your Next.js project's root folder:

```bash
npm install @ciplnew/bugtracking-nextjs
npx @ciplnew/bugtracking-nextjs setup
```

`setup` creates `instrumentation-client.ts`, `instrumentation.ts` and `app/global-error.tsx`, wraps your
`next.config` with `withBugTrackConfig`, and adds the BugTrack settings to `.env.local`. It asks for your project token
from AppRadar, or pass it with `--key btk_...`. Restart `next dev` afterwards.

Then these are reported automatically:

- errors in the browser, unhandled promise rejections and React render crashes
- HTTP 401, 403, 404, 422 and 5xx responses of `fetch` and `XMLHttpRequest` calls in the browser
- errors in server components, route handlers, server actions, API routes and middleware

A 401 from `/auth/me` or `/auth/login` is not reported, since it only means "not logged in" or "wrong password". To skip
more URLs, set `NEXT_PUBLIC_BUGTRACK_IGNORE_URLS=/health,/api/v1/ping` in `.env.local`.

## Manual setup

1. Log in at https://appradar.colanapps.in/login
2. Create a project and copy the **project token**
3. Add env vars to `.env.local`:

```env
NEXT_PUBLIC_BUGTRACK_ENABLED=true
NEXT_PUBLIC_BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
NEXT_PUBLIC_BUGTRACK_KEY=your-project-token
```

The environment defaults to `NODE_ENV` (`development` with `next dev`, `production` after `next build`). Set
`NEXT_PUBLIC_BUGTRACK_ENVIRONMENT` to override it.

4. Create `instrumentation-client.ts` next to your `app` or `pages` folder (inside `src/` if you use it):

```ts
import { captureRouterTransitionStart, init } from '@ciplnew/bugtracking-nextjs';

init();

export const onRouterTransitionStart = captureRouterTransitionStart;
```

5. Create `instrumentation.ts` in the same place:

```ts
import { captureRequestError, init } from '@ciplnew/bugtracking-nextjs';

export function register() {
  init();
}

export const onRequestError = captureRequestError;
```

6. Wrap your Next.js config in `next.config.ts` (or `.mjs` / `.js`):

```ts
import type { NextConfig } from 'next';
import { withBugTrackConfig } from '@ciplnew/bugtracking-nextjs/config';

const nextConfig: NextConfig = {};

export default withBugTrackConfig(nextConfig);
```

With `next.config.js` (CommonJS):

```js
const { withBugTrackConfig } = require('@ciplnew/bugtracking-nextjs/config');

module.exports = withBugTrackConfig(nextConfig);
```

7. App Router: report render crashes of the root layout in `app/global-error.tsx`:

```tsx
'use client';

import { captureException } from '@ciplnew/bugtracking-nextjs';
import NextError from 'next/error';
import { useEffect } from 'react';

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
```

**Next.js 14:** `instrumentation-client.ts` needs Next.js 15.3 or later. On older versions, call `init()` in a client
component that your root layout renders, and set `experimental: { instrumentationHook: true }` in `next.config`.

## Manual report

```ts
import { report } from '@ciplnew/bugtracking-nextjs';

try {
  // ...
} catch (err) {
  await report(err, { user: { id: user.id, email: user.email } });
  throw err;
}
```

`report()` works in client components, server components, route handlers and server actions.

## What is reported

| Event                                                       | Reported?                    |
| ----------------------------------------------------------- | ---------------------------- |
| Browser errors and unhandled promises                       | Yes, after `init()`          |
| HTTP 401, 403, 404, 422 and 5xx responses in the browser    | Yes, after `init()`          |
| Errors in server components, route handlers, server actions | Yes, via `onRequestError`    |
| Root layout render crashes                                  | Yes, with `global-error.tsx` |
| Manual `report(err)`                                        | Yes                          |

## Options

| Option                     | Env                                                                 | Default                            |
| -------------------------- | ------------------------------------------------------------------- | ---------------------------------- |
| `enabled`                  | `NEXT_PUBLIC_BUGTRACK_ENABLED` (server: `BUGTRACK_ENABLED`)         | `false`                            |
| `url`                      | `NEXT_PUBLIC_BUGTRACK_URL` (server: `BUGTRACK_URL`)                 | —                                  |
| `key`                      | `NEXT_PUBLIC_BUGTRACK_KEY` (server: `BUGTRACK_KEY`)                 | —                                  |
| `environment`              | `NEXT_PUBLIC_BUGTRACK_ENVIRONMENT` (server: `BUGTRACK_ENVIRONMENT`) | `NODE_ENV`                         |
| `timeoutMs`                | `NEXT_PUBLIC_BUGTRACK_TIMEOUT_MS`                                   | `3000`                             |
| `tracesSampleRate`         | `NEXT_PUBLIC_BUGTRACK_TRACES_SAMPLE_RATE`                           | `1.0`                              |
| `ignoreUrls`               | `NEXT_PUBLIC_BUGTRACK_IGNORE_URLS` (browser only)                   | `[]`                               |
| `failedRequestStatusCodes` | — (browser only)                                                    | `[401, 403, 404, 422, [500, 599]]` |
| `ignore`                   | —                                                                   | `[]`                               |

The server reads `BUGTRACK_*` first and falls back to `NEXT_PUBLIC_BUGTRACK_*`, so one set of `NEXT_PUBLIC_` variables
covers both. Use `BUGTRACK_KEY` instead if the server should use a different project.

`withBugTrackConfig(nextConfig, options)` takes the `@bugtrack/nextjs` build options. Source maps are only uploaded when
you pass an `authToken`. Every other `@bugtrack/nextjs` option and export is available too.

## Publishing (maintainers)

From the repo root, build the SDK, then pack and publish:

```bash
pnpm run build:dev:filter @bugtrack/nextjs
cd packages/bugtracking-nextjs
node pack-for-npm.mjs
npm publish ciplnew-bugtracking-nextjs-<version>.tgz
```
