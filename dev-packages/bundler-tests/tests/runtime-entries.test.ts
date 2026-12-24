import { describe, expect, test } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { nodeFileTrace, resolve } from '@vercel/nft';

/**
 * Server runtime entries must not reach build-time tooling. When they do,
 * the tooling ends up in server bundles and traced outputs (Next standalone,
 * Nitro, workerd, ...), where it breaks in a different way for each
 * consumer. `@vercel/nft` is the tracer that Next standalone and the Vercel
 * adapters use, so it reports what those consumers would ship.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '../../..');
const FIXTURE_DIR = path.join(__dirname, '..', 'dist', 'runtime-entries');

/** Third-party build tools. No BugTrack code is reachable through them. */
const BUILD_TOOL_PATTERNS: RegExp[] = [
  /(^|\/)node_modules\/(vite|webpack|rollup|esbuild|oxc-parser)\//,
  /(^|\/)node_modules\/@(babel|rollup|oxc-parser)\//,
  /\.wasm$/,
];

const BUILD_TIME_PATTERNS: RegExp[] = [
  /(^|\/)packages\/bundler-plugins\//,
  /(^|\/)node_modules\/@bugtrack\/bundler-plugins(\/|$)/,
  /(^|\/)packages\/server-utils\/build\/[^/]+\/orchestrion\/bundler\//,
  ...BUILD_TOOL_PATTERNS,
];

const RUNTIME_INJECTION_PATTERNS: RegExp[] = [
  /(^|\/)packages\/server-runtime-injection\//,
  /(^|\/)node_modules\/@bugtrack\/server-runtime-injection(\/|$)/,
];

// These config entries import the `@bugtrack/node` root, which installs
// runtime injection when a client is made.
const KNOWN_RUNTIME_INJECTION_VIOLATIONS = new Set([
  // `getBugTrackRelease`
  '@bugtrack/nextjs/config',
  '@bugtrack/sveltekit/vite',
]);

type Format = 'esm' | 'cjs';

interface Case {
  specifier: string;
  conditions: string[];
  formats: Format[];
  /** The entry reaches build-time tooling on purpose. Drop this when the test fails. */
  knownViolation?: true;
}

const NODE = ['node'];
const WORKERD = ['workerd', 'worker'];
const BOTH: Format[] = ['esm', 'cjs'];
const ESM: Format[] = ['esm'];

