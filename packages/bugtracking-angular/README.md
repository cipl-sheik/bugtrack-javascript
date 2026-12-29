# BugTrack Angular package

Report Angular exceptions to BugTrack (AppRadar), the same ingest model as the Node (`@ciplnew/bugtracking`), React
(`@ciplnew/bugtracking-react`) and Laravel packages. Works with Angular 14 to 22, standalone and `NgModule` apps.

Dashboard: https://appradar.colanapps.in/login

## Install

Run these two commands in your Angular project's root folder:

```bash
npm install @ciplnew/bugtracking-angular
npx @ciplnew/bugtracking-angular setup
```

`setup` adds `init()` to `src/main.ts` and `provideBugTrack()` to your app providers (`app.config.ts` or
`app.module.ts`). It asks for your project token from AppRadar, or pass it with `--key btk_...`. Restart `ng serve`
afterwards.

Errors from components and services, uncaught errors, unhandled promise rejections and HTTP 401, 403, 404, 422 and 5xx
responses are then reported automatically. A 401 from `/auth/me` or `/auth/login` is not reported, since it only means
"not logged in" or "wrong password".

## Manual setup

1. Log in at https://appradar.colanapps.in/login
2. Create a project and copy the **project token**
3. Call `init()` in `src/main.ts`, before the app bootstraps:

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { init } from '@ciplnew/bugtracking-angular';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

init({
  enabled: true,
  url: 'https://appradar.colanapps.in/api/v1/ingest',
  key: 'your-project-token',
});

bootstrapApplication(AppComponent, appConfig);
```

4. Add `provideBugTrack()` to your providers.

**Standalone** (`app.config.ts`):

```ts
import { provideBugTrack } from '@ciplnew/bugtracking-angular';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient(), provideBugTrack()],
};
```

**NgModule** (`app.module.ts`):

```ts
import { provideBugTrack } from '@ciplnew/bugtracking-angular';

@NgModule({
  providers: [provideBugTrack()],
})
export class AppModule {}
```

That's all. `provideBugTrack()` replaces Angular's `ErrorHandler`, so errors from components, services and templates
are reported, and it names navigation spans after your routes.

Angular has no env vars at run time, so pass the settings to `init()`, for example from your `environment.ts` files:

```ts
init({ enabled: environment.production, url: environment.bugtrackUrl, key: environment.bugtrackKey });
```

If you use `@ngx-env/builder`, `init()` also reads `NG_APP_BUGTRACK_ENABLED`, `NG_APP_BUGTRACK_URL`,
`NG_APP_BUGTRACK_KEY` and the other options below.

## Manual report

```ts
import { report } from '@ciplnew/bugtracking-angular';

try {
  // ...
} catch (err) {
  await report(err, { user: { id: user.id, email: user.email } });
  throw err;
}
```

## What is reported

| Event                                          | Reported?                     |
| ---------------------------------------------- | ----------------------------- |
| Errors from components, services and templates | Yes, with `provideBugTrack()` |
| Uncaught errors and unhandled promises         | Yes, after `init()`           |
| HTTP 401, 403, 404, 422 and 5xx responses      | Yes, after `init()`           |
| Manual `report(err)`                           | Yes                           |

## Options

`init()`:

| Option                     | Env (`@ngx-env/builder`)             | Default                                             |
| -------------------------- | ------------------------------------ | --------------------------------------------------- |
| `enabled`                  | `NG_APP_BUGTRACK_ENABLED`            | `false`                                             |
| `url`                      | `NG_APP_BUGTRACK_URL`                | —                                                   |
| `key`                      | `NG_APP_BUGTRACK_KEY`                | —                                                   |
| `environment`              | `NG_APP_BUGTRACK_ENVIRONMENT`        | `development` in dev builds, otherwise `production` |
| `timeoutMs`                | `NG_APP_BUGTRACK_TIMEOUT_MS`         | `3000`                                              |
| `tracesSampleRate`         | `NG_APP_BUGTRACK_TRACES_SAMPLE_RATE` | `1.0`                                               |
| `ignoreUrls`               | `NG_APP_BUGTRACK_IGNORE_URLS`        | `[]`                                                |
| `failedRequestStatusCodes` | —                                    | `[401, 403, 404, 422, [500, 599]]`                  |
| `ignore`                   | —                                    | `[]`                                                |

`provideBugTrack()`:

| Option        | Default | Description                                   |
| ------------- | ------- | --------------------------------------------- |
| `traceRoutes` | `true`  | Names navigation spans after your routes      |
| `logErrors`   | `true`  | Still logs errors to the console              |
| `showDialog`  | `false` | Shows the user feedback dialog after an error |

Every other `@bugtrack/angular` option and export is available too, such as `TraceModule` and `TraceDirective`.

## Publishing (maintainers)

From the repo root, build the SDK, then pack and publish:

```bash
pnpm run build:dev:filter @bugtrack/angular
cd packages/bugtracking-angular
node pack-for-npm.mjs
npm publish ciplnew-bugtracking-angular-<version>.tgz
```
