import { R as mastraModuleNames, ct as bindSpanToChannelStore, n as invokeOrchestrionInstrumentation, st as tracingChannel, t as CHANNELS, ut as safeChannelCallback } from "../chunks/channels.js";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GLOBAL_OBJ, captureException, consoleSandbox, debug, defineIntegration, isObjectLike, withActiveSpan } from "@bugtrack/core";
import { Bt as getEvaluationOutputMessages, g as setStartingClassifierEvaluation, h as processClassifierEvaluationData, m as getBugTrackSpanForMastraId, p as BugTrackMastraExporter, v as MASTRA_EXPORTER_BRAND, y as MASTRA_INTEGRATION_NAME, zt as getEvaluationInputMessages } from "../chunks/shared-ai~index~index.no-diagnostic-channels.js";
import { t as DEBUG_BUILD } from "../chunks/shared-ai~index~index.no-diagnostic-channels~index.request-handler~integrations/nitro/runtimePlugin.js";
import { GEN_AI_INPUT_MESSAGES, GEN_AI_OUTPUT_MESSAGES } from "@bugtrack/conventions/attributes";
// src/integrations/mastra-classifier.ts
/**
* Add the evaluated state, questions and answers of a `Classifier.evaluate()` call to the exporter's
* `classifier_evaluation` span, which Mastra leaves without input or output.
*/
function recordClassifierEvaluations() {
	const channel = tracingChannel(CHANNELS.MASTRA_CLASSIFIER_EVALUATE);
	const calls = /* @__PURE__ */ new WeakMap();
	channel.start.subscribe((message) => {
		safeChannelCallback(() => {
			const call = {};
			calls.set(message, call);
			setStartingClassifierEvaluation(call);
		});
	});
	channel.end.subscribe(() => {
		safeChannelCallback(() => setStartingClassifierEvaluation(void 0));
	});
	channel.asyncEnd.subscribe((message) => {
		safeChannelCallback(() => {
			const call = calls.get(message);
			if (call) finishClassifierEvaluation(call, message);
		});
	});
}
function finishClassifierEvaluation(call, message) {
	call.settled = true;
	const { span, recordInputs, recordOutputs } = call;
	if (!span) return;
	const params = isObjectLike(message.arguments[0]) ? message.arguments[0] : {};
	const questions = (isObjectLike(message.self) ? message.self.questions : void 0) ?? params.questions;
	const data = processClassifierEvaluationData(call, {
		input: recordInputs ? {
			state: params.state,
			questions
		} : void 0,
		output: recordOutputs && isObjectLike(message.result) ? message.result.answers : void 0
	});
	if (isObjectLike(data?.input)) span.setAttribute(GEN_AI_INPUT_MESSAGES, getEvaluationInputMessages(data.input));
	if (data?.output !== void 0) span.setAttribute(GEN_AI_OUTPUT_MESSAGES, getEvaluationOutputMessages(data.output));
	call.end?.();
}
// src/integrations/mastra.ts
/** Mastra AISpan → the id the exporter keys its BugTrack span on. */
function mastraSpanId(span) {
	if (!isObjectLike(span)) return;
	const exported = span.getExportedSpanId;
	const id = typeof exported === "function" ? exported.call(span) : span.id;
	return typeof id === "string" ? id : void 0;
}
const registered = /* @__PURE__ */ new WeakSet();
let warnedAboutCommunityExporter = false;
let warnedAboutMissingObservability = false;
const _mastraIntegration = ((options = {}) => {
	return {
		name: MASTRA_INTEGRATION_NAME,
		setup(client) {
			invokeOrchestrionInstrumentation(client, mastraModuleNames, instrumentExporter, [options], { requiresTracingChannelBinding: false });
			invokeOrchestrionInstrumentation(client, mastraModuleNames, instrumentExecuteWithContext, []);
		}
	};
});
function instrumentExporter(options) {
	tracingChannel(CHANNELS.MASTRA_CONSTRUCTOR).end.subscribe((message) => {
		safeChannelCallback(() => {
			const { self } = message;
			attachExporter(self, options);
		});
	});
	captureExecuteWithContextErrors();
	recordClassifierEvaluations();
}
/**
* Capture errors thrown by Mastra operations as BugTrack issues. Mastra runs each operation's work
* inside `executeWithContext({ span, fn })`; when `fn` rejects, the channel's `error` carries the real
* `Error` (with a stack), so we capture that rather than the exporter's stack-less `errorInfo`.
* Associated with the exporter's span for that operation so it lands on the right trace. Capturing needs
* no async context binding, so it rides the attach-only path.
*/
function captureExecuteWithContextErrors() {
	tracingChannel(CHANNELS.MASTRA_EXECUTE_WITH_CONTEXT).error.subscribe((message) => {
		safeChannelCallback(() => {
			const data = message;
			captureMastraError(data.error, data.arguments?.[0]);
		});
	});
}
/** Bound on the `cause` walk; a self- or cyclic `cause` from a wrapped error would otherwise hang. */
const MAX_CAUSE_CHAIN_DEPTH = 10;
const capturedErrors = /* @__PURE__ */ new WeakSet();
function errorCauseChain(error) {
	const chain = [];
	let current = error;
	for (let depth = 0; depth < MAX_CAUSE_CHAIN_DEPTH && isObjectLike(current); depth++) {
		chain.push(current);
		const cause = current.cause;
		if (cause === current) break;
		current = cause;
	}
	return chain;
}
function captureMastraError(error, params) {
	const chain = errorCauseChain(error);
	if (chain.some((link) => capturedErrors.has(link))) return;
	chain.forEach((link) => capturedErrors.add(link));
	const id = isObjectLike(params) ? mastraSpanId(params.span) : void 0;
	const span = id ? getBugTrackSpanForMastraId(id) : void 0;
	const capture = () => captureException(error, { mechanism: {
		type: "auto.ai.mastra",
		handled: true
	} });
	if (span) withActiveSpan(span, capture);
	else capture();
}
/**
* Mastra runs each operation's work inside `executeWithContext({ span, fn })`. Bind the exporter's
* BugTrack span for that Mastra span into the async context for the call, so nested auto-instrumented
* work (the model `fetch`, a `dataloader.load` in a tool) parents under it. This activates an existing
* exporter span — it never opens or ends one; the exporter owns the span lifecycle.
*/
function instrumentExecuteWithContext() {
	bindSpanToChannelStore(tracingChannel(CHANNELS.MASTRA_EXECUTE_WITH_CONTEXT), (data) => {
		const params = data.arguments?.[0];
		const id = isObjectLike(params) ? mastraSpanId(params.span) : void 0;
		return id ? getBugTrackSpanForMastraId(id) : void 0;
	});
}
function attachExporter(instance, options) {
	if (!isObjectLike(instance) || registered.has(instance)) return;
	const mastra = instance;
	if (typeof mastra.registerExporter !== "function") {
		DEBUG_BUILD && debug.log("[instrumentation:mastra] `Mastra.registerExporter` is missing; needs @mastra/core >= 1.63.2");
		return;
	}
	const { bootstrapObservability: _bootstrapObservability, ...exporterOptions } = options;
	const exporter = new BugTrackMastraExporter(exporterOptions);
	const defaultInstance = mastra.observability?.getDefaultInstance?.();
	if (defaultInstance) {
		const exporters = defaultInstance.getExporters?.() ?? [];
		if (exporters.some((registeredExporter) => registeredExporter?.[MASTRA_EXPORTER_BRAND])) {
			markAttached(instance);
			DEBUG_BUILD && debug.log("[instrumentation:mastra] a BugTrack exporter is already registered, skipping");
			return;
		}
		if (exporters.some((registeredExporter) => registeredExporter?.name === "bugtrack")) warnAboutCommunityExporter();
		mastra.registerExporter(exporter, void 0, void 0);
		markAttached(instance);
		return;
	}
	if (options.bootstrapObservability === false) {
		DEBUG_BUILD && debug.log("[instrumentation:mastra] no observability configured and bootstrapping is disabled, skipping");
		return;
	}
	const bootstrap = createObservabilityBootstrap(exporter);
	if (!bootstrap) return;
	mastra.registerExporter(exporter, bootstrap.instance, bootstrap.entrypoint);
	markAttached(instance);
}
function markAttached(instance) {
	registered.add(instance);
}
function warnAboutMissingObservability() {
	if (warnedAboutMissingObservability) return;
	warnedAboutMissingObservability = true;
	consoleSandbox(() => {
		console.warn("[BugTrack] Mastra has no observability pipeline and `@mastra/observability` could not be loaded, so the Mastra integration will not create spans. Install `@mastra/observability`, or pass an `Observability` to the `Mastra` constructor. Disable this with `mastraIntegration({ bootstrapObservability: false })`.");
	});
}
/** `console.warn` rather than `debug`: the app's BugTrack client has been replaced. */
function warnAboutCommunityExporter() {
	if (warnedAboutCommunityExporter) return;
	warnedAboutCommunityExporter = true;
	consoleSandbox(() => {
		console.warn("[BugTrack] The `@mastra/bugtrack` package is registered alongside the built-in Mastra integration, and both are now exporting spans. Its exporter also calls `BugTrack.init()` itself: depending on which `@bugtrack/node` version it resolves to, that either replaces the client configured in your `instrument.ts` — losing your release, environment, integrations and sampling — or starts a second, independent SDK whose events never reach yours. Remove `@mastra/bugtrack` from your Mastra `exporters`; the BugTrack SDK instruments Mastra on its own.");
	});
}
function cwdRequireParent() {
	return join(process.cwd(), "noop.js");
}
function appRequire() {
	return createRequire(cwdRequireParent());
}
/**
* The runtime injection hook records the resolved file of each instrumented module as it loads.
* Unlike the CJS `require.cache`, this is populated for ESM-loaded modules too, so it is the
* reliable anchor for finding the app's `@mastra/observability` next to its `@mastra/core`.
*/
function findInjectedMastraCoreFilename() {
	const url = GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.runtimeFiles?.["@mastra/core"];
	if (!url) return;
	try {
		return url.startsWith("file:") ? fileURLToPath(url) : url;
	} catch {
		return;
	}
}
/**
* `@mastra/core` is already evaluated (we are in its constructor). Prefer that file so a
* serverless/test cwd that is not the app still finds the app's `@mastra/observability`.
* Only sees CJS-loaded modules; ESM apps rely on {@link findInjectedMastraCoreFilename}.
*/
function findLoadedMastraCoreFilename() {
	const cache = appRequire().cache;
	if (!cache) return;
	for (const filename of Object.keys(cache)) if (filename.replace(/\\/g, "/").includes("/@mastra/core/")) return filename;
}
function tryRequireObservability(parent) {
	try {
		return createRequire(parent)("@mastra/observability");
	} catch {
		return;
	}
}
/**
* Prefer the runtime-injected `@mastra/core` file (works under ESM and CJS), then the CJS-cached
* copy, then cwd-resolved core, then cwd itself. A hit can still fail under pnpm if that copy
* cannot see `@mastra/observability`, hence the fallbacks.
*/
function loadMastraObservability() {
	const injected = GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.providedModules?.["@mastra/observability"];
	if (injected) return injected;
	const parents = /* @__PURE__ */ new Set();
	const injectedCore = findInjectedMastraCoreFilename();
	if (injectedCore) parents.add(injectedCore);
	const loadedCore = findLoadedMastraCoreFilename();
	if (loadedCore) parents.add(loadedCore);
	try {
		parents.add(appRequire().resolve("@mastra/core"));
	} catch {}
	parents.add(cwdRequireParent());
	for (const parent of parents) {
		const observability = tryRequireObservability(parent);
		if (observability) return observability;
	}
	throw new Error("Cannot resolve @mastra/observability");
}
/**
* Mastra's default is a no-op with no pipeline. `@mastra/observability` is not a dependency of
* `@mastra/core`, so this no-ops if the app has not installed it.
*/
function createObservabilityBootstrap(exporter) {
	let observabilityModule;
	try {
		observabilityModule = loadMastraObservability();
	} catch {
		warnAboutMissingObservability();
		return;
	}
	const Observability = observabilityModule.Observability;
	const DefaultObservabilityInstance = observabilityModule.DefaultObservabilityInstance;
	if (!Observability || !DefaultObservabilityInstance) {
		DEBUG_BUILD && debug.log("[instrumentation:mastra] `@mastra/observability` is missing expected exports");
		return;
	}
	return {
		instance: new DefaultObservabilityInstance({
			serviceName: "mastra",
			exporters: [exporter]
		}),
		entrypoint: new Observability({})
	};
}
/**
* Adds tracing for Mastra (`@mastra/core` >=1.63.2 <2) apps by sending Mastra's own AI tracing to BugTrack. Requires
* the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
*/
const mastraIntegration = /* @__PURE__ */ defineIntegration(_mastraIntegration);
export { mastraIntegration as t };

//# sourceMappingURL=mastra.js.map