/**
 * Moves the `defineIntegration(fn)` calls in the SDK's build output into an arrow,
 * `(...args) => defineIntegration(fn)(...args)`, which records the options the same way.
 *
 * Turbopack's minifier cannot drop an unused `defineIntegration(fn)` call, so with `excludeTracing` it kept
 * `browserTracingIntegration` and all the code it uses. It does drop an unused arrow.
 */
export default function defineIntegrationLoader(source: string): string;
//# sourceMappingURL=defineIntegrationLoader.d.ts.map