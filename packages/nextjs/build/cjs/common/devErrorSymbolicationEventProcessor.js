let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("./debug-build.js");
const require_basePath = require("./utils/basePath.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
// src/common/devErrorSymbolicationEventProcessor.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
/**
* Constructs the base URL for the Next.js dev server, including the port and base path.
* Returns only the base path when running in the browser (client-side) for relative URLs.
*/
function getDevServerBaseUrl() {
	let basePath = require_basePath.getInjectedBasePath() ?? "";
	if (basePath !== "" && !basePath.match(/^\//)) basePath = `/${basePath}`;
	if (typeof window !== "undefined") return basePath;
	return `http://localhost:${process.env.PORT || "3000"}${basePath}`;
}
/**
* Fetches a URL with a 3-second timeout using AbortController.
*/
async function fetchWithTimeout(url, options = {}) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 3e3);
	return (0, _bugtrack_core.suppressTracing)(() => fetch(url, {
		...options,
		signal: controller.signal
	}).finally(() => {
		clearTimeout(timer);
	}));
}
/**
* Event processor that will symbolicate errors by using the webpack/nextjs dev server that is used to show stack traces
* in the dev overlay.
*/
async function devErrorSymbolicationEventProcessor(event, hint) {
	if (event.type === "transaction") event.spans = event.spans?.filter((span) => {
		const httpUrlAttribute = span.data?.[_bugtrack_conventions_attributes.URL_FULL];
		if (typeof httpUrlAttribute === "string") return !httpUrlAttribute.includes("__nextjs_original-stack-frame");
		return true;
	});
	try {
		if (hint.originalException && hint.originalException instanceof Error && hint.originalException.stack) {
			const stackParser = (0, _bugtrack_core.getClient)()?.getOptions().stackParser;
			const exceptions = event.exception?.values;
			const stacktrace = exceptions?.[exceptions.length - 1]?.stacktrace;
			if (!stackParser || !stacktrace?.frames) return event;
			const frames = stackParser(hint.originalException.stack).map(toNextStackFrame);
			if (frames.length !== stacktrace.frames.length) return event;
			const nextJsVersion = globalWithInjectedValues._bugtrackNextJsVersion;
			if (!nextJsVersion) return event;
			const parsedNextjsVersion = (0, _bugtrack_core.parseSemver)(nextJsVersion);
			let resolvedFrames;
			if (parsedNextjsVersion.major > 15 || parsedNextjsVersion.major === 15 && parsedNextjsVersion.minor >= 2) {
				const r = await resolveStackFrames(frames);
				if (r === null) return event;
				resolvedFrames = r;
			} else resolvedFrames = await Promise.all(frames.map((frame) => resolveStackFrame(frame, hint.originalException)));
			stacktrace.frames = stacktrace.frames.map((frame, i) => {
				const resolvedFrame = resolvedFrames[i];
				if (!resolvedFrame?.originalStackFrame || !resolvedFrame.originalCodeFrame) return {
					...frame,
					...getVendorFrameLocation(frame, resolvedFrame?.originalStackFrame),
					platform: frame.filename?.startsWith("node:internal") ? "nodejs" : void 0,
					in_app: false
				};
				const { contextLine, preContextLines, postContextLines } = parseOriginalCodeFrame(resolvedFrame.originalCodeFrame);
				const resolvedFilename = resolvedFrame.originalStackFrame.file ? stripWebpackInternalPrefix(resolvedFrame.originalStackFrame.file) : void 0;
				return {
					...frame,
					pre_context: preContextLines,
					context_line: contextLine,
					post_context: postContextLines,
					function: resolvedFrame.originalStackFrame.methodName,
					filename: resolvedFilename,
					in_app: resolvedFilename ? !resolvedFilename.includes("node_modules") : frame.in_app,
					lineno: resolvedFrame.originalStackFrame.lineNumber || resolvedFrame.originalStackFrame.line1 || void 0,
					colno: resolvedFrame.originalStackFrame.column || resolvedFrame.originalStackFrame.column1 || void 0
				};
			});
		}
	} catch {
		return event;
	}
	return event;
}
const NODE_MODULES_PATH_REGEX = /node_modules[\\/]/;
/**
* Next.js omits the code frame of dependencies, even if it found their source file. Without that path, BugTrack can't tell
* that a frame of a Turbopack chunk is not app code.
*/
function getVendorFrameLocation(frame, originalStackFrame) {
	const file = originalStackFrame?.file;
	if (!file || !NODE_MODULES_PATH_REGEX.test(file) || NODE_MODULES_PATH_REGEX.test(frame.filename ?? "")) return;
	return {
		filename: stripWebpackInternalPrefix(file),
		lineno: originalStackFrame?.lineNumber || originalStackFrame?.line1 || void 0,
		colno: originalStackFrame?.column || originalStackFrame?.column1 || void 0,
		pre_context: void 0,
		context_line: void 0,
		post_context: void 0
	};
}
async function resolveStackFrame(frame, error) {
	try {
		if (!(frame.file?.startsWith("webpack-internal:") || frame.file?.startsWith("file:"))) return null;
		const params = new URLSearchParams();
		params.append("isServer", String(false));
		params.append("isEdgeServer", String(false));
		params.append("isAppDirectory", String(true));
		params.append("errorMessage", error.toString());
		Object.keys(frame).forEach((key) => {
			params.append(key, (frame[key] ?? "").toString());
		});
		const res = await fetchWithTimeout(`${getDevServerBaseUrl()}/__nextjs_original-stack-frame?${params.toString()}`);
		if (!res.ok || res.status === 204) return null;
		const body = await res.json();
		return {
			originalCodeFrame: body.originalCodeFrame,
			originalStackFrame: body.originalStackFrame
		};
	} catch (e) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("Failed to symbolicate event with Next.js dev server", e);
		return null;
	}
}
async function resolveStackFrames(frames) {
	try {
		const requestedFrames = frames.flatMap((frame, index) => frame.file ? [{
			file: frame.file,
			frame,
			index
		}] : []);
		const postBody = {
			frames: requestedFrames.map(({ file, frame }) => ({
				file: toDistDirFileUrl(file.replace(/^rsc:\/\/React\/[^/]+\//, "").replace(/\?\d+$/, "")),
				methodName: frame.methodName,
				arguments: [],
				lineNumber: frame.lineNumber ?? 0,
				column: frame.column ?? 0,
				line1: frame.lineNumber ?? 0,
				column1: frame.column ?? 0
			})),
			isServer: false,
			isEdgeServer: false,
			isAppDirectory: true
		};
		const res = await fetchWithTimeout(`${getDevServerBaseUrl()}/__nextjs_original-stack-frames`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(postBody)
		});
		if (!res.ok || res.status === 204) return null;
		const body = await res.json();
		const resolvedFrames = frames.map(() => null);
		body.forEach(({ value }, i) => {
			const index = requestedFrames[i]?.index;
			if (value && index !== void 0) resolvedFrames[index] = value;
		});
		return resolvedFrames;
	} catch (e) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.error("Failed to symbolicate event with Next.js dev server", e);
		return null;
	}
}
function toNextStackFrame(frame) {
	return {
		file: frame.filename ? toFileUrlIfPath(frame.filename) : null,
		methodName: frame.function && frame.function !== _bugtrack_core.UNKNOWN_FUNCTION ? frame.function : "<unknown>",
		arguments: [],
		lineNumber: frame.lineno ?? null,
		column: frame.colno ?? null
	};
}
/** The Node.js stack parser strips the `file://` prefix from file URLs, but the dev server needs the URL. */
function toFileUrlIfPath(filename) {
	if (filename.startsWith("/")) return `file://${filename}`;
	if (/^[a-zA-Z]:[\\/]/.test(filename)) return `file:///${filename.replace(/\\/g, "/")}`;
	return filename;
}
const NEXT_STATIC_PATH_REGEX = /\/_next(\/static\/.+)/;
/**
* The Turbopack dev server can only trace `file://` URLs into the dist directory, not the `http(s)://` URLs that
* client stack frames carry. Next.js' own dev overlay rewrites them the same way.
* https://github.com/vercel/next.js/blob/canary/packages/next/src/server/lib/parse-stack.ts
*/
function toDistDirFileUrl(file) {
	let distDir;
	try {
		distDir = process.env.__NEXT_DIST_DIR;
	} catch {
		return file;
	}
	if (!distDir) return file;
	try {
		const url = new URL(file);
		const staticPath = NEXT_STATIC_PATH_REGEX.exec(url.pathname)?.[1];
		if (staticPath) return `file://${distDir.replace(/\\/g, "/").replace(/\/$/, "")}${staticPath}${url.search}`;
	} catch {}
	return file;
}
function parseOriginalCodeFrame(codeFrame) {
	const preProcessedLines = codeFrame.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, "").split("\n").filter((line) => !line.match(/^\s*\|/)).map((line) => ({
		line,
		isErrorLine: !!line.match(/^>/)
	})).map((lineObj) => ({
		...lineObj,
		line: lineObj.line.replace(/^.*\|/, "")
	}));
	const preContextLines = [];
	let contextLine = void 0;
	const postContextLines = [];
	let reachedContextLine = false;
	for (const preProcessedLine of preProcessedLines) if (preProcessedLine.isErrorLine) {
		contextLine = preProcessedLine.line;
		reachedContextLine = true;
	} else if (reachedContextLine) postContextLines.push(preProcessedLine.line);
	else preContextLines.push(preProcessedLine.line);
	return {
		contextLine,
		preContextLines,
		postContextLines
	};
}
/**
* Strips webpack-internal prefixes from filenames to clean up stack traces.
*
* Examples:
* - "webpack-internal:///./components/file.tsx" -> "./components/file.tsx"
* - "webpack-internal:///(app-pages-browser)/./components/file.tsx" -> "./components/file.tsx"
*/
function stripWebpackInternalPrefix(filename) {
	if (!filename) return filename;
	const match = filename.match(/^webpack-internal:(?:\/+)?(?:\([^)]*\)\/)?(.+)$/);
	return match ? match[1] : filename;
}
exports.devErrorSymbolicationEventProcessor = devErrorSymbolicationEventProcessor;

//# sourceMappingURL=devErrorSymbolicationEventProcessor.js.map