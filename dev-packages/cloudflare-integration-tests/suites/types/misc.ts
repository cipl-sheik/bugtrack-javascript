/**
 * Type tests for `bugtrackPagesPlugin` and `defineCloudflareOptions`.
 */
import { defineCloudflareOptions, bugtrackPagesPlugin } from '@bugtrack/cloudflare';
import { expectTypeOf } from 'vitest';

interface PagesEnv {
  BUGTRACK_DSN: string;
}

// ---------------------------------------------------------------------------
// bugtrackPagesPlugin: explicit Env is typed, the default does not error
// ---------------------------------------------------------------------------
export const pagesPluginExplicit = bugtrackPagesPlugin<PagesEnv>(context => {
  // `env` is `PagesEnv & { ASSETS: ... }` — the workers-types Pages intersection.
  expectTypeOf(context.env.BUGTRACK_DSN).toEqualTypeOf<string>();
  return { dsn: context.env.BUGTRACK_DSN };
});

export const pagesPluginDefault = bugtrackPagesPlugin(context => {
  // No explicit generic: env access must not fail compilation.
  return { dsn: context.env.BUGTRACK_DSN };
});

// ---------------------------------------------------------------------------
// defineCloudflareOptions: explicit Env is typed, the default does not error
// ---------------------------------------------------------------------------
interface OptionsEnv {
  BUGTRACK_DSN: string;
}

export const optionsExplicit = defineCloudflareOptions<OptionsEnv>(env => {
  expectTypeOf(env).toEqualTypeOf<OptionsEnv>();
  return { dsn: env.BUGTRACK_DSN };
});

export const optionsDefault = defineCloudflareOptions(env => {
  expectTypeOf(env).toBeAny();
  return { dsn: env.BUGTRACK_DSN };
});

export const optionsStatic = defineCloudflareOptions({ tracesSampleRate: 1.0 });
