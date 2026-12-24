// https://nuxt.com/docs/api/configuration/nuxt-config

// The SDK reads `vercel.json` only in a Vercel build.
process.env.VERCEL = '1';

export default defineNuxtConfig({
  devtools: { enabled: false },
  modules: ['@bugtrack/nuxt/module'],
  bugtrack: {
    _experimental: {
      vercelCronsMonitoring: true,
    },
  },
  imports: {
    autoImport: false,
  },
  runtimeConfig: {
    public: {
      bugtrack: {
        dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
      },
    },
  },
  nitro: {
    // `VERCEL` would otherwise select the Vercel preset.
    preset: 'node-server',
    experimental: {
      database: true,
    },
    database: {
      default: {
        connector: 'sqlite',
        options: { name: 'db' },
      },
      users: {
        connector: 'sqlite',
        options: { name: 'users_db' },
      },
      analytics: {
        connector: 'sqlite',
        options: { name: 'analytics_db' },
      },
    },
    storage: {
      'test-storage': {
        driver: 'memory',
      },
    },
  },
});
