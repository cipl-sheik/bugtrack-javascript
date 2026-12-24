import { Transform } from "node:stream";
import { getTraceMetaTags } from "@bugtrack/core";
import { createHeadTagInjector } from "./headTagInjector.js";
// src/server/getMetaTagTransformer.ts
/**
* Injects BugTrack trace meta tags into the HTML response by piping through a transform stream.
* This enables distributed tracing by adding trace context to the HTML document head.
*
* @param body - PassThrough stream containing the HTML response body to modify
*/
function getMetaTagTransformer(body) {
	const decoder = new TextDecoder();
	const injector = createHeadTagInjector(getTraceMetaTags);
	const htmlMetaTagTransformer = new Transform({
		transform(chunk, _encoding, callback) {
			const html = Buffer.isBuffer(chunk) ? decoder.decode(chunk, { stream: true }) : String(chunk);
			callback(null, injector.push(html));
		},
		flush(callback) {
			callback(null, injector.push(decoder.decode()) + injector.flush());
		}
	});
	htmlMetaTagTransformer.pipe(body);
	return htmlMetaTagTransformer;
}
export { getMetaTagTransformer };

//# sourceMappingURL=getMetaTagTransformer.js.map