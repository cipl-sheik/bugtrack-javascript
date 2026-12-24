import type { LoaderThis } from './types';
export type ComponentAnnotationLoaderOptions = {
    ignoredComponents?: string[];
};
/**
 * Turbopack loader that annotates React components with `data-bugtrack-component`,
 * `data-bugtrack-element`, and `data-bugtrack-source-file` attributes.
 *
 * This is the Turbopack equivalent of what `@bugtrack/bundler-plugins/webpack` does
 * via the `reactComponentAnnotation` option.
 *
 * Options:
 *   - `ignoredComponents`: List of component names to exclude from annotation.
 */
export default function componentAnnotationLoader(this: LoaderThis<ComponentAnnotationLoaderOptions>, userCode: string, inputMap?: unknown): void;
//# sourceMappingURL=componentAnnotationLoader.d.ts.map