import { LRUMap, addContextToFrame, defineIntegration, stripUrlQueryAndFragment } from "@bugtrack/core";
// src/integrations/contextlines.ts
const INTEGRATION_NAME = "ContextLines";
const SOURCE_FILE_EXTENSION = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)$/i;
const FILE_CONTENT_CACHE = new LRUMap(100);
const DEFAULT_LINES_OF_CONTEXT = 5;
/**
* Reads file contents and caches them in a global LRU cache.
*
* @param filename filepath to read content from.
*/
async function readSourceFile(filename) {
	const cachedFile = FILE_CONTENT_CACHE.get(filename);
	if (cachedFile !== void 0) return cachedFile;
	let content = null;
	try {
		content = await Deno.readTextFile(filename);
	} catch {}
	FILE_CONTENT_CACHE.set(filename, content);
	return content;
}
const _contextLinesIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		processEvent(event, _hint, client) {
			return addSourceContext(event, options.frameContextLines ?? client?.getDataCollectionOptions().frameContextLines ?? DEFAULT_LINES_OF_CONTEXT);
		}
	};
});
/**
* Adds source context to event stacktraces.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.contextLinesIntegration(),
*   ],
* })
* ```
*/
const contextLinesIntegration = defineIntegration(_contextLinesIntegration);
/** Processes an event and adds context lines */
async function addSourceContext(event, contextLines) {
	if (contextLines > 0 && event.exception?.values) {
		for (const exception of event.exception.values) if (exception.stacktrace?.frames) await addSourceContextToFrames(exception.stacktrace.frames, contextLines);
	}
	return event;
}
/** Adds context lines to frames */
async function addSourceContextToFrames(frames, contextLines) {
	for (const frame of frames) {
		const path = frame.filename && stripUrlQueryAndFragment(frame.filename);
		if (path && frame.in_app && frame.context_line === void 0 && !/^[\\/]{2}/.test(path) && SOURCE_FILE_EXTENSION.test(path)) {
			if ((await Deno.permissions.query({
				name: "read",
				path
			})).state == "granted") {
				const sourceFile = await readSourceFile(path);
				if (sourceFile) try {
					const lines = sourceFile.split("\n");
					if (lines[lines.length - 1] === "") lines.pop();
					addContextToFrame(lines, frame, contextLines);
				} catch {}
			}
		}
	}
}
export { contextLinesIntegration };

//# sourceMappingURL=contextlines.js.map