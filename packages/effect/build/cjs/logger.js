const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let effect_Logger = require("effect/Logger");
const require_compat = require("./compat.js");
effect_Logger = require_runtime.__toESM(effect_Logger);
// src/logger.ts
const LOG_ATTRIBUTES = { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.log.effect" };
function getLogLevelTag(logLevel) {
	if (typeof logLevel === "string") return logLevel;
	if ((0, _bugtrack_core.isObjectLike)(logLevel) && "_tag" in logLevel) return logLevel._tag;
	return "Info";
}
const effectLogger = effect_Logger.make(({ logLevel, message }) => {
	let msg;
	if (typeof message === "string") msg = message;
	else if (Array.isArray(message) && message.length === 1) {
		const firstElement = message[0];
		msg = typeof firstElement === "string" ? firstElement : JSON.stringify(firstElement);
	} else msg = JSON.stringify(message);
	switch (getLogLevelTag(logLevel)) {
		case "Fatal":
			_bugtrack_core.logger.fatal(msg, LOG_ATTRIBUTES);
			break;
		case "Error":
			_bugtrack_core.logger.error(msg, LOG_ATTRIBUTES);
			break;
		case "Warning":
		case "Warn":
			_bugtrack_core.logger.warn(msg, LOG_ATTRIBUTES);
			break;
		case "Info":
			_bugtrack_core.logger.info(msg, LOG_ATTRIBUTES);
			break;
		case "Debug":
			_bugtrack_core.logger.debug(msg, LOG_ATTRIBUTES);
			break;
		case "Trace": _bugtrack_core.logger.trace(msg, LOG_ATTRIBUTES);
	}
});
/**
* Layer that sends Effect logs to BugTrack. It adds the BugTrack logger to the loggers in place, so Effect still logs
* to the console.
*
* Effect v4 builds all layers of a `Layer.mergeAll` from the same loggers, so next to another layer that adds a
* logger, only one of the two loggers stays. Stack such layers with `Layer.provideMerge`:
*
* @example
* ```typescript
* const LoggerLayer = BugTrack.layerLogger.pipe(Layer.provideMerge(OtlpLoggerLayer));
* ```
*/
const layerLogger = require_compat.isEffectV4 ? require_compat.loggerExports.layer([effectLogger], { mergeWithExisting: true }) : require_compat.loggerExports.add(effectLogger);
exports.layerLogger = layerLogger;

//# sourceMappingURL=logger.js.map