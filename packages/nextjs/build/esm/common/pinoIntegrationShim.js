import { defineIntegration } from "@bugtrack/core";
// src/common/pinoIntegrationShim.ts
/**
* Shim for the edge build so named imports from `@bugtrack/nextjs` stay resolvable in
* edge-compiled instrumentation modules. The real, Node-only implementation ships in the server build.
*
* See: https://github.com/bugtrack/bugtrack-javascript/issues/21317
*/
const _pinoIntegration = defineIntegration(() => {
	return { name: "Pino" };
});
const pinoIntegration = Object.assign(_pinoIntegration, {
	trackLogger(_logger) {},
	untrackLogger(_logger) {}
});
export { pinoIntegration };

//# sourceMappingURL=pinoIntegrationShim.js.map