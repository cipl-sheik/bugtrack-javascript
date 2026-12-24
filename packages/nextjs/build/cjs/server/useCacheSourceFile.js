// src/server/useCacheSourceFile.ts
const NEXT_MANIFESTS_SINGLETON = Symbol.for("next.server.manifests");
/**
* Reads one field of a multipart cache key, starting at `start`.
* A field is `<length>:<content>`, with the length in lowercase hex counting UTF-16 code units.
* https://github.com/vercel/next.js/blob/8e0700c74474498a07b33f58da1c1316f740eb19/packages/next/src/server/use-cache/use-cache-wrapper.ts#L1815-L1847
*
* Returns `undefined` when the framing is broken.
*/
function readMultipartField(cacheKey, start) {
	const colon = cacheKey.indexOf(":", start);
	if (colon <= start || !/^[0-9a-f]+$/.test(cacheKey.slice(start, colon))) return;
	const contentStart = colon + 1;
	const contentEnd = contentStart + parseInt(cacheKey.slice(start, colon), 16);
	if (contentEnd > cacheKey.length) return;
	return {
		content: cacheKey.slice(contentStart, contentEnd),
		end: contentEnd
	};
}
/**
* Cache keys with arguments that do not serialize to JSON (a page's `params` promise, a layout's
* `children`) are serialized FormData: pairs of length-prefixed fields, a field name followed by
* its content. React stores the key parts JSON in the field named `"0"`, which is not necessarily
* the first field. Returns that JSON text, or `undefined` for a malformed key.
*/
function readKeyPartsFromMultipartKey(cacheKey) {
	let position = 0;
	while (position < cacheKey.length) {
		const name = readMultipartField(cacheKey, position);
		const content = name && readMultipartField(cacheKey, name.end);
		if (name === void 0 || content === void 0) return;
		if (name.content === "0") return content.content;
		position = content.end;
	}
}
/**
* Picks the function id out of the decoded key parts. Next.js 16.3 puts the id at index 1
* (`[buildId, id, args]` in prod; dev appends a fourth part). 16.4 canary moves it to index 0
* (`[id, args, …]`). Returns `undefined` for any other shape.
*/
function readFunctionIdFromKeyParts(keyParts) {
	if (!Array.isArray(keyParts)) return;
	const functionId = Array.isArray(keyParts[1]) ? keyParts[0] : keyParts[1];
	return typeof functionId === "string" ? functionId : void 0;
}
/**
* Manifest filenames start at the repo root, but only the path inside the project is useful.
* The repo-root-to-project part equals the tail of `process.cwd()`, because `next dev`,
* `next start`, and the standalone server all run in the project directory (the standalone
* `server.js` chdirs into its mirrored copy). Unknown layouts keep the full path.
*/
function toProjectRelativePath(filename) {
	const cwdSegments = process.cwd().split(/[\\/]/).filter(Boolean);
	const fileSegments = filename.split("/");
	const maxOverlap = Math.min(fileSegments.length - 1, cwdSegments.length);
	for (let overlap = maxOverlap; overlap > 0; overlap--) if (cwdSegments.slice(-overlap).every((segment, index) => segment === fileSegments[index])) return fileSegments.slice(overlap).join("/");
	return filename;
}
/**
* Resolves the source file of the `use cache` function behind a cache key, through the server-reference manifest.
* With Turbopack on Next.js 16.3 the manifest only covers component-tree functions, so route handlers resolve
* to `undefined`. Webpack and 16.4 canary include route handlers.
* Any unexpected key or manifest shape returns `undefined`, never a wrong file.
*/
function getCacheFunctionSourceFile(cacheKey) {
	try {
		const keyPartsJson = cacheKey.startsWith("[") ? cacheKey.replace(/[0-9a-f]{64}$/, "") : readKeyPartsFromMultipartKey(cacheKey);
		if (!keyPartsJson) return;
		const functionId = readFunctionIdFromKeyParts(JSON.parse(keyPartsJson));
		if (functionId === void 0) return;
		const filename = (globalThis[NEXT_MANIFESTS_SINGLETON]?.serverActionsManifest)?.[process.env.NEXT_RUNTIME === "edge" ? "edge" : "node"]?.[functionId]?.filename;
		return typeof filename === "string" && filename ? toProjectRelativePath(filename) : void 0;
	} catch {
		return;
	}
}
exports.getCacheFunctionSourceFile = getCacheFunctionSourceFile;

//# sourceMappingURL=useCacheSourceFile.js.map