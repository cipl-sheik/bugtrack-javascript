import { isObjectLike } from "@bugtrack/core";
import * as Context from "effect/Context";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
// src/compat.ts
const isEffectV4 = (() => {
	try {
		const cause = Exit.fail("test").cause;
		if (isObjectLike(cause) && "reasons" in cause) return true;
		return false;
	} catch {
		return false;
	}
})();
const contextExports = Context;
const layerExports = Layer;
const loggerExports = Logger;
export { contextExports, isEffectV4, layerExports, loggerExports };

//# sourceMappingURL=compat.js.map