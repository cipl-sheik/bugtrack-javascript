// Builds `src/entry.bun.ts` with the orchestrion `bun build` plugin, emitting `dist/entry.bun.js`
// for the server to run. The plugin injects the `orchestrion:hono:context` diagnostics
// channel into the bundled `hono`, which the `honoIntegration` default subscribes to.

// @ts-ignore -- subpath export resolved by Bun at runtime; the package tsconfig's node module
// resolution can't see `exports` subpaths.
import { bugtrackBunPlugin } from '@bugtrack/bun/plugin';
import { join } from 'path';

void (async () => {
  const result = await Bun.build({
    entrypoints: [join(__dirname, 'src/entry.bun.ts')],
    target: 'bun',
    outdir: join(__dirname, 'dist'),
    // `@bugtrack/bun` (and its deps) stay external, so we don't bundle the whole SDK stack.
    external: ['@bugtrack/bun'],
    plugins: [bugtrackBunPlugin()],
  });

  if (!result.success) {
    // eslint-disable-next-line no-console
    console.error('BUILD_FAILED', result.logs);
    process.exit(1);
  }

  // eslint-disable-next-line no-console
  console.log('BUILD_OK');
})();
