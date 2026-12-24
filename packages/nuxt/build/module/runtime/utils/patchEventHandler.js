import { debug, getDefaultIsolationScope, getIsolationScope, withIsolationScope } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
// src/runtime/utils/patchEventHandler.ts
/**
* Patches the H3 event handler of Nitro.
*
* Uses a TypeScript generic type to ensure the returned handler type fits different versions of Nitro.
*/
function patchEventHandler(handler) {
	return new Proxy(handler, { async apply(handlerTarget, handlerThisArg, handlerArgs) {
		const isolationScope = getIsolationScope();
		const newIsolationScope = isolationScope === getDefaultIsolationScope() ? isolationScope.clone() : isolationScope;
		debug.log(`Patched h3 event handler. ${isolationScope === newIsolationScope ? "Using existing" : "Created new"} isolation scope.`);
		return withIsolationScope(newIsolationScope, async () => {
			try {
				return await handlerTarget.apply(handlerThisArg, handlerArgs);
			} finally {
				await flushIfServerless();
			}
		});
	} });
}
export { patchEventHandler };
