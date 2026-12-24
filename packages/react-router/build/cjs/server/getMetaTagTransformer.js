let node_stream = require("node:stream");
let _bugtrack_core = require("@bugtrack/core");
const require_headTagInjector = require("./headTagInjector.js");
// src/server/getMetaTagTransformer.ts
/**
* Injects BugTrack trace meta tags into the HTML response by piping through a transform stream.
* This enables distributed tracing by adding trace context to the HTML document head.
*
* @param body - PassThrough stream containing the HTML response body to modify
*/
function getMetaTagTransformer(body) {
	const decoder = new TextDecoder();
	const injector = require_headTagInjector.createHeadTagInjector(_bugtrack_core.getTraceMetaTags);
	const htmlMetaTagTransformer = new node_stream.Transform({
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
exports.getMetaTagTransformer = getMetaTagTransformer;

//# sourceMappingURL=getMetaTagTransformer.js.map