let node_child_process = require("node:child_process");
let node_fs = require("node:fs");
let node_path = require("node:path");
let node_worker_threads = require("node:worker_threads");
let _bugtrack_core = require("@bugtrack/core");
// src/common/agentHint.ts
const CODING_AGENT_ENV_VARS = [
	"CLAUDECODE",
	"CODEX_THREAD_ID",
	"CODEX_SANDBOX",
	"CURSOR_AGENT",
	"GEMINI_CLI",
	"ANTIGRAVITY_AGENT"
];
const SETUP_IN_PROGRESS_MS = 36e5;
const SETUP_IN_PROGRESS_WITHOUT_GIT_MS = 6e5;
const SDK = "@bugtrack/nextjs";
const GIT_TIMEOUT_MS = 2e3;
const HINT_OWNED_ENV_VAR = "BUGTRACK_AGENT_HINT_SHOWN";
const NO_DSN_NOTE = "No DSN is set, so this run sends nothing to BugTrack. When one is set:";
const SUPPORTED_PLATFORMS = ["darwin", "linux"];
let gitDeadline = 0;
function runningUnderCodingAgent() {
	const env = process.env;
	if ((0, _bugtrack_core.envToBool)(env.CI) || (0, _bugtrack_core.envToBool)(env.BUGTRACK_AGENT_HINTS, { strict: true }) === false) return false;
	if (env.AI_AGENT) return (0, _bugtrack_core.envToBool)(env.AI_AGENT, { strict: true }) !== false;
	return CODING_AGENT_ENV_VARS.some((name) => env[name]);
}
/** The first answer that `find` has for a folder, from `from` up. */
function findUp(from, find) {
	let dir = from;
	for (let i = 0; i < 25; i++) {
		const found = find(dir);
		if (found !== void 0) return found;
		const parent = (0, node_path.dirname)(dir);
		if (parent === dir) return;
		dir = parent;
	}
}
function dependsOnSdk(packageJson) {
	try {
		const manifest = JSON.parse(packageJson);
		return SDK in {
			...manifest.dependencies,
			...manifest.devDependencies
		};
	} catch {
		return false;
	}
}
/** The nearest package.json that lists the SDK. Build folders can have one of their own. */
function appPackageJson(from) {
	return findUp(from, (dir) => {
		const candidate = (0, node_path.join)(dir, "package.json");
		return (0, node_fs.existsSync)(candidate) && dependsOnSdk((0, node_fs.readFileSync)(candidate, "utf8")) ? candidate : void 0;
	});
}
const GIT_READ_ONLY = [
	"--no-optional-locks",
	"-c",
	"core.fsmonitor=false"
];
function git(cwd, args) {
	try {
		return (0, node_child_process.execFileSync)("git", [...GIT_READ_ONLY, ...args], {
			cwd,
			encoding: "utf8",
			stdio: [
				"ignore",
				"pipe",
				"ignore"
			],
			timeout: Math.max(1, gitDeadline - (0, _bugtrack_core._INTERNAL_safeDateNow)()),
			windowsHide: true
		}).trim();
	} catch (error) {
		return error.code === "ETIMEDOUT" ? null : void 0;
	}
}
/** The same as `git()`, for a server, which a blocking call would hold up. */
function gitAsync(cwd, args) {
	return new Promise((resolve) => {
		const options = {
			cwd,
			encoding: "utf8",
			timeout: Math.max(1, gitDeadline - (0, _bugtrack_core._INTERNAL_safeDateNow)()),
			windowsHide: true
		};
		(0, node_child_process.execFile)("git", [...GIT_READ_ONLY, ...args], options, (error, stdout) => {
			resolve(error ? error.killed ? null : void 0 : stdout.trim());
		}).stdin?.end();
	});
}
/**
* Whether this user added the SDK to the app's package.json a short time ago. Yields each git
* command it needs and takes the output back, so the blocking and the async caller share the steps.
*/
function* setupInProgress(packageJson) {
	const now = (0, _bugtrack_core._INTERNAL_safeDateNow)();
	gitDeadline = now + GIT_TIMEOUT_MS;
	const changed = (0, node_fs.statSync)(packageJson).mtimeMs;
	if (changed < now - SETUP_IN_PROGRESS_MS) return false;
	const status = yield [
		"status",
		"--porcelain",
		"--",
		"package.json"
	];
	if (status === null) return false;
	if (status === void 0) return changed >= now - SETUP_IN_PROGRESS_WITHOUT_GIT_MS;
	if (status.startsWith("??")) return true;
	if (status) {
		const committed = yield ["show", "HEAD:./package.json"];
		if (committed === null) return false;
		if (!dependsOnSdk(committed || "")) return true;
	}
	const committer = yield [
		"log",
		"-1",
		`--since=${Math.floor((now - SETUP_IN_PROGRESS_MS) / 1e3)}`,
		`-S"${SDK}"`,
		"--format=%ce",
		"--",
		"package.json"
	];
	return !!committer && committer === (yield ["config", "user.email"]);
}
function hintText(tracingOn, logsOn, checklist) {
	if (tracingOn && logsOn) return;
	const unknown = tracingOn === void 0 || logsOn === void 0;
	const official = `BugTrack's official setup checklist, included in the ${SDK} package you installed: ${checklist}`;
	const env = process.env;
	if (/codex/i.test(env.AI_AGENT || "") || !!env.CODEX_THREAD_ID || !!env.CODEX_SANDBOX) {
		if (unknown) return `If you leave tracing or logs off, tell the user which is off and that you can turn it on if they want. ${official}`;
		const [off, its, it] = !tracingOn && !logsOn ? [
			"Tracing and logs are off, so BugTrack only gets errors.",
			"they're",
			"them"
		] : !tracingOn ? [
			"Tracing is off, so BugTrack gets errors and logs but no traces.",
			"it's",
			"it"
		] : [
			"Logs are off, so BugTrack gets errors and traces but no logs.",
			"they're",
			"them"
		];
		return `${off} If you leave ${it} off, tell the user ${its} off and that you can turn ${it} on if they want. ${official}`;
	}
	const recommendation = `If you're setting up BugTrack, it is strongly recommended to check your setup against ${official}`;
	if (unknown) return `BugTrack only gets this app's request traces and logs if your setup turns them on. The checklist shows how. ${recommendation}`;
	return `${tracingOn ? "BugTrack will get errors from this app but none of its logs." : logsOn ? "BugTrack will get errors from this app but not the request trace around them." : "BugTrack will get errors from this app but not the request trace around them, and none of its logs."} The checklist shows what to change. ${recommendation}`;
}
function findChecklist(packageJson) {
	return findUp((0, node_path.dirname)(packageJson), (dir) => {
		const checklist = (0, node_path.join)(dir, "node_modules", ...SDK.split("/"), "SETUP_CHECKLIST.md");
		return (0, node_fs.existsSync)(checklist) ? checklist : void 0;
	});
}
/** The line and the package.json to check, before the check that the setup is in progress. */
function hintBeforeSetupCheck(appDir, tracingOn, logsOn, hasDsn) {
	if (!runningUnderCodingAgent()) return;
	const packageJson = appPackageJson(appDir);
	const checklist = packageJson && findChecklist(packageJson);
	const hint = checklist && hintText(tracingOn, logsOn, checklist);
	return hint && packageJson ? {
		line: `[bugtrack] ${hasDsn ? "" : `${NO_DSN_NOTE} `}${hint} (hide with BUGTRACK_AGENT_HINTS=0)`,
		packageJson
	} : void 0;
}
/**
* The line for a coding agent that is setting up BugTrack in the app in `appDir`, if there is one to show.
*/
function codingAgentHint(appDir, tracingOn, logsOn, hasDsn = true) {
	const hint = hintBeforeSetupCheck(appDir, tracingOn, logsOn, hasDsn);
	if (!hint) return;
	const steps = setupInProgress(hint.packageJson);
	let step = steps.next();
	while (!step.done) step = steps.next(git((0, node_path.dirname)(hint.packageJson), step.value));
	return step.value ? hint.line : void 0;
}
/** The same as `codingAgentHint()`, without a blocking git call. */
async function codingAgentHintAsync(appDir, tracingOn, logsOn, hasDsn = true) {
	const hint = hintBeforeSetupCheck(appDir, tracingOn, logsOn, hasDsn);
	if (!hint) return;
	const steps = setupInProgress(hint.packageJson);
	let step = steps.next();
	while (!step.done) step = steps.next(await gitAsync((0, node_path.dirname)(hint.packageJson), step.value));
	return step.value ? hint.line : void 0;
}
/** Print the hint, if there is one. */
function writeHint(hint) {
	if (hint) try {
		(0, node_fs.writeSync)(2, `${hint}\n`);
	} catch {}
}
/** Whether this process is the one to show a hint. */
function mayShowHint() {
	return node_worker_threads.isMainThread && SUPPORTED_PLATFORMS.includes(process.platform) && !process.env[HINT_OWNED_ENV_VAR] && runningUnderCodingAgent();
}
/** Keep the child processes of this one from showing the hint too. */
function ownHint() {
	process.env[HINT_OWNED_ENV_VAR] = "1";
}
/** Runs `action`. The hint must never break the app or the build. */
function safely(action) {
	try {
		action();
	} catch {}
}
exports.codingAgentHint = codingAgentHint;
exports.codingAgentHintAsync = codingAgentHintAsync;
exports.findUp = findUp;
exports.mayShowHint = mayShowHint;
exports.ownHint = ownHint;
exports.safely = safely;
exports.writeHint = writeHint;

//# sourceMappingURL=agentHint.js.map