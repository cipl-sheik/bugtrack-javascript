/**
 * Answers tunnel requests ahead of every `Deno.serve` handler. `deno serve` starts the default export through the
 * same global, so it's covered too. Nothing is answered unless the tunnel is on. A server started before `init`
 * isn't covered.
 */
export declare function patchDenoServe(): void;
