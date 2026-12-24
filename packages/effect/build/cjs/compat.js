const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let effect_Context = require("effect/Context");
let effect_Exit = require("effect/Exit");
let effect_Layer = require("effect/Layer");
let effect_Logger = require("effect/Logger");
effect_Context = require_runtime.__toESM(effect_Context);
effect_Exit = require_runtime.__toESM(effect_Exit);
effect_Layer = require_runtime.__toESM(effect_Layer);
effect_Logger = require_runtime.__toESM(effect_Logger);
// src/compat.ts
const isEffectV4 = (() => {
	try {
		const cause = effect_Exit.fail("test").cause;
		if ((0, _bugtrack_core.isObjectLike)(cause) && "reasons" in cause) return true;
		return false;
	} catch {
		return false;
	}
})();
const contextExports = effect_Context;
const layerExports = effect_Layer;
const loggerExports = effect_Logger;
exports.contextExports = contextExports;
exports.isEffectV4 = isEffectV4;
exports.layerExports = layerExports;
exports.loggerExports = loggerExports;

//# sourceMappingURL=compat.js.map