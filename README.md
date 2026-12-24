# BugTrack JavaScript SDKs

Official BugTrack SDKs for JavaScript. This monorepo is the BugTrack JavaScript client for browser, Node.js, and framework apps. It captures errors, messages, and performance data and sends them to your BugTrack project.

## Packages

| Package | Use |
| --- | --- |
| `@bugtrack/browser` | Browser apps |
| `@bugtrack/node` | Node.js / Express |
| `@bugtrack/react` | React |
| `@bugtrack/vue` | Vue |
| `@bugtrack/angular` | Angular |
| `@bugtrack/nextjs` | Next.js |
| `@bugtrack/core` | Shared SDK core |

Other framework packages live under `packages/` with the same `@bugtrack/*` names.

## Install

In a Node.js app:

```bash
npm install @ciplnew/bugtracking
```

Then:

```js
const BugTrack = require('@ciplnew/bugtracking');

BugTrack.init({
  enabled: true,
  url: process.env.BUGTRACK_URL,
  key: process.env.BUGTRACK_KEY,
  environment: process.env.BUGTRACK_ENVIRONMENT || 'production',
});
```

To work on the SDK itself, from this folder:

```bash
pnpm install
pnpm build
```

## Configure

Create a project in BugTrack, then copy the full project API key (`btk_<prefix>_<secret>`).

DSN format:

```text
https://btk_<prefix>_<secret>@YOUR-BUGTRACK-HOST/1
```

You can also use the same environment variables as the other BugTrack SDKs:

```env
BUGTRACK_DSN=https://btk_<prefix>_<secret>@YOUR-BUGTRACK-HOST/1
BUGTRACK_URL=https://YOUR-BUGTRACK-HOST/api/v1/ingest
BUGTRACK_KEY=btk_<prefix>_<secret>
BUGTRACK_ENVIRONMENT=production
```

If `BUGTRACK_DSN` is missing, the Node SDK builds a DSN from `BUGTRACK_URL` and `BUGTRACK_KEY`.

### Node.js

```js
const BugTrack = require('@ciplnew/bugtracking');

BugTrack.init({
  enabled: true,
  url: process.env.BUGTRACK_URL,
  key: process.env.BUGTRACK_KEY,
  environment: process.env.BUGTRACK_ENVIRONMENT || 'production',
});
```

### Browser

```js
import * as BugTrack from '@bugtrack/browser';

BugTrack.init({
  dsn: 'https://btk_<prefix>_<secret>@YOUR-BUGTRACK-HOST/1',
  environment: 'production',
});
```

### React

```jsx
import * as BugTrack from '@bugtrack/react';

BugTrack.init({
  dsn: import.meta.env.VITE_BUGTRACK_DSN,
  environment: import.meta.env.MODE,
});
```

## What gets sent

- Error and message events go to `POST /api/v1/ingest/batch`
- Performance transactions go to `POST /api/v1/performance/transactions`
- Auth uses the `X-BugTrack-Key` header
- The project is identified by the API key

## Manual capture

```js
BugTrack.captureException(error);
BugTrack.captureMessage('Something happened');
BugTrack.setUser({ id: '123', email: 'user@example.com' });
```

## License

MIT. See `LICENSE`. The original copyright notice is retained as required by the MIT license.
