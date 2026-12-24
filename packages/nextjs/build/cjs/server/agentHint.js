let node_fs = require("node:fs");
let node_path = require("node:path");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_node = require("@bugtrack/node");
const require_agentHint = require("../common/agentHint.js");
// src/server/agentHint.ts
const LOG_INTEGRATIONS = ["ConsoleLogs", "Pino"];
const SERVER_CHECKS_MS = [
	2e3,
	6e3,
	2e4
];
/** The files of the current stack, innermost first. */
function stackFiles() {
	return (0, _bugtrack_node.defaultStackParser)((/* @__PURE__ */ new Error()).stack || "").map((frame) => frame.filename).filter((filename) => !!filename && (0, node_path.isAbsolute)(filename)).reverse();
}
/**
* The folder of the BugTrack package that holds `file`, by the nearest package.json that has a name.
* A bundler can put this module in the app's own build output, which isn't an SDK folder.
*/
function sdkDir(file) {
	return require_agentHint.findUp((0, node_path.dirname)(file), (folder) => {
		try {
			const { name } = JSON.parse((0, node_fs.readFileSync)((0, node_path.join)(folder, "package.json"), "utf8"));
			return name ? name.startsWith("@bugtrack/") && folder : void 0;
		} catch {
			return;
		}
	}) || void 0;
}
/**
* The folder of the file that called init(): the first file of the stack outside node_modules.
* A tool in node_modules that uses BugTrack itself has none, and isn't the user's app.
*/
function callerDir() {
	const files = stackFiles();
	const own = files[0] && sdkDir(files[0]);
	const caller = files.find((file) => !/[\\/]node_modules[\\/]/.test(file) && !(own && file.startsWith(own + node_path.sep)));
	return caller && (0, node_path.dirname)(caller);
}
function listensOnAPort() {
	return (process.getActiveResourcesInfo?.() ?? ["TCPServerWrap"]).some((name) => name === "TCPServerWrap" || name === "PipeServerWrap");
}
/** Point a coding agent at the setup checklist while BugTrack is being set up. */
function showCodingAgentHint(client, agentSetupComplete) {
	require_agentHint.safely(() => {
		if (agentSetupComplete || !require_agentHint.mayShowHint()) return;
		const appDir = callerDir();
		if (!appDir || client.getOptions().enabled === false) return;
		require_agentHint.ownHint();
		let logCaptured = false;
		client.on("afterCaptureLog", () => {
			logCaptured = true;
		});
		const settings = () => {
			const { tracesSampler, tracesSampleRate, dsn, integrations } = client.getOptions();
			const tracingOn = !!tracesSampler || typeof tracesSampleRate === "number" && tracesSampleRate > 0;
			const logsOn = logCaptured || integrations.some(({ name }) => LOG_INTEGRATIONS.includes(name));
			return [
				appDir,
				tracingOn,
				logsOn,
				!!dsn
			];
		};
		let written = false;
		process.once("exit", (code) => require_agentHint.safely(() => {
			if (!written && (!code || code > 128)) {
				written = true;
				require_agentHint.writeHint(require_agentHint.codingAgentHint(...settings()));
			}
		}));
		for (const delay of SERVER_CHECKS_MS) {
			const check = () => require_agentHint.safely(() => {
				if (!written && listensOnAPort()) {
					written = true;
					require_agentHint.codingAgentHintAsync(...settings()).then(require_agentHint.writeHint, () => void 0);
				}
			});
			(0, _bugtrack_core_server._INTERNAL_safeUnref)(setTimeout(check, delay));
		}
	});
}
exports.showCodingAgentHint = showCodingAgentHint;

//# sourceMappingURL=agentHint.js.map