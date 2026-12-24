let _bugtrack_core = require("@bugtrack/core");
// src/utils/rpcMeta.ts
/**
* Key used to identify BugTrack RPC metadata in a trailing argument.
* This enables transparent trace propagation across Cloudflare Workers RPC
* calls (Cap'n Proto), which have no native header/metadata support.
*/
const BUGTRACK_RPC_META_KEY = "__bugtrack_rpc_meta__";
function isBugTrackRpcMeta(value) {
	if (!(0, _bugtrack_core.isObjectLike)(value) || !(BUGTRACK_RPC_META_KEY in value)) return false;
	return (0, _bugtrack_core.isObjectLike)(value[BUGTRACK_RPC_META_KEY]);
}
/**
* Appends BugTrack RPC metadata to an args array for trace propagation.
* If no active trace exists, returns the original args unchanged.
*/
function appendRpcMeta(args) {
	const traceData = (0, _bugtrack_core.getTraceData)();
	if (!traceData["bugtrack-trace"]) return args;
	return [...args, { [BUGTRACK_RPC_META_KEY]: traceData }];
}
/**
* Whether the trailing argument carries BugTrack RPC metadata.
*
* Separate from {@link extractRpcMeta} because the RPC method wrappers run this check on every
* call — including the instance's own internal method calls, which never carry metadata — and
* must not allocate on that path.
*/
function hasRpcMeta(args) {
	return args.length > 0 && isBugTrackRpcMeta(args[args.length - 1]);
}
/**
* Extracts BugTrack RPC metadata from the trailing argument of an args array.
* Returns cleaned args (without meta) and the extracted trace data if found.
*/
function extractRpcMeta(args) {
	if (args.length === 0) return { args };
	const last = args[args.length - 1];
	if (isBugTrackRpcMeta(last)) return {
		args: args.slice(0, -1),
		rpcMeta: last.__bugtrack_rpc_meta__
	};
	return { args };
}
exports.appendRpcMeta = appendRpcMeta;
exports.extractRpcMeta = extractRpcMeta;
exports.hasRpcMeta = hasRpcMeta;

//# sourceMappingURL=rpcMeta.js.map