const CASES: Case[] = [
  { specifier: '@bugtrack/node', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/node/import', conditions: NODE, formats: ESM },
  { specifier: '@bugtrack/bun', conditions: ['bun', 'node'], formats: BOTH },
  { specifier: '@bugtrack/bun/import', conditions: ['bun', 'node'], formats: ESM },
  { specifier: '@bugtrack/deno', conditions: ['deno', 'node'], formats: ESM },
  { specifier: '@bugtrack/vercel-edge', conditions: ['edge-light'], formats: BOTH },
  { specifier: '@bugtrack/cloudflare', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/cloudflare', conditions: [...WORKERD, 'development'], formats: BOTH },
  { specifier: '@bugtrack/cloudflare/request', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/cloudflare/orchestrion-diagnostics-channel', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/deno/import', conditions: ['deno', 'node'], formats: ESM },

  { specifier: '@bugtrack/nextjs', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nextjs', conditions: ['edge-light'], formats: BOTH },
  { specifier: '@bugtrack/nextjs', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/nextjs/cloudflare', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/nextjs/import', conditions: NODE, formats: ESM },
  { specifier: '@bugtrack/nextjs/tunnel', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nextjs/tunnel', conditions: ['edge-light'], formats: BOTH },
  { specifier: '@bugtrack/nextjs/async-storage-shim', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nextjs/orchestrion-runtime/index', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nextjs/orchestrion-runtime/register', conditions: NODE, formats: BOTH },

  // The root entry also exports config-time code (`withBugTrackConfig`).
  { specifier: '@bugtrack/nitro', conditions: NODE, formats: ESM, knownViolation: true },
  { specifier: '@bugtrack/nitro/import', conditions: NODE, formats: ESM },

  { specifier: '@bugtrack/nuxt', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nuxt/module/plugins', conditions: NODE, formats: ESM },

  { specifier: '@bugtrack/sveltekit', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/sveltekit', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/sveltekit', conditions: ['worker'], formats: BOTH },
  { specifier: '@bugtrack/sveltekit/opentelemetry-api', conditions: NODE, formats: BOTH },

  // The Node root entry also re-exports config-time code (`bugtrackAstro`). It must keep it until v12
  // for backwards compatibility.
  { specifier: '@bugtrack/astro', conditions: NODE, formats: BOTH, knownViolation: true },
  { specifier: '@bugtrack/astro', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/astro', conditions: ['worker'], formats: BOTH },
  { specifier: '@bugtrack/astro/middleware', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/astro/import', conditions: NODE, formats: ESM },

  { specifier: '@bugtrack/react-router', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/react-router', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/react-router/cloudflare', conditions: WORKERD, formats: BOTH },

  { specifier: '@bugtrack/remix', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/remix', conditions: ['worker'], formats: BOTH },
  { specifier: '@bugtrack/remix/cloudflare', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/remix/import', conditions: NODE, formats: ESM },
  // Remix 3 has no bundler. Its asset server runs the orchestrion transform on browser modules at
  // request time.
  { specifier: '@bugtrack/remix/v3', conditions: NODE, formats: ESM, knownViolation: true },
  { specifier: '@bugtrack/remix/v3/node', conditions: NODE, formats: ESM, knownViolation: true },

  // The root entry also re-exports config-time code (`withBugTrack`). It must keep it until v12 for
  // backwards compatibility.
  { specifier: '@bugtrack/solidstart', conditions: NODE, formats: BOTH, knownViolation: true },

  { specifier: '@bugtrack/solid/solid2', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/solid/solid2', conditions: WORKERD, formats: BOTH },
  { specifier: '@bugtrack/solid/solid2/cloudflare', conditions: WORKERD, formats: BOTH },

  { specifier: '@bugtrack/tanstackstart-react', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/tanstackstart-react/import', conditions: NODE, formats: ESM },
];

/**
 * Build-time entries must reach build-time tooling. If one does not, then
 * `BUILD_TIME_PATTERNS` no longer matches the tooling that we use.
 */
const BUILD_TIME_CASES: Case[] = [
  { specifier: '@bugtrack/node/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/node/rollup', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/node/webpack', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/node/esbuild', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/node/nitro', conditions: NODE, formats: ESM },
  { specifier: '@bugtrack/bun/plugin', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/cloudflare/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nextjs/config', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/nuxt/module', conditions: NODE, formats: ESM },
  { specifier: '@bugtrack/sveltekit/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/astro/integration', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/react-router/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/remix/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/solidstart/vite', conditions: NODE, formats: BOTH },
  { specifier: '@bugtrack/tanstackstart-react/vite', conditions: NODE, formats: BOTH },
];

/** Browser entries of the packages above. This test does not check them. */
const CLIENT_ENTRIES = new Set([
  '@bugtrack/sveltekit/browser-tracing-variant',
  '@bugtrack/remix/v3/client',
  '@bugtrack/solidstart/solidrouter',
  '@bugtrack/solid',
  '@bugtrack/solid/solidrouter',
  '@bugtrack/solid/tanstackrouter',
  '@bugtrack/solid/solid2/solidrouter',
]);

function writeFixture(specifier: string, conditions: string[], format: Format): string {
  fs.mkdirSync(FIXTURE_DIR, { recursive: true });
  const name = `${specifier.replace(/[@/]/g, '_')}-${conditions.join('_')}.${format === 'esm' ? 'mjs' : 'cjs'}`;
  const file = path.join(FIXTURE_DIR, name);
  fs.writeFileSync(file, format === 'esm' ? `import '${specifier}';\n` : `require('${specifier}');\n`);
  return file;
}

function matches(file: string, patterns: RegExp[]): boolean {
  return patterns.some(pattern => pattern.test(file));
}

type Reasons = Awaited<ReturnType<typeof nodeFileTrace>>['reasons'];

// Most entries share `@bugtrack/node` and its dependencies, so sharing the
// file and analysis cache saves most of the work.
const traceCache = {};

/** The shortest import chain from `entry` to `file`, both relative to `ROOT_DIR`. */
function importChain(reasons: Reasons, entry: string, file: string): string[] {
  const importedBy = new Map<string, string>([[file, file]]);
  const queue = [file];
  while (queue.length) {
    const current = queue.shift() as string;
    if (current === entry) {
      const chain = [current];
      for (let link = current; link !== file;) {
        link = importedBy.get(link) as string;
        chain.push(link);
      }
      return chain;
    }
    for (const parent of reasons.get(current)?.parents ?? []) {
      if (!importedBy.has(parent)) {
        importedBy.set(parent, current);
        queue.push(parent);
      }
    }
  }
  return [file];
}

/**
 * Each place where a module imports a module that matches `targets`, as
 * the import chain from the entry.
 */
async function findImports(fixture: string, conditions: string[], targets: RegExp[]): Promise<string[]> {
  const imports: [importer: string, file: string][] = [];

  const { fileList, reasons } = await nodeFileTrace([fixture], {
    base: ROOT_DIR,
    conditions,
    cache: traceCache,
    // A dynamic `fs` path in config code makes nft glob the whole repo.
    // That is slow and finds user files, not package code.
    analysis: { emitGlobs: false },
    // Stop at the first target, and do not trace all of Vite or Babel.
    // `.wasm` files are assets, so they stay in the trace with their
    // importer.
    ignore: file => matches(file, [...targets, ...BUILD_TOOL_PATTERNS]) && !file.endsWith('.wasm'),
    async resolve(id, parent, job, cjsResolve) {
      const resolved = await resolve(id, parent, job, cjsResolve);
      for (const file of [resolved].flat()) {
        if (matches(file, targets)) {
          imports.push([path.relative(ROOT_DIR, parent), path.relative(ROOT_DIR, file)]);
        }
      }
      return resolved;
    },
  });

  for (const file of fileList) {
    if (file.endsWith('.wasm') && matches(file, targets)) {
      for (const parent of reasons.get(file)?.parents ?? []) {
        imports.push([parent, file]);
      }
    }
  }

  const entry = path.relative(ROOT_DIR, fixture);
  const violations = imports.map(([importer, file]) =>
    importChain(reasons, entry, importer).concat(file).join('\n  -> '),
  );
  return [...new Set(violations)].sort();
}

describe('server runtime entries do not reach build-time tooling', () => {
  for (const { specifier, conditions, formats, knownViolation } of CASES) {
    for (const format of formats) {
      const name = `${specifier} (${format}, conditions: ${conditions.join(', ')})`;

      if (knownViolation) {
        test(`${name} is a known violation`, async () => {
          const violations = await findImports(
            writeFixture(specifier, conditions, format),
            conditions,
            BUILD_TIME_PATTERNS,
          );
          expect(violations).not.toEqual([]);
        });
      } else {
        test(name, async () => {
          const violations = await findImports(
            writeFixture(specifier, conditions, format),
            conditions,
            BUILD_TIME_PATTERNS,
          );
          expect(violations).toEqual([]);
        });
      }
    }
  }
});

// Turbopack takes the `new Worker()` calls in the `@bugtrack/node` entry for unknown paths, and traces
// every file in and below the directory of the entry. `@vercel/nft` does not, so the tests above
// cannot see it. See https://github.com/bugtrack/bugtrack-javascript/issues/27517.
describe('the directory of the @bugtrack/node entry has no build-time tooling', () => {
  for (const format of BOTH) {
    test(format, () => {
      const { exports } = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'packages/node/package.json'), 'utf8'));
      const entry = format === 'esm' ? exports['.'].import.default : exports['.'].require.default;
      const dir = path.dirname(path.join(ROOT_DIR, 'packages/node', entry));

      const files = fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.js'));
      expect(files).toContain('index.js');

      const buildTimeFiles = files.filter(file =>
        /['"]@bugtrack\/(bundler-plugins|server-utils\/(orchestrion|nitro))[/'"]/.test(
          fs.readFileSync(path.join(dir, file), 'utf8'),
        ),
      );
      expect(buildTimeFiles).toEqual([]);
    });
  }
});

describe('build-time entries reach build-time tooling', () => {
  for (const { specifier, conditions, formats } of BUILD_TIME_CASES) {
    for (const format of formats) {
      test(`${specifier} (${format}, conditions: ${conditions.join(', ')})`, async () => {
        const violations = await findImports(
          writeFixture(specifier, conditions, format),
          conditions,
          BUILD_TIME_PATTERNS,
        );
        expect(violations).not.toEqual([]);
      });
    }
  }
});

describe('build-time entries do not reach runtime injection', () => {
  for (const { specifier, conditions, formats } of BUILD_TIME_CASES) {
    for (const format of formats) {
      const name = `${specifier} (${format}, conditions: ${conditions.join(', ')})`;
      const find = (): Promise<string[]> =>
        findImports(writeFixture(specifier, conditions, format), conditions, RUNTIME_INJECTION_PATTERNS);

      if (KNOWN_RUNTIME_INJECTION_VIOLATIONS.has(specifier)) {
        test(`${name} is a known violation`, async () => {
          // Remove the entry from KNOWN_RUNTIME_INJECTION_VIOLATIONS when this fails.
          expect(await find()).not.toEqual([]);
        });
      } else {
        test(name, async () => {
          expect(await find()).toEqual([]);
        });
      }
    }
  }
});

test('every export of a tested package is classified', () => {
  const classified = new Set([...CASES, ...BUILD_TIME_CASES].map(({ specifier }) => specifier));
  for (const specifier of CLIENT_ENTRIES) {
    classified.add(specifier);
  }
  const packages = new Set([...classified].map(specifier => specifier.split('/').slice(0, 2).join('/')));

  const unclassified: string[] = [];
  for (const pkg of packages) {
    const manifest = path.join(ROOT_DIR, 'packages', pkg.replace('@bugtrack/', ''), 'package.json');
    const { exports } = JSON.parse(fs.readFileSync(manifest, 'utf8')) as { exports: Record<string, unknown> };
    for (const subpath of Object.keys(exports)) {
      if (subpath === './package.json') {
        continue;
      }
      const specifier = pkg + subpath.slice(1);
      const [prefix, suffix] = specifier.split('*');
      const found =
        suffix === undefined
          ? classified.has(specifier)
          : [...classified].some(s => s.startsWith(prefix as string) && s.endsWith(suffix));
      if (!found) {
        unclassified.push(specifier);
      }
    }
  }
  // Add each one to CASES, BUILD_TIME_CASES, or CLIENT_ENTRIES.
  expect(unclassified).toEqual([]);
});
