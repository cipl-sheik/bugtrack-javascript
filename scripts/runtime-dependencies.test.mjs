import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

// Every external dependency here ships to SDK users. Adding one needs SDK team sign-off.
// Peer dependencies count because npm and pnpm install them automatically.
const ALLOWED_DEPENDENCIES = {
  '@bugtrack/angular': ['@angular/common', '@angular/core', '@angular/router', '@bugtrack/conventions', 'rxjs', 'tslib'],
  '@bugtrack/astro': ['@bugtrack/conventions', 'astro'],
  '@bugtrack/aws-serverless': ['@bugtrack/conventions', '@types/aws-lambda'],
  '@bugtrack/browser': ['@bugtrack/conventions'],
  '@bugtrack/browser-utils': ['@bugtrack/conventions', 'web-vitals'],
  '@bugtrack/bun': ['@bugtrack/conventions'],
  '@bugtrack/bundler-plugins': ['glob', 'magic-string', 'oxc-parser', 'rollup', 'bugtrack', 'webpack'],
  '@bugtrack/cloudflare': [
    '@cloudflare/config',
    '@cloudflare/workers-types',
    '@opentelemetry/api',
    '@bugtrack/conventions',
    'magic-string',
    'vite',
    'wrangler',
  ],
  '@bugtrack/core': ['@bugtrack/conventions'],
  '@bugtrack/deno': ['@opentelemetry/api', '@bugtrack/conventions'],
  '@bugtrack/effect': ['@bugtrack/conventions', 'effect'],
  '@bugtrack/elysia': ['@bugtrack/conventions', 'elysia'],
  '@bugtrack/ember': ['@embroider/addon-shim', '@embroider/macros', '@bugtrack/conventions'],
  '@bugtrack/eslint-config-sdk': [
    '@typescript-eslint/eslint-plugin',
    '@typescript-eslint/parser',
    'eslint',
    'eslint-config-prettier',
    'eslint-plugin-deprecation',
    'eslint-plugin-import',
    'eslint-plugin-jsdoc',
    'eslint-plugin-simple-import-sort',
  ],
  '@bugtrack/gatsby': ['gatsby', 'react'],
  '@bugtrack/google-cloud-serverless': ['@bugtrack/conventions', '@types/express'],
  '@bugtrack/hono': ['@cloudflare/workers-types', 'hono'],
  '@bugtrack/nestjs': ['@nestjs/common', '@nestjs/core', '@bugtrack/conventions'],
  '@bugtrack/nextjs': ['@opentelemetry/api', '@rollup/plugin-commonjs', '@bugtrack/conventions', 'next', 'rollup'],
  '@bugtrack/mcp': ['@bugtrack/conventions', 'zod'],
  '@bugtrack/nitro': ['nitro'],
  '@bugtrack/node': ['@opentelemetry/api', '@bugtrack/conventions'],
  '@bugtrack/node-native': ['@bugtrack/node-native-stacktrace'],
  '@bugtrack/nuxt': ['@nuxt/kit', '@bugtrack/conventions', 'nitro', 'nuxt'],
  '@bugtrack/opentelemetry': ['@opentelemetry/api', '@bugtrack/conventions'],
  '@bugtrack/profiling-node': ['@bugtrack/conventions', '@bugtrack/node-cpu-profiler'],
  '@bugtrack/react': ['@bugtrack/conventions', 'react', 'react-router'],
  '@bugtrack/react-router': ['@react-router/node', '@bugtrack/conventions', 'react', 'react-router', 'bugtrack'],
  '@bugtrack/remix': [
    '@remix-run/node',
    '@remix-run/react',
    '@remix-run/router',
    '@remix-run/server-runtime',
    '@bugtrack/conventions',
    'react',
    'remix',
    'bugtrack',
  ],
  '@bugtrack/rollup-plugin': ['rollup'],
  '@bugtrack/server-utils': ['@opentelemetry/api', '@bugtrack/conventions'],
  '@bugtrack/solid': ['@bugtrack/conventions', '@solidjs/router', '@solidjs/web', '@tanstack/solid-router', 'solid-js'],
  '@bugtrack/solidstart': ['@bugtrack/conventions', '@solidjs/router', '@solidjs/start'],
  '@bugtrack/svelte': ['@bugtrack/conventions', 'magic-string', 'svelte'],
  '@bugtrack/sveltekit': [
    '@opentelemetry/api',
    '@bugtrack/conventions',
    '@sveltejs/kit',
    'magic-string',
    'sorcery',
    'vite',
  ],
  '@bugtrack/tanstackstart-react': ['@bugtrack/conventions'],
  '@bugtrack/typescript': ['typescript'],
  '@bugtrack/vercel-edge': ['@opentelemetry/api'],
  '@bugtrack/vue': ['@bugtrack/conventions', '@tanstack/vue-router', 'vue'],
  '@bugtrack/webpack-plugin': ['webpack'],
};

const DEPENDENCY_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies'];

function readWorkspacePackages() {
  const { workspaces } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  return workspaces.map(dir => ({ dir, pkg: JSON.parse(readFileSync(join(ROOT, dir, 'package.json'), 'utf8')) }));
}

function getExternalDependencies() {
  const workspacePackages = readWorkspacePackages();
  const workspaceNames = new Set(workspacePackages.map(({ pkg }) => pkg.name));
  const external = new Map();

  for (const { dir, pkg } of workspacePackages) {
    if (!dir.startsWith('packages/') || pkg.private) {
      continue;
    }
    const deps = DEPENDENCY_FIELDS.flatMap(field => Object.keys(pkg[field] || {}));
    external.set(pkg.name, new Set(deps.filter(dep => !workspaceNames.has(dep))));
  }

  return external;
}

describe('SDK package runtime dependencies', () => {
  const external = getExternalDependencies();

  it('only uses allowed external dependencies', () => {
    const unlisted = [...external].flatMap(([name, deps]) =>
      [...deps].filter(dep => !ALLOWED_DEPENDENCIES[name]?.includes(dep)).map(dep => `${name} -> ${dep}`),
    );
    expect(
      unlisted,
      'New runtime dependencies ship to SDK users. Avoid them, or add them to ALLOWED_DEPENDENCIES in ' +
        'scripts/runtime-dependencies.test.mjs with SDK team sign-off.',
    ).toEqual([]);
  });

  it('has no allowlist entries for removed dependencies', () => {
    const stale = Object.entries(ALLOWED_DEPENDENCIES).flatMap(([name, deps]) =>
      deps.filter(dep => !external.get(name)?.has(dep)).map(dep => `${name} -> ${dep}`),
    );
    expect(stale, 'Remove these entries from ALLOWED_DEPENDENCIES in scripts/runtime-dependencies.test.mjs.').toEqual(
      [],
    );
  });
});
