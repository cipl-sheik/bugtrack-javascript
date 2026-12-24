// src/common/vercelAIIntegrationShim.ts
/**
* Shim for the edge build so named imports from `@bugtrack/nextjs` stay resolvable in
* edge-compiled instrumentation modules. The real implementation ships in the server build;
* Vercel AI is not instrumented on the edge runtime.
*/
const vercelAIIntegration = (0, require("@bugtrack/core").defineIntegration)(() => {
	return { name: "VercelAI" };
});
exports.vercelAIIntegration = vercelAIIntegration;

//# sourceMappingURL=vercelAIIntegrationShim.js.map