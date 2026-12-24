import { BUGTRACK_ORIGIN } from "@bugtrack/conventions/attributes";
import { isObjectLike, logger } from "@bugtrack/core";
import * as EffectLogger from "effect/Logger";
import { isEffectV4, loggerExports } from "./compat.js";
// src/logger.ts
const LOG_ATTRIBUTES = { [BUGTRACK_ORIGIN]: "auto.log.effect" };
function getLogLevelTag(logLevel) {
	if (typeof logLevel === "string") return logLevel;
	if (isObjectLike(logLevel) && "_tag" in logLevel) return logLevel._tag;
	return "Info";
}
const effectLogger = EffectLogger.make(({ logLevel, message }) => {
	let msg;
	if (typeof message === "string") msg = message;
	else if (Array.isArray(message) && message.length === 1) {
		const firstElement = message[0];
		msg = typeof firstElement === "string" ? firstElement : JSON.stringify(firstElement);
	} else msg = JSON.stringify(message);
	switch (getLogLevelTag(logLevel)) {
		case "Fatal":
			logger.fatal(msg, LOG_ATTRIBUTES);
			break;
		case "Error":
			logger.error(msg, LOG_ATTRIBUTES);
			break;
		case "Warning":
		case "Warn":
			logger.warn(msg, LOG_ATTRIBUTES);
			break;
		case "Info":
			logger.info(msg, LOG_ATTRIBUTES);
			break;
		case "Debug":
			logger.debug(msg, LOG_ATTRIBUTES);
			break;
		case "Trace": logger.trace(msg, LOG_ATTRIBUTES);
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
const layerLogger = isEffectV4 ? loggerExports.layer([effectLogger], { mergeWithExisting: true }) : loggerExports.add(effectLogger);
export { layerLogger };

//# sourceMappingURL=logger.js.map