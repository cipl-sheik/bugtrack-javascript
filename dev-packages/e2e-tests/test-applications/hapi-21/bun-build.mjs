// Bundles the app with `@bugtrack/bun/plugin`. Under `bun run` the SDK cannot inject diagnostics channels into
// packages, so only a bundled app gets the Hapi spans and error handler.
import { bugtrackBunPlugin } from '@bugtrack/bun/plugin';
import { join } from 'node:path';

await Bun.build({
  entrypoints: [join(import.meta.dir, 'src/main.ts')],
  target: 'bun',
  outdir: join(import.meta.dir, 'dist-bun'),
  plugins: [bugtrackBunPlugin({ telemetry: false })],
});
