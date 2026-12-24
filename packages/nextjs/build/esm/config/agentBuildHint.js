import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadParser, parseModule } from "@bugtrack/bundler-plugins/rewriter";
import { codingAgentHint, mayShowHint, ownHint, safely, writeHint } from "../common/agentHint.js";
// src/config/agentBuildHint.ts
const CONFIG_FILES = /^(instrumentation(-client)?|bugtrack\.(server|edge|client)\.config)\.[cm]?[jt]s$/;
const SERVER_CONFIG_FILES = /^(instrumentation|bugtrack\.server\.config)\.[cm]?[jt]s$/;
const LOG_SETUP_CALLS = [
	"consoleLoggingIntegration",
	"pinoIntegration",
	"createBugTrackWinstonTransport",
	"createConsolaReporter"
];
function walk(node, visit) {
	if (Array.isArray(node)) node.forEach((child) => walk(child, visit));
	else if (node && typeof node === "object") {
		if (typeof node.type === "string") visit(node);
		Object.values(node).forEach((child) => walk(child, visit));
	}
}
/** The name of an identifier, or of a key or property that is written as a string. */
function nameOf(node) {
	const { type, name, value } = node || {};
	return type === "Identifier" ? name : type === "Literal" && typeof value === "string" ? value : void 0;
}
/** The expression inside TypeScript's `as`, `satisfies` and `!`. */
function unwrap(node) {
	return node && /^TS(As|Satisfies|NonNull)Expression$/.test(node.type) ? unwrap(node.expression) : node;
}
function memberPath(node) {
	const { type, object, property } = node || {};
	return type === "MemberExpression" ? `${memberPath(object)}.${nameOf(property)}` : nameOf(node) || "";
}
function readOptions(argument, facts) {
	const options = unwrap(argument);
	if (options?.type !== "ObjectExpression") {
		facts.unknownOptions = true;
		return;
	}
	for (const property of options.properties) {
		const key = property.type === "Property" && !property.computed && nameOf(property.key);
		const value = unwrap(property.value);
		if (!key) facts.unknownOptions = true;
		else if (key === "tracesSampler" || key === "tracesSampleRate") {
			facts.tracingInCode = true;
			facts.tracing || (facts.tracing = key === "tracesSampler" || !(value?.type === "Literal" && value.value === 0));
		} else if (key === "enabled") facts.disabled = value?.type === "Literal" && value.value === false;
	}
}
function configFacts(appDir, files, parse) {
	const facts = {
		init: false,
		unknownOptions: false,
		tracing: false,
		tracingInCode: false,
		logs: false,
		disabled: false,
		setupComplete: false
	};
	for (const folder of [appDir, join(appDir, "src")]) for (const file of existsSync(folder) ? readdirSync(folder) : []) {
		if (!files.test(file)) continue;
		walk(parse(readFileSync(join(folder, file), "utf8"), join(folder, file)), (node) => {
			if (node.type === "CallExpression") {
				const callee = node.callee;
				const called = nameOf(callee.type === "MemberExpression" ? callee.property : callee);
				if (memberPath(callee) === "BugTrack.init") {
					facts.init = true;
					readOptions(node.arguments[0], facts);
				} else if (called && LOG_SETUP_CALLS.includes(called)) facts.logs = true;
			} else if (node.type === "MemberExpression" && memberPath(node.object) === "BugTrack.logger") facts.logs = true;
			else if (node.type === "Property" && nameOf(node.key) === "agentSetupComplete") facts.setupComplete || (facts.setupComplete = node.value.value === true);
		});
	}
	return facts;
}
function instrumentationIn(folder) {
	return existsSync(folder) && readdirSync(folder).some((file) => /^instrumentation\.[cm]?[jt]s$/.test(file));
}
/**
* The hint for a build, where no BugTrack client runs: a build is often the only thing an agent runs
* on a framework app. Reads the BugTrack config files of the app in `cwd`, or in the folder the
* build command names, with the parser the build plugins use.
*/
async function showCodingAgentBuildHint(cwd) {
	try {
		const build = process.argv.indexOf("build");
		if (build < 0 || !mayShowHint()) return;
		ownHint();
		const target = process.argv[build + 1];
		const named = target && !target.startsWith("-") ? resolve(cwd, target) : cwd;
		const appDir = existsSync(join(named, "package.json")) ? named : cwd;
		if (!await loadParser()) return;
		process.once("exit", (code) => safely(() => {
			if (code) return;
			const all = configFacts(appDir, CONFIG_FILES, parseModule);
			const server = configFacts(appDir, SERVER_CONFIG_FILES, parseModule);
			const facts = server.init ? server : all;
			const serverRuns = !server.init || [appDir, join(appDir, "src")].some((folder) => instrumentationIn(folder));
			if (!all.init || all.setupComplete || facts.disabled || !serverRuns) return;
			const envRate = parseFloat(process.env.BUGTRACK_TRACES_SAMPLE_RATE || "");
			const tracing = facts.tracing || !facts.tracingInCode && envRate > 0;
			const notSeen = facts.unknownOptions ? void 0 : false;
			writeHint(codingAgentHint(appDir, tracing || notSeen, facts.logs || notSeen));
		}));
	} catch {}
}
export { showCodingAgentBuildHint };

//# sourceMappingURL=agentBuildHint.js.map