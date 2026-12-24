import { APP_START_TIME, DEVICE_ARCHS, DEVICE_PROCESSOR_COUNT, OS_NAME, OS_VERSION, PROCESS_RUNTIME_ENGINE_NAME, PROCESS_RUNTIME_ENGINE_VERSION } from "@bugtrack/conventions/attributes";
import { defineIntegration, safeSetSpanJSONAttributes } from "@bugtrack/core";
// src/integrations/context.ts
const INTEGRATION_NAME = "DenoContext";
function getOSName() {
	switch (Deno.build.os) {
		case "darwin": return "macOS";
		case "linux": return "Linux";
		case "windows": return "Windows";
		default: return Deno.build.os;
	}
}
async function getOSRelease() {
	return (await Deno.permissions.query({
		name: "sys",
		kind: "osRelease"
	})).state === "granted" ? Deno.osRelease() : void 0;
}
const _denoContextIntegration = (() => {
	const appStartTime = new Date(Date.now() - performance.now()).toISOString();
	const osName = getOSName();
	const arch = Deno.build.arch;
	const processorCount = navigator.hardwareConcurrency;
	const v8Version = Deno.version.v8;
	const tsVersion = Deno.version.typescript;
	const cachedContext = {
		app: { app_start_time: appStartTime },
		device: {
			arch,
			processor_count: processorCount
		},
		os: { name: osName },
		v8: {
			name: "v8",
			version: v8Version
		},
		typescript: {
			name: "TypeScript",
			version: tsVersion
		}
	};
	const cachedSpanAttributes = {
		[APP_START_TIME]: appStartTime,
		[DEVICE_ARCHS]: [arch],
		[DEVICE_PROCESSOR_COUNT]: processorCount,
		[OS_NAME]: osName,
		[PROCESS_RUNTIME_ENGINE_NAME]: "v8",
		[PROCESS_RUNTIME_ENGINE_VERSION]: v8Version
	};
	getOSRelease().then((release) => {
		cachedContext.os.version = release;
		cachedSpanAttributes[OS_VERSION] = release;
	}).catch(() => {});
	return {
		name: INTEGRATION_NAME,
		processEvent(event) {
			event.contexts = {
				...cachedContext,
				...event.contexts
			};
			return event;
		},
		processSegmentSpan(span) {
			safeSetSpanJSONAttributes(span, cachedSpanAttributes);
		}
	};
});
/**
* Adds Deno related context to events. This includes contexts about app, device, os, v8, and TypeScript.
*
* ```js
* BugTrack.init({
*   integrations: [
*     BugTrack.denoContextIntegration(),
*   ],
* })
* ```
*/
const denoContextIntegration = defineIntegration(_denoContextIntegration);
export { denoContextIntegration };

//# sourceMappingURL=context.js.map