# BugTrack React package

Report React exceptions to BugTrack (AppRadar), the same ingest model as the Node (`@ciplnew/bugtracking`) and Laravel
packages. Works with React 17, 18 and 19.

Dashboard: https://appradar.colanapps.in/login

## Install

Run these two commands in your React project's root folder:

```bash
npm install @ciplnew/bugtracking-react
npx @ciplnew/bugtracking-react setup
```

`setup` adds BugTrack to your entry file (`src/main.tsx`, `src/main.jsx`, …) and the BugTrack settings to `.env`. It asks
for your project token from AppRadar, or pass it with `--key btk_...`. Restart your dev server afterwards.

It also finds apps in a `client/`, `frontend/` or `web/` folder, and writes `.env` to the folder Vite reads it from (the
`root` or `envDir` in `vite.config`). If it can't find your entry file, pass it with `--entry client/src/main.tsx`.

Uncaught errors, React render crashes, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx responses are then
reported automatically. A 401 from `/auth/me` or `/auth/login` is not reported, since it only means "not logged in" or
"wrong password". To skip more URLs, set `VITE_BUGTRACK_IGNORE_URLS=/health,/api/v1/ping` in `.env`.

## Manual setup

1. Log in at https://appradar.colanapps.in/login
2. Create a project and copy the **project token**
3. Add env vars in your React app:

**Vite** (`.env`):

```env
VITE_BUGTRACK_ENABLED=true
VITE_BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
VITE_BUGTRACK_KEY=your-project-token
VITE_BUGTRACK_ENVIRONMENT=production
```

**Create React App**:

```env
REACT_APP_BUGTRACK_ENABLED=true
REACT_APP_BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
REACT_APP_BUGTRACK_KEY=your-project-token
REACT_APP_BUGTRACK_ENVIRONMENT=production
```

4. Add one line at the very top of `main.jsx` / `main.tsx` / `index.js`:

```js
import '@ciplnew/bugtracking-react/auto';
```

That's all. Uncaught errors, React render crashes, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx
responses are reported automatically.

### Optional: custom fallback UI and options

To show a fallback instead of a blank page when a component crashes, or to pass options in code:

```jsx
import ReactDOM from 'react-dom/client';
import { init, BugTrackErrorBoundary } from '@ciplnew/bugtracking-react';
import App from './App';

init();

ReactDOM.createRoot(document.getElementById('root')).render(
  <BugTrackErrorBoundary fallback={<p>Something went wrong.</p>}>
    <App />
  </BugTrackErrorBoundary>,
);
```

You can also pass the options directly: `init({ enabled: true, url, key, environment })`.

## Manual report

```js
import { report } from '@ciplnew/bugtracking-react';

try {
  // ...
} catch (err) {
  await report(err, { user: { id: user.id, email: user.email } });
  throw err;
}
```

## What is reported

| Event                                        | Reported?           |
| -------------------------------------------- | ------------------- |
| React render crash (`BugTrackErrorBoundary`) | Yes                 |
| Uncaught errors and unhandled promises       | Yes, after `init()` |
| HTTP 401, 403, 404, 422 and 5xx responses    | Yes, after `init()` |
| Manual `report(err)`                         | Yes                 |

## Options

| Option                     | Vite env                           | CRA env                                 | Default                            |
| -------------------------- | ---------------------------------- | --------------------------------------- | ---------------------------------- |
| `enabled`                  | `VITE_BUGTRACK_ENABLED`            | `REACT_APP_BUGTRACK_ENABLED`            | `false`                            |
| `url`                      | `VITE_BUGTRACK_URL`                | `REACT_APP_BUGTRACK_URL`                | —                                  |
| `key`                      | `VITE_BUGTRACK_KEY`                | `REACT_APP_BUGTRACK_KEY`                | —                                  |
| `environment`              | `VITE_BUGTRACK_ENVIRONMENT`        | `REACT_APP_BUGTRACK_ENVIRONMENT`        | `production`                       |
| `timeoutMs`                | `VITE_BUGTRACK_TIMEOUT_MS`         | `REACT_APP_BUGTRACK_TIMEOUT_MS`         | `3000`                             |
| `tracesSampleRate`         | `VITE_BUGTRACK_TRACES_SAMPLE_RATE` | `REACT_APP_BUGTRACK_TRACES_SAMPLE_RATE` | `1.0`                              |
| `failedRequestStatusCodes` | —                                  | —                                       | `[401, 403, 404, 422, [500, 599]]` |
| `ignore`                   | —                                  | —                                       | `[]`                               |

Every other `@bugtrack/react` option and export is available too, for example performance tracing:

```js
import { init, browserTracingIntegration } from '@ciplnew/bugtracking-react';

init({ integrations: [browserTracingIntegration()], tracesSampleRate: 0.2 });
```

## Upgrading from 1.x

`init`, `report`, `BugTrackErrorBoundary` and the env vars work as before. `captureWindowErrors()` still exists but is no
longer needed: uncaught errors are reported automatically after `init()`.

## Publishing (maintainers)

From the repo root, build the SDK, then pack and publish:

```bash
pnpm run build:dev:filter @bugtrack/react
cd packages/bugtracking-react
node pack-for-npm.mjs
npm publish ciplnew-bugtracking-react-<version>.tgz
```
