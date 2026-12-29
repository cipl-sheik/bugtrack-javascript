# BugTrack Vue package

Report Vue exceptions to BugTrack (AppRadar), the same ingest model as the Node (`@ciplnew/bugtracking`), React
(`@ciplnew/bugtracking-react`) and Laravel packages. Works with Vue 3 (and Vue 2).

Dashboard: https://appradar.colanapps.in/login

## Install

Run these two commands in your Vue project's root folder:

```bash
npm install @ciplnew/bugtracking-vue
npx @ciplnew/bugtracking-vue setup
```

`setup` adds the BugTrack plugin to your entry file (`src/main.ts`, `src/main.js`, …) and the BugTrack settings to
`.env`. It asks for your project token from AppRadar, or pass it with `--key btk_...`. Restart your dev server
afterwards.

Vue component errors, uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx responses are then
reported automatically. A 401 from `/auth/me` or `/auth/login` is not reported, since it only means "not logged in" or
"wrong password". To skip more URLs, set `VITE_BUGTRACK_IGNORE_URLS=/health,/api/v1/ping` in `.env`.

## Manual setup

1. Log in at https://appradar.colanapps.in/login
2. Create a project and copy the **project token**
3. Add env vars in your Vue app:

**Vite** (`.env`):

```env
VITE_BUGTRACK_ENABLED=true
VITE_BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
VITE_BUGTRACK_KEY=your-project-token
VITE_BUGTRACK_ENVIRONMENT=production
```

**Vue CLI**:

```env
VUE_APP_BUGTRACK_ENABLED=true
VUE_APP_BUGTRACK_URL=https://appradar.colanapps.in/api/v1/ingest
VUE_APP_BUGTRACK_KEY=your-project-token
VUE_APP_BUGTRACK_ENVIRONMENT=production
```

4. Install the plugin in `main.ts` / `main.js`, right before `mount()` (after your router):

```js
import { createApp } from 'vue';
import BugTrack from '@ciplnew/bugtracking-vue';
import App from './App.vue';
import router from './router';

createApp(App).use(router).use(BugTrack).mount('#app');
```

That's all. Vue component errors, uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx
responses are reported automatically, and page loads and navigations are traced by route name.

### Optional: pass options in code

The plugin takes the same options as `init()`:

```js
app.use(BugTrack, {
  enabled: true,
  url: 'https://appradar.colanapps.in/api/v1/ingest',
  key: 'btk_...',
  environment: 'production',
});
```

Or call `init()` yourself before `mount()`:

```js
import { init } from '@ciplnew/bugtracking-vue';

const app = createApp(App);
init({ app, router });
app.use(router).mount('#app');
```

**Vue 2:** `Vue.use(BugTrack)` before `new Vue(...)`, or `init({ Vue, router })`.

## Manual report

```js
import { report } from '@ciplnew/bugtracking-vue';

try {
  // ...
} catch (err) {
  await report(err, { user: { id: user.id, email: user.email } });
  throw err;
}
```

## What is reported

| Event                                            | Reported?           |
| ------------------------------------------------ | ------------------- |
| Vue component errors (`app.config.errorHandler`) | Yes                 |
| Uncaught errors and unhandled promises           | Yes, after `init()` |
| HTTP 401, 403, 404, 422 and 5xx responses        | Yes, after `init()` |
| Manual `report(err)`                             | Yes                 |

If you set your own `app.config.errorHandler`, set it before installing the plugin. It still runs: BugTrack reports the
error and then calls yours.

## Options

| Option                     | Vite env                           | Vue CLI env                           | Default                            |
| -------------------------- | ---------------------------------- | ------------------------------------- | ---------------------------------- |
| `enabled`                  | `VITE_BUGTRACK_ENABLED`            | `VUE_APP_BUGTRACK_ENABLED`            | `false`                            |
| `url`                      | `VITE_BUGTRACK_URL`                | `VUE_APP_BUGTRACK_URL`                | —                                  |
| `key`                      | `VITE_BUGTRACK_KEY`                | `VUE_APP_BUGTRACK_KEY`                | —                                  |
| `environment`              | `VITE_BUGTRACK_ENVIRONMENT`        | `VUE_APP_BUGTRACK_ENVIRONMENT`        | `production`                       |
| `timeoutMs`                | `VITE_BUGTRACK_TIMEOUT_MS`         | `VUE_APP_BUGTRACK_TIMEOUT_MS`         | `3000`                             |
| `tracesSampleRate`         | `VITE_BUGTRACK_TRACES_SAMPLE_RATE` | `VUE_APP_BUGTRACK_TRACES_SAMPLE_RATE` | `1.0`                              |
| `router`                   | —                                  | —                                     | the app's router                   |
| `failedRequestStatusCodes` | —                                  | —                                     | `[401, 403, 404, 422, [500, 599]]` |
| `ignore`                   | —                                  | —                                     | `[]`                               |

Every other `@bugtrack/vue` option and export is available too, for example `attachProps: false` to leave component
props out of reports, or `createBugTrackPiniaPlugin()` for Pinia.

## Publishing (maintainers)

From the repo root, build the SDK, then pack and publish:

```bash
pnpm run build:dev:filter @bugtrack/vue
cd packages/bugtracking-vue
node pack-for-npm.mjs
npm publish ciplnew-bugtracking-vue-<version>.tgz
```
