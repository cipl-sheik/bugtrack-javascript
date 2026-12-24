/**
 * Adds the app's packages and versions to events, from `deno.lock` and from `package.json` and `node_modules`.
 */
export declare const modulesIntegration: () => import("@bugtrack/core").Integration & {
    name: "Modules";
};
