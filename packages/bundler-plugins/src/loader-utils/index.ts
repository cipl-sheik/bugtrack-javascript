// Internal to BugTrack SDKs, not public API. Kept separate from `./core` so bundler loaders
// don't pull in the build plugin manager and the `bugtrack` CLI.
export { getCodeInjectionPosition } from '../core/get-code-injection-position';
export { getInstalledModules } from '../core/installed-modules';
