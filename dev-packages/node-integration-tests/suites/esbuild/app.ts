import * as BugTrack from '@bugtrack/node';

// `@bugtrack/node` is `sideEffects: false`, so esbuild only evaluates the
// module if we reference an export.
//  a module-scope `createRequire(import.meta.url)` throws
// in a CJS bundle, because esbuild rewrites `import.meta.url` to `{}`,
// so it becomes `createRequire(undefined)`, which would break apps that
// do not opt into orchestrion.
// eslint-disable-next-line no-console
console.log(`BUGTRACK_NODE_LOADED typeof_init=${typeof BugTrack.init}`);
